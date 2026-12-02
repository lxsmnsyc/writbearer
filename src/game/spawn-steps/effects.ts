import { effectsOf, enchantedElement } from '../../content/area-effects/run';
import type Sim from '../../sim/sim';
import { Side } from '../../sim/types';
import type Unit from '../../sim/unit';
import type { SpawnContext } from '../area-spawn';

/**
 * Area spawn step: gives a monster the effects of the area it spawns into,
 * placed or made. Crowded has no spawn behavior: generation reads it. An effect
 * for large monsters only does nothing to a small one.
 */
export default function effects(unit: Unit, ctx: SpawnContext, sim: Sim): void {
  const ids = ctx.stage?.effects;
  if (unit.side !== Side.Monster || !ids || ids.length === 0) {
    return;
  }
  effectsOf(sim).give(unit, ids, enchantedElement(ctx.stage));
}
