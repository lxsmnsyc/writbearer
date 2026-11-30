import { EventPriority } from '../../../core/event-emitter';
import type { Upgrade } from '../../../sim/builds';
import { castLinked, countOf } from '../../../sim/links';
import { turn } from '../../../sim/control';
import { SimEvents } from '../../../sim/events';
import { EquipSlot, type WeaponKind } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import { strike } from '../../../sim/sim';
import { type Passive, type Skill, areaVictims } from '../../../sim/skill';
import type { StatusDef } from '../../../sim/status';
import { BLIND, ROOTED, STUN, TAUNTED } from '../../../sim/statuses';
import { allowed, hostiles } from '../../../sim/targeting';
import { DamageFlags, DamagePriority, Race, Rank, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import { TURNED_ID } from '../../../sim/ai/turned';
import listen from '../../passives';
import { inReach, rankOf } from '../../skills';
import {
  CLEAVE,
  CLEAVE_HALF_ANGLE,
  CLEAVE_TARGETS,
  HAMSTRING,
  POCKET_SAND,
  RUSH,
  RUSH_RANGE,
  SAND_HALF_ANGLE,
  SAND_RANGE,
  cleaveRatio,
  hamstringRatio,
  hamstrungAt,
  sandBlind,
} from './spells';

// The Sellsword's 12 legendaries and its common and elite lines, from
// docs/design/16-builds.md. Numbers are first guesses. A line has no effect of
// its own: it grows one number of its spell, or of one of its legendaries.

// The weapon-use and phase counts the run still adds (src/game/game/listeners.ts)
const HABIT = 'habit.';

/** The kind of weapon a unit holds, if any. */
export function heldKind(u: Unit): WeaponKind | undefined {
  return u.equipment.get(EquipSlot.Weapon)?.base.weapon;
}

/** Counts the seconds each living Sellsword fights with the weapon it holds. */
export function countWeaponUse(sim: Sim, dt: number): void {
  for (const u of sim.living(Side.Party)) {
    const kind = u.kind === 'sellsword' && u.target?.alive ? heldKind(u) : undefined;
    if (kind) {
      const key = HABIT + kind;
      u.tally.set(key, (u.tally.get(key) ?? 0) + dt);
    }
  }
}

const PHASES = 'phases';

/** The phases a unit has survived this run. */
export const phasesSurvived = (u: Unit): number => u.tally.get(PHASES) ?? 0;

/** Each living Sellsword survived a phase. The run calls it as a new phase begins. */
export function survivePhase(sim: Sim): void {
  for (const u of sim.living(Side.Party)) {
    if (u.kind === 'sellsword') {
      u.tally.set(PHASES, phasesSurvived(u) + 1);
    }
  }
}

// ---------- Numbers ----------

// Rush's own damage ratio, in percent
const RUSH_RATIO = 100;
// How far from the bearer an enemy counts as a threat to it (as Rush reads it)
const THREAT_RANGE = 4;
// Bloodrush: how far it hunts, the most Rushes in a row, tiles from where it lands
export const BLOODRUSH_RANGE = 8;
const BLOODRUSH_MAX = 8;
// Turncoat: gold it costs, and the seconds a turned Human fights (the area)
export const TURNCOAT_GOLD = 40;
const TURNCOAT_TIME = 100000;
// Grit: bleed a second as a share of the Sellsword's blow, 15 + 2r percent
export const gritBleed = (rank: number): number => 15 + rank * 2;
// Hobble: tiles around the target, and the root a second slow gives
export const HOBBLE_RANGE = 3;
export const HOBBLE_ROOT = 1.5;
// Tendon Cut: the slow lasts the area, in seconds
const TENDON_TIME = 100000;
// Golden Edge: damage share per 100 gold held, as a fraction
export const GOLDEN_STEP = 0.01;
export const GOLD_PER_STEP = 100;
// Lines: shares of the rank-1 value a common adds (10%), an elite adds twice
const COOLDOWN_CUT = 0.9;
// Slow may not pass this share
const SLOW_MAX = 95;
const DEG = Math.PI / 180;

// ---------- Helpers ----------

// Whether `e` lies inside the cone of `half` radians from `u` toward `toward`
function inCone(u: Unit, toward: { x: number; z: number }, e: Unit, half: number): boolean {
  const a = Math.atan2(toward.z - u.z, toward.x - u.x);
  const b = Math.atan2(e.z - u.z, e.x - u.x);
  const d = Math.atan2(Math.sin(a - b), Math.cos(a - b));
  return Math.abs(d) <= half;
}

// The enemy nearest the bearer that is going for it, within `range` of `u`
function threatWithin(u: Unit, range: number): Unit | null {
  const bearer = u.sim.bearer;
  if (!bearer?.alive) {
    return null;
  }
  let best: Unit | null = null;
  for (const e of allowed(u, u.sim.living(Side.Monster))) {
    if (e.target === bearer && e.distanceTo(bearer) <= THREAT_RANGE) {
      if (u.distanceTo(e) <= range && (!best || e.distanceTo(bearer) < best.distanceTo(bearer))) {
        best = e;
      }
    }
  }
  return best;
}

// The damage factors in force for each Sellsword, innermost last. Only the
// innermost applies, so a spell cast inside another gets its own factor.
const FACTORS = new Map<Unit, object[]>();

// Multiplies the Sellsword's spell damage by `factor` while `run` goes
function scaled(u: Unit, factor: number, run: () => void): void {
  const { sim } = u;
  const token = {};
  const stack = FACTORS.get(u) ?? [];
  FACTORS.set(u, stack);
  stack.push(token);
  const amp = (event: { source: Unit; value: number; flags: number }): void => {
    if (
      event.source === u &&
      (event.flags & DamageFlags.Skill) !== 0 &&
      stack[stack.length - 1] === token
    ) {
      event.value *= factor;
    }
  };
  sim.on(SimEvents.UnitDamage, DamagePriority.Amplify, amp);
  try {
    run();
  } finally {
    sim.off(SimEvents.UnitDamage, DamagePriority.Amplify, amp);
    stack.pop();
  }
}

// Casts a linked spell with no factor of its own: only its own lines apply
function linked(u: Unit, spell: string, target: Unit | null): boolean {
  let fired = false;
  scaled(u, 1, () => {
    fired = castLinked(u, spell, target);
  });
  return fired;
}

// The release functions a line family wrapped, so each family wraps a spell once
const CHAIN = new WeakMap<object, { family: string; inner: object }>();

// Whether a release function holds a wrapper of `family` below it
function holds(release: object | undefined, kind: string): boolean {
  let f = release;
  while (f) {
    const link = CHAIN.get(f);
    if (!link) {
      return false;
    }
    if (link.family === kind) {
      return true;
    }
    f = link.inner;
  }
  return false;
}

/**
 * The one wrapper of a family of lines. Every line of the family carries it,
 * the first folded applies it, and the others pass through. `work` reads the
 * total of all the lines with `countOf` and calls `inner`.
 */
function family(
  name: string,
  spell: Skill,
  work: (u: Unit, target: Unit | null, sim: Sim, inner: () => void) => void,
  more: Partial<Skill> = {},
): Partial<Skill> {
  const inner = spell.release;
  if (holds(inner, name)) {
    return {};
  }
  const release: Skill['release'] = (u, target, sim) => {
    work(u, target, sim, () => {
      inner(u, target, sim);
    });
  };
  CHAIN.set(release, { family: name, inner });
  return { ...more, release };
}

// Points of damage a spell's lines add, by line id
function damagePoints(u: Unit, points: Record<string, number>): number {
  let total = 0;
  for (const [id, step] of Object.entries(points)) {
    total += step * countOf(u, id);
  }
  return total;
}

/** A line's patch: the spell's cooldown, less a share for each copy. */
const quicker = (spell: Skill, count: number): Partial<Skill> => ({
  cooldown: spell.cooldown * COOLDOWN_CUT ** count,
});

/** A line's patch: the spell's mana cost, less a share for each copy. */
const cheaper = (spell: Skill, count: number): Partial<Skill> => ({
  cost: spell.cost * COOLDOWN_CUT ** count,
});

/**
 * The patch of a spell's damage lines: the points of all of them added to the
 * spell's ratio at its rank, applied once.
 */
function harder(
  spellId: string,
  ratioAt: (rank: number) => number,
  points: Record<string, number>,
): (spell: Skill) => Partial<Skill> {
  return (spell) =>
    family(`damage.${spellId}`, spell, (u, _target, _sim, inner) => {
      const ratio = ratioAt(rankOf(u, spellId));
      scaled(u, (ratio + damagePoints(u, points)) / ratio, inner);
    });
}

const RUSH_DAMAGE = { hardCharge: 10, harderCharge: 20 };
const HAMSTRING_DAMAGE = { deepCut: 12, deeperCut: 24 };
const CLEAVE_DAMAGE = { broadSwing: 11, broaderSwing: 22 };

// ---------- Rush ----------

const STUN_LINES = { shoulder: 4, fullShoulder: 9 };

/** Rush's extra stun buildup from Shoulder and Full Shoulder, after the blow. */
const shoulder = (spell: Skill): Partial<Skill> =>
  family('stun', spell, (u, target, _sim, inner) => {
    inner();
    if (target?.alive) {
      target.buildUp(STUN, u, damagePoints(u, STUN_LINES));
    }
  });

// Tiles Rush reaches past its base, from Long Charge and Longer Charge
const rushExtra = (u: Unit): number =>
  0.6 * countOf(u, 'longCharge') + 1.2 * countOf(u, 'longerCharge');

/** Rush that reaches as far as both range lines together. */
const longer = (spell: Skill): Partial<Skill> =>
  family(
    'range',
    spell,
    (u, target, _sim, inner) => {
      const extra = rushExtra(u);
      const d = target ? u.distanceTo(target) : 0;
      if (target?.alive && d > RUSH_RANGE + 0.5 && d <= RUSH_RANGE + extra + 0.5) {
        // Closes the gap the base Rush cannot, along the line to the target
        const k = (d - RUSH_RANGE) / d;
        const x = u.x + (target.x - u.x) * k;
        const z = u.z + (target.z - u.z) * k;
        if (!u.sim.nav || u.sim.nav.walkable(x, z)) {
          u.x = x;
          u.z = z;
        }
      }
      inner();
    },
    {
      aim: (u, sim) => spell.aim?.(u, sim) ?? threatWithin(u, RUSH_RANGE + rushExtra(u)),
    },
  );

/** Bloodrush: after landing, Rushes the next enemy attacking any ally, until none is left in 8 tiles. */
const bloodrush: (spell: Skill) => Partial<Skill> = (spell) => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    const range = BLOODRUSH_RANGE + 0.8 * countOf(u, 'bloodhound');
    const done = new Set<Unit>();
    if (target) {
      done.add(target);
    }
    for (let n = 0; n < BLOODRUSH_MAX; n++) {
      let next: Unit | null = null;
      for (const e of allowed(u, sim.living(Side.Monster))) {
        const victim = e.target;
        if (done.has(e) || !victim || victim.side !== Side.Party || u.distanceTo(e) > range) {
          continue;
        }
        if (!next || u.distanceTo(e) < u.distanceTo(next)) {
          next = e;
        }
      }
      if (!next) {
        return;
      }
      done.add(next);
      // Closes in to where one Rush can land
      const d = u.distanceTo(next);
      if (d > RUSH_RANGE) {
        const k = (d - RUSH_RANGE + 0.5) / d;
        const x = u.x + (next.x - u.x) * k;
        const z = u.z + (next.z - u.z) * k;
        if (sim.nav && !sim.nav.walkable(x, z)) {
          continue;
        }
        u.x = x;
        u.z = z;
      }
      spell.release(u, next, sim);
    }
  },
});

