import type RNG from '../core/rng';
import {
  buildFor,
  cannotPick,
  covenantsOf,
  isBuilt,
  pickUpgrade,
  tierOf,
  upgradeById,
} from './builds';
import type { Upgrade } from './builds';
import type Unit from './unit';

// The 8 rarities of docs/design/16-builds.md "Rarity tiers". A card is one
// spell, a rarity and the ids of its lines. Past rare a card holds more
// lines of the same spell, not a bigger number. Sizes and weights are first
// guesses for the run sim to tune; the shape is the rule.

export const RARITIES = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythical',
  'ancient',
  'primordial',
] as const;

export type Rarity = (typeof RARITIES)[number];

/** How many lines a rarity holds: a number, or every line of the spell. */
export type LineCount = number | 'all';

export interface RarityScale {
  // Lines on the card
  lines: LineCount;
  // Size of each line, as a multiple of its common size
  scale: number;
}

/** The table of the design doc. No number on one card passes x3. */
export const RARITY_SCALE: Record<Rarity, RarityScale> = {
  common: { lines: 1, scale: 1 },
  uncommon: { lines: 1, scale: 1.5 },
  rare: { lines: 1, scale: 2 },
  epic: { lines: 2, scale: 2 },
  legendary: { lines: 2, scale: 3 },
  mythical: { lines: 3, scale: 3 },
  ancient: { lines: 'all', scale: 1.5 },
  primordial: { lines: 'all', scale: 3 },
};

/**
 * Elite lines with no common twin (found by reading each job's lines, 9 in all).
 * They stay in the pool at half size, which is what a common of them would be.
 */
export const ELITE_ONLY: ReadonlySet<string> = new Set([
  'arReadyArmor',
  'clHolyTrail',
  'wideBang',
  'spareJaws',
  'vgRallyPoint',
  'vgTombBurst',
  'wideRites',
  'lastBreath',
  'stunningBlast',
]);

// How much of a rarity's scale a line takes: an elite-only line is x2 at its common size
const lineScale = (id: string): number => (ELITE_ONLY.has(id) ? 0.5 : 1);

/**
 * A line's text with its numbers rounded for display: whole above 10, one
 * decimal below. Only for counts that are not whole, such as x1.5.
 */
export function roundText(text: string): string {
  return text.replace(/\d+(?:\.\d+)?/g, (raw) => {
    const value = Number(raw);
    return value >= 10 ? String(Math.round(value)) : String(Number(value.toFixed(1)));
  });
}

/** An upgrade's text at a count, rounded when the count is not whole. */
export function describeHeld(upgrade: Upgrade, rank: number, count: number): string {
  const text = upgrade.describe(rank, count);
  return Number.isInteger(count) ? text : roundText(text);
}

/** The largest multiple of a line's common size one card gives. */
export const MAX_SCALE = 3;

/** A card in an offer, as it is saved. A covenant card has no rarity and one id. */
export interface RarityCard {
  rarity?: Rarity;
  spell: string;
  // Upgrade ids, none twice
  lines: string[];
}

// Each rarity rolls this share as often as the one below it, at rating 0.
const BASE_RATIO = 0.5;
// A rating moves the ratio up by this much: only slightly, since higher
// ratings already give more Elite areas.
const RATIO_PER_RATING = 0.012;

/** The weight of each rarity at a rating, in rarity order. Each is less than the one below. */
export function rarityWeights(rating: number): number[] {
  const ratio = BASE_RATIO + RATIO_PER_RATING * rating;
  return RARITIES.map((_, i) => ratio ** i);
}

/** Rolls a rarity by weight, then moves it up `shift` steps. Primordial stays. */
export function rollRarity(rng: RNG, rating: number, shift = 0): Rarity {
  const weights = rarityWeights(rating);
  let roll = rng.random() * weights.reduce((a, b) => a + b, 0);
  let at = 0;
  for (const [i, weight] of weights.entries()) {
    at = i;
    roll -= weight;
    if (roll < 0) {
      break;
    }
  }
  return RARITIES[Math.min(RARITIES.length - 1, at + shift)];
}

