import { CARD_OF } from '../content/cards';
import { PIECE_BY_ID, type SetPiece } from '../content/sets';
import { UNIQUE_BY_ID, type UniqueDef } from '../content/uniques';
import { BASE_BY_ID, GOLD, POTIONS } from '../content/items';
import type RNG from '../core/rng';
import { type Item, type ItemBase, ItemType, type Span, requirementText } from '../sim/item';
import type { Modifier } from '../sim/stats';
import { Category } from '../sim/stats';
import { DamageKind, Range, Rank } from '../sim/types';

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

// Chance of a pile of gold, apart from equipment.
export const GOLD_CHANCE = 0.2;

const middle = (span: Span): number => Math.round((span.min + span.max) / 2);

/** A plain copy of a base with middle rolls, such as starter gear. */
export function plainItem(base: ItemBase): Item {
  return {
    uid: nextUid++,
    base,
    rolls: {
      min: base.damage && middle(base.damage.min),
      max: base.damage && middle(base.damage.max),
      armor: base.armor && middle(base.armor),
      matk: base.matk && middle(base.matk),
    },
    bonuses: [],
    sockets: 0,
    cards: [],
    quantity: 1,
  };
}

/** A pile of gold, more deeper in. `bounty` multiplies it. Nothing sets it above 1 now. */
export function rollGold(rng: RNG, level: number, bounty = 1): Item {
  return {
    ...plainItem(GOLD),
    quantity: Math.round(rng.int(4, 12) * level * bounty),
  };
}

// Chance a monster drops a potion, apart from equipment and gold.
export const POTION_CHANCE = 0.15;

/** A stack of potions, the strongest kind the level allows half the time. */
export function rollPotion(rng: RNG, level: number, quantity = 1): Item {
  const kinds = POTIONS.filter((p) => p.level <= level);
  const base = rng.chance(0.6) ? kinds[0] : rng.pick(kinds);
  return potionStack(base, quantity);
}

/** A stack of one kind of potion. */
export function potionStack(base: ItemBase, quantity: number): Item {
  return { ...plainItem(base), quantity };
}

/** What a slain monster drops by its own death: a pile of gold, sometimes. Nothing else. */
export function rollGoldDrop(rng: RNG, purseLevel: number, bounty = 1): Item[] {
  return rng.chance(GOLD_CHANCE) ? [rollGold(rng, purseLevel, bounty)] : [];
}

// Chance a monster drops its card, by rank.
const CARD_CHANCE: Record<Rank, number> = {
  [Rank.Normal]: 0.03,
  [Rank.Elite]: 0.25,
  [Rank.Boss]: 1,
};
/** A monster's card, by its rank's chance. No gems, no gear. */
export function rollCardDrop(rng: RNG, kind: string, rank: Rank): Item[] {
  const card = CARD_OF.get(kind);
  return card && rng.chance(CARD_CHANCE[rank]) ? [plainItem(card)] : [];
}

/** A unique, its values rolled in their ranges. */
export function makeUnique(rng: RNG, def: UniqueDef): Item {
  const base = BASE_BY_ID.get(def.base);
  if (!base) {
    throw new Error(`No base "${def.base}" for the unique "${def.id}"`);
  }
  const values = def.rolls.map((span) => rng.int(span.min, span.max));
  const effect = def.effect?.(values);
  return {
    ...plainItem(base),
    name: def.name,
    unique: def.id,
    uniqueValues: values,
    bonuses: def.modifiers(values),
    sockets: def.sockets,
    effect,
  };
}

/** A squad set's piece, with its fixed bonuses. */
export function makeSetPiece(piece: SetPiece): Item {
  const base = BASE_BY_ID.get(piece.base);
  if (!base) {
    throw new Error(`No base "${piece.base}" for the set piece "${piece.id}"`);
  }
  return {
    ...plainItem(base),
    name: piece.name,
    piece: piece.id,
    bonuses: [...piece.modifiers],
    sockets: 0,
  };
}

/** An item's full name: its base's, or a unique's or set piece's own. */
export function itemName(item: Item): string {
  if (item.base.type === ItemType.Gold) {
    return `${item.quantity} Gold`;
  }
  if (item.base.type === ItemType.Potion) {
    return item.quantity > 1 ? `${item.base.name} ×${item.quantity}` : item.base.name;
  }
  return item.name ?? item.base.name;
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
  matkMin: 'magic attack',
  manaRegen: 'mana per second',
  hpRegen: 'health per second',
  attackSpeed: 'attack speed',
  hpRegenAmp: 'health regeneration',
  lifesteal: 'lifesteal',
  critDamage: 'critical damage',
  cooldownCut: 'shorter cooldowns',
  manaCostCut: 'less mana cost',
};

// Stats whose `add` is already a percent
const PERCENT_STATS = new Set([
  'attackSpeed',
  'hpRegenAmp',
  'lifesteal',
  'critDamage',
  'cooldownCut',
  'manaCostCut',
]);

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
    if (m.stat === 'atkMax' || m.stat === 'matkMax') {
      return null;
    }
    const name = STAT_NAMES[m.stat] ?? m.stat;
    if (m.percent || PERCENT_STATS.has(m.stat)) {
      return `+${m.percent ?? m.add ?? 0}% ${name}`;
    }
    return `+${m.add ?? 0} ${name}`;
  }
  if ('heal' in m) {
    return m.heal === 'dealt' ? `Heals cast +${m.percent}%` : `Heals received +${m.percent}%`;
  }
  if ('reduce' in m && m.reduce === Category.Kind) {
    const magical: number = DamageKind.Magical;
    return `Takes ${m.percent}% less ${m.key === magical ? 'magical' : 'physical'} damage`;
  }
  if ('amplify' in m) {
    if (m.amplify === Category.Race) {
      return `+${m.percent}% damage to ${RACE_NAMES[m.key] ?? 'them'}`;
    }
    if (m.amplify === Category.Kind) {
      const magical: number = DamageKind.Magical;
      return `+${m.percent}% ${m.key === magical ? 'magical' : 'physical'} damage`;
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

/** The lines an item's tooltip shows: base values, then a unique's or set piece's bonuses. */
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
  for (const m of item.base.modifiers ?? []) {
    const line = describe(m);
    if (line) {
      lines.push(line);
    }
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
  const socket = item.base.socket;
  if (socket) {
    lines.push(socket.describe);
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