/** Collar: the target is dragged back to where the Sellsword started. */
const collar: (spell: Skill) => Partial<Skill> = (spell) => ({
  release(u, target, sim) {
    const x = u.x;
    const z = u.z;
    spell.release(u, target, sim);
    if (target?.alive && (!sim.nav || sim.nav.walkable(x, z))) {
      target.x = x;
      target.z = z;
    }
  },
});

// ---------- Pocket Sand ----------

const GRIT_LINES = { fineGrit: 5, finerGrit: 9 };

// Tiles Pocket Sand's cone reaches, from Long Throw and Longer Throw
const sandReach = (u: Unit): number =>
  SAND_RANGE + 0.3 * countOf(u, 'longSand') + 0.6 * countOf(u, 'longerThrow');

// The enemies a throw at `target` reaches within `range`
function sandVictims(u: Unit, target: Unit, range: number): Unit[] {
  const out: Unit[] = [];
  for (const v of areaVictims(u, POCKET_SAND, u, range)) {
    if (v.target === target || inCone(u, target, v.target, SAND_HALF_ANGLE)) {
      out.push(v.target);
    }
  }
  return out;
}

/** Dust Up (link): the landing throws Pocket Sand to the four sides, free. */
const dustUp: (spell: Skill) => Partial<Skill> = (spell) => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    // Each quarter turn gets one throw, at the enemy nearest its middle
    const reach = sandReach(u);
    const heading = target ? Math.atan2(target.z - u.z, target.x - u.x) : 0;
    const best = new Map<number, { e: Unit; off: number }>();
    for (const e of hostiles(u)) {
      if (!e.alive || u.distanceTo(e) > reach) {
        continue;
      }
      const quarters = (Math.atan2(e.z - u.z, e.x - u.x) - heading + Math.PI / 4) / (Math.PI / 2);
      const quarter = Math.floor(((quarters % 4) + 4) % 4);
      const off = Math.abs(quarters - Math.round(quarters));
      const held = best.get(quarter);
      if (!held || off < held.off) {
        best.set(quarter, { e, off });
      }
    }
    for (const { e } of best.values()) {
      linked(u, POCKET_SAND.id, e);
    }
  },
});

