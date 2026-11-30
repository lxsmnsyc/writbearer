import type { Lifecycle } from '../../../core/lifecycle';
import { EventPriority } from '../../../core/event-emitter';
import type { Upgrade } from '../../../sim/builds';
import { castLinked, countOf } from '../../../sim/links';
import { SimEvents } from '../../../sim/events';
import { strike } from '../../../sim/sim';
import type Sim from '../../../sim/sim';
import type { Passive, Skill } from '../../../sim/skill';
import type { ActiveStatus, StatusDef } from '../../../sim/status';
import { STUN } from '../../../sim/statuses';
import { canTarget } from '../../../sim/targeting';
import { DamageFlags, DamageKind, DamagePriority, Element, Range, Rank } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import { type Zone, setZone, within } from '../../../sim/zone';
import listen from '../../passives';
import { rankOf } from '../../skills';
import { COVER, COVERING, EXECUTE, MARKED, PURSUE, TRIPWIRE, isMarked, trippedFor } from './spells';

// The Warden's 12 legendaries and its common and elite lines, from
// docs/design/16-builds.md. Numbers are first guesses.
//
// The base spells keep their numbers inside ./spells, which this module does
// not own, so the numbers a line grows are repeated below as named constants.
// A line patches the spell's `release` (or `wants`) by wrapping the one the
// lines before it left, or it only changes `cooldown` or `cost`. Where a
// legendary reads a line's count, it reads it with `countOf`, so the line
// grows the legendary's own number.

// Numbers of the base spells, as in ./spells
const coverTime = (rank: number): number => 3 + rank * 0.25;
const executeRatio = (rank: number): number => 120 + rank * 12;
const EXECUTE_BELOW = 0.2;
const EXECUTE_REACH_SLACK = 0.5;
const tripSlow = (rank: number): number => 30 + rank * 2;
const TRIP_TIME = 4;
const pursueRatio = (rank: number): number => 100 + rank * 8;
const pursueStun = (rank: number): number => 20 + rank * 2;
const PURSUE_REACH = 6;

type Release = Skill['release'];

// Read through a call, so a check after a strike is not narrowed away
const isAlive = (u: Unit | null): boolean => u?.alive === true;

const isCovering = (u: Unit): boolean => u.statuses.has(COVERING.id);

// Bosses and mini-bosses cannot be executed.
const executable = (u: Unit): boolean => u.rank !== Rank.Boss && !u.named;

// The spell with a step after its release
function after(
  spell: Skill,
  post: (u: Unit, target: Unit | null, sim: Sim) => void,
): Partial<Skill> {
  const inner: Release = spell.release;
  return {
    release(u, target, sim) {
      inner(u, target, sim);
      post(u, target, sim);
    },
  };
}

// The spell with its release wrapped
function around(
  spell: Skill,
  wrap: (u: Unit, target: Unit | null, sim: Sim, run: () => void) => void,
): Partial<Skill> {
  const inner: Release = spell.release;
  return {
    release(u, target, sim) {
      wrap(u, target, sim, () => {
        inner(u, target, sim);
      });
    },
  };
}

// Read by a legendary, so the line itself changes nothing in the spell
const counted = (): Partial<Skill> => ({});

// Starts and stops several lifecycles as one
function together(...lives: Lifecycle[]): Lifecycle {
  return {
    start: () => {
      for (const life of lives) {
        life.start();
      }
    },
    stop: () => {
      for (const life of lives) {
        life.stop();
      }
    },
  };
}

// Moves a unit to a spot if it can stand there. Returns whether it moved.
function stepTo(u: Unit, x: number, z: number): boolean {
  if (u.sim.nav && !u.sim.nav.walkable(x, z)) {
    return false;
  }
  u.x = x;
  u.z = z;
  return true;
}

// Moves `u` to one body from `to`, on the side `u` comes from.
function landBy(u: Unit, to: Unit): boolean {
  const dx = u.x - to.x;
  const dz = u.z - to.z;
  const d = Math.hypot(dx, dz) || 1;
  const moved = stepTo(u, to.x + (dx / d) * 0.9, to.z + (dz / d) * 0.9);
  u.face(to);
  return moved;
}

// Moves `u` straight toward `to` until `gap` tiles are left, if it can stand there.
function closeTo(u: Unit, to: Unit, gap: number): void {
  const d = u.distanceTo(to);
  if (d <= gap) {
    return;
  }
  const k = (d - gap) / d;
  stepTo(u, u.x + (to.x - u.x) * k, u.z + (to.z - u.z) * k);
}

// Makes every hit of `u` that is not True damage `share` stronger while `run` goes.
function boosted(u: Unit, share: number, run: () => void): void {
  if (share <= 0) {
    run();
    return;
  }
  const amplify = (event: { source: Unit; kind: DamageKind; value: number }): void => {
    if (event.source === u && event.kind !== DamageKind.True) {
      event.value *= 1 + share;
    }
  };
  u.sim.on(SimEvents.UnitDamage, DamagePriority.Amplify, amplify);
  try {
    run();
  } finally {
    u.sim.off(SimEvents.UnitDamage, DamagePriority.Amplify, amplify);
  }
}

// The boosts of each unit that are on now, so nested lines of one kind boost once
const BOOSTING = new WeakMap<Unit, Set<string>>();

