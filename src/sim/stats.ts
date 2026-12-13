import { type Element, Range } from './types';

export interface BaseStats {
  str: number;
  agi: number;
  vit: number;
  int: number;
  dex: number;
  wil: number;
}

export type BaseStat = keyof BaseStats;

/**
 * Everything a unit's combat reads. All of it comes from `deriveStats`.
 */
export interface Derived {
  maxHp: number;
  maxMana: number;
  // Per second
  manaRegen: number;
  atkMin: number;
  atkMax: number;
  matkMin: number;
  matkMax: number;
  accuracy: number;
  evasion: number;
  // Percent
  crit: number;
  // Hard defenses, from gear and buffs. Percent reduction with diminishing returns.
  armor: number;
  resistance: number;
  // Soft defenses, subtracted after the hard ones.
  softDef: number;
  softMdef: number;
  // Shield block, percent chance and percent of damage stopped.
  blockChance: number;
  blockAmount: number;
  // Hidden stats, all base 0 (items-v2 "Hidden stats"). Not floored.
  // Percent. The swing interval is divided by 1 + attackSpeed / 100. Capped at 100.
  attackSpeed: number;
  // Health per second
  hpRegen: number;
  // Percent on hpRegen
  hpRegenAmp: number;
  // Percent of basic attack damage dealt, healed back
  lifesteal: number;
  // Percent added to the critical multiplier. The highest source only.
  critDamage: number;
  // Percent. Sources multiply, so it never reaches 100. No cap.
  cooldownCut: number;
  // Percent. Sources multiply. Capped at 50.
  manaCostCut: number;
}

export type DerivedStat = keyof Derived;

// Every derived stat, in one list, so bonuses can be applied to each.
const DERIVED_STATS: readonly DerivedStat[] = [
  'maxHp',
  'maxMana',
  'manaRegen',
  'atkMin',
  'atkMax',
  'matkMin',
  'matkMax',
  'accuracy',
  'evasion',
  'crit',
  'armor',
  'resistance',
  'softDef',
  'softMdef',
  'blockChance',
  'blockAmount',
  'attackSpeed',
  'hpRegen',
  'hpRegenAmp',
  'lifesteal',
  'critDamage',
  'cooldownCut',
  'manaCostCut',
];

// Stats that stay fractions
const UNFLOORED: ReadonlySet<DerivedStat> = new Set([
  'manaRegen',
  'crit',
  'attackSpeed',
  'hpRegen',
  'hpRegenAmp',
  'lifesteal',
  'critDamage',
  'cooldownCut',
  'manaCostCut',
]);

// Stats whose sources each roll or multiply apart: 1 - (1 - a)(1 - b), in percent
const INDEPENDENT: ReadonlySet<DerivedStat> = new Set(['crit', 'cooldownCut', 'manaCostCut']);

/** Attack speed stops here, in percent. */
export const ATTACK_SPEED_CAP = 100;
/** Mana cost reduction stops here, in percent. */
export const MANA_COST_CUT_CAP = 50;

/**
 * A bonus category for the Amplify and Reduce steps. Bonuses in the same
 * category add, and different categories multiply, as rAthena's cardfix.
 */
export const enum Category {
  // Against the target's race, or from the attacker's race when reducing
  Race = 0,
  // Against the target's defense element
  TargetElement = 1,
  // The hit's own element
  AttackElement = 2,
  AttackRange = 3,
  // Against or from elites and bosses, keyed by `Rank`
  Rank = 4,
  // Physical or magical, keyed by `DamageKind`. Spell amp is an amplify of magical.
  Kind = 5,
}

// The highest rank a spell may reach, with bonus ranks counted
export const MAX_RANK = 10;

export type Modifier =
  | { base: BaseStat; add: number }
  | { stat: DerivedStat; add?: number; percent?: number }
  | { amplify: Category; key: number; percent: number }
  | { reduce: Category; key: number; percent: number }
  // Worn gear: the wearer counts as this defense element (see defense-element.ts)
  | { defense: Element; level: number }
  // Worn gear: +rank to one of the wearer's spells, by spell id (see rankOf)
  | { spell: string; rank: number }
  // Heals the wearer casts ('dealt') or receives ('taken') are `percent` larger
  | { heal: 'dealt' | 'taken'; percent: number }
  // Each basic attack hit adds `share` x the target's threshold of this status
  | { buildupOnHit: string; share: number }
  // The wearer's buildup of these statuses is `percent` higher; sources add
  | { buildupDealt: readonly string[]; percent: number }
  // Incoming buildup of these statuses is multiplied by `factor`; sources multiply
  | { buildupTaken: readonly string[]; factor: number }
  // These statuses, when the wearer applies them, last `add` seconds longer
  | { statusTime: readonly string[]; add: number };

export interface Job {
  name: string;
  baseHp: number;
  hpPerLevel: number;
  baseMana: number;
  manaPerLevel: number;
  // The range of the basic attack, which decides STR or DEX scaling
  range: Range;
}

export interface Weapon {
  min: number;
  max: number;
  matk: number;
}

export interface StatInput {
  job: Job;
  level: number;
  base: BaseStats;
  weapon: Weapon;
  modifiers: readonly Modifier[];
}

export type Bonuses = Map<string, number>;

export const bonusKey = (category: Category, key: number): string => `${category}:${key}`;

export interface StatResult {
  base: BaseStats;
  derived: Derived;
  amplify: Bonuses;
  reduce: Bonuses;
  // Bonus ranks by spell id
  spellRanks: Map<string, number>;
  // Percent added to heals the unit casts and receives
  healDealt: number;
  healTaken: number;
  // By status id: share of the target's threshold added per basic attack hit
  buildupOnHit: Map<string, number>;
  // By status id: percent more buildup dealt
  buildupDealt: Map<string, number>;
  // By status id: factor on buildup taken
  buildupTaken: Map<string, number>;
  // By status id: seconds added to statuses the unit applies
  statusTime: Map<string, number>;
}

