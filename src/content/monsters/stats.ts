import type { Range } from '../../sim/types';
import type { Template } from '../jobs';

/** What a monster's stats are written as: the numbers the player meets. */
export interface PhaseStats {
  hp: number;
  // Per hit, before armor (doc 18, "Attack per hit")
  attack: [number, number];
  armor: number;
  accuracy: number;
  evasion: number;
  mana?: number;
}

/**
 * A template whose derived stats equal `s`, with no growth per level and no
 * stat points. A monster spawns at level 0, so every stat is exact.
 */
export function fixedStats(
  s: PhaseStats,
  rest: Omit<Template, 'job' | 'base' | 'weapon'> & { name: string; range: Range },
): Template {
  const { name, range, ...template } = rest;
  return {
    ...template,
    job: {
      name,
      baseHp: s.hp,
      hpPerLevel: 0,
      baseMana: s.mana ?? 0,
      manaPerLevel: 0,
      range,
    },
    // Every stat point scales something, so none is spent. The written
    // numbers come in as flat additions instead.
    base: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, wil: 0 },
    weapon: { min: s.attack[0], max: s.attack[1], matk: 0 },
    modifiers: [
      ...(template.modifiers ?? []),
      { stat: 'armor', add: s.armor },
      { stat: 'accuracy', add: s.accuracy },
      { stat: 'evasion', add: s.evasion },
    ],
  };
}

/** An inclusive range of one stat. */
export type Band = readonly [number, number];

export interface StatBand {
  hp: Band;
  attack: Band;
  armor: Band;
  accuracy: Band;
  evasion: Band;
}

/** Doc 18, "Stat bands": a band per size for each phase, indexed by phase 0 to 2. */
export const STAT_BANDS: readonly { small: StatBand; large: StatBand }[] = [
  {
    small: {
      hp: [40, 220],
      attack: [12, 44],
      armor: [0, 30],
      accuracy: [10, 18],
      evasion: [3, 12],
    },
    large: {
      hp: [500, 900],
      attack: [40, 64],
      armor: [30, 60],
      accuracy: [14, 18],
      evasion: [3, 8],
    },
  },
  {
    small: {
      hp: [70, 400],
      attack: [19, 73],
      armor: [10, 50],
      accuracy: [21, 29],
      evasion: [14, 23],
    },
    large: {
      hp: [900, 1650],
      attack: [67, 105],
      armor: [50, 80],
      accuracy: [25, 29],
      evasion: [14, 19],
    },
  },
  {
    small: {
      hp: [110, 600],
      attack: [27, 100],
      armor: [20, 70],
      accuracy: [32, 40],
      evasion: [25, 34],
    },
    large: {
      hp: [1350, 2450],
      attack: [92, 147],
      armor: [70, 100],
      accuracy: [36, 40],
      evasion: [25, 30],
    },
  },
];