/** Pocket Sand with the blind buildup and the reach of all four lines together. */
const grittier = (spell: Skill): Partial<Skill> =>
  family('cone', spell, (u, target, _sim, inner) => {
    const reached = target?.alive ? sandVictims(u, target, sandReach(u)) : [];
    inner();
    const amount = damagePoints(u, GRIT_LINES);
    for (const v of reached) {
      if (!v.alive) {
        continue;
      }
      if (u.distanceTo(v) > SAND_RANGE) {
        // Past the base cone: it gets the base buildup too
        v.aware = true;
        v.buildUp(BLIND, u, sandBlind(rankOf(u, POCKET_SAND.id)) + amount);
      } else if (amount > 0) {
        v.buildUp(BLIND, u, amount);
      }
    }
  });

// Whether Turncoat may take this enemy: a Human `turn` accepts
const turnable = (e: Unit): boolean =>
  e.alive &&
  e.race === Race.Human &&
  e.side === Side.Monster &&
  e.rank === Rank.Normal &&
  !e.named &&
  !e.still &&
  !e.statuses.has(TURNED_ID);

/** Turncoat: pays gold, and the Human it hit with the most health fights for the party this area. */
const turncoat: (spell: Skill) => Partial<Skill> = (spell) => ({
  release(u, target, sim) {
    const reached = target?.alive ? sandVictims(u, target, sandReach(u)) : [];
    spell.release(u, target, sim);
    const price = Math.max(0, Math.round(TURNCOAT_GOLD * 0.9 ** countOf(u, 'cheapCoin')));
    if (!sim.purse || sim.purse.gold < price) {
      return;
    }
    let best: Unit | null = null;
    for (const v of reached) {
      if (turnable(v) && (!best || v.hp > best.hp)) {
        best = v;
      }
    }
    if (best && turn(sim, best, TURNCOAT_TIME, u)) {
      sim.purse.gold -= price;
    }
  },
});

