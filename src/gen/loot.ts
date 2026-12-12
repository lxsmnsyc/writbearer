import { CARD_OF, GEMS } from '../content/cards';
import { PIECE_BY_ID, SETS, type SetPiece } from '../content/sets';
import { UNIQUES, UNIQUE_BY_ID, type UniqueDef } from '../content/uniques';
import {
  AFFIXES,
  BASES,
  BASE_BY_ID,
  GOLD,
  POTIONS,
  RARE_FIRST,
  RARE_SECOND,
  TIERS,
} from '../content/items';
import type { CheckItemRollEvent } from '../sim/events';
import RNG, { hashSeed } from '../core/rng';
import { SimEvents } from '../sim/events';
import type Sim from '../sim/sim';
import {
  type Affix,
  type Item,
  type ItemBase,
  ItemType,
  Quality,
  REFINE_ARMOR,
  REFINE_ATTACK,
  type Span,
  requirementText,
} from '../sim/item';
import type { Modifier } from '../sim/stats';
import { Category } from '../sim/stats';
import { Element, Range, Rank } from '../sim/types';

// Indexed by `Element`
const ELEMENT_NAMES = [
  'Neutral',
  'Fire',
  'Frost',
  'Storm',
  'Earth',
  'Venom',
  'Radiant',
  'Occult',
  'Spectral',
];

let nextUid = 1;

/** A new item id, for an item made outside the rolls, such as one loaded from a save. */
export const freshUid = (): number => nextUid++;

// Base rolls by quality, as Diablo 2: inferior bases roll low, superior high.
const BASE_SCALE: Record<Quality, number> = {
  [Quality.Inferior]: 0.8,
  [Quality.Normal]: 1,
  [Quality.Superior]: 1.15,
  [Quality.Magic]: 1,
  [Quality.Rare]: 1,
  [Quality.Unique]: 1,
  [Quality.Set]: 1,
};

// Most sockets each quality allows. See the quality table in the items design.
const MAX_SOCKETS: Record<Quality, number> = {
  [Quality.Inferior]: 2,
  [Quality.Normal]: 4,
  [Quality.Superior]: 3,
  [Quality.Magic]: 2,
  [Quality.Rare]: 1,
  [Quality.Unique]: 1,
  [Quality.Set]: 0,
};

// Quality weights. Elites and bosses shift them up.
const QUALITY_WEIGHTS: Record<Rank, [Quality, number][]> = {
  [Rank.Normal]: [
    [Quality.Inferior, 12],
    [Quality.Normal, 50],
    [Quality.Superior, 14],
    [Quality.Magic, 20],
    [Quality.Rare, 4],
  ],
  [Rank.Elite]: [
    [Quality.Normal, 25],
    [Quality.Superior, 20],
    [Quality.Magic, 40],
    [Quality.Rare, 15],
  ],
  [Rank.Boss]: [
    [Quality.Superior, 10],
    [Quality.Magic, 50],
    [Quality.Rare, 40],
  ],
};

// Chance that a monster drops equipment, and how many pieces, by rank.
// Areas swarm, so a plain monster rarely drops anything.
export const DROP_CHANCE: Record<Rank, number> = {
  [Rank.Normal]: 0.15,
  [Rank.Elite]: 1,
  [Rank.Boss]: 1,
};
export const DROP_COUNT: Record<Rank, number> = {
  [Rank.Normal]: 1,
  [Rank.Elite]: 2,
  [Rank.Boss]: 4,
};
// Chance of a pile of gold, apart from equipment.
export const GOLD_CHANCE = 0.2;

function weighted<T>(rng: RNG, entries: readonly [T, number][]): T {
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = rng.random() * total;
  for (const [value, w] of entries) {
    roll -= w;
    if (roll < 0) {
      return value;
    }
  }
  return entries[entries.length - 1][0];
}

const within = (rng: RNG, span: Span, scale: number): number =>
  Math.round(rng.range(span.min, span.max) * scale);

