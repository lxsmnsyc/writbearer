import type Unit from './unit';

// The level a monster with written stats resists buildup as, by phase. A
// monster has no level and no stat points, so this stands in for both: each
// gives about the mean buildup threshold monsters of the phase had at its
// middle column when they still had levels (126, 144, 160 and 178).
const MONSTER_RESIST = [13, 22, 30, 39];

/**
 * The level that raises a unit's buildup thresholds by 2 a level: its own
 * level, or for a monster with written stats a number from its phase.
 */
export default function resistLevel(u: Unit): number {
  if (u.phase === null) {
    return u.level;
  }
  return MONSTER_RESIST[Math.min(Math.max(u.phase, 0), MONSTER_RESIST.length - 1)];
}
