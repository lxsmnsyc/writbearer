import type { MiniBossId } from '../content/minibosses';
import { CARDS } from '../content/cards';
import { BASE_BY_ID } from '../content/items';
import { isJobKind } from '../content/jobs';
import { type MercKind, spawnMerc } from '../content/roster';
import { PIECE_BY_ID } from '../content/sets';
import { UNIQUE_BY_ID } from '../content/uniques';
import { areaOf, layerOf } from '../gen/layers';
import { plainItem } from '../gen/loot';
import type { Stage } from '../gen/stage';
import { type Toggles, copyToggles } from '../sim/ai';
import { restoreUpgrades, upgradeById } from '../sim/builds';
import { isRested } from '../sim/corpse';
import { ITEM_SLOTS, type Item, type ItemBase } from '../sim/item';
import type { WeaponLevel } from '../sim/weapon';
import type Sim from '../sim/sim';
import type { BaseStats, Modifier } from '../sim/stats';
import type Unit from '../sim/unit';
import type { Pack, Vault } from './inventory';
import type { UpgradeOffer } from './offers';
import type { Rating } from './rating';
import { Store, deleteRecord, readRecord, writeRecord } from './store';

// The suspended run, from the tech-stack design: one slot in IndexedDB,
// written as the party crosses into an area, holding a snapshot of the run
// and the position of each random stream. Loading it resumes at the area's
// entrance. It is deleted when the run ends.

/** Bumped when the shape of a save changes, or its stage index moves (v4: three phases of 5 areas; v5: Labyrinth areas and their added roads change every map; v6: road rewards are Gold, Items (Cards since loot-gold-cards, the same draw) or Lives, so a resumed save's roads and rewards would differ; v7: Events stand between columns, so every map and the party's place (`inEvent`) change; v8: the Silence is gone, so the Rift Road's maps change; v9: 4 generic item slots and the job weapon as a tier (`MercSave.items`, `MercSave.weapon`) replace `equipment`). Older saves are refused and the title screen offers a new run. */
export const SAVE_VERSION = 9;

export interface ItemSave {
  base: string;
  // Rolled values are not kept: an item loads as its base, so these are ignored.
  // Old saves hold them (itemLevel, quality, rolls, affixes, refine, element,
  // elementLevel); bonuses of a unique or a set piece are worked out on load,
  // and others are kept only when the save has no quality or affixes (an old one).
  itemLevel?: number;
  quality?: number;
  rolls?: Item['rolls'];
  affixes?: unknown[];
  bonuses?: Modifier[];
  refine?: number;
  element?: number;
  elementLevel?: number;
  sockets: number;
  cards: string[];
  unique?: string;
  uniqueValues?: number[];
  piece?: string;
  name?: string;
  quantity: number;
  // The Guild House visit a merchant's item was bought or built in
  visit?: number;
}

export interface MercSave {
  kind: Exclude<MercKind, 'bearer'>;
  name: string;
  level: number;
  xp: number;
  skillPoints: number;
  statPoints: number;
  base: BaseStats;
  traits: string[];
  morale: number;
  discipline: number;
  hp: number;
  mana: number;
  alive: boolean;
  torn: boolean;
  /** Laid to rest. Saves from before have none. */
  rested?: boolean;
  /** Lives held. Saves from before have none. */
  lives?: number;
  toggles: Toggles | null;
  // Skill-tree ranks, in the order they were first learned, or spell ranks
  ranks: [string, number][];
  // Shards not spent, for a merc on the build model. A save without them is
  // from before its job had spells.
  shards?: number;
  // Each spell's upgrades: spell id, upgrade ids held. A save from before the
  // upgrade tiers has one elite upgrade id per spell instead of a list.
  upgrades?: [string, string[] | string][];
  // Run-long counts kept by upgrades, such as the phases a Sellsword survived
  tally?: [string, number][];
  // The job weapon's tier
  weapon: WeaponLevel;
  // The item slots, ITEM_SLOTS long, null where empty
  items: (ItemSave | null)[];
  belt: (ItemSave | null)[];
}

