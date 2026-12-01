// What the 20 area effects do to the monsters of an area (doc 18, "Area
// effects"). The `effects` spawn step gives them; one run per simulation
// holds the listeners. The working code of the old affixes is reused where a
// row names one. Numbers are first guesses.
import { EventPriority } from '../../core/event-emitter';
import { SimEvents } from '../../sim/events';
import { linksOf } from '../../sim/link';
import type Sim from '../../sim/sim';
import type { StatusDef } from '../../sim/status';
import { ROOTED } from '../../sim/statuses';
import {
  DamageFlags,
  DamageKind,
  DamagePriority,
  Element,
  Range,
  Side,
  ValuePriority,
} from '../../sim/types';
import type Unit from '../../sim/unit';
import { warn } from '../../sim/warning';
import { type AreaEffectId, EVERY_ENEMY_EFFECTS, LARGE_ONLY_EFFECTS } from '../area-effects';

const ALL: readonly AreaEffectId[] = [...EVERY_ENEMY_EFFECTS, ...LARGE_ONLY_EFFECTS];

// Brutal: more damage, in percent
const BRUTAL = 30;
// Quick: how much faster it moves
const QUICK = 0.35;
// Armored: armor added
const ARMORED = 15;
// Warded: the share of spell damage taken
const WARDED = 0.7;
// Enraged: below this share of health it attacks this much faster
const ENRAGED = { below: 0.5, faster: 0.5 };
// Vampiric: the share of damage dealt it heals
const VAMPIRIC = 0.15;
// Thorns: the share of melee damage taken it throws back
const THORNS = 0.1;
// Mana Burn: the share of damage dealt it drains as mana
const MANA_BURN = 0.25;
// Enchanted: the share of damage added as the area's element
const ENCHANTED = 0.2;
// Multishot: shots more at once
const MULTISHOT = 1;
// Unshaken: the share of a stun, snare, fear or knockback that lasts
const UNSHAKEN = 0.5;
// Mending: seconds unhit before it heals, and the share of health a second
const MENDING = { after: 3, rate: 0.02 };
// Death Burst: radius, seconds shown, share of a victim's health
const DEATH_BURST = { r: 2.5, windup: 1, share: 0.15 };
// Last Call: below this share of health it calls
const LAST_CALL = { below: 0.5, count: 3 };
// Martyr: reach, share healed, damage bonus in percent, seconds it lasts
const MARTYR = { reach: 6, heal: 0.3, damage: 20, lasts: 10 };
// Shielded: the ward's share of health, and seconds unhit before it refills
const SHIELDED = { share: 0.25, refill: 5 };
// Teleport: seconds between blinks, the landing's windup and distance from the
// bearer, and how near it must be to stay put
const TELEPORT = { every: 6, windup: 0.8, land: 1.5, near: 3 };

const ELEMENTS: readonly Element[] = [Element.Fire, Element.Frost, Element.Storm];

/** The element an area's Enchanted effect rolls, fixed by the area's place in the run. */
export function enchantedElement(stage: { index: number; biome: number } | null): Element {
  const at = ((stage?.index ?? 0) + (stage?.biome ?? 0) * 2) % ELEMENTS.length;
  return ELEMENTS[at];
}

interface Held {
  effects: Set<AreaEffectId>;
  element: Element;
  // Enraged: whether its interval is cut now
  enraged: boolean;
  // Seconds since it was last hit, for Mending and the ward
  unhit: number;
  // Shielded: what the ward holds now, and at most
  ward: number;
  wardMost: number;
  // Mending: healing owed but not yet whole
  mended: number;
  // Teleport: seconds since it last blinked
  blinked: number;
  // Last Call: whether it has called
  called: boolean;
}

/** Called by the game when a large monster must call its small ones at once. */
export type LastCallCaller = (sim: Sim, unit: Unit, count: number) => void;

let lastCall: LastCallCaller | null = null;