// Boosts once for all the lines of a kind: the outermost wrap adds their points together
function boostedOnce(u: Unit, kind: string, share: number, run: () => void): void {
  const on = BOOSTING.get(u) ?? new Set<string>();
  BOOSTING.set(u, on);
  if (on.has(kind)) {
    run();
    return;
  }
  on.add(kind);
  try {
    boosted(u, share, run);
  } finally {
    on.delete(kind);
  }
}

// The units that `u`'s spell hits took while `run` went, first hit first
function striking(u: Unit, run: () => void): Unit[] {
  const out: Unit[] = [];
  const note = (event: { source: Unit; target: Unit; flags: number }): void => {
    if (event.source === u && event.flags & DamageFlags.Skill && !out.includes(event.target)) {
      out.push(event.target);
    }
  };
  u.sim.on(SimEvents.UnitDamage, DamagePriority.Post, note);
  try {
    run();
  } finally {
    u.sim.off(SimEvents.UnitDamage, DamagePriority.Post, note);
  }
  return out;
}

// A cooldown line: the cooldown loses `share` for each copy held
const cooldownLine =
  (share: number) =>
  (spell: Skill, count: number): Partial<Skill> => ({
    cooldown: spell.cooldown * (1 - share) ** count,
  });

// A mana line: the cost loses `share` for each copy held
const costLine =
  (share: number) =>
  (spell: Skill, count: number): Partial<Skill> => ({
    cost: spell.cost * (1 - share) ** count,
  });

const pct = (share: number): number => Math.round(share * 100);

// ---------- Cover ----------

const LONG_WATCH = 0.3;
const LONGER_WATCH = 0.6;
const SANCTUARY_TIME = 2;
const SANCTUARY_REACH = 4;
const WIDE_WATCH = 0.4;

// Sets the cover's time from the spell's rank and every line that changes it.
// It sets the whole value, so the order the lines wrap in does not matter.
function retime(u: Unit): void {
  const cover = u.statuses.get(COVERING.id);
  if (!cover) {
    return;
  }
  const time =
    coverTime(rankOf(u, COVER.id)) +
    LONG_WATCH * countOf(u, 'longWatch') +
    LONGER_WATCH * countOf(u, 'longerWatch');
  cover.remaining = countOf(u, 'sanctuary') > 0 ? time * SANCTUARY_TIME : time;
}

const timed = (spell: Skill): Partial<Skill> => after(spell, retime);

/**
 * During Cover, projectiles from the front stop for every ally within 4
 * tiles of the Warden, not only the bearer.
 */
const SANCTUARY: Passive = {
  id: 'sanctuary',
  setup: (unit) =>
    listen(unit.sim, SimEvents.CheckProjectile, 0, (event) => {
      const { target, source } = event;
      if (
        !unit.alive ||
        !isCovering(unit) ||
        source.side === unit.side ||
        target.side !== unit.side ||
        target === unit.sim.bearer
      ) {
        return;
      }
      const reach = SANCTUARY_REACH + WIDE_WATCH * countOf(unit, 'wideWatch');
      if (unit.distanceTo(target) > reach) {
        return;
      }
      // In front: the shooter is on the same side of the ally as the Warden.
      const front =
        (source.x - target.x) * (unit.x - target.x) + (source.z - target.z) * (unit.z - target.z) >
        0;
      if (front) {
        event.disabled = true;
      }
    }),
};

/** During Cover, monsters may not pick the bearer. */
const BODY_DOUBLE: Passive = {
  id: 'bodyDouble',
  setup: (unit) =>
    listen(unit.sim, SimEvents.CheckTarget, 0, (event) => {
      if (
        event.target === unit.sim.bearer &&
        unit.alive &&
        isCovering(unit) &&
        event.source.side !== unit.side
      ) {
        event.allowed = false;
      }
    }),
};

// Enemies already after the bearer turn to the Warden.
const bodyDouble = (spell: Skill): Partial<Skill> =>
  after(spell, (u, _target, sim) => {
    if (!isCovering(u)) {
      return;
    }
    for (const foe of sim.foes(u.side)) {
      if (foe.target === sim.bearer) {
        foe.target = u;
      }
    }
  });

// The enemies each Cover has already answered
const ANSWERED = new WeakMap<ActiveStatus, Set<Unit>>();

// Share a Vendetta leap gains from the damage lines, over Pursue's own ratio
const vendettaShare = (u: Unit): number =>
  (11 * countOf(u, 'grudge') + 22 * countOf(u, 'bloodGrudge')) / pursueRatio(rankOf(u, PURSUE.id));

// A free Pursue leap starts this close to the enemy at most
const SNAPLINE_GAP = PURSUE_REACH - 0.5;
// Seconds between free Pursues from traps
const SNAP_GAP = 1;
// When each Warden last cast a free Pursue from a trap
const LAST_SNAP = new WeakMap<Unit, number>();

/**
 * Casts a free Pursue on `foe` from any distance: the Warden first closes to
 * within Pursue's reach, and goes back if the cast does not fire.
 */
function leapAt(u: Unit, foe: Unit): boolean {
  const { x, z } = u;
  closeTo(u, foe, SNAPLINE_GAP);
  if (castLinked(u, PURSUE.id, foe)) {
    return true;
  }
  u.x = x;
  u.z = z;
  return false;
}