const middle = (span: Span): number => Math.round((span.min + span.max) / 2);

/**
 * The most sockets an item can have: the lower of its base's and its
 * quality's. A unique keeps the sockets it came with.
 */
export const socketLimit = (item: Item): number =>
  item.quality === Quality.Unique
    ? item.sockets
    : Math.min(item.base.maxSockets, MAX_SOCKETS[item.quality]);

/** A plain copy of a base with middle rolls, such as starter gear. */
export function plainItem(base: ItemBase, itemLevel = 1): Item {
  return {
    uid: nextUid++,
    base,
    itemLevel,
    quality: Quality.Normal,
    rolls: {
      min: base.damage && middle(base.damage.min),
      max: base.damage && middle(base.damage.max),
      armor: base.armor && middle(base.armor),
      matk: base.matk && middle(base.matk),
    },
    affixes: [],
    bonuses: [],
    sockets: 0,
    cards: [],
    refine: 0,
    quantity: 1,
  };
}

// Picks affixes of one kind that fit the item, one per group, by frequency.
function pickAffixes(
  rng: RNG,
  item: Item,
  kind: Affix['kind'],
  count: number,
  taken: Set<string>,
): void {
  for (let i = 0; i < count; i++) {
    const pool = AFFIXES.filter(
      (a) =>
        a.kind === kind &&
        a.level <= item.itemLevel &&
        a.types.includes(item.base.type) &&
        !taken.has(a.group),
    );
    if (pool.length === 0) {
      return;
    }
    const affix = weighted(
      rng,
      pool.map((a): [Affix, number] => [a, a.frequency]),
    );
    taken.add(affix.group);
    const values = affix.rolls.map((r) => rng.int(r.min, r.max));
    item.affixes.push({ id: affix.id, values });
    item.bonuses.push(...affix.bonuses(values));
  }
}

// Item levels from which the stronger tier of a picked base drops.
export const EXCEPTIONAL_FROM = 12;
export const ELITE_FROM = 24;

/** The base an item level gives for a picked Normal base. No RNG draw. */
export function tierBase(base: ItemBase, itemLevel: number): ItemBase {
  const siblings = TIERS.get(base.id);
  if (!siblings || itemLevel < EXCEPTIONAL_FROM) {
    return base;
  }
  return itemLevel >= ELITE_FROM ? siblings.elite : siblings.exceptional;
}

/**
 * Rolls one piece of equipment for an item level. The base must have
 * dropped by that level; quality comes from the dropper's rank.
 */
