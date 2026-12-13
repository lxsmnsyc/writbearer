import type { StatusDef } from '../../sim/status';
import { hostiles } from '../../sim/targeting';
import type Unit from '../../sim/unit';

/** Living units on the wearer's side within `radius` tiles of the wearer, the wearer included. */
export function alliesWithin(unit: Unit, radius: number): Unit[] {
  const out: Unit[] = [];
  for (const ally of unit.sim.living(unit.side)) {
    if (unit.distanceTo(ally) <= radius) {
      out.push(ally);
    }
  }
  return out;
}

/** Living foes of `unit` within `radius` tiles of `center`, nearest first, `center` itself left out. */
export function foesAround(unit: Unit, center: Unit, radius: number): Unit[] {
  const out: Unit[] = [];
  for (const foe of hostiles(unit)) {
    if (foe !== center && foe.alive && center.distanceTo(foe) <= radius) {
      out.push(foe);
    }
  }
  out.sort((a, b) => center.distanceTo(a) - center.distanceTo(b));
  return out;
}

/**
 * Fills `share` (0 to 1) of the target's bar for a status. Immunity,
 * resistance and buildup modifiers still apply.
 */
export function fillBar(target: Unit, def: StatusDef, source: Unit, share: number): void {
  const limit = def.threshold?.(target);
  if (limit !== undefined) {
    target.buildUp(def, source, limit * share);
  }
}
