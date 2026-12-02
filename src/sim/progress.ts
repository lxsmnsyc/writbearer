import { shiftDiscipline } from './morale';
import type Unit from './unit';

// First numbers for leveling. A run starts at level 1 and ends near level 29.
// Areas swarm, so a plain kill is worth little.

/** Stat points gained per level, to raise by hand. */
export const STAT_POINTS = 3;

/** Experience needed to go from `level` to the next. */
export function xpToNext(level: number): number {
  return Math.round(20 * level ** 1.5);
}

/**
 * What a placed monster weighs in its area's experience (doc 18, "Experience
 * per area"). An elite adds to what it is. Weights never read a level or a phase.
 */
export const XP_WEIGHT = { small: 1, large: 5, elite: 5, boss: 30, miniBoss: 10 };

// Each placed monster's weight, set when it spawns
const weights = new WeakMap<Unit, number>();

/** A unit's weight, 0 for a unit with none: a monster made during the fight. */
export function xpWeight(unit: Unit): number {
  return weights.get(unit) ?? 0;
}

/** Sets a placed unit's weight. The xp spawn step calls it. */
export function setXpWeight(unit: Unit, weight: number): void {
  weights.set(unit, weight);
}

/** The total weight of an area's placed monsters. */
export function areaWeight(units: Iterable<Unit>): number {
  let total = 0;
  for (const u of units) {
    total += xpWeight(u);
  }
  return total;
}

/** A kill's share of a level, 0 to 1: the unit's weight over the area's total. */
export function killShare(unit: Unit, total: number): number {
  return total > 0 ? Math.min(1, xpWeight(unit) / total) : 0;
}

/** Levels a clearing area gives each living merc (doc 18, "Experience per area"). A first guess. */
export const LEVELS_PER_AREA = 2;

// The level each merc had when the current area first paid it a kill share
const areaStart = new WeakMap<Unit, number>();

/**
 * Gives a merc a share of the area's levels: `share` x `LEVELS_PER_AREA` levels,
 * applied level by level through `xpToNext`. Returns the levels gained.
 */
export function gainShare(merc: Unit, share: number): number {
  // Step 1: remember where the area found the merc
  if (!areaStart.has(merc)) {
    areaStart.set(merc, merc.level);
  }
  // Step 2: pay the share one bar at a time, so a level never costs more than its bar
  let levels = share * LEVELS_PER_AREA;
  let gained = 0;
  while (levels > 1e-9) {
    const bar = xpToNext(merc.level);
    const left = (bar - merc.xp) / bar;
    if (levels >= left) {
      gained += gainXp(merc, bar - merc.xp);
      levels -= left;
    } else {
      gained += gainXp(merc, levels * bar);
      break;
    }
  }
  return gained;
}

/** Drops a merc's record of the last area, when a new area starts. */
export function forgetArea(merc: Unit): void {
  areaStart.delete(merc);
}

/**
 * Fills a merc to `LEVELS_PER_AREA` levels above where the area found it, with an
 * empty bar. Returns the levels gained, less if kill shares already gave some.
 */
export function topUp(merc: Unit): number {
  const target = (areaStart.get(merc) ?? merc.level) + LEVELS_PER_AREA;
  areaStart.delete(merc);
  let gained = 0;
  while (merc.level < target) {
    gained += gainXp(merc, xpToNext(merc.level) - merc.xp);
  }
  merc.xp = 0;
  return gained;
}

/**
 * Adds experience. Each level gained gives a skill point, or a shard, and
 * stat points.
 * Returns how many levels were gained.
 */
export function gainXp(unit: Unit, xp: number): number {
  unit.xp += xp;
  let gained = 0;
  while (unit.xp >= xpToNext(unit.level)) {
    unit.xp -= xpToNext(unit.level);
    unit.level++;
    // A merc on the build model gets a shard instead of a skill point.
    if (unit.spells.length > 0) {
      unit.shards++;
    } else {
      unit.skillPoints++;
    }
    unit.statPoints += STAT_POINTS;
    // Each level makes a merc a little more disciplined.
    shiftDiscipline(unit, 1);
    gained++;
  }
  if (gained > 0) {
    unit.recalc();
  }
  return gained;
}

// The level each merc had on entering the current area
const enteredAt = new WeakMap<Unit, number>();

/** Records a merc's level as the party enters an area. */
export function markEntry(merc: Unit): void {
  enteredAt.set(merc, merc.level);
}

/** A merc's level on entering the current area, or its level now if none was recorded. */
export function levelAtEntry(merc: Unit): number {
  return enteredAt.get(merc) ?? merc.level;
}
