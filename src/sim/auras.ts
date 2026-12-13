import { type ItemAbility, abilitiesOf } from './item';
import { syncItemProcs } from './item-procs';
import type Sim from './sim';
import type { StatusDef } from './status';

/** Seconds between two aura checks. */
export const AURA_INTERVAL = 0.5;
// A held aura lapses on its own after this long, should a check never come.
const AURA_HOLD = 1;
const PREFIX = 'aura:';

type Aura = Extract<ItemAbility, { kind: 'aura' }>;

// One status per aura id, made at first use
const DEFS = new Map<string, { aura: Aura; def: StatusDef }>();
// Seconds since each sim's last check
const CLOCK = new WeakMap<Sim, number>();

/** The status that carries an aura's modifiers. The same id is the same status on every ally. */
export function auraStatus(aura: Aura): StatusDef {
  const known = DEFS.get(aura.id);
  if (known?.aura.modifiers === aura.modifiers) {
    return known.def;
  }
  const def: StatusDef = {
    id: PREFIX + aura.id,
    name: aura.name,
    duration: AURA_HOLD,
    immunity: 0,
    modifiers: () => [...aura.modifiers],
  };
  DEFS.set(aura.id, { aura, def });
  return def;
}

/**
 * Gives each ally within an aura's radius, the wearer included, the aura's
 * status, and takes it from every unit that no longer qualifies.
 */
export function syncAuras(sim: Sim): void {
  const living = sim.living();
  const keep = new Map<(typeof living)[number], Set<string>>();
  for (const wearer of living) {
    for (const ability of abilitiesOf(wearer)) {
      if (ability.kind !== 'aura') {
        continue;
      }
      const def = auraStatus(ability);
      for (const ally of living) {
        if (ally.side === wearer.side && wearer.distanceTo(ally) <= ability.radius) {
          // The same aura counts once per ally: one status, refreshed
          ally.addStatus(def, wearer, AURA_HOLD);
          const held = keep.get(ally) ?? new Set<string>();
          held.add(def.id);
          keep.set(ally, held);
        }
      }
    }
  }
  for (const u of living) {
    for (const id of u.statuses.keys()) {
      if (id.startsWith(PREFIX) && !keep.get(u)?.has(id)) {
        u.removeStatus(id);
      }
    }
  }
}

/** Called every tick: syncs auras and passive listeners every 0.5 s. */
export function syncItemAbilities(sim: Sim, dt: number): void {
  const clock = (CLOCK.get(sim) ?? AURA_INTERVAL) + dt;
  if (clock < AURA_INTERVAL) {
    CLOCK.set(sim, clock);
    return;
  }
  CLOCK.set(sim, 0);
  for (const u of sim.living()) {
    syncItemProcs(u);
  }
  syncAuras(sim);
}