export function rollItem(
  rng: RNG,
  itemLevel: number,
  rank: Rank = Rank.Normal,
  only: { types?: readonly ItemType[]; atLeast?: Quality; job?: string } = {},
  sim?: Sim,
): Item {
  const bases = BASES.filter(
    (b) => b.level <= itemLevel && (!only.types || only.types.includes(b.type)),
  );
  // Made for one job, if any base of the level is; otherwise any base.
  const made = bases.filter((b) => only.job !== undefined && b.jobs?.includes(only.job));
  const base = tierBase(rng.pick(made.length > 0 ? made : bases), itemLevel);
  const quality = Math.max(weighted(rng, QUALITY_WEIGHTS[rank]), only.atLeast ?? 0) as Quality;
  // Listeners may change the base roll bonus and a Rare's affix total
  const check: CheckItemRollEvent = {
    id: 'CheckItemRoll',
    disabled: false,
    base,
    itemLevel,
    quality,
    scale: BASE_SCALE[quality],
    affixCount: null,
  };
  sim?.emit(SimEvents.CheckItemRoll, check);
  const scale = check.scale;
  const item: Item = {
    uid: nextUid++,
    base,
    itemLevel,
    quality,
    rolls: {
      min: base.damage && within(rng, base.damage.min, scale),
      max: base.damage && within(rng, base.damage.max, scale),
      armor: base.armor && within(rng, base.armor, scale),
      matk: base.matk && within(rng, base.matk, scale),
    },
    affixes: [],
    bonuses: [],
    sockets: 0,
    cards: [],
    refine: 0,
    quantity: 1,
  };
  const taken = new Set<string>();
  if (quality === Quality.Magic) {
    // At most one prefix and one suffix, and at least one of them.
    const both = rng.chance(0.5);
    const prefix = both || rng.chance(0.5);
    pickAffixes(rng, item, 'prefix', prefix ? 1 : 0, taken);
    pickAffixes(rng, item, 'suffix', both || !prefix ? 1 : 0, taken);
  } else if (quality === Quality.Rare) {
    // 3 to 6 affixes, at most 3 of each kind.
    const drawn = rng.int(3, 6);
    const total = check.affixCount === null ? drawn : Math.max(0, Math.min(6, check.affixCount));
    const prefixes = Math.min(3, rng.int(Math.max(0, total - 3), total));
    pickAffixes(rng, item, 'prefix', prefixes, taken);
    pickAffixes(rng, item, 'suffix', Math.min(3, total - prefixes), taken);
    item.name = `${rng.pick(RARE_FIRST)} ${rng.pick(RARE_SECOND)}`;
  }
  const cap = socketLimit(item);
  item.sockets = rng.chance(0.35) ? rng.int(1, Math.max(1, cap)) : 0;
  if (quality === Quality.Rare) {
    rollElement(rng, item);
  }
  return item;
}

// What a Rare's element is drawn from.
const RARE_ELEMENTS = [Element.Fire, Element.Frost, Element.Storm, Element.Earth, Element.Venom];
const ELEMENT_CHANCE = 0.4;
const ELEMENT_LEVEL_2 = 0.3;

/**
 * A Rare weapon may take an attack element and a Rare armor piece a defense
 * element. It draws from a stream seeded by the item's own rolls, so the
 * caller's stream does not move and every other item rolls as before.
 */
function rollElement(rng: RNG, item: Item): void {
  const type = item.base.type;
  const armor = type >= ItemType.Head && type <= ItemType.Boots;
  if (type !== ItemType.Weapon && !armor) {
    return;
  }
  const own = new RNG(hashSeed(rng.state, item.base.id, item.itemLevel, item.name ?? ''));
  if (!own.chance(ELEMENT_CHANCE)) {
    return;
  }
  item.element = own.pick(RARE_ELEMENTS);
  if (armor) {
    item.elementLevel = own.chance(ELEMENT_LEVEL_2) ? 2 : 1;
  }
}

/** A pile of gold, more deeper in. `bounty` multiplies it. Nothing sets it above 1 now. */
export function rollGold(rng: RNG, itemLevel: number, bounty = 1): Item {
  return {
    uid: nextUid++,
    base: GOLD,
    itemLevel,
    quality: Quality.Normal,
    rolls: {},
    affixes: [],
    bonuses: [],
    sockets: 0,
    cards: [],
    refine: 0,
    quantity: Math.round(rng.int(4, 12) * itemLevel * bounty),
  };
}

// Chance a monster drops a potion, apart from equipment and gold.
export const POTION_CHANCE = 0.15;

/** A stack of potions, the strongest kind the item level allows half the time. */
export function rollPotion(rng: RNG, itemLevel: number, quantity = 1): Item {
  const kinds = POTIONS.filter((p) => p.level <= itemLevel);
  const base = rng.chance(0.6) ? kinds[0] : rng.pick(kinds);
  return potionStack(base, quantity);
}

/** A stack of one kind of potion. */
export function potionStack(base: ItemBase, quantity: number): Item {
  return { ...plainItem(base), quantity };
}

/**
 * What a monster of this rank drops, if anything. Its equipment takes
 * `itemLevel`, and its gold and potions `purseLevel`.
 */
