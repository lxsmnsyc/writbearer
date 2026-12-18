import type Unit from '../sim/unit';
import { type ItemSlot, isCard, isPotion } from '../sim/item';
import type { LayerMap, RunKind } from '../gen/graph';
import { beltToPack, equipFromPack, packToBelt, socketCard, unequipToPack } from './inventory';
import type { Pack, Vault } from './inventory';
import type { Compendium } from './compendium';
import type { AreaScore, Phase } from './director';
import type { RunSave } from './save';
import type { UpgradeOffer } from './offers';
import type { Offer } from '../content/recruits';
import type { Rating } from './rating';
import GameState from './game/state';
import type { BonusStatus, ComingGroup, GameHooks, GameOptions } from './game/types';
import * as run from './game/run';
import * as saving from './game/saving';
import * as route from './game/route';
import * as fight from './game/fight';
import * as recruits from './game/recruits';
import * as encounter from './game/encounter';
import * as station from './game/station';
import * as merchant from './game/merchant';
import * as orders from './game/orders';
import * as input from './game/input';
import * as pickups from './game/pickups';
import * as rewards from './game/rewards';
import * as areas from './game/areas';
import { MAX_FRAME, advance } from './game/tick';
import render from './game/render';

// The game's features live in `./game/`, one module each, and work on the
// run's state in `./game/state.ts`. This class is the face the interface
// talks to: it owns the state, the browser listeners and the frame loop,
// and hands every call to the module that does it.
export type { BonusStatus, ComingGroup, EventView, GameHooks, GameOptions } from './game/types';
export { PARTY_SIZE, START_GOLD } from './game/state';
export { sidesToward } from './game/route';

/**
 * One playable stage: the simulation at a fixed 20 ticks per second, drawn
 * every frame between ticks.
 */
// A right-click on the field is an order, never the browser's menu.
function blockMenu(e: MouseEvent): void {
  e.preventDefault();
}