export interface RunSave {
  version: number;
  seed: string;
  // The state of each random stream drawn from so far
  streams: Record<string, number>;
  stageIndex: number;
  // Where on the layer's map the party is, and the areas it crossed
  node: { column: number; row: number; inEvent?: boolean; inFork?: boolean } | null;
  path: { column: number; row: number }[];
  stage: Stage;
  // The area's Event, by id, and its stream as it stood before it began
  event: { id: string; state: number } | null;
  eventsSeen: string[];
  souls: number;
  slain: number;
  bearer: { hp: number; mana: number };
  mercs: MercSave[];
  gold: number;
  pack: ItemSave[];
  // Dropped with crafting: old saves hold it, and loading ignores it
  materials?: [string, number][];
  vault: ItemSave[];
  // The level director's standing for the run, from -1 to 1
  standing?: number;
  // The mini-bosses met so far, each only once a run
  miniBosses?: MiniBossId[];
  // The run's difficulty rating. Absent in older saves: 1
  rating?: Rating;
  // Upgrade offers open when the run was saved
  offers?: UpgradeOffer[];
  // Lives from a Lives chest not yet given to a merc
  spareLives?: number;
  // Region keys held (0 to 2). Absent in older saves: 0
  keys?: number;
}

// Every base an item can be made on, cards and gems included.
const ALL_BASES: ReadonlyMap<string, ItemBase> = new Map([
  ...BASE_BY_ID,
  ...CARDS.map((c): [string, ItemBase] => [c.id, c]),
]);

export function saveItem(item: Item): ItemSave {
  return {
    base: item.base.id,
    sockets: item.sockets,
    cards: item.cards.map((c) => c.id),
    bonuses: item.bonuses.map((b) => ({ ...b })),
    unique: item.unique,
    uniqueValues: item.uniqueValues && [...item.uniqueValues],
    piece: item.piece,
    name: item.name,
    quantity: item.quantity,
    visit: item.visit,
  };
}

// An old save may name a tiered base (its id ends in Exceptional or Elite): load its Normal one.
const TIER_SUFFIX = /(Exceptional|Elite)$/;

/** An item from a save, with a new id. Null if its base no longer exists. */
export function loadItem(s: ItemSave): Item | null {
  const base = ALL_BASES.get(s.base) ?? ALL_BASES.get(s.base.replace(TIER_SUFFIX, ''));
  if (!base) {
    return null;
  }
  const def = s.unique === undefined ? undefined : UNIQUE_BY_ID.get(s.unique);
  const piece = s.piece === undefined ? undefined : PIECE_BY_ID.get(s.piece);
  // The base's values and a unique's or set piece's own bonuses; nothing else
  const item = plainItem(base);
  item.sockets = def ? s.sockets : Math.min(s.sockets, base.maxSockets);
  item.cards = s.cards
    .map((id) => ALL_BASES.get(id))
    .filter((c) => c !== undefined)
    .slice(0, item.sockets);
  item.quantity = s.quantity;
  item.visit = s.visit;
  if (def && s.uniqueValues) {
    item.unique = s.unique;
    item.uniqueValues = s.uniqueValues;
    item.name = s.name;
    item.bonuses = def.modifiers(s.uniqueValues);
    item.effect = def.effect?.(s.uniqueValues);
  } else if (piece) {
    item.piece = s.piece;
    item.name = s.name;
    item.bonuses = [...piece.piece.modifiers];
  } else if (s.quality === undefined && s.affixes === undefined && s.bonuses) {
    // A save from after the rolls went keeps fixed bonuses; an old one held affixes' bonuses
    item.bonuses = s.bonuses;
  }
  return item;
}

const loadItems = (saves: readonly ItemSave[]): Item[] =>
  saves.map((s) => loadItem(s)).filter((i) => i !== null);

export function saveMerc(unit: Unit): MercSave {
  return {
    kind: isJobKind(unit.kind) ? unit.kind : 'vanguard',
    name: unit.name,
    level: unit.level,
    xp: unit.xp,
    skillPoints: unit.skillPoints,
    statPoints: unit.statPoints,
    base: { ...unit.base },
    traits: [...unit.traits],
    morale: unit.morale,
    discipline: unit.discipline,
    hp: unit.hp,
    mana: unit.mana,
    alive: unit.alive,
    torn: unit.torn,
    ...(isRested(unit) ? { rested: true } : {}),
    lives: unit.lives,
    toggles: unit.toggles ? copyToggles(unit.toggles) : null,
    ranks: [...unit.skillRanks],
    ...(unit.spells.length > 0
      ? {
          shards: unit.shards,
          upgrades: [...unit.upgrades].map(([spell, ids]): [string, string[]] => [spell, [...ids]]),
        }
      : {}),
    ...(unit.tally.size > 0 ? { tally: [...unit.tally] } : {}),
    weapon: unit.weaponLevel ?? 1,
    items: Array.from({ length: ITEM_SLOTS }, (_, slot) => {
      const item = unit.equipment.get(slot);
      return item ? saveItem(item) : null;
    }),
    belt: unit.belt.map((stack) => stack && saveItem(stack)),
  };
}

