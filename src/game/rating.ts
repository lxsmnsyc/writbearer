import type Sim from '../sim/sim';

// The difficulty rating of doc 18: one table every system reads. Numbers are
// first guesses that the fit nodes tune. Rating 1 is the base game.

export type Rating = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export const DEFAULT_RATING: Rating = 1;

export interface RatingRules {
  // Health and damage of every enemy, bosses and the Creditor included
  enemyScale: number;
  // Share of max health every trap deals: spikes, vents, arrows, blades, floors, plate rocks
  trapShare: number;
  // Area effects on a Fight area
  fightEffects: number;
  // From rating 3: one more Elite area per phase
  extraElite: boolean;
  // Cards in an offer
  offerCards: number;
  // Area effects an Elite area rolls beyond its usual extra one, from rating 6
  extraEffects: number;
  // From rating 7: the boss, the Creditor included, holds an area effect
  bossEffect: boolean;
  // Share of missing health and mana a Camp's fire restores
  campHeal: number;
  // The lowest the director's scale goes, or null for no floor
  directorFloor: number | null;
  // Lives each merc starts with
  lives: number;
}

const RATINGS_ALL: readonly Rating[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const TRAPS: readonly number[] = [0.25, 0.4, 0.4, 0.6, 0.6, 0.6, 0.6, 1, 1];
const EFFECTS: readonly number[] = [0, 0, 1, 1, 2, 2, 3, 3, 4];
const LIVES: readonly number[] = [4, 3, 3, 2, 2, 1, 1, 1, 0];

/** What a rating changes. The only place its numbers live. */
export function rulesFor(r: Rating): RatingRules {
  return {
    enemyScale: r === 0 ? 0.75 : 1,
    trapShare: TRAPS[r],
    fightEffects: EFFECTS[r],
    extraElite: r >= 3,
    offerCards: r >= 5 ? 2 : 3,
    extraEffects: r >= 6 ? 1 : 0,
    bossEffect: r >= 7,
    campHeal: r >= 7 ? 0.5 : 1,
    directorFloor: r === 8 ? 1 : null,
    lives: LIVES[r],
  };
}

/** A rating from a link or a save, or null when it is not 0 to 8. */
export function parseRating(raw: string | null | undefined): Rating | null {
  for (const r of RATINGS_ALL) {
    if (raw === String(r)) {
      return r;
    }
  }
  return null;
}

/** The rating a save holds: 1 for a save from before ratings, or an unreadable one. */
export function savedRating(saved: { rating?: number }): Rating {
  return parseRating(String(saved.rating ?? DEFAULT_RATING)) ?? DEFAULT_RATING;
}

// The rating each simulation plays at, for code that has only a sim
const RATINGS = new WeakMap<Sim, Rating>();

/** Tells a simulation which rating its run plays at. */
export function setRating(sim: Sim, r: Rating): void {
  RATINGS.set(sim, r);
}

/** The rating a simulation plays at: 1 unless a run set it. */
export function ratingOf(sim: Sim): Rating {
  return RATINGS.get(sim) ?? DEFAULT_RATING;
}
