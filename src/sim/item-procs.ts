import type { BaseEvent } from '../core/event-emitter';
import {
  SimEvents,
  type StatusEvent,
  type UnitDamageEvent,
  type UnitHealEvent,
  type UnitSkillWindupEvent,
} from './events';
import { type ItemAbility, type ProcTrigger, abilitiesOf } from './item';
import { DamageFlags, DamagePriority, HealPriority, Range } from './types';
import { EventPriority } from '../core/event-emitter';
import type Unit from './unit';

type Passive = Extract<ItemAbility, { kind: 'passive' }>;

// The statuses that count as control for items
const CONTROL = ['stun', 'rooted', 'freeze', 'chill', 'petrify', 'blind', 'slowed'];

// One entry per passive id per unit: how to take its listener off
const LISTENERS = new WeakMap<Unit, Map<string, () => void>>();
// Passives mid-fire, so an effect that triggers its own trigger does not loop
const FIRING = new WeakMap<Unit, Set<string>>();
// Control triggers keep their internal cooldown per target
const LAST = new WeakMap<Unit, Map<string, Map<Unit, number>>>();

function holds(unit: Unit, id: string): Passive | null {
  for (const ability of abilitiesOf(unit)) {
    if (ability.kind === 'passive' && ability.id === id) {
      return ability;
    }
  }
  return null;
}

// Rolls the chance on the sim's seeded stream, honours the internal
// cooldown, then fires. `target` keys the cooldown for control triggers.
function attempt(unit: Unit, id: string, event: BaseEvent, target?: Unit): void {
  const ability = holds(unit, id);
  const firing = FIRING.get(unit) ?? new Set<string>();
  if (!ability || !unit.alive || firing.has(id)) {
    return;
  }
  const { sim } = unit;
  if (target) {
    const last = LAST.get(unit)?.get(id)?.get(target);
    if (last !== undefined && sim.time - last < ability.cooldown) {
      return;
    }
  } else if ((unit.itemCooldowns.get(id) ?? 0) > 0) {
    return;
  }
  if (ability.chance < 1 && !sim.rng.chance(ability.chance)) {
    return;
  }
  if (target) {
    const byId = LAST.get(unit) ?? new Map<string, Map<Unit, number>>();
    const byTarget = byId.get(id) ?? new Map<Unit, number>();
    byTarget.set(target, sim.time);
    byId.set(id, byTarget);
    LAST.set(unit, byId);
  } else if (ability.cooldown > 0) {
    unit.itemCooldowns.set(id, ability.cooldown);
  }
  FIRING.set(unit, firing);
  firing.add(id);
  try {
    ability.fire(unit, event, sim);
  } finally {
    firing.delete(id);
  }
  sim.emit(SimEvents.UnitItemAbility, {
    id: 'UnitItemAbility',
    disabled: false,
    source: unit,
    ability: id,
    target: target ?? null,
  });
}

const real = (e: UnitDamageEvent): boolean =>
  e.value > 0 && (e.flags & (DamageFlags.Reflected | DamageFlags.DoT)) === 0;

// Listens for one passive and returns how to stop. The listener checks the
// wearer still holds the ability, so a stale one is harmless until synced.
function listen(unit: Unit, a: Passive): () => void {
  const { sim } = unit;
  const id = a.id;
  const trigger: ProcTrigger = a.trigger;
  switch (trigger) {
    case 'attackHit': {
      const fn = (e: UnitDamageEvent): void => {
        if (
          e.source === unit &&
          e.target !== unit &&
          real(e) &&
          e.flags & DamageFlags.BasicAttack &&
          (!a.melee || e.range === Range.Melee)
        ) {
          attempt(unit, id, e);
        }
      };
      sim.on(SimEvents.UnitDamage, DamagePriority.Post, fn);
      return () => {
        sim.off(SimEvents.UnitDamage, DamagePriority.Post, fn);
      };
    }
    case 'attacked': {
      const fn = (e: UnitDamageEvent): void => {
        if (e.target === unit && e.source.side !== unit.side && real(e)) {
          attempt(unit, id, e);
        }
      };
      sim.on(SimEvents.UnitDamage, DamagePriority.Post, fn);
      return () => {
        sim.off(SimEvents.UnitDamage, DamagePriority.Post, fn);
      };
    }
    case 'spellHit': {
      const fn = (e: UnitDamageEvent): void => {
        if (
          e.source === unit &&
          e.target.side !== unit.side &&
          real(e) &&
          e.flags & DamageFlags.Skill
        ) {
          attempt(unit, id, e);
        }
      };
      sim.on(SimEvents.UnitDamage, DamagePriority.Post, fn);
      return () => {
        sim.off(SimEvents.UnitDamage, DamagePriority.Post, fn);
      };
    }
    case 'lowHealth': {
      const fn = (e: UnitDamageEvent): void => {
        if (e.target !== unit || !unit.alive || e.value <= 0) {
          return;
        }
        const line = (a.below ?? 0.3) * unit.derived.maxHp;
        // The hit carried health across the line
        if (unit.hp + e.value >= line && unit.hp < line) {
          attempt(unit, id, e);
        }
      };
      sim.on(SimEvents.UnitDamage, DamagePriority.Post, fn);
      return () => {
        sim.off(SimEvents.UnitDamage, DamagePriority.Post, fn);
      };
    }
    case 'healCast': {
      const fn = (e: UnitHealEvent): void => {
        // A heal the wearer sends out while casting a spell
        if (e.source === unit && e.value > 0 && unit.cast !== null) {
          attempt(unit, id, e);
        }
      };
      sim.on(SimEvents.UnitHeal, HealPriority.Post, fn);
      return () => {
        sim.off(SimEvents.UnitHeal, HealPriority.Post, fn);
      };
    }
    case 'windup': {
      const fn = (e: UnitSkillWindupEvent): void => {
        if (e.source === unit) {
          attempt(unit, id, e);
        }
      };
      sim.on(SimEvents.UnitSkillWindup, EventPriority.Post, fn);
      return () => {
        sim.off(SimEvents.UnitSkillWindup, EventPriority.Post, fn);
      };
    }
    default: {
      const fn = (e: StatusEvent): void => {
        const { status } = e;
        if (
          status.source === unit &&
          status.unit.side !== unit.side &&
          CONTROL.includes(status.def.id)
        ) {
          attempt(unit, id, e, status.unit);
        }
      };
      sim.on(SimEvents.StatusApplied, EventPriority.Post, fn);
      return () => {
        sim.off(SimEvents.StatusApplied, EventPriority.Post, fn);
      };
    }
  }
}

/**
 * Sets up one listener for each passive the unit's working items give, once
 * per ability id however many copies it wears, and takes down the rest.
 * Call after items move in or out of slots; the sim also calls it every 0.5 s.
 */
export function syncItemProcs(unit: Unit): void {
  const active = LISTENERS.get(unit) ?? new Map<string, () => void>();
  LISTENERS.set(unit, active);
  const wanted = new Set<string>();
  for (const ability of abilitiesOf(unit)) {
    if (ability.kind !== 'passive') {
      continue;
    }
    wanted.add(ability.id);
    if (!active.has(ability.id)) {
      active.set(ability.id, listen(unit, ability));
    }
  }
  for (const [id, stop] of active) {
    if (!wanted.has(id)) {
      stop();
      active.delete(id);
    }
  }
}

/** How many passive listeners the unit has up, for tests. */
export function procListeners(unit: Unit): number {
  return LISTENERS.get(unit)?.size ?? 0;
}