// The seconds each Sellsword with Grit has run toward its next bleed
const GRIT_CLOCK = new WeakMap<Unit, number>();

/** Grit (link, damage): blinded enemies get Hamstring's slow and bleed. */
const grit: (spell: Skill) => Partial<Skill> = (spell) => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    // Hamstring itself, free, on the one it was thrown at
    if (target?.alive && target.statuses.has(BLIND.id)) {
      linked(u, HAMSTRING.id, target);
    }
  },
});

const GRIT_EFFECT: Passive = {
  id: 'grit',
  setup: (unit) =>
    listen(unit.sim, SimEvents.Tick, EventPriority.Post, (event) => {
      if (!unit.alive) {
        return;
      }
      const clock = (GRIT_CLOCK.get(unit) ?? 0) + event.dt;
      const bleed = clock >= 1;
      GRIT_CLOCK.set(unit, bleed ? clock - 1 : clock);
      // Hamstring's slow with the Drag lines, under its own id so Hamstring still casts
      const slow = gritSlow(unit);
      const pct =
        gritBleed(rankOf(unit, POCKET_SAND.id)) +
        2 * countOf(unit, 'coarseGrit') +
        4 * countOf(unit, 'sharpGrit');
      for (const e of hostiles(unit)) {
        if (e.statuses.has(BLIND.id)) {
          // Held for a moment at a time, so it ends as the sand does
          e.addStatus(slow, unit, 0.5);
          if (bleed) {
            unit.hit(e, { ratio: pct, flags: DamageFlags.DoT });
          }
        }
      }
    }),
};

// A nearby unit, friend or foe, that is not `u`
function nearestOther(u: Unit): Unit | null {
  let best: Unit | null = null;
  for (const o of u.sim.units) {
    if (
      o !== u &&
      o.alive &&
      o.side !== Side.Ward &&
      (!best || u.distanceTo(o) < u.distanceTo(best))
    ) {
      best = o;
    }
  }
  return best;
}

/** Blind Brawl: blinded enemies attack the nearest unit, friend or foe. */
const BLIND_BRAWL: Passive = {
  id: 'blindBrawl',
  setup: (unit) =>
    listen(unit.sim, SimEvents.Tick, EventPriority.Pre, () => {
      if (!unit.alive) {
        return;
      }
      for (const e of hostiles(unit)) {
        if (!e.statuses.has(BLIND.id)) {
          continue;
        }
        const other = nearestOther(e);
        if (other) {
          // A short taunt, renewed each tick, aims it at the nearest unit
          e.removeStatus(TAUNTED.id);
          e.addStatus(TAUNTED, other, 0.4);
        }
      }
    }),
};

// ---------- Hamstring ----------

const HOBBLED = new Map<string, StatusDef>();

