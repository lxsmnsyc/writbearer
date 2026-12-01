import type Unit from '../../../sim/unit';

/** The far end of a line `length` tiles long, from one unit toward another. */
export function lineEnd(from: Unit, to: Unit, length: number): { x2: number; z2: number } {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const d = Math.hypot(dx, dz) || 1;
  return { x2: from.x + (dx / d) * length, z2: from.z + (dz / d) * length };
}

// The Keeper's chop uses its own target instead: it is a melee swing at whoever it fights.
/** Whom a signature move aims at: the bearer while it lives, else the current target. */
export function aimAt(u: Unit, target: Unit | null): Unit | null {
  const bearer = u.sim.bearer;
  return bearer?.alive ? bearer : target;
}
