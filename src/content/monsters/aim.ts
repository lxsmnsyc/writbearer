import type Unit from '../../sim/unit';

export { lineEnd, lineEndAtWall, seesAcross } from '../../sim/line';

// The Keeper's chop uses its own target instead: it is a melee swing at whoever it fights.
/**
 * Whom a signature move aims at: the bearer while it lives (and, with `range`,
 * stands within that many tiles), else the current target.
 */
export function aimAt(u: Unit, target: Unit | null, range = Infinity): Unit | null {
  const bearer = u.sim.bearer;
  return bearer?.alive && u.distanceTo(bearer) <= range ? bearer : target;
}