/** The rarity one step up. Primordial stays primordial. */
export const shiftRarity = (rarity: Rarity, by = 1): Rarity =>
  RARITIES[Math.min(RARITIES.length - 1, RARITIES.indexOf(rarity) + by)];

/**
 * The lines the unit is offered for a spell: its built common lines that it can
 * pick now. A damage line or a covenant's line waits for its covenant. The
 * elite lines are the old x2 of a common and are not offered, except the ones
 * with no common twin (`ELITE_ONLY`).
 */
export function linesFor(unit: Unit, spell: string): Upgrade[] {
  const out: Upgrade[] = [];
  for (const upgrade of buildFor(unit.kind)?.upgrades ?? []) {
    const open =
      upgrade.spell === spell &&
      (tierOf(upgrade) === 'common' || ELITE_ONLY.has(upgrade.id)) &&
      isBuilt(upgrade) &&
      cannotPick(unit, upgrade) === null;
    if (open) {
      out.push(upgrade);
    }
  }
  return out;
}

/** Fills a card of a rarity for a spell with lines picked at random, none twice. */
export function cardFor(unit: Unit, spell: string, rarity: Rarity, rng: RNG): RarityCard | null {
  const pool = linesFor(unit, spell);
  if (pool.length === 0) {
    return null;
  }
  const want = RARITY_SCALE[rarity].lines;
  const take = want === 'all' ? pool.length : want;
  const lines = rng.shuffle(pool).slice(0, take);
  return { rarity, spell, lines: lines.map((u) => u.id) };
}

/**
 * Up to `n` cards for a unit. Each is for a different spell with a line open
 * (when the unit has fewer such spells than `n`, fewer cards), and rolls its
 * own rarity, moved up by `shift`. When the unit holds a covenant, the first
 * card is for a spell that holds one, each such spell with equal weight. The
 * same seed gives the same cards, and only `rng` is drawn from.
 */
export function offerCards(unit: Unit, rng: RNG, rating: number, shift = 0, n = 3): RarityCard[] {
  const open = unit.spells.map((s) => s.id).filter((id) => linesFor(unit, id).length > 0);
  if (n <= 0 || open.length === 0) {
    return [];
  }
  const pulling = open.filter((id) => covenantsOf(unit, id).length > 0);
  const spells: string[] = [];
  if (pulling.length > 0) {
    spells.push(rng.pick(pulling));
  }
  spells.push(...rng.shuffle(open.filter((id) => !spells.includes(id))));
  const cards: RarityCard[] = [];
  for (const spell of spells.slice(0, n)) {
    const card = cardFor(unit, spell, rollRarity(rng, rating, shift), rng);
    if (card) {
      cards.push(card);
    }
  }
  return pulling.length > 0 ? rng.shuffle(cards) : cards;
}

/** Why a card cannot be taken, or null. It needs every line still pickable. */
export function cannotTakeCard(unit: Unit, card: RarityCard): string | null {
  if (card.lines.length === 0) {
    return 'Empty card.';
  }
  for (const id of card.lines) {
    const upgrade = upgradeById(id);
    if (!upgrade) {
      return 'Unknown upgrade.';
    }
    const why = cannotPick(unit, upgrade);
    if (why) {
      return why;
    }
  }
  return null;
}

/** Gives a unit every line of a card at the card's size. Returns why it failed, or null. */
export function pickCard(unit: Unit, card: RarityCard): string | null {
  const why = cannotTakeCard(unit, card);
  if (why) {
    return why;
  }
  const scale = card.rarity ? RARITY_SCALE[card.rarity].scale : 1;
  for (const id of card.lines) {
    const upgrade = upgradeById(id);
    if (upgrade) {
      pickUpgrade(unit, upgrade, scale * lineScale(id));
    }
  }
  return null;
}
