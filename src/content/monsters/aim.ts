import type Unit from '../../sim/unit';

/** The far end of a line `length` tiles long, from one unit toward another. */
export function lineEnd(from: Unit, to: Unit, length: number): { x2: number; z2: number } {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const d = Math.hypot(dx, dz) || 1;
  return { x2: from.x + (dx / d) * length, z2: from.z + (dz / d) * length };
}

/** Whether nothing solid stands on the straight line between two units. */
export function seesAcross(from: Unit, to: Unit): boolean {
  const nav = from.sim.nav;
  return !nav || nav.clear(from.x, from.z, to.x, to.z);
}

/** The end of a line from one unit toward another, cut at the first wall or blocked tile. */
export function lineEndAtWall(from: Unit, to: Unit, length: number): { x2: number; z2: number } {
  const end = lineEnd(from, to, length);
  const nav = from.sim.nav;
  if (!nav) {
    return end;
  }
  const steps = Math.ceil(length / 0.2);
  let last = { x2: from.x, z2: from.z };
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const x = from.x + (end.x2 - from.x) * t;
    const z = from.z + (end.z2 - from.z) * t;
    if (!nav.walkable(x, z)) {
      break;
    }
    last = { x2: x, z2: z };
  }
  return last;
}

// The Keeper's chop uses its own target instead: it is a melee swing at whoever it fights.
/**
 * Whom a signature move aims at: the bearer while it lives (and, with `range`,
 * stands within that many tiles), else the current target.
 */
export function aimAt(u: Unit, target: Unit | null, range = Infinity): Unit | null {
  const bearer = u.sim.bearer;
  return bearer?.alive && u.distanceTo(bearer) <= range ? bearer : target;
}