export function rollDrops(
  rng: RNG,
  itemLevel: number,
  rank: Rank,
  bounty = 1,
  sim?: Sim,
  purseLevel = itemLevel,
): Item[] {
  const out: Item[] = [];
  if (rng.chance(DROP_CHANCE[rank])) {
    for (let i = 0; i < DROP_COUNT[rank]; i++) {
      out.push(rollItem(rng, itemLevel, rank, {}, sim));
    }
  }
  if (rng.chance(GOLD_CHANCE)) {
    out.push(rollGold(rng, purseLevel, bounty));
  }
  if (rng.chance(POTION_CHANCE)) {
    out.push(rollPotion(rng, purseLevel));
  }
  return out;
}

/** What a slain monster drops by its own death: a pile of gold, sometimes. Nothing else. */
export function rollGoldDrop(rng: RNG, purseLevel: number, bounty = 1): Item[] {
  return rng.chance(GOLD_CHANCE) ? [rollGold(rng, purseLevel, bounty)] : [];
}

// Chance a monster drops its card, by rank, and a gem, from the items design.
const CARD_CHANCE: Record<Rank, number> = {
  [Rank.Normal]: 0.03,
  [Rank.Elite]: 0.25,
  [Rank.Boss]: 1,
};
const GEM_CHANCE: Record<Rank, number> = {
  [Rank.Normal]: 0.02,
  [Rank.Elite]: 0.15,
  [Rank.Boss]: 0.5,
};

/** A monster's card, by its rank's chance. No gems, no gear. */
export function rollCardDrop(rng: RNG, kind: string, rank: Rank): Item[] {
  const card = CARD_OF.get(kind);
  return card && rng.chance(CARD_CHANCE[rank]) ? [plainItem(card)] : [];
}

// Chance a slain monster drops a unique, by rank.
const UNIQUE_CHANCE: Record<Rank, number> = {
  [Rank.Normal]: 0.004,
  [Rank.Elite]: 0.04,
  [Rank.Boss]: 0.3,
};

/** A unique, its values rolled in their ranges. */
export function makeUnique(rng: RNG, def: UniqueDef, itemLevel = def.level): Item {
  const base = BASE_BY_ID.get(def.base);
  if (!base) {
    throw new Error(`No base "${def.base}" for the unique "${def.id}"`);
  }
  const values = def.rolls.map((span) => rng.int(span.min, span.max));
  const effect = def.effect?.(values);
  return {
    ...plainItem(base, itemLevel),
    quality: Quality.Unique,
    name: def.name,
    unique: def.id,
    uniqueValues: values,
    bonuses: def.modifiers(values),
    sockets: def.sockets,
    effect,
  };
}

/** A unique a slain monster drops, by chance, of those its level allows. */
export function rollUnique(rng: RNG, itemLevel: number, rank: Rank): Item | null {
  if (!rng.chance(UNIQUE_CHANCE[rank])) {
    return null;
  }
  const allowed = UNIQUES.filter((u) => u.level <= itemLevel);
  return allowed.length > 0 ? makeUnique(rng, rng.pick(allowed), itemLevel) : null;
}

// Chance a slain monster drops a squad set's piece, by rank.
const SET_CHANCE: Record<Rank, number> = {
  [Rank.Normal]: 0.006,
  [Rank.Elite]: 0.05,
  [Rank.Boss]: 0.2,
};

/** A squad set's piece, with its fixed bonuses. */
export function makeSetPiece(piece: SetPiece, itemLevel = piece.level): Item {
  const base = BASE_BY_ID.get(piece.base);
  if (!base) {
    throw new Error(`No base "${piece.base}" for the set piece "${piece.id}"`);
  }
  return {
    ...plainItem(base, itemLevel),
    quality: Quality.Set,
    name: piece.name,
    piece: piece.id,
    bonuses: [...piece.modifiers],
    sockets: 0,
  };
}