// 1 - (1 - a)(1 - b) ... over percents, as a percent
function combineIndependent(chances: readonly number[]): number {
  let miss = 1;
  for (const c of chances) {
    miss *= 1 - c / 100;
  }
  return (1 - miss) * 100;
}

/**
 * A unit's stats, computed in full from its inputs. Nothing is kept between
 * calls, so the result never drifts. Called again whenever an input changes.
 */
export function deriveStats(input: StatInput): StatResult {
  const { job, level, weapon, modifiers } = input;
  const base = { ...input.base };
  const adds: Partial<Record<DerivedStat, number>> = {};
  const percents: Partial<Record<DerivedStat, number>> = {};
  const amplify: Bonuses = new Map();
  const reduce: Bonuses = new Map();
  const spellRanks = new Map<string, number>();
  const independent: Partial<Record<DerivedStat, number[]>> = {};
  let critDamage = 0;
  let healDealt = 0;
  let healTaken = 0;
  const buildupOnHit = new Map<string, number>();
  const buildupDealt = new Map<string, number>();
  const buildupTaken = new Map<string, number>();
  const statusTime = new Map<string, number>();

  for (const m of modifiers) {
    if ('base' in m) {
      base[m.base] += m.add;
    } else if ('stat' in m) {
      if (INDEPENDENT.has(m.stat)) {
        (independent[m.stat] ??= []).push(m.add ?? 0);
      } else if (m.stat === 'critDamage') {
        critDamage = Math.max(critDamage, m.add ?? 0);
      } else {
        adds[m.stat] = (adds[m.stat] ?? 0) + (m.add ?? 0);
      }
      percents[m.stat] = (percents[m.stat] ?? 0) + (m.percent ?? 0);
    } else if ('amplify' in m) {
      const key = bonusKey(m.amplify, m.key);
      amplify.set(key, (amplify.get(key) ?? 0) + m.percent);
    } else if ('defense' in m) {
      // Handled by syncItemDefense in recalc
      continue;
    } else if ('spell' in m) {
      spellRanks.set(m.spell, (spellRanks.get(m.spell) ?? 0) + m.rank);
    } else if ('heal' in m) {
      if (m.heal === 'dealt') {
        healDealt += m.percent;
      } else {
        healTaken += m.percent;
      }
    } else if ('buildupOnHit' in m) {
      buildupOnHit.set(m.buildupOnHit, (buildupOnHit.get(m.buildupOnHit) ?? 0) + m.share);
    } else if ('buildupDealt' in m) {
      for (const id of m.buildupDealt) {
        buildupDealt.set(id, (buildupDealt.get(id) ?? 0) + m.percent);
      }
    } else if ('buildupTaken' in m) {
      for (const id of m.buildupTaken) {
        buildupTaken.set(id, (buildupTaken.get(id) ?? 1) * m.factor);
      }
    } else if ('statusTime' in m) {
      for (const id of m.statusTime) {
        statusTime.set(id, (statusTime.get(id) ?? 0) + m.add);
      }
    } else {
      const key = bonusKey(m.reduce, m.key);
      reduce.set(key, (reduce.get(key) ?? 0) + m.percent);
    }
  }
  for (const key of INDEPENDENT) {
    adds[key] = combineIndependent(independent[key] ?? []);
  }
  adds.critDamage = critDamage;

  const { str, agi, vit, int, dex, wil } = base;
  const lv = level - 1;
  const statusAtk =
    job.range === Range.Melee ? str * 2 + Math.floor(dex / 5) : dex * 2 + Math.floor(str / 5);
  const statusMatk = Math.floor(int * 1.5 + dex / 5);
  const maxMana = Math.floor((job.baseMana + job.manaPerLevel * lv) * (1 + int / 100));

  const derived: Derived = {
    maxHp: Math.floor((job.baseHp + job.hpPerLevel * lv) * (1 + vit / 100)),
    maxMana,
    manaRegen: (1 + maxMana / 100 + wil / 6) / 8,
    atkMin: statusAtk + weapon.min,
    atkMax: statusAtk + weapon.max,
    matkMin: statusMatk + Math.floor(weapon.matk * 0.7),
    matkMax: statusMatk + weapon.matk,
    accuracy: level + dex,
    evasion: level + agi,
    crit: 1 + dex * 0.3,
    armor: 0,
    resistance: 0,
    softDef: Math.floor(vit / 2 + level / 2),
    softMdef: Math.floor(wil / 2 + int / 4),
    blockChance: 0,
    blockAmount: 0,
    attackSpeed: 0,
    hpRegen: 0,
    hpRegenAmp: 0,
    lifesteal: 0,
    critDamage: 0,
    cooldownCut: 0,
    manaCostCut: 0,
  };

  for (const key of DERIVED_STATS) {
    const value = (derived[key] + (adds[key] ?? 0)) * (1 + (percents[key] ?? 0) / 100);
    derived[key] = UNFLOORED.has(key) ? value : Math.floor(value);
  }
  derived.attackSpeed = Math.min(ATTACK_SPEED_CAP, derived.attackSpeed);
  derived.manaCostCut = Math.min(MANA_COST_CUT_CAP, derived.manaCostCut);

  return {
    base,
    derived,
    amplify,
    reduce,
    spellRanks,
    healDealt,
    healTaken,
    buildupOnHit,
    buildupDealt,
    buildupTaken,
    statusTime,
  };
}