// An enemy attacked the bearer or the Warden during Cover: mark it and leap to it, once a Cover
function answer(unit: Unit, foe: Unit): void {
  const cover = unit.statuses.get(COVERING.id);
  if (!cover || !unit.alive || foe.side === unit.side || !foe.alive) {
    return;
  }
  const answered = ANSWERED.get(cover) ?? new Set<Unit>();
  ANSWERED.set(cover, answered);
  if (answered.has(foe)) {
    return;
  }
  foe.addStatus(MARKED, unit);
  boosted(unit, vendettaShare(unit), () => {
    if (leapAt(unit, foe)) {
      answered.add(foe);
    }
  });
}

/**
 * During Cover, each enemy that hits the bearer or the Warden, or shoots at
 * either, is marked, and the Warden leaps to it with a free Pursue, once
 * per enemy and Cover.
 */
const VENDETTA: Passive = {
  id: 'vendetta',
  setup: (unit) => {
    const hits = listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      if (
        event.flags & DamageFlags.DoT ||
        (event.target !== unit.sim.bearer && event.target !== unit)
      ) {
        return;
      }
      answer(unit, event.source);
    });
    // A shot at the bearer or the Warden counts at once. Cover may stop it
    // before any listener after it, so it cannot be told from a hit here.
    const shots = listen(unit.sim, SimEvents.CheckProjectile, 0, (event) => {
      if (event.target === unit.sim.bearer || event.target === unit) {
        answer(unit, event.source);
      }
    });
    return together(hits, shots);
  },
};

// ---------- Execute ----------

const HEADSMAN_REACH = 5;
const LONG_SWING = 0.5;
const REGICIDE_BELOW = 0.35;
const REGICIDE_BITE = 0.1;
const CROWN_BITE = 0.01;
const LOW_BAR = 0.02;
const LOWER_BAR = 0.04;
const LAST_RITES_REACH = 4;
const WIDE_RITES = 0.8;
const KEEN_EDGE = 13;
const KEENER_EDGE = 26;

// The health share below which Execute finishes a marked enemy
const threshold = (u: Unit): number =>
  Math.min(
    1,
    (countOf(u, 'regicide') > 0 ? REGICIDE_BELOW : EXECUTE_BELOW) +
      LOW_BAR * countOf(u, 'lowBar') +
      LOWER_BAR * countOf(u, 'lowerBar'),
  );

// Points of damage the edge lines add to Execute's ratio
const edgePoints = (u: Unit): number =>
  KEEN_EDGE * countOf(u, 'keenEdge') + KEENER_EDGE * countOf(u, 'keenerEdge');

// Kills a marked, non-boss enemy that is below the threshold
function finish(u: Unit, target: Unit): void {
  if (target.alive && executable(target) && target.hp < target.derived.maxHp * threshold(u)) {
    u.hit(target, {
      kind: DamageKind.True,
      fixed: target.hp,
      flags: DamageFlags.Skill | DamageFlags.Pierce,
    });
  }
}

// One Execute blow on a marked enemy, with every line that grows it
function swing(u: Unit, target: Unit): void {
  const rank = executeRatio(rankOf(u, EXECUTE.id));
  strike(u, target, {
    ratio: rank + edgePoints(u),
    flags: DamageFlags.Skill,
  });
  finish(u, target);
}

// Raises the finish above the base 20%
const finishing = (spell: Skill): Partial<Skill> =>
  around(spell, (u, target, _sim, run) => {
    const marked = target !== null && isMarked(target);
    run();
    if (target && marked && u.distanceTo(target) <= u.kit.reach + EXECUTE_REACH_SLACK) {
      finish(u, target);
    }
  });

// Regicide: the finish rises, and a boss loses a share of what it is missing on each blow
const regicide = (spell: Skill): Partial<Skill> =>
  around({ ...spell, ...finishing(spell) }, (u, target, _sim, run) => {
    run();
    if (target?.alive && !executable(target)) {
      const missing = target.derived.maxHp - target.hp;
      const bite = Math.floor(missing * (REGICIDE_BITE + CROWN_BITE * countOf(u, 'crownBite')));
      if (bite > 0) {
        u.hit(target, { kind: DamageKind.True, fixed: bite, flags: DamageFlags.Skill });
      }
    }
  });

// One swing reaches every marked enemy within the Headsman's reach
const headsman = (spell: Skill): Partial<Skill> =>
  around(spell, (u, target, sim, run) => {
    run();
    const reach = HEADSMAN_REACH + LONG_SWING * countOf(u, 'longSwing');
    for (const foe of sim.foes(u.side)) {
      if (foe !== target && isMarked(foe) && u.distanceTo(foe) <= reach && canTarget(u, foe)) {
        swing(u, foe);
      }
    }
  });

// An execution marks the enemies near and makes Pursue ready
const lastRites = (spell: Skill): Partial<Skill> =>
  around(spell, (u, target, sim, run) => {
    const was = isAlive(target);
    run();
    if (!was || isAlive(target)) {
      return;
    }
    u.skillCooldowns.set(PURSUE.id, 0);
    const reach = LAST_RITES_REACH + WIDE_RITES * countOf(u, 'wideRites');
    for (const foe of sim.foes(u.side)) {
      if (u.distanceTo(foe) <= reach && canTarget(u, foe)) {
        foe.addStatus(MARKED, u);
      }
    }
  });