/** Lets the captains' module give Last Call its calls, as this module cannot reach it without a cycle. */
export function setLastCallCaller(caller: LastCallCaller): void {
  lastCall = caller;
}

// Whether a status is a stun, snare, fear or root, which Unshaken shortens
function isShakable(status: StatusDef): boolean {
  return (
    status.disables === true ||
    status.slow !== undefined ||
    status.flees === true ||
    status.id === ROOTED.id
  );
}

// The effects of a monster that dealt a hit
function strike(
  e: { source: Unit; target: Unit; value: number },
  by: Held,
  redirected: boolean,
): void {
  if (by.effects.has('vampiric') && e.source.alive) {
    e.source.heal(e.source, e.value * VAMPIRIC);
  }
  if (redirected) {
    return;
  }
  if (by.effects.has('manaBurn')) {
    e.target.mana = Math.max(0, e.target.mana - e.value * MANA_BURN);
  }
  if (by.effects.has('enchanted') && e.source.alive && e.target.alive) {
    // The hit's element builds up its status on its own
    e.source.hit(e.target, {
      kind: DamageKind.Magical,
      element: by.element,
      fixed: Math.max(1, Math.round(e.value * ENCHANTED)),
      flags: DamageFlags.Redirected,
    });
  }
}

export default class AreaEffectRun {
  readonly held = new Map<Unit, Held>();
  // Martyr's bonus on a monster, until the time it ends
  private readonly martyred = new Map<Unit, number>();
  // The large monsters Bound shares health among
  private readonly bound: Unit[] = [];

  constructor(private readonly sim: Sim) {
    linksOf(sim);
    sim.on(SimEvents.UnitDamage, DamagePriority.Barrier, (e) => {
      this.absorb(e.target, e);
    });
    sim.on(SimEvents.UnitDamage, DamagePriority.Post, (e) => {
      this.afterHit(e);
    });
    sim.on(SimEvents.UnitDies, EventPriority.Post, (e) => {
      this.fell(e.source);
    });
    sim.on(SimEvents.Tick, EventPriority.Post, (e) => {
      this.update(e.dt);
    });
    sim.on(SimEvents.CheckStatusDuration, ValuePriority.Multiplicative, (e) => {
      if (this.has(e.target, 'unshaken') && isShakable(e.status)) {
        e.value *= UNSHAKEN;
      }
    });
    sim.on(SimEvents.CheckKnockback, ValuePriority.Multiplicative, (e) => {
      if (this.has(e.target, 'unshaken')) {
        e.distance *= UNSHAKEN;
      }
    });
  }

  /** Whether a unit holds an effect. */
  has(u: Unit, id: AreaEffectId): boolean {
    return this.held.get(u)?.effects.has(id) ?? false;
  }

  /** The effects a unit holds. */
  of(u: Unit): AreaEffectId[] {
    return [...(this.held.get(u)?.effects ?? [])];
  }

  /** What a unit's ward holds now, and at most. */
  wardOf(u: Unit): { ward: number; most: number } {
    const h = this.held.get(u);
    return { ward: h?.ward ?? 0, most: h?.wardMost ?? 0 };
  }

  /**
   * Gives a monster an area's effects. An effect for large monsters only is
   * left out for a small one. Unknown ids are left out.
   */
  give(u: Unit, ids: readonly string[], element: Element): void {
    // A unit that already holds its effects keeps them, so a second call adds nothing
    if (this.held.has(u)) {
      return;
    }
    const h: Held = {
      effects: new Set(),
      element,
      enraged: false,
      unhit: 0,
      ward: 0,
      wardMost: 0,
      mended: 0,
      blinked: 0,
      called: false,
    };
    for (const id of ids) {
      const effect = ALL.find((a) => a === id);
      if (!effect || (LARGE_ONLY_EFFECTS.includes(effect) && !u.large)) {
        continue;
      }
      h.effects.add(effect);
    }
    if (h.effects.size === 0) {
      return;
    }
    this.held.set(u, h);
    for (const effect of h.effects) {
      this.apply(u, h, effect);
    }
  }

