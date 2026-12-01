import type Unit from './unit';

// The level a monster with written stats resists buildup as, by phase. A
// monster has no level and no stat points, so this stands in for both. The
// middle party levels of the phases are about 7, 17 and 27. The old numbers
// ran at about 1.5 a level, and phase 1 keeps its old 13. These are first guesses.
const MONSTER_RESIST = [13, 26, 40];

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
