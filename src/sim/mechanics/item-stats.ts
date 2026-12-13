import { SimEvents } from '../events';
import type Sim from '../sim';
import * as statuses from '../statuses';
import type { StatusDef } from '../status';
import { DamageFlags, DamagePriority, ValuePriority } from '../types';

// Every status the sim defines, by id, for modifiers that name a status.
let byId: Map<string, StatusDef> | null = null;

function isStatus(value: unknown): value is StatusDef {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'duration' in value
  );
}

function statusById(id: string): StatusDef | undefined {
  if (!byId) {
    byId = new Map();
    // The module also exports maps and helpers; keep only what is a status
    const exported: unknown[] = Object.values(statuses);
    for (const value of exported) {
      if (isStatus(value)) {
        byId.set(value.id, value);
      }
    }
  }
  return byId.get(id);
}

/**
 * The hidden stats that need a listener: lifesteal, and the buildup
 * and status duration modifiers. Everything else reads `Derived` directly.
 */
export default function setupItemStatMechanics(sim: Sim): void {
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    const { source, target } = event;
    if (event.value <= 0 || event.flags & (DamageFlags.Reflected | DamageFlags.DoT)) {
      return;
    }
    if (!(event.flags & DamageFlags.BasicAttack)) {
      return;
    }

    // Lifesteal: a share of a basic attack's damage, healed to the wearer
    const lifesteal = source.derived.lifesteal;
    if (lifesteal > 0 && source.alive) {
      source.heal(source, (event.value * lifesteal) / 100);
    }

    // Buildup a basic attack hit adds, as a share of the target's threshold
    if (target.alive) {
      for (const [id, share] of source.stats.buildupOnHit) {
        const def = statusById(id);
        const limit = def?.threshold?.(target);
        if (def && limit !== undefined) {
          target.buildUp(def, source, limit * share);
        }
      }
    }
  });

  // Buildup the wearer deals adds, before the target's factor multiplies
  sim.on(SimEvents.CheckBuildup, ValuePriority.Additive, (event) => {
    const percent = event.source.stats.buildupDealt.get(event.status.id);
    if (percent) {
      event.value *= 1 + percent / 100;
    }
  });

  // Buildup the wearer takes is multiplied by its factors
  sim.on(SimEvents.CheckBuildup, ValuePriority.Multiplicative, (event) => {
    const factor = event.target.stats.buildupTaken.get(event.status.id);
    if (factor !== undefined) {
      event.value *= factor;
    }
  });

  // Statuses the wearer applies last longer
  sim.on(SimEvents.CheckStatusDuration, ValuePriority.Additive, (event) => {
    const add = event.source.stats.statusTime.get(event.status.id);
    if (add) {
      event.value += add;
    }
  });
}