  // What an effect changes the moment a monster has it
  private apply(u: Unit, h: Held, effect: AreaEffectId): void {
    if (effect === 'brutal') {
      u.setBonus('effect:brutal', [
        { stat: 'atkMin', percent: BRUTAL },
        { stat: 'atkMax', percent: BRUTAL },
      ]);
    } else if (effect === 'quick') {
      u.kit.moveSpeed *= 1 + QUICK;
    } else if (effect === 'armored') {
      u.setBonus('effect:armored', [{ stat: 'armor', add: ARMORED }]);
    } else if (effect === 'venomous') {
      u.attackElement = Element.Venom;
    } else if (effect === 'multishot') {
      if (u.job.range === Range.Ranged) {
        u.volley += MULTISHOT;
      }
    } else if (effect === 'shielded') {
      h.wardMost = u.derived.maxHp * SHIELDED.share;
      h.ward = h.wardMost;
    } else if (effect === 'bound') {
      this.bind(u);
    }
  }

  // Bound: the area's large monsters share their health, so each new one joins the group
  private bind(u: Unit): void {
    const group = this.bound.filter((b) => b.alive);
    group.push(u);
    this.bound.length = 0;
    this.bound.push(...group);
    linksOf(this.sim).link(group, { window: Infinity });
  }

  // Warded and Shielded take from a hit before health does
  private absorb(u: Unit, e: { kind: DamageKind; value: number }): void {
    const h = this.held.get(u);
    if (!h) {
      return;
    }
    if (h.effects.has('warded') && e.kind === DamageKind.Magical) {
      e.value *= WARDED;
    }
    if (h.ward > 0) {
      const taken = Math.min(h.ward, e.value);
      h.ward -= taken;
      e.value -= taken;
      h.unhit = 0;
    }
  }

  // What a landed hit sets off, on the one who struck and the one struck
  private afterHit(e: {
    source: Unit;
    target: Unit;
    value: number;
    range: Range;
    flags: number;
  }): void {
    const struck = this.held.get(e.target);
    if (struck && e.value > 0) {
      struck.unhit = 0;
    }
    if (e.value <= 0) {
      return;
    }
    const redirected = (e.flags & DamageFlags.Redirected) !== 0;
    const by = this.held.get(e.source);
    if (by) {
      strike(e, by, redirected);
    }
    if (!struck) {
      return;
    }
    if (
      struck.effects.has('thorns') &&
      e.range === Range.Melee &&
      !redirected &&
      e.source.alive &&
      e.source !== e.target
    ) {
      e.target.hit(e.source, {
        kind: DamageKind.True,
        fixed: Math.max(1, Math.round(e.value * THORNS)),
        flags: DamageFlags.Redirected,
      });
    }
    const hp = e.target.hp / e.target.derived.maxHp;
    if (
      struck.effects.has('lastCall') &&
      !struck.called &&
      e.target.alive &&
      hp < LAST_CALL.below
    ) {
      if (!lastCall) {
        throw new Error('Last Call has no caller: import src/game/captains');
      }
      lastCall(this.sim, e.target, LAST_CALL.count);
      struck.called = true;
    }
  }

  // Death Burst and Martyr work as a large monster dies
  private fell(dead: Unit): void {
    const h = this.held.get(dead);
    if (!h) {
      return;
    }
    if (h.effects.has('deathBurst')) {
      this.burst(dead);
    }
    if (h.effects.has('martyr')) {
      for (const m of this.sim.living(Side.Monster)) {
        if (m === dead || m.large || m.distanceTo(dead) > MARTYR.reach) {
          continue;
        }
        dead.heal(m, m.derived.maxHp * MARTYR.heal);
        m.setBonus('effect:martyr', [
          { stat: 'atkMin', percent: MARTYR.damage },
          { stat: 'atkMax', percent: MARTYR.damage },
        ]);
        this.martyred.set(m, this.sim.time + MARTYR.lasts);
      }
    }
    this.held.delete(dead);
  }