/** A merc as it was saved, standing at a spot. */
export function loadMerc(
  sim: Sim,
  s: MercSave,
  x: number,
  z: number,
  // The lives a save with no `lives` field gives: the rating's start lives
  startLives = 0,
): Unit {
  const unit = spawnMerc(sim, s.kind, s.level, x, z, s.toggles ?? undefined, {
    name: s.name,
    traits: s.traits,
  });
  // What it arrived with gives way to what it had.
  for (const slot of unit.equipment.keys()) {
    unit.unequip(slot);
  }
  unit.weaponLevel = s.weapon;
  unit.recalc();
  for (const [slot, saved] of s.items.entries()) {
    const item = saved && slot < ITEM_SLOTS ? loadItem(saved) : null;
    if (item) {
      unit.equip(slot, item);
    }
  }
  s.belt.forEach((saved, i) => {
    unit.belt[i] = saved && loadItem(saved);
  });
  unit.base = { ...s.base };
  unit.xp = s.xp;
  unit.lives = s.lives ?? startLives;
  unit.skillPoints = s.skillPoints;
  unit.statPoints = s.statPoints;
  unit.morale = s.morale;
  unit.discipline = s.discipline;
  loadSpells(unit, s);
  for (const [key, value] of s.tally ?? []) {
    unit.tally.set(key, value);
  }
  unit.recalc();
  // A merc saved as down loads standing, at full health: no merc is lost.
  unit.hp = s.alive ? s.hp : unit.derived.maxHp;
  unit.mana = s.mana;
  unit.alive = true;
  unit.torn = false;
  return unit;
}

// A merc on the build model: its spell ranks, shards and upgrades. A save
// from before its job had spells gives back every skill point as a shard,
// spent or not, and its spells start again at rank 1.
function loadSpells(unit: Unit, s: MercSave): void {
  if (s.shards === undefined) {
    let spent = 0;
    for (const [, rank] of s.ranks) {
      spent += rank;
    }
    unit.shards = s.skillPoints + spent;
    unit.skillPoints = 0;
    return;
  }
  unit.shards = s.shards;
  for (const [id, rank] of s.ranks) {
    if (unit.spells.some((spell) => spell.id === id)) {
      unit.skillRanks.set(id, rank);
    }
  }
  const knows = (spell: string): boolean => unit.spells.some((known) => known.id === spell);
  for (const [spell, held] of s.upgrades ?? []) {
    if (typeof held === 'string') {
      // A save from before the upgrade tiers: an elite upgrade this version
      // no longer has is dropped and paid back with a shard.
      if (upgradeById(held)?.spell === spell && knows(spell)) {
        restoreUpgrades(unit, spell, [held]);
      } else {
        unit.shards++;
      }
    } else if (knows(spell)) {
      // An id this version does not know, such as a renamed one, is kept:
      // the next save writes it back.
      restoreUpgrades(unit, spell, held);
    }
  }
}

/** Fills a pack and the vault from a save. */
export function loadPack(s: RunSave, pack: Pack, vault: Vault): void {
  pack.gold = s.gold;
  pack.items.push(...loadItems(s.pack));
  vault.items.push(...loadItems(s.vault));
}

const KEY = 'suspended';

/** Writes the suspended run, over any before it, in the background. */
export function writeSave(save: RunSave): void {
  writeRecord(Store.Run, KEY, save);
}

/**
 * Whether what the store holds is a save this version of the game reads. A
 * save from the removed endless mode is not: its areas lie past the story's
 * three phases. A save before the three phases is also not read (version 4).
 */
export const isSave = (value: unknown): value is RunSave =>
  typeof value === 'object' &&
  value !== null &&
  'version' in value &&
  value.version === SAVE_VERSION &&
  !('endless' in value && value.endless === true);

/** The suspended run, if there is one of this version. */
export async function readSave(): Promise<RunSave | null> {
  const save = await readRecord(Store.Run, KEY);
  return isSave(save) ? save : null;
}

/** Deletes the suspended run, as the run ends, in the background. */
export function deleteSave(): void {
  deleteRecord(Store.Run, KEY);
}

/** Where a saved run stands, for the player to recognise it. */
export function describeSave(save: RunSave): string {
  const layer = layerOf(save.stageIndex).name;
  // A save at an old Waystation loads in the Guild House (kind compared as a string)
  const kind: string = save.stage.kind;
  if (kind === 'waystation' || kind === 'guild') {
    return `${layer}, the Guild House`;
  }
  if (save.stage.kind === 'tomb') {
    return 'The Tomb';
  }
  return `${layer}, area ${areaOf(save.stageIndex)}`;
}