// A line that grows Execute's blow by points of ratio
const edgeLine = (spell: Skill): Partial<Skill> =>
  around(spell, (u, _target, _sim, run) => {
    boostedOnce(u, 'edge', edgePoints(u) / executeRatio(rankOf(u, EXECUTE.id)), run);
  });

// ---------- Tripwire ----------

const TIGHT_WIRE = 3;
const TIGHTER_WIRE = 6;
const LONG_SNAG = 0.4;
const LONGER_SNAG = 0.8;
const RING_RADIUS = 6;
const WIDE_RING = 0.6;
const RING_LIFE = 600;
const RING_KIND = 'perimeter';
const blastRatio = (rank: number): number => 120 + rank * 10;
const BLAST_CHARGE = 13;
const BLAST_STUN = 1.5;
const STUNNING_BLAST = 0.3;
const BLAST_REACH = 8;
// Seconds before the next trigger can set off Reversal again
const BLAST_GAP = 1;
// A Snapline leap starts this close to the enemy at most

const snagTime = (u: Unit): number =>
  TRIP_TIME + LONG_SNAG * countOf(u, 'longSnag') + LONGER_SNAG * countOf(u, 'longerSnag');

// When each Warden's Reversal last went off
const LAST_BLAST = new WeakMap<Unit, number>();

// Every merc gets a free hit, and the pack takes a blast and a stun
function reversal(u: Unit, victim: Unit): void {
  const last = LAST_BLAST.get(u) ?? -Infinity;
  if (u.sim.time - last < BLAST_GAP) {
    return;
  }
  LAST_BLAST.set(u, u.sim.time);
  const rank = rankOf(u, TRIPWIRE.id);
  const ratio = blastRatio(rank) + BLAST_CHARGE * countOf(u, 'blastCharge');
  const stun = BLAST_STUN + STUNNING_BLAST * countOf(u, 'stunningBlast');
  const pack: Unit[] = [];
  for (const foe of u.sim.foes(u.side)) {
    if (foe === victim || (foe.distanceTo(victim) <= BLAST_REACH && canTarget(u, foe))) {
      pack.push(foe);
    }
  }
  for (const foe of pack) {
    strike(u, foe, { ratio, flags: DamageFlags.Skill });
    if (foe.alive) {
      foe.addStatus(STUN, u, stun);
    }
  }
  // Each merc hits the pack enemy nearest to it
  for (const merc of u.sim.living(u.side)) {
    if (merc === u.sim.bearer || merc.disabled) {
      continue;
    }
    let near: Unit | null = null;
    for (const foe of pack) {
      if (foe.alive && (!near || merc.distanceTo(foe) < merc.distanceTo(near))) {
        near = foe;
      }
    }
    if (near) {
      merc.face(near);
      strike(merc, near, { flags: DamageFlags.BasicAttack });
    }
  }
}

// A trap or ring has just tripped `victim`
function tripped(u: Unit, victim: Unit): void {
  if (!u.alive || !victim.alive) {
    return;
  }
  if (countOf(u, 'reversal') > 0) {
    reversal(u, victim);
  }
  if (countOf(u, 'snapline') > 0 && isAlive(victim)) {
    // At most one a second, so a Perimeter ring does not leap at each crosser
    const last = LAST_SNAP.get(u) ?? -Infinity;
    if (u.sim.time - last >= SNAP_GAP) {
      LAST_SNAP.set(u, u.sim.time);
      leapAt(u, victim);
    }
  }
}

// The slow status a trap of this Warden gives, with the lines that grow it
function tripDef(u: Unit): StatusDef {
  const rank = rankOf(u, TRIPWIRE.id);
  const base = trippedFor(rank);
  const points = TIGHT_WIRE * countOf(u, 'tightWire') + TIGHTER_WIRE * countOf(u, 'tighterWire');
  const slow = Math.max(0, 1 - Math.min(100, tripSlow(rank) + points) / 100);
  return {
    ...base,
    slow,
    setup: (status) => {
      const inner = base.setup?.(status);
      return {
        start: () => {
          inner?.start();
          tripped(u, status.unit);
        },
        stop: () => {
          inner?.stop();
        },
      };
    },
  };
}

// Sets every wire of the Warden's again, with its lines and legendaries
function retune(u: Unit): void {
  for (const trap of u.sim.traps) {
    if (trap.owner === u && trap.skill === TRIPWIRE.id && !trap.sprung) {
      trap.status = tripDef(u);
      trap.duration = snagTime(u);
    }
  }
}

const tuned = (spell: Skill): Partial<Skill> => after(spell, retune);

const ownRing = (u: Unit, z: Zone): boolean => z.owner === u && z.kind === RING_KIND;

// The area each ring was laid in
const RING_AREA = new WeakMap<Zone, number>();