  // A large monster bursts as it dies, shown first
  private burst(dead: Unit): void {
    warn(this.sim, {
      x: dead.x,
      z: dead.z,
      shape: { kind: 'circle', r: DEATH_BURST.r },
      windup: DEATH_BURST.windup,
      spare: Side.Monster,
      source: null,
      strike: (u) => {
        u.hit(u, {
          kind: DamageKind.True,
          fixed: Math.max(1, Math.round(u.derived.maxHp * DEATH_BURST.share)),
          flags: DamageFlags.Redirected,
        });
      },
    });
  }

  // A Teleport monster shows where it will land beside the bearer, then blinks there
  private blink(u: Unit): void {
    const bearer = this.sim.bearer;
    if (!bearer?.alive) {
      return;
    }
    const a = Math.atan2(u.z - bearer.z, u.x - bearer.x);
    const want = {
      x: bearer.x + Math.cos(a) * TELEPORT.land,
      z: bearer.z + Math.sin(a) * TELEPORT.land,
    };
    const at = this.sim.nav?.free(want.x, want.z, 2) ?? want;
    warn(this.sim, {
      x: at.x,
      z: at.z,
      shape: { kind: 'circle', r: 0.8 },
      windup: TELEPORT.windup,
      spare: Side.Party,
      strike: () => undefined,
      source: u,
      done: () => {
        if (u.alive) {
          u.x = at.x;
          u.z = at.z;
        }
      },
    });
  }

  // Effects that work over time: Enraged, Mending, Shielded's refill, Teleport, Martyr's end
  private update(dt: number): void {
    for (const [u, h] of this.held) {
      if (!u.alive) {
        // Left the fight without dying, as a bribed unit does: no event says so
        this.held.delete(u);
        continue;
      }
      h.unhit += dt;
      if (h.effects.has('enraged')) {
        const hurt = u.hp < u.derived.maxHp * ENRAGED.below;
        // Scale the interval only as it crosses the line, so other changes to it stand
        if (hurt !== h.enraged) {
          h.enraged = hurt;
          u.kit.interval = hurt
            ? u.kit.interval / (1 + ENRAGED.faster)
            : u.kit.interval * (1 + ENRAGED.faster);
        }
      }
      if (h.effects.has('mending') && h.unhit >= MENDING.after && u.hp < u.derived.maxHp) {
        // Heals are whole points, so a second's share is kept until it adds to one
        h.mended += u.derived.maxHp * MENDING.rate * dt;
        const whole = Math.floor(h.mended);
        if (whole > 0) {
          h.mended -= whole;
          u.heal(u, whole);
        }
      }
      if (h.wardMost > 0 && h.unhit >= SHIELDED.refill) {
        h.ward = h.wardMost;
      }
      if (h.effects.has('teleport') && u.aware && u.alarm === null) {
        h.blinked += dt;
        const bearer = this.sim.bearer;
        if (h.blinked >= TELEPORT.every && bearer && u.distanceTo(bearer) > TELEPORT.near) {
          h.blinked = 0;
          this.blink(u);
        }
      }
    }
    for (const [m, until] of this.martyred) {
      if (!m.alive || this.sim.time >= until) {
        m.setBonus('effect:martyr', null);
        this.martyred.delete(m);
      }
    }
  }
}

// One run for each simulation
const RUNS = new WeakMap<Sim, AreaEffectRun>();

/** The area effects at work in a simulation. */
export function effectsOf(sim: Sim): AreaEffectRun {
  let run = RUNS.get(sim);
  if (!run) {
    run = new AreaEffectRun(sim);
    RUNS.set(sim, run);
  }
  return run;
}