/** A set piece a slain monster drops, by chance, of those its level allows. */
export function rollSetPiece(rng: RNG, itemLevel: number, rank: Rank): Item | null {
  if (!rng.chance(SET_CHANCE[rank])) {
    return null;
  }
  const allowed = SETS.flatMap((s) => s.pieces).filter((p) => p.level <= itemLevel);
  return allowed.length > 0 ? makeSetPiece(rng.pick(allowed), itemLevel) : null;
}

/** The card a slain monster drops, and a gem, either of them by chance. */
export function rollCards(rng: RNG, kind: string, rank: Rank): Item[] {
  const out: Item[] = [];
  const card = CARD_OF.get(kind);
  if (card && rng.chance(CARD_CHANCE[rank])) {
    out.push(plainItem(card));
  }
  if (rng.chance(GEM_CHANCE[rank])) {
    out.push(plainItem(rng.pick(GEMS)));
  }
  return out;
}

// Names of item kinds, for what a card fits.
export const TYPE_NAME: Partial<Record<ItemType, string>> = {
  [ItemType.Weapon]: 'weapons',
  [ItemType.Shield]: 'shields',
  [ItemType.Head]: 'helms',
  [ItemType.Body]: 'body armor',
  [ItemType.Cloak]: 'cloaks',
  [ItemType.Boots]: 'boots',
  [ItemType.Accessory]: 'accessories',
};

/** An item's full name: "Sturdy Hood of the Bear", or a rare's own name. */
export function itemName(item: Item): string {
  const name = unrefinedName(item);
  return item.refine > 0 ? `+${item.refine} ${name}` : name;
}

function unrefinedName(item: Item): string {
  if (item.base.type === ItemType.Gold) {
    return `${item.quantity} Gold`;
  }
  if (item.base.type === ItemType.Potion) {
    return item.quantity > 1 ? `${item.base.name} ×${item.quantity}` : item.base.name;
  }
  if (item.quality >= Quality.Rare && item.name) {
    return item.element === undefined
      ? item.name
      : `${item.name} (${ELEMENT_NAMES[item.element] ?? 'Neutral'})`;
  }
  const prefix = item.affixes
    .map((a) => AFFIXES.find((x) => x.id === a.id))
    .find((a) => a?.kind === 'prefix');
  const suffix = item.affixes
    .map((a) => AFFIXES.find((x) => x.id === a.id))
    .find((a) => a?.kind === 'suffix');
  const words = [prefix?.name, item.base.name, suffix?.name];
  if (item.quality === Quality.Inferior) {
    words.unshift('Crude');
  } else if (item.quality === Quality.Superior) {
    words.unshift('Fine');
  }
  return words.filter(Boolean).join(' ');
}

const STAT_NAMES: Partial<Record<string, string>> = {
  maxHp: 'health',
  maxMana: 'mana',
  armor: 'armor',
  resistance: 'resistance',
  accuracy: 'accuracy',
  evasion: 'evasion',
  blockChance: 'block chance',
  atkMin: 'attack',
  crit: 'critical rate',
};

