import { canRaise } from '../corpse';
import {
  type Buildup,
  type CheckHitEvent,
  SimEvents,
  type UnitDamageEvent,
  type UnitHealEvent,
} from '../events';
import { DamageFlags, DamageKind, type Element, type Range } from '../types';
import type Unit from '../unit';

export interface HitOptions {
  kind?: DamageKind;
  range?: Range;
  element?: Element;
  ratio?: number;
  flat?: number;
  fixed?: number;
  flags?: number;
  buildup?: Buildup[];
}

/**
 * One hit on `target`. Physical hits roll to hit first. Returns the
 * damage event, or null on a miss.
 */
export function hit(unit: Unit, target: Unit, options: HitOptions = {}): UnitDamageEvent | null {
  const kind = options.kind ?? DamageKind.Physical;
  const range = options.range ?? unit.job.range;
  let flags = options.flags ?? 0;

  if (kind === DamageKind.Physical) {
    const check: CheckHitEvent = {
      id: 'CheckHit',
      disabled: false,
      source: unit,
      target,
      range,
      flags,
      critRate: 0,
      hitChance: 0,
      critical: false,
      hit: false,
    };
    unit.sim.emit(SimEvents.CheckHit, check);
    if (!check.hit) {
      unit.sim.emit(SimEvents.UnitMiss, {
        id: 'UnitMiss',
        disabled: false,
        source: unit,
        target,
        flags,
      });
      return null;
    }
    if (check.critical) {
      flags |= DamageFlags.Critical;
    }
  }

  const event: UnitDamageEvent = {
    id: 'UnitDamage',
    disabled: false,
    source: unit,
    target,
    kind,
    range,
    element: options.element ?? unit.attackElement,
    ratio: options.ratio ?? 100,
    flat: options.flat ?? 0,
    fixed: options.fixed,
    flags,
    buildup: options.buildup ?? [],
    value: 0,
  };
  unit.sim.emit(SimEvents.UnitDamage, event);
  return event;
}

export function heal(unit: Unit, target: Unit, value: number, flags = 0): UnitHealEvent {
  const event: UnitHealEvent = {
    id: 'UnitHeal',
    disabled: false,
    source: unit,
    target,
    flags,
    value,
  };
  unit.sim.emit(SimEvents.UnitHeal, event);
  return event;
}

/**
 * Brings a dead unit back from its corpse with a share of its health.
 * A torn body cannot come back. Returns whether it did.
 */
export function revive(unit: Unit, share: number, force = false): boolean {
  if (!force && !canRaise(unit)) {
    return false;
  }
  unit.alive = true;
  unit.torn = false;
  unit.standIn = -1;
  unit.lastBlow = null;
  unit.hp = Math.max(1, Math.floor(unit.derived.maxHp * share));
  unit.target = null;
  unit.sim.emit(SimEvents.UnitRevived, { id: 'UnitRevived', disabled: false, source: unit });
  return true;
}

/**
 * A merc's stand-up: the one revive path, with the checks of a raise left
 * out, and health and mana full.
 */
export function standUp(unit: Unit): boolean {
  if (unit.alive || !unit.sim.units.has(unit)) {
    return false;
  }
  // Step 1: it stands where it can stand, clear of what hurts
  const spot = safeSpot(unit);
  unit.x = spot.x;
  unit.z = spot.z;
  // Step 2: the one revive path, then mana to full
  if (!revive(unit, 1, true)) {
    return false;
  }
  unit.mana = unit.derived.maxMana;
  return true;
}

// A zone or trap of the other side hurts a unit inside it, with a margin
const DANGER_MARGIN = 0.5;
// How far the search for a safe spot goes, in tiles
const SAFE_REACH = 8;

// Whether an enemy zone or trap covers a point
function dangerous(unit: Unit, x: number, z: number): boolean {
  for (const zone of unit.sim.zones) {
    if (
      zone.owner.side !== unit.side &&
      Math.hypot(x - zone.x, z - zone.z) <= zone.r + DANGER_MARGIN
    ) {
      return true;
    }
  }
  for (const trap of unit.sim.traps) {
    if (
      trap.owner.side !== unit.side &&
      !trap.sprung &&
      Math.hypot(x - trap.x, z - trap.z) <= trap.radius + DANGER_MARGIN
    ) {
      return true;
    }
  }
  return false;
}

// The nearest spot to the body that is open ground clear of hazard zones and
// traps, searched in rings. Beside the bearer if none is near, or the body's
// own spot if there is no floor to search.
function safeSpot(unit: Unit): { x: number; z: number } {
  const { nav, bearer } = unit.sim;
  if (!nav) {
    return { x: unit.x, z: unit.z };
  }
  const fine = (x: number, z: number): boolean => nav.roomy(x, z) && !dangerous(unit, x, z);
  if (fine(unit.x, unit.z)) {
    return { x: unit.x, z: unit.z };
  }
  for (let r = 0.5; r <= SAFE_REACH; r += 0.5) {
    const steps = Math.ceil(r * 8);
    for (let s = 0; s < steps; s++) {
      const a = (s / steps) * Math.PI * 2;
      const x = unit.x + Math.cos(a) * r;
      const z = unit.z + Math.sin(a) * r;
      if (fine(x, z)) {
        return { x, z };
      }
    }
  }
  if (bearer && bearer !== unit) {
    return nav.free(bearer.x + 1, bearer.z, SAFE_REACH);
  }
  return { x: unit.x, z: unit.z };
}

export function die(unit: Unit, killer: Unit | null): void {
  unit.sim.emit(SimEvents.UnitDies, { id: 'UnitDies', disabled: false, source: unit, killer });
}