// Tripwire lays a ring around the party instead of a wire, once an area
const perimeter = (spell: Skill): Partial<Skill> => ({
  wants: (u, target, sim) => {
    for (const z of sim.zones) {
      if (ownRing(u, z)) {
        return false;
      }
    }
    return spell.wants(u, target, sim);
  },
  release(u, target, sim) {
    spell.release(u, target, sim);
    const { bearer } = sim;
    if (!bearer) {
      return;
    }
    // The wire the spell just set becomes the ring.
    for (let i = sim.traps.length - 1; i >= 0; i--) {
      const trap = sim.traps[i];
      if (trap.owner === u && trap.skill === TRIPWIRE.id && !trap.sprung) {
        sim.traps.splice(i, 1);
        const ring = setZone(sim, {
          kind: RING_KIND,
          owner: u,
          x: bearer.x,
          z: bearer.z,
          r: RING_RADIUS + WIDE_RING * countOf(u, 'wideRing'),
          life: RING_LIFE,
          element: Element.Neutral,
        });
        RING_AREA.set(ring, sim.area);
        return;
      }
    }
  },
});

/** The ring follows the bearer, lasts the area, and trips each enemy that crosses it. */
const PERIMETER: Passive = {
  id: 'perimeter',
  setup: (unit) => {
    // Who stood in each ring on the last tick
    const inside = new WeakMap<Zone, Set<Unit>>();
    return listen(unit.sim, SimEvents.Tick, EventPriority.Post, () => {
      const { sim } = unit;
      const { bearer } = sim;
      for (const zone of sim.zones) {
        if (!ownRing(unit, zone) || !bearer) {
          continue;
        }
        if (RING_AREA.get(zone) !== sim.area || !unit.alive) {
          zone.life = 0;
          continue;
        }
        zone.x = bearer.x;
        zone.z = bearer.z;
        zone.r = RING_RADIUS + WIDE_RING * countOf(unit, 'wideRing');
        const before = inside.get(zone) ?? new Set<Unit>();
        const now = new Set<Unit>();
        for (const e of sim.foes(unit.side)) {
          if (!within(zone, e)) {
            continue;
          }
          now.add(e);
          if (!before.has(e)) {
            e.aware = true;
            e.addStatus(tripDef(unit), unit, snagTime(unit));
          }
        }
        inside.set(zone, now);
      }
    });
  },
};

// ---------- Pursue ----------

const HARD_LANDING = 11;
const HARDER_LANDING = 22;
const JARRING_LEAP = 2;
const STUNNING_LEAP = 4;
const LONG_LEAP = 0.6;
const HOUND_SHARE = 0.7;
const LONG_SCENT = 0.07;
const DEATH_WARRANT_BELOW = 0.2;
const LAST_BREATH = 0.04;

const landingPoints = (u: Unit): number =>
  HARD_LANDING * countOf(u, 'hardLanding') + HARDER_LANDING * countOf(u, 'harderLanding');
const leapStun = (u: Unit): number =>
  pursueStun(rankOf(u, PURSUE.id)) +
  JARRING_LEAP * countOf(u, 'jarringLeap') +
  STUNNING_LEAP * countOf(u, 'stunningLeap');
const leapReach = (u: Unit): number => PURSUE_REACH + LONG_LEAP * countOf(u, 'longLeap');

// The marked enemy Pursue would leap to, within a reach
function quarry(u: Unit, target: Unit | null, reach: number): Unit | null {
  if (target?.alive && isMarked(target)) {
    return target;
  }
  let best: Unit | null = null;
  for (const e of u.sim.foes(u.side)) {
    if (
      isMarked(e) &&
      u.distanceTo(e) <= reach &&
      (!best || u.distanceTo(e) < u.distanceTo(best))
    ) {
      best = e;
    }
  }
  return best;
}

// The enemy a Pursue cast just landed on, or null if it did not
function landedOn(u: Unit, hit: Unit[]): Unit | null {
  const first = hit.at(0);
  if (first) {
    return first;
  }
  const t = u.target;
  return t && isMarked(t) && u.distanceTo(t) <= 1.5 ? t : null;
}

// Pursue reaches farther: the Warden first closes to the base reach
const longLeap = (spell: Skill): Partial<Skill> => ({
  wants: (u, target, sim) => {
    if (spell.wants(u, target, sim)) {
      return true;
    }
    const q = quarry(u, target, leapReach(u));
    return q !== null && u.distanceTo(q) <= leapReach(u);
  },
  release(u, target, sim) {
    const q = quarry(u, target, leapReach(u));
    if (q && u.distanceTo(q) > PURSUE_REACH && u.distanceTo(q) <= leapReach(u)) {
      closeTo(u, q, PURSUE_REACH - 0.5);
    }
    spell.release(u, target, sim);
  },
});

// A line that grows Pursue's blow by points of ratio
const landingLine = (spell: Skill): Partial<Skill> =>
  around(spell, (u, _target, _sim, run) => {
    boostedOnce(u, 'landing', landingPoints(u) / pursueRatio(rankOf(u, PURSUE.id)), run);
  });

// A line that adds stun buildup to what Pursue hits
const stunLine =
  (amount: number) =>
  (spell: Skill, count: number): Partial<Skill> =>
    around(spell, (u, _target, _sim, run) => {
      for (const e of striking(u, run)) {
        e.buildUp(STUN, u, amount * count);
      }
    });

