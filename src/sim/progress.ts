import { shiftDiscipline } from './morale';
import type Unit from './unit';

// First numbers for leveling. A run ends near level 25, as the skill-tree
// design expects. Areas swarm, so a plain kill is worth little.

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

/** Gives a merc a share of its own next level. Returns the levels gained. */
export function gainShare(merc: Unit, share: number): number {
  return gainXp(merc, share * xpToNext(merc.level));
}

/** Fills a merc to its next level. Returns the levels gained: 1, or 0 if it was there. */
export function topUp(merc: Unit): number {
  merc.xp = Math.max(merc.xp, xpToNext(merc.level));
  return gainXp(merc, 0);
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
