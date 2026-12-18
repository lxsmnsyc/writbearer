// The player's keys and mouse, laid out as in DotA 2: a right-click moves
// the party or walks the bearer to what it clicks, A then a left-click
// attacks, H holds and S stops.
import { EXIT_PLATE } from '../../render/renderer';
import { OBJECTIVE_NAME } from '../../gen/graph';
import type Game from '../game';
import type GameState from './state';
import { ORDERS, ORDER_KEY, aimAt, cancelAim, giveOrder, moveTo } from './orders';
import { FINALE_KEYS } from './tomb';
import { chestAt, pickItem } from './pickups';
import { clickPost, postAt } from './posts';

export function keyDown(game: Game, g: GameState, e: KeyboardEvent): void {
  const key = e.key.toLowerCase();
  if (key === 'escape') {
    if (g.aiming) {
      cancelAim(g);
      return;
    }
    game.select(null);
    game.openInventory(false);
    if (g.stationOpen) {
      game.closeStation();
    }
    if (g.mapOpen) {
      game.openMap(false);
    }
    if (g.townOpen) {
      game.closeTown();
    }
    if (g.merchantOpen) {
      game.closeMerchant();
    }
    if (g.eventOpen) {
      game.closeEvent();
    }
    if (g.compendiumOpen) {
      game.openCompendium(false);
    }
    return;
  }
  // Typing in a field, such as the shop's search, is not a command
  const target: unknown = e.target;
  if (
    typeof target === 'object' &&
    target !== null &&
    'tagName' in target &&
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
  ) {
    return;
  }
  // Once the seal breaks, the player can only look at the mercs, or start
  // another run.
  if (g.finale && !FINALE_KEYS.has(key)) {
    return;
  }
  if (key === 'q' && !g.over && !g.paused) {
    game.drinkHealing();
    return;
  }
  const order = ORDERS.find((id) => ORDER_KEY[id] === key);
  if (order !== undefined) {
    giveOrder(g, order);
    return;
  }
  if (key === 'm' && !g.over && !g.title) {
    game.openMap(!g.mapOpen);
    return;
  }
  if (key === 'k') {
    game.openCompendium(!g.compendiumOpen);
    return;
  }
  if (key === 'i' && !g.over) {
    game.openInventory(!g.inventory);
    return;
  }
  // Number keys open a merc's orders.
  const index = Number(key) - 1;
  const merc = Number.isInteger(index) && index >= 0 ? g.mercs().at(index) : undefined;
  if (merc?.alive) {
    game.select(merc);
    return;
  }
  if (g.paused) {
    return;
  }
  g.keys.add(key);
  if (key === 'r') {
    game.reset();
  }
}

export function mouseMove(g: GameState, e: MouseEvent): void {
  g.pointer = { x: e.clientX, y: e.clientY };
  // What a click would do shows in the cursor and the exit's plate.
  const free = !g.paused && !g.over && !g.finale;
  g.hoverExit = free ? exitAt(g, e.clientX, e.clientY) : null;
  g.hoverPost = free ? (postAt(g, e.clientX, e.clientY)?.at ?? null) : null;
  const clickable =
    free &&
    (g.hoverExit !== null ||
      g.hoverPost !== null ||
      chestAt(g, e.clientX, e.clientY) !== null ||
      g.renderer.labelAt(e.clientX, e.clientY) !== null);
  if (g.aiming) {
    g.canvas.style.cursor = 'crosshair';
  } else {
    g.canvas.style.cursor = clickable ? 'pointer' : '';
  }
}

// The exit whose plate is under a point on the screen, if any.
function exitAt(g: GameState, clientX: number, clientY: number): number | null {
  const p = g.renderer.unproject(clientX, clientY);
  const i = g.stage.exits.findIndex(
    (e) =>
      e.taken !== true &&
      e.closed !== true &&
      Math.max(Math.abs(p.x - e.x), Math.abs(p.z - e.z)) <= EXIT_PLATE,
  );
  return i >= 0 && g.renderer.known(g.stage.exits[i].x, g.stage.exits[i].z) ? i : null;
}

export function mouseDown(g: GameState, e: MouseEvent): void {
  if (g.over) {
    return;
  }
  // A merc's orders open from its plate or its number key, never from a
  // click on the field, which only closes them or orders the party.
  if (g.finale) {
    g.select(null);
    return;
  }
  if (g.inventory) {
    return;
  }
  if (e.button === 2) {
    rightClick(g, e);
  } else if (e.button === 0) {
    leftClick(g, e);
  }
}

// A left-click finishes a waiting Attack, or closes a merc's orders.
function leftClick(g: GameState, e: MouseEvent): void {
  if (g.aiming && !g.paused) {
    aimAt(g, e.clientX, e.clientY);
    return;
  }
  g.select(null);
}

// A right-click moves the party, or walks the bearer to what it clicks: an
// item, a Guild House post, an exit or a chest. It drops a waiting Attack.
function rightClick(g: GameState, e: MouseEvent): void {
  if (g.aiming) {
    cancelAim(g);
    return;
  }
  // An item's label comes first.
  const labelled = g.paused ? null : g.renderer.labelAt(e.clientX, e.clientY);
  if (labelled) {
    g.goFor({ fetching: labelled });
    moveTo(g, labelled.x, labelled.z, false);
    return;
  }
  if (g.paused) {
    g.select(null);
    return;
  }
  // Clicking a Guild House post opens its panel, from anywhere in the house.
  if (clickPost(g, e.clientX, e.clientY)) {
    return;
  }
  // Clicking an item walks the bearer over to pick it up.
  const item = pickItem(g, e.clientX, e.clientY);
  if (item) {
    g.goFor({ fetching: item });
    moveTo(g, item.x, item.z, false);
    return;
  }
  // Clicking an exit's plate walks the bearer to it, to leave by it.
  const exit = exitAt(g, e.clientX, e.clientY);
  if (exit !== null) {
    const e2 = g.stage.exits[exit];
    if (g.boss?.alive) {
      g.say(`The way is shut while ${g.boss.name} lives.`);
      return;
    }
    const o = g.objective;
    if (o && !o.done) {
      g.say(`The way on opens once the ${OBJECTIVE_NAME[o.kind]} is done.`);
      return;
    }
    if (g.stage.kind === 'guild' && !g.hasFighter) {
      g.say('The Guild sends no Writ out without a sword: hire a Vanguard or a Ranger.');
      return;
    }
    g.goFor({ leaving: exit });
    moveTo(g, e2.x, e2.z, false);
    return;
  }
  // Clicking a chest walks the bearer to it, to open it.
  const chest = chestAt(g, e.clientX, e.clientY);
  if (chest) {
    g.goFor({ opening: chest });
    moveTo(g, chest.x - 0.6, chest.z, false);
    return;
  }
  g.goFor({});
  const spot = g.sim.clamp(g.renderer.unproject(e.clientX, e.clientY));
  moveTo(g, spot.x, spot.z);
}