// A Hamstring slow made `points` heavier (a share of speed lost) than `base`
function slowDef(base: StatusDef, points: number): StatusDef {
  const slow = Math.max(1 - SLOW_MAX / 100, (base.slow ?? 1) - points / 100);
  const key = slow.toFixed(3);
  let def = HOBBLED.get(key);
  if (!def) {
    def = { id: 'hamstrung', name: 'Hamstrung', duration: base.duration, immunity: 0, slow };
    HOBBLED.set(key, def);
  }
  return def;
}

// Points of slow and seconds of it that Hamstring's lines add
const slowPoints = (u: Unit): number => 3 * countOf(u, 'drag') + 6 * countOf(u, 'heavyDrag');
const slowSeconds = (u: Unit): number =>
  0.3 * countOf(u, 'longLimp') + 0.6 * countOf(u, 'longerLimp');

const GRITTED = new Map<string, StatusDef>();

// The slow Grit gives: Hamstring's at its rank, with the lines, under its own id
function gritSlow(u: Unit): StatusDef {
  const base = slowDef(hamstrungAt(rankOf(u, HAMSTRING.id)), slowPoints(u));
  let def = GRITTED.get(String(base.slow));
  if (!def) {
    def = { ...base, id: 'gritted', name: 'Gritted' };
    GRITTED.set(String(base.slow), def);
  }
  return def;
}

/** Hamstring that slows and holds as much as all its slow and time lines together. */
const deeper = (spell: Skill): Partial<Skill> =>
  family('slow', spell, (u, target, _sim, inner) => {
    inner();
    const s = target?.statuses.get('hamstrung');
    if (target?.alive && s) {
      const left = s.remaining + slowSeconds(u);
      target.removeStatus('hamstrung');
      target.addStatus(slowDef(s.def, slowPoints(u)), u, left);
    }
  });

const isSlowedBy = (e: Unit): boolean => e.statuses.has('hamstrung');

/** Hobble: slows every enemy within 3 tiles, and a second slow roots. */
const hobble: (spell: Skill) => Partial<Skill> = (spell) => ({
  release(u, target, sim) {
    const was = target ? isSlowedBy(target) : false;
    const wereSlowed = new Set<Unit>();
    const range = HOBBLE_RANGE + 0.3 * countOf(u, 'wideHobble');
    for (const e of hostiles(u)) {
      if (target && e !== target && Math.hypot(e.x - target.x, e.z - target.z) <= range) {
        if (isSlowedBy(e)) {
          wereSlowed.add(e);
        }
      }
    }
    spell.release(u, target, sim);
    if (!target?.alive) {
      return;
    }
    if (was) {
      target.addStatus(ROOTED, u, HOBBLE_ROOT);
    }
    const s = target.statuses.get('hamstrung');
    if (!s) {
      return;
    }
    for (const e of hostiles(u)) {
      if (e !== target && Math.hypot(e.x - target.x, e.z - target.z) <= range) {
        e.addStatus(s.def, u, s.remaining);
        if (wereSlowed.has(e)) {
          e.addStatus(ROOTED, u, HOBBLE_ROOT);
        }
      }
    }
  },
});

/** Tendon Cut: the slow lasts the rest of the area. */
const tendonCut: (spell: Skill) => Partial<Skill> = (spell) => ({
  // A slow that lasts must not stop the next cast
  wants: (u, target) => inReach(u, target),
  release(u, target, sim) {
    spell.release(u, target, sim);
    const s = target?.statuses.get('hamstrung');
    if (target?.alive && s) {
      target.removeStatus('hamstrung');
      target.addStatus(s.def, u, TENDON_TIME);
    }
  },
});

/** Follow-through (link): casts Cleave on the target and its neighbors. */
const followThrough: (spell: Skill) => Partial<Skill> = (spell) => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    if (target?.alive) {
      linked(u, CLEAVE.id, target);
    }
  },
});

// ---------- Cleave ----------

// Sellsword whose Cleave is landing now, and how deep
const CLEAVING = new Map<Unit, number>();

// Runs `run` with the Sellsword marked as cleaving
function whileCleaving(u: Unit, run: () => void): void {
  CLEAVING.set(u, (CLEAVING.get(u) ?? 0) + 1);
  try {
    run();
  } finally {
    const n = (CLEAVING.get(u) ?? 1) - 1;
    if (n > 0) {
      CLEAVING.set(u, n);
    } else {
      CLEAVING.delete(u);
    }
  }
}

const isCleaving = (u: Unit): boolean => (CLEAVING.get(u) ?? 0) > 0;

// Degrees of arc Cleave's lines add: Wide Arc 12 each, Wider Arc 24 each
const arcPoints = (u: Unit): number => 12 * countOf(u, 'wideArc') + 24 * countOf(u, 'widerArc');

