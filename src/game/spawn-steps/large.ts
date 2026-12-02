import { placeOf } from '../../content/monsters/place';
import type Sim from '../../sim/sim';
import type Unit from '../../sim/unit';
import type { SpawnContext } from '../area-spawn';

// Whether the pack names this unit as its large monster (pair-packs sets `large`)
function isPackLarge(ctx: SpawnContext): boolean {
  return ctx.pack !== undefined && ctx.index !== undefined && ctx.pack.large === ctx.index;
}

// Set while a mini-boss and its escort are made: they are never large
let plain = false;

/** Runs a spawn that must not make a large monster, as a mini-boss's or its escort's. */
export function spawnPlain<T>(fn: () => T): T {
  const before = plain;
  plain = true;
  try {
    return fn();
  } finally {
    plain = before;
  }
}

/**
 * Area spawn step: marks a placed monster large when its pack names it or its
 * def is large. Captains give it its calls, as this module cannot reach the
 * encounters without a cycle. Calls,
 * summons and raised dead made in the fight are never large.
 */
export default function large(unit: Unit, ctx: SpawnContext, _sim: Sim): void {
  if (ctx.source !== 'placed' || plain || ctx.pack?.mini) {
    return;
  }
  if (!isPackLarge(ctx) && placeOf(unit.kind)?.size !== 'large') {
    return;
  }
  unit.large = true;
}
