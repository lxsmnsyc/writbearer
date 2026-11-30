import { evenly, scaleWritten } from '../../content/monsters/place';
import { PHASES, phaseOf } from '../../gen/layers';
import type { Stage } from '../../gen/stage';
import type Sim from '../../sim/sim';
import type Unit from '../../sim/unit';
import type { SpawnContext } from '../area-spawn';

// Doc 18 "Endless": L(p) = 4 + 6p, the typical merc level at the end of
// phase p, counted from 1; a merc's health and evasion grow as L + 9
const endlessLevel = (p: number): number => 4 + 6 * p;
const ENDLESS_BASE = 9;

/**
 * What a monster written for phase `own` is multiplied by in the area's
 * phase, both from 0: (L(n) + 9) / (L(own) + 9), as bosses take it. 1 in the
 * story's four phases. For a monster of the phase an endless phase repeats,
 * this is `endlessScale`.
 */
export function endlessScaleFor(areaPhase: number, own: number): number {
  if (areaPhase < PHASES.length) {
    return 1;
  }
  return (endlessLevel(areaPhase + 1) + ENDLESS_BASE) / (endlessLevel(own + 1) + ENDLESS_BASE);
}

/**
 * Multiplies a monster with written stats by its endless scale in `stage`.
 * Its health, attack, armor, accuracy and evasion are multiplied; an elite's
 * or mini-boss's percents multiply on top. Bosses take theirs from
 * `scaleBoss`. Nothing happens in a story run.
 */
export function applyEndless(unit: Unit, stage: Stage | null): void {
  if (!stage || unit.phase === null) {
    return;
  }
  const scale = endlessScaleFor(phaseOf(stage.index), unit.phase);
  if (scale !== 1) {
    scaleWritten(unit, evenly(scale));
  }
}

/** Area spawn step: the endless multiplier (doc 18, "Endless"). */
export default function endless(unit: Unit, ctx: SpawnContext, _sim: Sim): void {
  applyEndless(unit, ctx.stage);
}