/** Cleave with the arc of both arc lines together, to the same 3 enemies. */
const wider = (spell: Skill): Partial<Skill> =>
  family('arc', spell, (u, target, _sim, inner) => {
    if (!target?.alive || u.distanceTo(target) > u.kit.reach + 0.5) {
      inner();
      return;
    }
    const victims = areaVictims(u, CLEAVE, u, u.kit.reach + 0.5).map((v) => v.target);
    // The base arc takes up to 3 enemies, the target first, then the nearest
    let inside = 0;
    for (const v of victims) {
      if (v === target || inCone(u, target, v, CLEAVE_HALF_ANGLE)) {
        inside += 1;
      }
    }
    inner();
    // The widened arc fills the places the base arc left, nearest first
    const half = CLEAVE_HALF_ANGLE + arcPoints(u) * DEG;
    const rest = victims
      .filter(
        (v) =>
          v !== target && !inCone(u, target, v, CLEAVE_HALF_ANGLE) && inCone(u, target, v, half),
      )
      .sort((a, b) => u.distanceTo(a) - u.distanceTo(b));
    const ratio = cleaveRatio(rankOf(u, CLEAVE.id));
    for (const v of rest) {
      if (inside < CLEAVE_TARGETS && v.alive) {
        inside += 1;
        strike(u, v, { ratio, flags: DamageFlags.Skill | DamageFlags.AoE });
      }
    }
  });

/** Harvest and Opening mark Cleave's own blows. */
const marked: (spell: Skill) => Partial<Skill> = (spell) => ({
  release(u, target, sim) {
    whileCleaving(u, () => {
      spell.release(u, target, sim);
    });
  },
});

/** Harvest: a kill casts Cleave again at once. */
const HARVEST: Passive = {
  id: 'harvest',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDies, EventPriority.Post, (event) => {
      if (event.killer !== unit || !isCleaving(unit) || event.source.side === unit.side) {
        return;
      }
      let next: Unit | null = null;
      for (const e of hostiles(unit)) {
        if (unit.distanceTo(e) <= unit.kit.reach + 0.5) {
          if (!next || unit.distanceTo(e) < unit.distanceTo(next)) {
            next = e;
          }
        }
      }
      if (next) {
        linked(unit, CLEAVE.id, next);
      }
    }),
};

/** Golden Edge: each 100 gold the party carries adds 1% damage to all the Sellsword's spells. */
export const goldenBonus = (unit: Unit): number => {
  const gold = unit.sim.purse?.gold ?? 0;
  const step = GOLDEN_STEP + 0.001 * countOf(unit, 'gilded');
  return Math.floor(gold / GOLD_PER_STEP) * step;
};

const GOLDEN_EDGE: Passive = {
  id: 'goldenEdge',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Amplify, (event) => {
      if (event.source === unit && (event.flags & DamageFlags.Skill) !== 0) {
        event.value *= 1 + goldenBonus(unit);
      }
    }),
};

/** Opening (link): a hit on a blinded enemy resets Rush. */
const OPENING: Passive = {
  id: 'opening',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      if (
        event.source === unit &&
        isCleaving(unit) &&
        event.value > 0 &&
        event.target.statuses.has(BLIND.id)
      ) {
        unit.skillCooldowns.set(RUSH.id, 0);
      }
    }),
};

// ---------- Declarations ----------

const pct = (n: number): string => `${Math.round(n * 10) / 10}%`;

// A number as text, without float noise
const num = (n: number): string => String(Math.round(n * 10) / 10);

// A line that grows a number of one spell
function line(
  id: string,
  spell: string,
  tier: 'common' | 'elite',
  name: string,
  text: (count: number) => string,
  patch: Upgrade['patch'],
  more: Partial<Upgrade> = {},
): Upgrade {
  return {
    id,
    spell,
    tier,
    name,
    describe: (_rank, count = 1) => text(count),
    patch,
    ...more,
  };
}

// A line that grows a number only a legendary reads. Its legendary reads the
// count with `countOf`. The patch changes nothing: a line needs one to count as built.
function gate(
  id: string,
  spell: string,
  name: string,
  text: (count: number) => string,
  requires: string,
  more: Partial<Upgrade> = {},
): Upgrade {
  return line(id, spell, 'common', name, text, (s) => ({ cooldown: s.cooldown }), {
    requires,
    ...more,
  });
}

