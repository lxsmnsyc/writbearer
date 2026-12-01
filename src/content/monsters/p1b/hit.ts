import { SimEvents } from '../../../sim/events';
import type Sim from '../../../sim/sim';
import { DamageFlags, DamagePriority, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';

// The sims that already listen for each kind's bites
const WATCHED = new WeakMap<Sim, Set<string>>();

/**
 * Runs `effect` each time a basic attack of a monster of `kind` lands on the
 * party. It listens once per sim and kind, however many monsters spawn.
 */
export default function onBiteLanded(
  sim: Sim,
  kind: string,
  effect: (bite: Unit, victim: Unit) => void,
): void {
  let kinds = WATCHED.get(sim);
  if (!kinds) {
    kinds = new Set();
    WATCHED.set(sim, kinds);
  }
  if (kinds.has(kind)) {
    return;
  }
  kinds.add(kind);
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    if (
      event.source.kind === kind &&
      event.value > 0 &&
      (event.flags & DamageFlags.BasicAttack) !== 0 &&
      event.target.side === Side.Party &&
      event.target.alive
    ) {
      effect(event.source, event.target);
    }
  });
}
