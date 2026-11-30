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
 * stat points that scale health or attack. Health and attack are exact at
 * any level. Accuracy and evasion still add the unit's level, and soft
 * defense still grows with it, until monster-stats makes spawn ignore level
 * for monsters.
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

/** Doc 18, "Stat bands": a band per size for each phase, indexed by phase 0 to 3. */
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
      hp: [60, 330],
      attack: [16, 60],
      armor: [10, 50],
      accuracy: [16, 24],
      evasion: [9, 18],
    },
    large: {
      hp: [750, 1350],
      attack: [55, 86],
      armor: [50, 80],
      accuracy: [20, 24],
      evasion: [9, 14],
    },
  },
  {
    small: {
      hp: [80, 440],
      attack: [20, 75],
      armor: [20, 70],
      accuracy: [22, 30],
      evasion: [15, 24],
    },
    large: {
      hp: [1000, 1800],
      attack: [68, 108],
      armor: [70, 100],
      accuracy: [26, 30],
      evasion: [15, 20],
    },
  },
  {
    small: {
      hp: [100, 550],
      attack: [25, 90],
      armor: [30, 90],
      accuracy: [28, 36],
      evasion: [21, 30],
    },
    large: {
      hp: [1250, 2250],
      attack: [82, 130],
      armor: [90, 120],
      accuracy: [32, 36],
      evasion: [21, 26],
    },
  },
];
