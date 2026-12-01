import type Sim from '../../../sim/sim';
import { strike } from '../../../sim/sim';
import { DamageFlags, Element, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import { setZone } from '../../../sim/zone';

// First numbers. fit-story tunes them.
export const FIRE_R = 2;
export const FIRE_TIME = 5;
const FIRE_RATIO = 45;
// A unit takes one fire pulse per second, however many zones cover it
const PULSE_GAP = 1;

// When each unit last took a fire pulse, in sim time
const BURNED = new WeakMap<Unit, number>();

/**
 * Sets ground afire: a 2 tile circle that burns for 5 seconds. Each second it
 * hurts whoever of the party stands in it and builds Burn. Its own side is
 * spared. A unit takes at most one pulse a second from all fire zones. `kind` names the zone, so each source reads apart.
 */
export function lightGround(sim: Sim, owner: Unit, kind: string, x: number, z: number): void {
  setZone(sim, {
    kind,
    owner,
    x,
    z,
    r: FIRE_R,
    life: FIRE_TIME,
    element: Element.Fire,
    pulse: (e) => {
      if (e.side !== Side.Party) {
        return;
      }
      // Step 1: skip a unit that took a pulse from another zone this second
      const last = BURNED.get(e);
      if (last !== undefined && sim.time - last < PULSE_GAP - 0.01) {
        return;
      }
      BURNED.set(e, sim.time);
      // Step 2: strike
      strike(owner, e, {
        ratio: FIRE_RATIO,
        element: Element.Fire,
        flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
      });
    },
  });
}
