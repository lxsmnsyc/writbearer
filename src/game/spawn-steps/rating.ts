import { scaleWritten } from '../../content/monsters/place';
import type Sim from '../../sim/sim';
import type Unit from '../../sim/unit';
import type { SpawnContext } from '../area-spawn';
import { ratingOf, rulesFor } from '../rating';

/**
 * Multiplies a unit's health and damage by the rating's enemy scale. A monster
 * with written stats multiplies those; a boss and the Creditor, which have
 * none, take a percent bonus. Nothing happens from rating 1 up.
 */
export function applyRating(unit: Unit, sim: Sim): void {
  const scale = rulesFor(ratingOf(sim)).enemyScale;
  if (scale === 1) {
    return;
  }
  // Step 1: a monster with written stats multiplies them
  if (unit.phase !== null) {
    scaleWritten(unit, {
      hp: scale,
      atkMin: scale,
      atkMax: scale,
      armor: 1,
      accuracy: 1,
      evasion: 1,
    });
    return;
  }
  // Step 2: a boss or the Creditor takes a percent bonus on the same stats
  const percent = (scale - 1) * 100;
  unit.setBonus('rating', [
    { stat: 'maxHp', percent },
    { stat: 'atkMin', percent },
    { stat: 'atkMax', percent },
  ]);
  unit.hp = unit.derived.maxHp;
}

/** Area spawn step: rating 0's cut to every enemy (doc 18, "The rating"). */
export default function rating(unit: Unit, _ctx: SpawnContext, sim: Sim): void {
  applyRating(unit, sim);
}