// Pursue chains through every other marked enemy on the field
const hound = (spell: Skill): Partial<Skill> =>
  around(spell, (u, _target, sim, run) => {
    const first = landedOn(u, striking(u, run));
    if (!first) {
      return;
    }
    const rank = rankOf(u, PURSUE.id);
    const share = Math.min(1, HOUND_SHARE + LONG_SCENT * countOf(u, 'longScent'));
    const ratio = (pursueRatio(rank) + landingPoints(u)) * share;
    const rest = sim
      .foes(u.side)
      .filter((e) => e !== first && isMarked(e) && canTarget(u, e))
      .sort((a, b) => u.distanceTo(a) - u.distanceTo(b));
    for (const e of rest) {
      if (!e.alive) {
        continue;
      }
      landBy(u, e);
      strike(u, e, {
        ratio,
        flags: DamageFlags.Skill,
        buildup: [{ status: STUN, amount: leapStun(u) }],
      });
    }
  });

// Every melee merc leaps in beside the Warden and strikes
const packHunt = (spell: Skill): Partial<Skill> =>
  around(spell, (u, _target, sim, run) => {
    const q = landedOn(u, striking(u, run));
    if (!q) {
      return;
    }
    for (const merc of sim.living(u.side)) {
      if (merc === u || merc === sim.bearer || merc.disabled || merc.job.range !== Range.Melee) {
        continue;
      }
      if (q.alive) {
        landBy(merc, q);
        strike(merc, q, { flags: DamageFlags.BasicAttack });
      }
    }
  });

// The health share below which a landing casts Execute
const warrantBelow = (u: Unit): number =>
  Math.min(1, DEATH_WARRANT_BELOW + LAST_BREATH * countOf(u, 'lastBreath'));

// Landing on a marked enemy that is low casts Execute on it
const deathWarrant = (spell: Skill): Partial<Skill> =>
  around(spell, (u, _target, _sim, run) => {
    const q = landedOn(u, striking(u, run));
    const below = warrantBelow(u);
    if (q?.alive && isMarked(q) && q.hp < q.derived.maxHp * below) {
      castLinked(u, EXECUTE.id, q);
    }
  });

// ---------- The old Ambush hooks ----------

// Never Surprised is no longer an upgrade, so no Warden watches an Ambush.
// The map and the Ambush objective still call these.

/** Whether the party sees Ambushes for what they are on the map. */
export const seesAmbushes = (_sim: Sim): boolean => false;

/** An Ambush springs: no Warden sets a Tripwire at the entrance now. */
export function springAmbush(_sim: Sim, _entrance: { x: number; z: number }): void {
  // Nothing: it was Never Surprised
}

/** An Ambush's monsters arrive: none are stunned now. */
export function ambushersArrive(_sim: Sim, _units: readonly Unit[]): void {
  // Nothing: it was Never Surprised
}

// ---------- The upgrades ----------