const LEGENDARIES: Upgrade[] = [
  {
    id: 'bloodrush',
    spell: 'rush',
    tier: 'legendary',
    name: 'Bloodrush',
    describe: () =>
      `After landing, Rushes the next enemy attacking any ally, until none is left within ${BLOODRUSH_RANGE} tiles.`,
    patch: bloodrush,
  },
  {
    id: 'collar',
    spell: 'rush',
    tier: 'legendary',
    name: 'Collar',
    describe: () => 'Drags the target back to where the Sellsword started.',
    patch: collar,
  },
  {
    id: 'dustUp',
    spell: 'rush',
    tier: 'legendary',
    name: 'Dust Up',
    describe: () => 'The landing throws Pocket Sand in a ring, free.',
    patch: dustUp,
  },
  {
    id: 'blindBrawl',
    spell: 'pocketSand',
    tier: 'legendary',
    name: 'Blind Brawl',
    describe: () => 'Blinded enemies attack the nearest unit, friend or foe.',
    effect: BLIND_BRAWL,
  },
  {
    id: 'turncoat',
    spell: 'pocketSand',
    tier: 'legendary',
    name: 'Turncoat',
    describe: () =>
      `Pay ${TURNCOAT_GOLD} gold, and the Human it hit with the most health fights for the party for the rest of the area.`,
    patch: turncoat,
  },
  {
    id: 'grit',
    spell: 'pocketSand',
    tier: 'legendary',
    name: 'Grit',
    damage: true,
    describe: (rank) =>
      `Blinded enemies get Hamstring's slow and bleed ${gritBleed(rank)}% of a blow a second while blinded.`,
    patch: grit,
    effect: GRIT_EFFECT,
  },
  {
    id: 'hobble',
    spell: 'hamstring',
    tier: 'legendary',
    name: 'Hobble',
    describe: () =>
      `Slows every enemy within ${HOBBLE_RANGE} tiles of the target, and a second slow roots.`,
    patch: hobble,
  },
  {
    id: 'tendonCut',
    spell: 'hamstring',
    tier: 'legendary',
    name: 'Tendon Cut',
    describe: () => 'The slow lasts the rest of the area.',
    patch: tendonCut,
  },
  {
    id: 'followThrough',
    spell: 'hamstring',
    tier: 'legendary',
    name: 'Follow-through',
    describe: () => 'Casts Cleave on the target and its neighbors, free.',
    patch: followThrough,
  },
  {
    id: 'harvest',
    spell: 'cleave',
    tier: 'legendary',
    name: 'Harvest',
    describe: () => 'A kill casts Cleave again at once.',
    patch: marked,
    effect: HARVEST,
  },
  {
    id: 'goldenEdge',
    spell: 'cleave',
    tier: 'legendary',
    name: 'Golden Edge',
    describe: () =>
      `Each ${GOLD_PER_STEP} gold the party carries adds ${pct(GOLDEN_STEP * 100)} damage to all Sellsword spells.`,
    effect: GOLDEN_EDGE,
  },
  {
    id: 'opening',
    spell: 'cleave',
    tier: 'legendary',
    name: 'Opening',
    describe: () => 'A hit on a blinded enemy resets Rush.',
    patch: marked,
    effect: OPENING,
  },
];