// 'sacredGround' reads as 'Sacred Ground'
function spellName(id: string): string {
  const words = id.replace(/([A-Z])/g, ' $1');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const RACE_NAMES = [
  'Humans',
  'Beasts',
  'Undead',
  'Demons',
  'Insects',
  'Constructs',
  'Plants',
  'Spirits',
  'Dragons',
];

// One bonus as a line of text, such as "+3 VIT" or "+20% damage to Undead".
function describe(m: Modifier): string | null {
  if ('base' in m) {
    return `+${m.add} ${m.base.toUpperCase()}`;
  }
  if ('stat' in m) {
    // Attack bonuses come as a min and max pair. Only the min is shown.
    if (m.stat === 'atkMax') {
      return null;
    }
    const name = STAT_NAMES[m.stat] ?? m.stat;
    return m.percent ? `+${m.percent}% ${name}` : `+${m.add ?? 0} ${name}`;
  }
  if ('amplify' in m) {
    if (m.amplify === Category.Race) {
      return `+${m.percent}% damage to ${RACE_NAMES[m.key] ?? 'them'}`;
    }
    if (m.amplify === Category.AttackRange) {
      const ranged: number = Range.Ranged;
      return `+${m.percent}% ${m.key === ranged ? 'ranged' : 'melee'} damage`;
    }
  }
  if ('defense' in m) {
    return `Defense: ${ELEMENT_NAMES[m.defense] ?? 'Neutral'} ${m.level}`;
  }
  if ('spell' in m) {
    return `${m.rank > 0 ? '+' : ''}${m.rank} to ${spellName(m.spell)}`;
  }
  return null;
}

/** The lines an item's tooltip shows: base values, then affixes. */
export function itemLines(item: Item): string[] {
  const lines: string[] = [];
  const potion = item.base.potion;
  if (potion?.health) {
    lines.push(`Restores ${potion.health * 100}% of health over 3 seconds`);
  }
  if (potion?.mana) {
    lines.push(`Restores ${potion.mana * 100}% of mana over 3 seconds`);
  }
  if (item.rolls.min !== undefined) {
    lines.push(`Damage ${item.rolls.min} to ${item.rolls.max}`);
  }
  if (item.rolls.matk) {
    lines.push(`Magic attack ${item.rolls.matk}`);
  }
  if (item.rolls.armor) {
    lines.push(`Armor ${item.rolls.armor}`);
  }
  if (item.base.block) {
    lines.push(
      `Blocks ${item.base.block.chance}% of blows from the front, for ${item.base.block.amount}%`,
    );
  }
  const requires = requirementText(item);
  if (requires) {
    lines.push(requires);
  }
  const unique = item.unique === undefined ? undefined : UNIQUE_BY_ID.get(item.unique);
  const set = item.piece === undefined ? undefined : PIECE_BY_ID.get(item.piece);
  if (unique) {
    lines.push(...unique.lines(item.uniqueValues ?? []));
  } else if (set) {
    lines.push(...set.piece.lines);
  } else {
    for (const m of item.bonuses) {
      const line = describe(m);
      if (line) {
        lines.push(line);
      }
    }
  }
  if (item.element !== undefined) {
    const word = ELEMENT_NAMES[item.element] ?? 'Neutral';
    lines.push(
      item.base.type === ItemType.Weapon
        ? `Attacks with ${word}`
        : `Defense: ${word} ${item.elementLevel ?? 1}`,
    );
  }
  const socket = item.base.socket;
  if (socket) {
    lines.push(socket.describe);
    lines.push(
      socket.fits === 'any'
        ? 'Fits any socket'
        : `Fits: ${socket.fits.map((t) => TYPE_NAME[t]).join(', ')}`,
    );
  }
  if (item.refine > 0) {
    lines.push(
      item.base.type === ItemType.Weapon
        ? `Refined +${item.refine}: +${item.refine * REFINE_ATTACK} attack`
        : `Refined +${item.refine}: +${item.refine * REFINE_ARMOR} armor`,
    );
  }
  if (item.sockets > 0) {
    const filled = item.cards.map((c) => c.name);
    const empty = Array.from({ length: item.sockets - item.cards.length }, () => 'empty');
    lines.push(`Sockets: ${[...filled, ...empty].join(', ')}`);
    for (const c of item.cards) {
      lines.push(`  ${c.name}: ${c.socket?.describe ?? ''}`);
    }
  }
  if (item.base.jobs) {
    lines.push(`For: ${item.base.jobs.join(', ')}`);
  }

  lines.push(`Weight ${item.base.weight}`);
  if (set) {
    // The set's bonuses, for pieces worn across the party
    lines.push(`${set.set.name}, ${set.set.pieces.length} pieces across the party:`);
    for (const b of set.set.bonuses) {
      lines.push(`  ${b.count}: ${b.line}`);
    }
    lines.push(`“${set.set.lore}”`);
  }
  if (unique) {
    lines.push(`“${unique.lore}”`);
  }
  return lines;
}