const WARDEN_UPGRADES: Upgrade[] = [
  // Cover: legendaries
  {
    id: 'sanctuary',
    spell: 'cover',
    tier: 'legendary',
    name: 'Sanctuary',
    describe: () =>
      `Cover also covers every ally within ${SANCTUARY_REACH} tiles, for ${SANCTUARY_TIME} times as long.`,
    patch: timed,
    effect: SANCTUARY,
  },
  {
    id: 'bodyDouble',
    spell: 'cover',
    tier: 'legendary',
    name: 'Body Double',
    describe: () =>
      'For the duration, monsters take the Warden for the bearer and cannot target the bearer.',
    patch: bodyDouble,
    effect: BODY_DOUBLE,
  },
  {
    id: 'vendetta',
    spell: 'cover',
    tier: 'legendary',
    name: 'Vendetta',
    damage: true,
    describe: () =>
      'Every enemy that attacks the bearer or the Warden during Cover, or shoots at either, is marked. The Warden leaps to each in turn and strikes it with a free Pursue.',
    effect: VENDETTA,
  },
  // Cover: common lines
  {
    id: 'longWatch',
    spell: 'cover',
    tier: 'common',
    name: 'Long Watch',
    describe: (_rank, count = 1) => `+${(LONG_WATCH * count).toFixed(1)} s of cover.`,
    patch: timed,
  },
  {
    id: 'quickCover',
    spell: 'cover',
    tier: 'common',
    name: 'Quick Cover',
    describe: (_rank, count = 1) => `-${pct(1 - 0.9 ** count)}% cooldown.`,
    patch: cooldownLine(0.1),
  },
  {
    id: 'lightCover',
    spell: 'cover',
    tier: 'common',
    name: 'Light Cover',
    describe: (_rank, count = 1) => `-${pct(1 - 0.9 ** count)}% mana.`,
    patch: costLine(0.1),
  },
  {
    id: 'grudge',
    spell: 'cover',
    tier: 'common',
    name: 'Grudge',
    damage: true,
    describe: (_rank, count = 1) => `+${11 * count}% Vendetta damage.`,
    patch: counted,
  },
  {
    id: 'wideWatch',
    spell: 'cover',
    tier: 'common',
    name: 'Wide Watch',
    requires: 'sanctuary',
    describe: (_rank, count = 1) =>
      `+${(WIDE_WATCH * count).toFixed(1)} tiles to Sanctuary's ${SANCTUARY_REACH}.`,
    patch: counted,
  },
  // Cover: elite lines
  {
    id: 'longerWatch',
    spell: 'cover',
    tier: 'elite',
    name: 'Longer Watch',
    describe: (_rank, count = 1) => `+${(LONGER_WATCH * count).toFixed(1)} s of cover.`,
    patch: timed,
  },
  {
    id: 'quickerCover',
    spell: 'cover',
    tier: 'elite',
    name: 'Quicker Cover',
    describe: (_rank, count = 1) => `-${pct(1 - 0.8 ** count)}% cooldown.`,
    patch: cooldownLine(0.2),
  },
  {
    id: 'bloodGrudge',
    spell: 'cover',
    tier: 'elite',
    name: 'Blood Grudge',
    damage: true,
    describe: (_rank, count = 1) => `+${22 * count}% Vendetta damage.`,
    patch: counted,
  },

  // Execute: legendaries
  {
    id: 'headsman',
    spell: 'execute',
    tier: 'legendary',
    name: 'Headsman',
    describe: () => `One swing strikes every marked enemy within ${HEADSMAN_REACH} tiles.`,
    patch: headsman,
  },
  {
    id: 'regicide',
    spell: 'execute',
    tier: 'legendary',
    name: 'Regicide',
    describe: () =>
      `The kill threshold rises to ${pct(REGICIDE_BELOW)}%. On a boss, each hit takes ${pct(REGICIDE_BITE)}% of its missing health.`,
    patch: regicide,
  },
  {
    id: 'lastRites',
    spell: 'execute',
    tier: 'legendary',
    name: 'Last Rites',
    describe: () =>
      `An execution marks every enemy within ${LAST_RITES_REACH} tiles and makes Pursue ready.`,
    patch: lastRites,
  },
  // Execute: common lines
  {
    id: 'keenEdge',
    spell: 'execute',
    tier: 'common',
    name: 'Keen Edge',
    describe: (_rank, count = 1) => `+${KEEN_EDGE * count}% damage.`,
    patch: edgeLine,
  },
  {
    id: 'lowBar',
    spell: 'execute',
    tier: 'common',
    name: 'Low Bar',
    describe: (_rank, count = 1) => `+${pct(LOW_BAR * count)}% to the kill threshold.`,
    patch: finishing,
  },
  {
    id: 'quickEdge',
    spell: 'execute',
    tier: 'common',
    name: 'Quick Edge',
    describe: (_rank, count = 1) => `-${pct(1 - 0.9 ** count)}% cooldown.`,
    patch: cooldownLine(0.1),
  },
  {
    id: 'longSwing',
    spell: 'execute',
    tier: 'common',
    name: 'Long Swing',
    requires: 'headsman',
    describe: (_rank, count = 1) =>
      `+${(LONG_SWING * count).toFixed(1)} tiles to Headsman's ${HEADSMAN_REACH}.`,
    patch: counted,
  },
  {
    id: 'crownBite',
    spell: 'execute',
    tier: 'common',
    name: 'Crown Bite',
    requires: 'regicide',
    describe: (_rank, count = 1) => `+${pct(CROWN_BITE * count)}% of missing health on a boss.`,
    patch: counted,
  },
  // Execute: elite lines
  {
    id: 'keenerEdge',
    spell: 'execute',
    tier: 'elite',
    name: 'Keener Edge',
    describe: (_rank, count = 1) => `+${KEENER_EDGE * count}% damage.`,
    patch: edgeLine,
  },
  {
    id: 'lowerBar',
    spell: 'execute',
    tier: 'elite',
    name: 'Lower Bar',
    describe: (_rank, count = 1) => `+${pct(LOWER_BAR * count)}% to the kill threshold.`,
    patch: finishing,
  },
  {
    id: 'wideRites',
    spell: 'execute',
    tier: 'elite',
    name: 'Wide Rites',
    requires: 'lastRites',
    describe: (_rank, count = 1) =>
      `+${(WIDE_RITES * count).toFixed(1)} tiles to Last Rites' ${LAST_RITES_REACH}.`,
    patch: counted,
  },

  // Tripwire: legendaries
  {
    id: 'perimeter',
    spell: 'tripwire',
    tier: 'legendary',
    name: 'Perimeter',
    describe: () =>
      `A ${RING_RADIUS}-tile ring around the party that lasts the whole area. Each enemy that crosses it is marked and slowed.`,
    patch: perimeter,
    effect: PERIMETER,
  },
  {
    id: 'reversal',
    spell: 'tripwire',
    tier: 'legendary',
    name: 'Reversal',
    damage: true,
    describe: (rank) =>
      `A triggered trap blasts the whole pack for ${blastRatio(rank)}%, stuns it ${BLAST_STUN} s, and gives every merc a free hit on it.`,
    patch: tuned,
  },
  {
    id: 'snapline',
    spell: 'tripwire',
    tier: 'legendary',
    name: 'Snapline',
    describe: () => 'A triggered trap casts Pursue on that enemy, from any distance.',
    patch: tuned,
  },
  // Tripwire: common lines
  {
    id: 'tightWire',
    spell: 'tripwire',
    tier: 'common',
    name: 'Tight Wire',
    describe: (_rank, count = 1) => `+${TIGHT_WIRE * count}% slow.`,
    patch: tuned,
  },
  {
    id: 'longSnag',
    spell: 'tripwire',
    tier: 'common',
    name: 'Long Snag',
    describe: (_rank, count = 1) => `+${(LONG_SNAG * count).toFixed(1)} s of slow.`,
    patch: tuned,
  },
  {
    id: 'quickSet',
    spell: 'tripwire',
    tier: 'common',
    name: 'Quick Set',
    describe: (_rank, count = 1) => `-${pct(1 - 0.9 ** count)}% cooldown.`,
    patch: cooldownLine(0.1),
  },
  {
    id: 'blastCharge',
    spell: 'tripwire',
    tier: 'common',
    name: 'Blast Charge',
    damage: true,
    describe: (_rank, count = 1) => `+${BLAST_CHARGE * count}% Reversal damage.`,
    patch: counted,
  },
  {
    id: 'wideRing',
    spell: 'tripwire',
    tier: 'common',
    name: 'Wide Ring',
    requires: 'perimeter',
    describe: (_rank, count = 1) =>
      `+${(WIDE_RING * count).toFixed(1)} tiles to the ${RING_RADIUS}-tile ring.`,
    patch: counted,
  },
  // Tripwire: elite lines
  {
    id: 'tighterWire',
    spell: 'tripwire',
    tier: 'elite',
    name: 'Tighter Wire',
    describe: (_rank, count = 1) => `+${TIGHTER_WIRE * count}% slow.`,
    patch: tuned,
  },
  {
    id: 'longerSnag',
    spell: 'tripwire',
    tier: 'elite',
    name: 'Longer Snag',
    describe: (_rank, count = 1) => `+${(LONGER_SNAG * count).toFixed(1)} s of slow.`,
    patch: tuned,
  },
  {
    id: 'stunningBlast',
    spell: 'tripwire',
    tier: 'elite',
    name: 'Stunning Blast',
    damage: true,
    describe: (_rank, count = 1) => `+${(STUNNING_BLAST * count).toFixed(1)} s to Reversal's stun.`,
    patch: counted,
  },

  // Pursue: legendaries
  {
    id: 'hound',
    spell: 'pursue',
    tier: 'legendary',
    name: 'Hound',
    describe: () =>
      `Chains through every marked enemy on the field, at ${pct(HOUND_SHARE)}% damage each.`,
    patch: hound,
  },
  {
    id: 'packHunt',
    spell: 'pursue',
    tier: 'legendary',
    name: 'Pack Hunt',
    describe: () => 'Every melee merc leaps in with the Warden.',
    patch: packHunt,
  },
  {
    id: 'deathWarrant',
    spell: 'pursue',
    tier: 'legendary',
    name: 'Death Warrant',
    describe: () =>
      `Landing on a marked enemy below ${pct(DEATH_WARRANT_BELOW)}% health casts Execute.`,
    patch: deathWarrant,
  },
  // Pursue: common lines
  {
    id: 'hardLanding',
    spell: 'pursue',
    tier: 'common',
    name: 'Hard Landing',
    describe: (_rank, count = 1) => `+${HARD_LANDING * count}% damage.`,
    patch: landingLine,
  },
  {
    id: 'jarringLeap',
    spell: 'pursue',
    tier: 'common',
    name: 'Jarring Leap',
    describe: (_rank, count = 1) => `+${JARRING_LEAP * count} stun buildup.`,
    patch: stunLine(JARRING_LEAP),
  },
  {
    id: 'longLeap',
    spell: 'pursue',
    tier: 'common',
    name: 'Long Leap',
    describe: (_rank, count = 1) => `+${(LONG_LEAP * count).toFixed(1)} tiles of reach.`,
    patch: longLeap,
  },
  {
    id: 'quickLeap',
    spell: 'pursue',
    tier: 'common',
    name: 'Quick Leap',
    describe: (_rank, count = 1) => `-${pct(1 - 0.9 ** count)}% cooldown.`,
    patch: cooldownLine(0.1),
  },
  {
    id: 'longScent',
    spell: 'pursue',
    tier: 'common',
    name: 'Long Scent',
    requires: 'hound',
    describe: (_rank, count = 1) => `+${pct(LONG_SCENT * count)}% to Hound's ${pct(HOUND_SHARE)}%.`,
    patch: counted,
  },
  // Pursue: elite lines
  {
    id: 'harderLanding',
    spell: 'pursue',
    tier: 'elite',
    name: 'Harder Landing',
    describe: (_rank, count = 1) => `+${HARDER_LANDING * count}% damage.`,
    patch: landingLine,
  },
  {
    id: 'stunningLeap',
    spell: 'pursue',
    tier: 'elite',
    name: 'Stunning Leap',
    describe: (_rank, count = 1) => `+${STUNNING_LEAP * count} stun buildup.`,
    patch: stunLine(STUNNING_LEAP),
  },
  {
    id: 'lastBreath',
    spell: 'pursue',
    tier: 'elite',
    name: 'Last Breath',
    requires: 'deathWarrant',
    describe: (_rank, count = 1) =>
      `+${pct(LAST_BREATH * count)}% to the ${pct(DEATH_WARRANT_BELOW)}% that casts Execute, to 100% at most.`,
    patch: counted,
  },
];

export default WARDEN_UPGRADES;