export default class Game {
  // Everything the run holds, which the feature modules read and change
  private readonly s: GameState;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    hooks: GameHooks = {},
    options: GameOptions = {},
  ) {
    this.s = new GameState(canvas, hooks, options);
    this.reset();
  }

  /** What the bearer carries. */
  get pack(): Pack {
    return this.s.pack;
  }

  set pack(pack: Pack) {
    this.s.pack = pack;
  }

  /** The party's storage for the run. */
  get vault(): Vault {
    return this.s.vault;
  }

  /** What the player has found over every run. */
  get compendium(): Compendium {
    return this.s.compendium;
  }

  /** The game pauses while a merc's orders are open. */
  get paused(): boolean {
    return this.s.paused;
  }

  /** The run's seed, to show and to share. */
  get seed(): string {
    return this.s.streams.seed;
  }

  /** Rolls a new run on a seed (random when blank) and a rating, and opens the pick screen. */
  begin(seed: string, rating: Rating): void {
    run.begin(this.s, seed, rating);
  }

  /** Goes back from the pick screen to the title. */
  backToTitle(): void {
    run.backToTitle(this.s);
  }

  /** The run's difficulty rating. */
  get rating(): Rating {
    return this.s.rating;
  }

  /** The six recruits on the pick screen. */
  get recruits(): readonly Offer[] {
    return this.s.starting;
  }

  /** Why these recruits cannot be confirmed yet, or null. */
  pickProblem(chosen: readonly number[]): string | null {
    return recruits.pickProblem(this.s.starting, chosen);
  }

  /** Confirms the party: the chosen recruits join the bearer in the Guild House. */
  confirmPick(chosen: readonly number[]): string | null {
    return recruits.confirmPick(this.s, chosen);
  }

  /** Resumes a saved run at the entrance of the area it was saved in. */
  resume(save: RunSave): void {
    this.reset(save);
  }

  /** Opens or closes the compendium. The game pauses while it is open. */
  openCompendium(open: boolean): void {
    this.s.compendiumOpen = open;
    this.s.keys.clear();
    this.s.hooks.onCompendium?.(open);
  }

  /** The run as it stands, for the save. Taken on entering an area. */
  snapshot(): RunSave {
    return saving.snapshot(this.s);
  }

  /**
   * Opens or closes the inventory. The game pauses while it is open. A merc
   * passed in is the one it opens on, to hand gear to.
   */
  openInventory(open: boolean, merc: Unit | null = null): void {
    this.s.openInventory(open, merc);
  }

  /** The merc the inventory was opened for, if any. */
  get gearFor(): Unit | null {
    return this.s.gearMerc;
  }

  get inventoryOpen(): boolean {
    return this.s.inventory;
  }

  /** Hands an item from the pack to a merc, into a slot or the first free one. Returns why it failed, or null. */
  equip(merc: Unit, uid: number, slot?: ItemSlot): string | null {
    const s = this.s;
    const item = s.pack.items.find((i) => i.uid === uid);
    // Potions go on the belt, cards and gems into a socket, the rest is worn.
    let error: string | null;
    if (item && isPotion(item)) {
      error = packToBelt(s.sim, s.bearer, s.pack, merc, uid);
    } else if (item && isCard(item)) {
      error = socketCard(s.sim, s.bearer, s.pack, merc, uid);
    } else {
      error = equipFromPack(s.sim, s.bearer, s.pack, merc, uid, slot);
    }
    s.itemsChanged();
    return error;
  }

  /** Takes an item off a merc into the pack. Returns why it failed, or null. */
  unequip(merc: Unit, slot: ItemSlot): string | null {
    const error = unequipToPack(this.s.sim, this.s.bearer, this.s.pack, merc, slot);
    this.s.itemsChanged();
    return error;
  }

  /** Takes a belt slot's potions back into the pack. Returns why it failed, or null. */
  unbelt(merc: Unit, slot: number): string | null {
    const error = beltToPack(this.s.sim, this.s.bearer, this.s.pack, merc, slot);
    this.s.itemsChanged();
    return error;
  }

  /** The bearer drinks a healing potion from the pack. */
  drinkHealing(): void {
    const potion = this.s.pack.healingPotion();
    if (potion && this.s.bearer.drink(potion)) {
      this.s.pack.tidy();
      this.s.itemsChanged();
    }
  }

  /** Drops an item from the pack at the bearer's feet. */
  drop(uid: number): void {
    pickups.drop(this.s, uid);
  }

  /** The mercs, alive or dead, in the order they joined. */
  mercs(): Unit[] {
    return this.s.mercs();
  }

  select(unit: Unit | null): void {
    this.s.select(unit);
  }

  /** Starts a new run, or resumes a saved one at its area's entrance. */
  reset(save: RunSave | null = null, seed = this.s.options.seed): void {
    run.reset(this.s, save, seed);
  }

  /** Tells the interface the party changed, after a skill or stat was spent. */
  changed(): void {
    this.s.hooks.onChange?.();
  }

  /** What this area asks of the party, and how far along it is, for the HUD. */
  objectiveStatus(): {
    kind: RunKind;
    title: string;
    detail: string;
    done: boolean;
    bonus: BonusStatus | null;
    coming: ComingGroup[];
    mutators: { name: string; text: string }[];
  } | null {
    return fight.objectiveStatus(this.s);
  }

  /** What the level director is reading, for its debug overlay. */
  directorStatus(): {
    phase: Phase;
    phaseName: string;
    left: number | null;
    pacing: number;
    standing: number;
    progress: number;
    scale: number;
    spots: { spawn: number; boss: number; relief: number };
    bosses: readonly string[];
    intensity: { name: string; value: number }[];
    last: AreaScore | null;
  } {
    return fight.directorStatus(this.s);
  }

  /** Makes one of the Event's choices. Returns why it could not, or null. */
  chooseEvent(index: number): string | null {
    return encounter.chooseEvent(this.s, index);
  }

  /** Closes the Event. Before a choice is made, walking back opens it again. */
  closeEvent(): void {
    encounter.closeEvent(this.s);
  }

  /** Opens or closes the layer's map. The game pauses while it is open. */
  openMap(open: boolean): void {
    this.s.mapOpen = open;
    this.s.keys.clear();
    this.s.hooks.onMap?.(open);
  }

  /** This layer's map, the areas crossed, and where the party is now. */
  layerMap(): {
    map: LayerMap;
    path: { column: number; row: number }[];
    at: { column: number; row: number } | null;
    layer: number;
    title: string;
  } {
    return route.layerMap(this.s);
  }

  /** Closes the stall's panel. Clicking it opens it again. */
  closeTown(): void {
    station.closeTown(this.s);
  }

  /** The Market sells a potion. */
  buy(id: string): string | null {
    return station.buy(this.s, id);
  }

  /** The Market buys a pack item. */
  sell(uid: number): string | null {
    return station.sell(this.s, uid);
  }

  /** Closes the item merchant's panel. Clicking it opens it again. */
  closeMerchant(): void {
    merchant.closeMerchant(this.s);
  }

  /** The Guild House visit the party is in, from 1; 0 away from it. */
  get merchantVisit(): number {
    return merchant.visitOf(this.s);
  }

  /** The merchant sells a component, onto `merc`'s free slot or into the pack. */
  buyItem(id: string, merc: Unit | null): string | null {
    return merchant.buy(this.s, id, merc);
  }

  /** The merchant sells any item in one step: missing parts are bought, then it is built. */
  purchaseItem(id: string, merc: Unit | null): string | null {
    return merchant.buyWhole(this.s, id, merc);
  }

  /** The merchant builds an item from its parts and fee. */
  buildItem(id: string, merc: Unit | null): string | null {
    return merchant.build(this.s, id, merc);
  }

  /** The merchant buys one of its items back, from the pack or a slot of `merc`. */
  sellItem(from: { uid: number } | { slot: ItemSlot }, merc: Unit | null): string | null {
    return merchant.sell(this.s, from, merc);
  }

  /** The merchant raises a merc's weapon one tier. */
  raiseWeapon(merc: Unit): string | null {
    return merchant.raiseWeapon(this.s, merc);
  }

  /** The upgrade offer open now, which pauses the game until a card is taken. */
  get offer(): UpgradeOffer | null {
    return this.s.offers[0] ?? null;
  }

  /** The party's mercs, the bearer left out: whom an offer's cards are for. */
  mercsOf(): Unit[] {
    return this.s.mercs();
  }

  /** Takes card `i` of the open offer. Returns why it failed, or null. */
  pickCard(i: number): string | null {
    return station.pickCard(this.s, i);
  }

  /** Lives from a Lives chest not yet given to a merc. */
  get spareLives(): number {
    return this.s.spareLives;
  }

  /** The region keys the party holds, 0 to 2. */
  get regionKeys(): number {
    return this.s.regionKeys;
  }

  /** Whether the screen after the Guild's portal is open. */
  get resolutionOpen(): boolean {
    return this.s.resolutionOpen;
  }

  /** Closes the resolution screen; the party goes on through the portal. */
  closeResolution(): void {
    areas.closeResolution(this.s);
  }

  /** Whether the screen that gives lives is open. */
  get livesOpen(): boolean {
    return this.s.livesOpen;
  }

  /** Gives one spare life to merc `i` of `mercsOf`. Returns why it failed, or null. */
  giveLife(i: number): string | null {
    return rewards.giveLife(this.s, i);
  }

  /** Opens or closes the screen that gives lives. It opens only with lives to give. */
  openLives(open: boolean): void {
    rewards.setLivesOpen(this.s, open);
  }

  /** Closes the vault's post. Clicking it opens it again. */
  closeStation(): void {
    station.closeStation(this.s);
  }

  /** Moves an item from the pack into the vault, at the Guild House only. */
  store(uid: number): string | null {
    return station.store(this.s, uid);
  }

  /** Moves an item from the vault into the pack, at the Guild House only. */
  takeOut(uid: number): string | null {
    return station.takeOut(this.s, uid);
  }

  /** Gives the party an order. Attack waits for a left-click on the field. */
  order(id: orders.OrderId): void {
    orders.giveOrder(this.s, id);
  }

  /** Each order's key and name, and whether the party is on it now. */
  orderBar(): orders.OrderEntry[] {
    return orders.orderBar(this.s);
  }

  start(): void {
    addEventListener('keydown', this.onKeyDown);
    addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('contextmenu', blockMenu);
    this.s.last = performance.now();
    this.s.frameId = requestAnimationFrame(this.frame);
  }

  stop(): void {
    removeEventListener('keydown', this.onKeyDown);
    removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('contextmenu', blockMenu);
    cancelAnimationFrame(this.s.frameId);
  }

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    input.keyDown(this, this.s, e);
  };

  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.s.keys.delete(e.key.toLowerCase());
  };

  private readonly onMouseMove = (e: MouseEvent): void => {
    input.mouseMove(this.s, e);
  };

  private readonly onMouseDown = (e: MouseEvent): void => {
    input.mouseDown(this.s, e);
  };

  private readonly frame = (now: number): void => {
    const s = this.s;
    const dt = Math.min(MAX_FRAME, (now - s.last) / 1000);
    s.last = now;
    render(s, advance(s, dt));
    s.frameId = requestAnimationFrame(this.frame);
  };
}