const LINES: Upgrade[] = [
  // Rush
  line(
    'hardCharge',
    'rush',
    'common',
    'Hard Charge',
    (n) => `+${10 * n}% Rush damage.`,
    harder('rush', () => RUSH_RATIO, RUSH_DAMAGE),
  ),
  line('shoulder', 'rush', 'common', 'Shoulder', (n) => `+${4 * n} stun buildup.`, shoulder),
  line(
    'longCharge',
    'rush',
    'common',
    'Long Charge',
    (n) => `+${num(0.6 * n)} tiles of range.`,
    longer,
  ),
  line(
    'quickCharge',
    'rush',
    'common',
    'Quick Charge',
    (n) => `-${pct((1 - COOLDOWN_CUT ** n) * 100)} Rush cooldown.`,
    quicker,
  ),
  gate(
    'bloodhound',
    'rush',
    'Bloodhound',
    (n) => `+${num(0.8 * n)} tiles to Bloodrush's ${BLOODRUSH_RANGE}-tile hunt.`,
    'bloodrush',
  ),
  line(
    'harderCharge',
    'rush',
    'elite',
    'Harder Charge',
    (n) => `+${20 * n}% Rush damage.`,
    harder('rush', () => RUSH_RATIO, RUSH_DAMAGE),
  ),
  line(
    'fullShoulder',
    'rush',
    'elite',
    'Full Shoulder',
    (n) => `+${9 * n} stun buildup.`,
    shoulder,
  ),
  line(
    'longerCharge',
    'rush',
    'elite',
    'Longer Charge',
    (n) => `+${num(1.2 * n)} tiles of range.`,
    longer,
  ),
  // Pocket Sand
  line(
    'fineGrit',
    'pocketSand',
    'common',
    'Fine Grit',
    (n) => `+${5 * n} blind buildup.`,
    grittier,
  ),
  line(
    'longSand',
    'pocketSand',
    'common',
    'Long Throw',
    (n) => `+${num(0.3 * n)} tiles of cone.`,
    grittier,
  ),
  line(
    'quickHand',
    'pocketSand',
    'common',
    'Quick Hand',
    (n) => `-${pct((1 - COOLDOWN_CUT ** n) * 100)} Pocket Sand cooldown.`,
    quicker,
  ),
  gate(
    'coarseGrit',
    'pocketSand',
    'Coarse Grit',
    (n) => `+${2 * n}% Grit bleed a second.`,
    'grit',
    { damage: true },
  ),
  gate(
    'cheapCoin',
    'pocketSand',
    'Cheap Coin',
    (n) => `-${pct((1 - COOLDOWN_CUT ** n) * 100)} Turncoat price.`,
    'turncoat',
  ),
  line(
    'finerGrit',
    'pocketSand',
    'elite',
    'Finer Grit',
    (n) => `+${9 * n} blind buildup.`,
    grittier,
  ),
  line(
    'longerThrow',
    'pocketSand',
    'elite',
    'Longer Throw',
    (n) => `+${num(0.6 * n)} tiles of cone.`,
    grittier,
  ),
  gate('sharpGrit', 'pocketSand', 'Sharp Grit', (n) => `+${4 * n}% Grit bleed a second.`, 'grit', {
    tier: 'elite',
    damage: true,
  }),
  // Hamstring
  line(
    'deepCut',
    'hamstring',
    'common',
    'Deep Cut',
    (n) => `+${12 * n}% Hamstring damage.`,
    harder('hamstring', hamstringRatio, HAMSTRING_DAMAGE),
  ),
  line('drag', 'hamstring', 'common', 'Drag', (n) => `+${3 * n}% slow.`, deeper),
  line(
    'longLimp',
    'hamstring',
    'common',
    'Long Limp',
    (n) => `+${(0.3 * n).toFixed(1)} s of slow.`,
    deeper,
  ),
  line(
    'quickCut',
    'hamstring',
    'common',
    'Quick Cut',
    (n) => `-${pct((1 - COOLDOWN_CUT ** n) * 100)} Hamstring cooldown.`,
    quicker,
  ),
  gate(
    'wideHobble',
    'hamstring',
    'Wide Hobble',
    (n) => `+${num(0.3 * n)} tiles to Hobble's ${HOBBLE_RANGE}-tile reach.`,
    'hobble',
  ),
  line(
    'deeperCut',
    'hamstring',
    'elite',
    'Deeper Cut',
    (n) => `+${24 * n}% Hamstring damage.`,
    harder('hamstring', hamstringRatio, HAMSTRING_DAMAGE),
  ),
  line('heavyDrag', 'hamstring', 'elite', 'Heavy Drag', (n) => `+${6 * n}% slow.`, deeper),
  line(
    'longerLimp',
    'hamstring',
    'elite',
    'Longer Limp',
    (n) => `+${(0.6 * n).toFixed(1)} s of slow.`,
    deeper,
  ),
  // Cleave
  line(
    'broadSwing',
    'cleave',
    'common',
    'Broad Swing',
    (n) => `+${11 * n}% Cleave damage.`,
    harder('cleave', cleaveRatio, CLEAVE_DAMAGE),
  ),
  line('wideArc', 'cleave', 'common', 'Wide Arc', (n) => `+${12 * n} degrees of arc.`, wider),
  line(
    'quickSwing',
    'cleave',
    'common',
    'Quick Swing',
    (n) => `-${pct((1 - COOLDOWN_CUT ** n) * 100)} Cleave cooldown.`,
    quicker,
  ),
  line(
    'lightSwing',
    'cleave',
    'common',
    'Light Swing',
    (n) => `-${pct((1 - COOLDOWN_CUT ** n) * 100)} Cleave mana.`,
    cheaper,
  ),
  gate(
    'gilded',
    'cleave',
    'Gilded',
    (n) => `+${(0.1 * n).toFixed(1)}% to Golden Edge's 1% per ${GOLD_PER_STEP} gold.`,
    'goldenEdge',
  ),
  line(
    'broaderSwing',
    'cleave',
    'elite',
    'Broader Swing',
    (n) => `+${22 * n}% Cleave damage.`,
    harder('cleave', cleaveRatio, CLEAVE_DAMAGE),
  ),
  line('widerArc', 'cleave', 'elite', 'Wider Arc', (n) => `+${24 * n} degrees of arc.`, wider),
];

const SELLSWORD_UPGRADES: Upgrade[] = [...LEGENDARIES, ...LINES];

export default SELLSWORD_UPGRADES;
