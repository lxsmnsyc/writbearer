import type { Lifecycle } from '../../../core/lifecycle';
import { EventPriority } from '../../../core/event-emitter';
import type { Tier, Upgrade } from '../../../sim/builds';
import { castLinked, countOf } from '../../../sim/links';
import { SimEvents } from '../../../sim/events';
import { ARROW_SPEED, strike } from '../../../sim/sim';
import type { Passive, Skill } from '../../../sim/skill';
import { ROOTED, SHOCK } from '../../../sim/statuses';
import type { Trap } from '../../../sim/trap';
import { canTarget } from '../../../sim/targeting';
import { DamageFlags, DamagePriority, Element, Range, Rank, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import { type Zone, setZone, within } from '../../../sim/zone';
import listen from '../../passives';
import { ROD_RADIUS, around, chargedRatio, rodRatio, rodTime, snareTime, trap } from '../../ranger';
import { PIERCE_WIDTH, isElite, rankOf } from '../../skills';

// The Ranger's 12 covenants and its common and elite lines, from
// docs/design/16-builds.md. Numbers are first guesses.
//
// Each spell has one release that reads what the unit holds with `countOf`,
// so the covenants and lines of a spell stack and none replaces another.
// With nothing held, a release does what the base spell does.

const count = countOf;
const holds = (u: Unit, id: string): boolean => count(u, id) > 0;

// ---------- Snare ----------

const SNARE_REACH = 7;
const MINEFIELD_TRAPS = 6;
const MINEFIELD_RADIUS = 2.5;
const minefieldRatio = (rank: number): number => 80 + 6 * rank;
const LURE_REACH = 10;
const baitTime = (rank: number): number => 3 + rank * 0.25;

// The awake enemy nearest the bearer that is coming for it, within the snare's reach
function coming(u: Unit): Unit | null {
  const bearer = u.sim.bearer;
  if (!bearer?.alive) {
    return null;
  }
  const reach = SNARE_REACH + 0.6 * count(u, 'longThrow');
  let best: Unit | null = null;
  for (const e of u.sim.living(Side.Monster)) {
    const d = e.distanceTo(bearer);
    if (e.aware && e.target === bearer && d <= reach && d > 1.5 && canTarget(u, e)) {
      if (!best || d < best.distanceTo(bearer)) {
        best = e;
      }
    }
  }
  return best;
}

const rootTime = (u: Unit): number =>
  snareTime(rankOf(u, 'snare')) + 0.15 * count(u, 'tightJaws') + 0.3 * count(u, 'tighterJaws');

// The snares each Ranger has laid, with when each was first seen gone. A sprung
// trap stays listed for a second, so every effect watching it sees it once.
const laid = new WeakMap<Unit, Map<Trap, number | null>>();

// Lays a root trap and notes it. A plain snare keeps the life it has always had.
function lay(u: Unit, at: { x: number; z: number }, skill: string): void {
  trap(u, at, skill, rootTime(u));
  const last = u.sim.traps.at(-1);
  if (last) {
    if (skill === 'snare') {
      last.life = 20;
    }
    const mine = laid.get(u) ?? new Map<Trap, number | null>();
    laid.set(u, mine);
    for (const [t, gone] of mine) {
      if (gone !== null && u.sim.time - gone > 1) {
        mine.delete(t);
      }
    }
    mine.set(last, null);
  }
}

// Calls `fn` once for each trap of the unit that was sprung, with the foe it
// rooted: the one carrying ROOTED from the unit, nearest the trap
function watchTraps(unit: Unit, fn: (t: Trap, victim: Unit) => void): Lifecycle {
  const handled = new WeakSet<Trap>();
  return listen(unit.sim, SimEvents.Tick, EventPriority.Post, () => {
    const { sim } = unit;
    const mine = laid.get(unit);
    for (const [t, gone] of mine ?? []) {
      if (sim.traps.includes(t)) {
        continue;
      }
      if (gone === null) {
        mine?.set(t, sim.time);
      }
      if (handled.has(t)) {
        continue;
      }
      handled.add(t);
      if (!t.sprung) {
        continue;
      }
      let victim: Unit | null = null;
      for (const e of sim.foes(unit.side)) {
        const rooted = e.statuses.get(ROOTED.id);
        if (rooted?.source !== unit) {
          continue;
        }
        const d = Math.hypot(e.x - t.x, e.z - t.z);
        if (!victim || d < Math.hypot(victim.x - t.x, victim.z - t.z)) {
          victim = e;
        }
      }
      if (victim) {
        fn(t, victim);
      }
    }
  });
}

// The decoys each Ranger has dropped and not yet seen end
const decoys = new WeakMap<Unit, Set<Zone>>();

function dropDecoy(u: Unit, e: Unit): void {
  const { sim } = u;
  const bearer = sim.bearer;
  if (!bearer) {
    return;
  }
  // Two tiles beyond the enemy, away from the bearer
  const d = e.distanceTo(bearer) || 1;
  let x = e.x + ((e.x - bearer.x) / d) * 2;
  let z = e.z + ((e.z - bearer.z) / d) * 2;
  if (sim.nav && !sim.nav.walkable(x, z)) {
    x = e.x;
    z = e.z;
  }
  const zone = setZone(sim, {
    kind: 'bait',
    owner: u,
    x,
    z,
    r: 0.6,
    life: baitTime(rankOf(u, 'snare')),
    element: Element.Neutral,
    lure: LURE_REACH + 0.8 * count(u, 'loudLure'),
  });
  const mine = decoys.get(u) ?? new Set<Zone>();
  decoys.set(u, mine);
  mine.add(zone);
}

// A ring is laid again by each cast, so only a plain snare waits for the last to go
const snareWants: Skill['wants'] = (u, _target, sim) =>
  coming(u) !== null &&
  (holds(u, 'minefield') || !sim.traps.some((t) => t.owner === u && t.skill === 'snare'));

const snareRelease: Skill['release'] = (u, _target, sim) => {
  const e = coming(u);
  const bearer = sim.bearer;
  if (!e || !bearer) {
    return;
  }
  if (holds(u, 'minefield')) {
    // The ring replaces the last one
    for (let i = sim.traps.length - 1; i >= 0; i--) {
      if (sim.traps[i].owner === u && sim.traps[i].skill === 'minefield') {
        sim.traps.splice(i, 1);
      }
    }
    // A part of Spare Jaws (a half-size card) adds no trap until it is whole
    const n = MINEFIELD_TRAPS + Math.floor(count(u, 'spareJaws'));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const at = {
        x: bearer.x + Math.cos(a) * MINEFIELD_RADIUS,
        z: bearer.z + Math.sin(a) * MINEFIELD_RADIUS,
      };
      if (!sim.nav || sim.nav.walkable(at.x, at.z)) {
        lay(u, at, 'minefield');
      }
    }
  } else {
    // A step ahead of the enemy, on its way to the bearer
    const dx = bearer.x - e.x;
    const dz = bearer.z - e.z;
    const d = Math.hypot(dx, dz) || 1;
    const step = Math.min(1.2, d / 2);
    lay(u, { x: e.x + (dx / d) * step, z: e.z + (dz / d) * step }, 'snare');
  }
  if (holds(u, 'lure')) {
    dropDecoy(u, e);
  }
};

const SNARE_PATCH: Partial<Skill> = { wants: snareWants, release: snareRelease };

/** Each Minefield snare bites the enemy it catches. */
const MINEFIELD: Passive = {
  id: 'minefield',
  setup: (unit) =>
    watchTraps(unit, (t, victim) => {
      if (t.skill === 'minefield' && unit.alive) {
        strike(unit, victim, {
          range: Range.Ranged,
          ratio: minefieldRatio(rankOf(unit, 'snare')) + 7 * count(unit, 'barbedJaws'),
          flags: DamageFlags.Skill,
        });
      }
    }),
};

/** When the decoy ends, it roots every non-boss enemy within its draw. */
const LURE: Passive = {
  id: 'lure',
  setup: (unit) =>
    listen(unit.sim, SimEvents.Tick, EventPriority.Post, () => {
      const { sim } = unit;
      for (const zone of decoys.get(unit) ?? []) {
        if (sim.zones.includes(zone)) {
          continue;
        }
        decoys.get(unit)?.delete(zone);
        if (zone.life > 0 || !unit.alive) {
          continue;
        }
        for (const e of around(sim, zone, zone.lure ?? LURE_REACH, unit)) {
          if (e.rank !== Rank.Boss) {
            e.addStatus(ROOTED, unit, rootTime(unit));
          }
        }
      }
    }),
};

/** A snared enemy is struck by a free Lightning Rod. */
const LIVE_WIRE: Passive = {
  id: 'liveWire',
  setup: (unit) =>
    watchTraps(unit, (_t, victim) => {
      if (unit.alive && victim.alive) {
        castLinked(unit, 'lightningRod', victim);
      }
    }),
};

// ---------- Lightning Rod ----------

const STORM_RADIUS = 40;
const STORM_EVERY = 0.5;

// The storms each Ranger has called, and when each strikes next
const storms = new WeakMap<Zone, number>();

const strikeRatio = (u: Unit): number =>
  rodRatio(rankOf(u, 'lightningRod')) + 3 * count(u, 'hotRod') + 6 * count(u, 'hotterRod');

// Plants the rod's field at a spot
function plantField(u: Unit, at: { x: number; z: number }): void {
  const rank = rankOf(u, 'lightningRod');
  const storm = holds(u, 'thunderstorm');
  const zone = setZone(u.sim, {
    kind: 'lightningRod',
    owner: u,
    x: at.x,
    z: at.z,
    r: storm ? STORM_RADIUS : ROD_RADIUS + 0.2 * count(u, 'wideRod') + 0.4 * count(u, 'widerRod'),
    life: rodTime(rank) + 0.5 * count(u, 'longStorm') + count(u, 'longerStorm'),
    element: Element.Storm,
    // A storm strikes at random, by the tick below, and not each unit a second
    pulse: storm
      ? undefined
      : (e) => {
          if (e.side !== u.side && u.alive && canTarget(u, e)) {
            strike(u, e, {
              range: Range.Ranged,
              element: Element.Storm,
              ratio: strikeRatio(u),
              flags: DamageFlags.Skill | DamageFlags.AoE,
            });
          }
        },
  });
  if (storm) {
    storms.set(zone, u.sim.time + STORM_EVERY);
  }
}

const rodRelease: Skill['release'] = (u, target) => {
  if (target) {
    plantField(u, target);
  }
};

const ROD_PATCH: Partial<Skill> = { release: rodRelease };

/** Every half second a storm strikes one random enemy. */
const THUNDERSTORM: Passive = {
  id: 'thunderstorm',
  setup: (unit) =>
    listen(unit.sim, SimEvents.Tick, EventPriority.Post, () => {
      const { sim } = unit;
      const every = STORM_EVERY * 0.92 ** count(unit, 'fastStrikes');
      for (const zone of sim.zones) {
        const next = storms.get(zone);
        if (zone.owner !== unit || next === undefined || sim.time < next || !unit.alive) {
          continue;
        }
        storms.set(zone, sim.time + every);
        const foes = around(sim, zone, zone.r, unit);
        if (foes.length > 0) {
          strike(unit, sim.rng.pick(foes), {
            range: Range.Ranged,
            element: Element.Storm,
            ratio: strikeRatio(unit),
            flags: DamageFlags.Skill | DamageFlags.AoE,
          });
        }
      }
    }),
};

/** An ally's Storm hit inside the field arcs to every other enemy in it. */
const CONDUCTOR: Passive = {
  id: 'conductor',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      const { sim } = unit;
      // Area hits, the rod's and the arcs' own, do not arc again
      if (
        event.element !== Element.Storm ||
        event.source.side !== unit.side ||
        event.target.side === unit.side ||
        event.flags & DamageFlags.AoE ||
        !unit.alive
      ) {
        return;
      }
      const field = sim.zones.find(
        (z) => z.owner === unit && z.kind === 'lightningRod' && within(z, event.target),
      );
      if (!field) {
        return;
      }
      for (const e of around(sim, field, field.r, unit)) {
        if (e !== event.target) {
          strike(unit, e, {
            range: Range.Ranged,
            element: Element.Storm,
            ratio: strikeRatio(unit),
            flags: DamageFlags.Skill | DamageFlags.AoE,
          });
        }
      }
    }),
};

/** An enemy that dies in the field leaves a snare. */
const GROUNDING: Passive = {
  id: 'grounding',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDies, EventPriority.Post, (event) => {
      const dead = event.source;
      if (
        dead.side === unit.side ||
        !unit.alive ||
        !unit.sim.zones.some(
          (z) => z.owner === unit && z.kind === 'lightningRod' && within(z, dead),
        )
      ) {
        return;
      }
      castLinked(unit, 'snare');
    }),
};

// ---------- Aimed Shot ----------

const aimedBase = (rank: number): number => 200 + rank * 15;
const RAIL_RANGE = 40;
const VOLLEY_SIGHT = 12;

const aimedRelease: Skill['release'] = (u, target, sim) => {
  if (!target?.alive) {
    return;
  }
  const rank = rankOf(u, 'aimedShot');
  const base = aimedBase(rank);
  const ratio = (base + 17 * count(u, 'trueAim') + 34 * count(u, 'truerAim')) / base;
  const flags = DamageFlags.Skill | DamageFlags.Projectile;
  const shoot = (at: Unit, bolt: boolean): void => {
    let bolted = false;
    const onHit = (hit: Unit): void => {
      // One rod where the shot lands
      if (bolt && !bolted) {
        bolted = true;
        castLinked(u, 'lightningRod', hit);
      }
    };
    if (holds(u, 'railshot')) {
      // Through everything in the line, to the edge of the screen
      sim.fire(u, at, {
        speed: ARROW_SPEED * 1.6,
        distance: RAIL_RANGE,
        radius: PIERCE_WIDTH,
        pierce: true,
        skill: 'aimedShot',
        options: { range: Range.Ranged, ratio: ratio * base, flags },
        onHit,
      });
    } else {
      sim.fire(u, at, {
        speed: ARROW_SPEED * 1.3,
        homing: true,
        skill: 'aimedShot',
        options: { range: Range.Ranged, ratio: ratio * base, flags },
        onHit,
      });
    }
  };
  // Before the party is noticed, every unseen elite in sight gets an arrow too
  const volley = holds(u, 'openingVolley') && !target.aware;
  shoot(target, holds(u, 'rodBolt'));
  if (volley) {
    for (const e of sim.living(Side.Monster)) {
      const seen = e !== target && !e.aware && isElite(e) && canTarget(u, e);
      if (seen && e.distanceTo(u) <= VOLLEY_SIGHT) {
        shoot(e, false);
      }
    }
  }
};

const AIMED_PATCH: Partial<Skill> = { release: aimedRelease };

// ---------- Charged Arrow ----------

const CHAIN_REACH = 3;
const CHAIN_SHARE = 150;
const CHAINING_REACH = 4;
const BLAST_RATIO = 200;
const BLAST_RADIUS = 3;
const BLAST_BUILDUP = 40;

// Sets off a shocked enemy: every other enemy near it is hit and builds up
// Shock, and any of those that is Shocked goes off in turn, once each.
function blast(u: Unit, from: Unit, done: Set<Unit>): void {
  done.add(from);
  const ratio = BLAST_RATIO + 16 * count(u, 'bigBang');
  const radius = BLAST_RADIUS + 0.5 * count(u, 'wideBang');
  const hit = around(u.sim, from, radius, u).filter((e) => e !== from);
  for (const e of hit) {
    strike(u, e, {
      range: Range.Ranged,
      element: Element.Storm,
      ratio,
      flags: DamageFlags.Skill | DamageFlags.AoE,
      buildup: [{ status: SHOCK, amount: BLAST_BUILDUP }],
    });
  }
  for (const e of hit) {
    if (e.alive && !done.has(e) && e.statuses.has(SHOCK.id)) {
      blast(u, e, done);
    }
  }
}

const chargedRelease: Skill['release'] = (u, target, sim) => {
  if (!target?.alive) {
    return;
  }
  const arcs = count(u, 'longArc') * 0.25 + count(u, 'longerArc') * 0.5;
  const options = {
    range: Range.Ranged,
    element: Element.Storm,
    ratio:
      chargedRatio(rankOf(u, 'chargedArrow')) +
      8 * count(u, 'highCharge') +
      16 * count(u, 'higherCharge'),
    flags: DamageFlags.Skill | DamageFlags.Projectile,
  };
  const share = (CHAIN_SHARE + 12 * count(u, 'strongLeap')) / 100;
  const chaining = holds(u, 'chainLightning');
  const reach = (chaining ? CHAINING_REACH : CHAIN_REACH) + arcs;
  const overload = holds(u, 'overload');

  // One arrow, and the leaps from where it lands
  const loose = (at: Unit): void => {
    sim.fire(u, at, {
      speed: ARROW_SPEED,
      homing: true,
      skill: 'chargedArrow',
      options,
      onHit: (first) => {
        if (overload && first.statuses.has(SHOCK.id)) {
          blast(u, first, new Set());
        }
        const seen = new Set<Unit>([first]);
        const leap = (from: Unit, ratio: number): void => {
          const next = around(sim, from, reach, u)
            .filter((e) => !seen.has(e))
            .sort((a, b) => a.distanceTo(from) - b.distanceTo(from))
            .at(0);
          if (!next) {
            return;
          }
          seen.add(next);
          sim.chain(u, from, next, {
            speed: ARROW_SPEED * 2,
            skill: 'chargedArrow',
            options: { ...options, ratio },
            onHit: chaining
              ? (hit) => {
                  leap(hit, ratio);
                }
              : undefined,
          });
        };
        leap(first, options.ratio * share);
      },
    });
  };
  if (holds(u, 'stormOfArrows')) {
    for (const e of around(sim, u, u.kit.reach, u)) {
      loose(e);
    }
  } else {
    loose(target);
  }
};

const CHARGED_PATCH: Partial<Skill> = { release: chargedRelease };

// ---------- The lines ----------

// A line's text at a count: its first number, as the held copies make it. A cut
// takes its share off what is left each time, so it compounds.
function total(text: string, n: number): string {
  return text.replace(/(\d+(?:\.\d+)?)(%?)/, (_all, num: string, pct: string) => {
    const step = Number(num);
    const cut = text.startsWith('-') && pct === '%';
    const sum = cut ? 100 * (1 - (1 - step / 100) ** n) : step * n;
    return `${Math.round(sum * 100) / 100}${pct}`;
  });
}

// A common or elite line: a number of one spell, grown once for each time it is held
function line(
  spell: string,
  tier: Tier,
  id: string,
  name: string,
  text: string,
  patch: Upgrade['patch'],
  more: Pick<Upgrade, 'damage' | 'requires'> = {},
): Upgrade {
  return { id, spell, tier, name, describe: (_rank, n = 1) => total(text, n), patch, ...more };
}

// What a line takes off a number of the spell, as a share of what is left
const less =
  (share: number, key: 'cooldown' | 'windup' | 'cost', base: Partial<Skill>) =>
  (spell: Skill, n: number): Partial<Skill> => ({ ...base, [key]: spell[key] * (1 - share) ** n });

const SNARE_LINES: Upgrade[] = [
  line('snare', 'common', 'tightJaws', 'Tight Jaws', '+0.15 seconds of root.', SNARE_PATCH),
  line(
    'snare',
    'common',
    'rgQuickSet',
    'Quick Set',
    '-8% cooldown.',
    less(0.08, 'cooldown', SNARE_PATCH),
  ),
  line('snare', 'common', 'longThrow', 'Long Throw', '+0.6 tiles of reach.', SNARE_PATCH),
  line('snare', 'common', 'barbedJaws', 'Barbed Jaws', '+7% Minefield damage.', SNARE_PATCH, {
    damage: true,
  }),
  line('snare', 'common', 'loudLure', 'Loud Lure', "+0.8 tiles to the decoy's draw.", SNARE_PATCH, {
    requires: 'lure',
  }),
  line('snare', 'elite', 'tighterJaws', 'Tighter Jaws', '+0.3 seconds of root.', SNARE_PATCH),
  line(
    'snare',
    'elite',
    'quickerSet',
    'Quicker Set',
    '-16% cooldown.',
    less(0.16, 'cooldown', SNARE_PATCH),
  ),
  line('snare', 'elite', 'spareJaws', 'Spare Jaws', '+1 snare in the ring.', SNARE_PATCH, {
    damage: true,
  }),
];

const ROD_LINES: Upgrade[] = [
  line('lightningRod', 'common', 'hotRod', 'Hot Rod', '+3% strike damage a second.', ROD_PATCH),
  line('lightningRod', 'common', 'longStorm', 'Long Storm', '+0.5 seconds of field.', ROD_PATCH),
  line('lightningRod', 'common', 'wideRod', 'Wide Rod', '+0.2 tiles of radius.', ROD_PATCH),
  line(
    'lightningRod',
    'common',
    'quickRod',
    'Quick Rod',
    '-8% cooldown.',
    less(0.08, 'cooldown', ROD_PATCH),
  ),
  line(
    'lightningRod',
    'common',
    'fastStrikes',
    'Fast Strikes',
    '-8% of the time between strikes.',
    ROD_PATCH,
    {
      requires: 'thunderstorm',
    },
  ),
  line(
    'lightningRod',
    'elite',
    'hotterRod',
    'Hotter Rod',
    '+6% strike damage a second.',
    ROD_PATCH,
  ),
  line('lightningRod', 'elite', 'longerStorm', 'Longer Storm', '+1 second of field.', ROD_PATCH),
  line('lightningRod', 'elite', 'widerRod', 'Wider Rod', '+0.4 tiles of radius.', ROD_PATCH),
];

const AIMED_LINES: Upgrade[] = [
  line('aimedShot', 'common', 'trueAim', 'True Aim', '+17% damage.', AIMED_PATCH),
  line(
    'aimedShot',
    'common',
    'steadyHands',
    'Steady Hands',
    '-8% windup.',
    less(0.08, 'windup', AIMED_PATCH),
  ),
  line(
    'aimedShot',
    'common',
    'quickNock',
    'Quick Nock',
    '-8% cooldown.',
    less(0.08, 'cooldown', AIMED_PATCH),
  ),
  line(
    'aimedShot',
    'common',
    'lightDraw',
    'Light Draw',
    '-8% mana.',
    less(0.08, 'cost', AIMED_PATCH),
  ),
  line('aimedShot', 'elite', 'truerAim', 'Truer Aim', '+34% damage.', AIMED_PATCH),
  line(
    'aimedShot',
    'elite',
    'steadierHands',
    'Steadier Hands',
    '-16% windup.',
    less(0.16, 'windup', AIMED_PATCH),
  ),
];

const CHARGED_LINES: Upgrade[] = [
  line('chargedArrow', 'common', 'highCharge', 'High Charge', '+8% damage.', CHARGED_PATCH),
  line(
    'chargedArrow',
    'common',
    'longArc',
    'Long Arc',
    '+0.25 tiles of chain reach.',
    CHARGED_PATCH,
  ),
  line(
    'chargedArrow',
    'common',
    'strongLeap',
    'Strong Leap',
    "+12% to the chain's 150% share.",
    CHARGED_PATCH,
  ),
  line(
    'chargedArrow',
    'common',
    'quickDraw',
    'Quick Draw',
    '-8% cooldown.',
    less(0.08, 'cooldown', CHARGED_PATCH),
  ),
  line('chargedArrow', 'common', 'bigBang', 'Big Bang', '+16% to the 200% blast.', CHARGED_PATCH, {
    requires: 'overload',
  }),
  line('chargedArrow', 'elite', 'higherCharge', 'Higher Charge', '+16% damage.', CHARGED_PATCH),
  line(
    'chargedArrow',
    'elite',
    'longerArc',
    'Longer Arc',
    '+0.5 tiles of chain reach.',
    CHARGED_PATCH,
  ),
  line(
    'chargedArrow',
    'elite',
    'wideBang',
    'Wide Bang',
    '+0.5 tiles to the 3-tile blast.',
    CHARGED_PATCH,
    {
      requires: 'overload',
    },
  ),
];

// ---------- The covenants ----------

const COVENANTS: Upgrade[] = [
  {
    id: 'minefield',
    spell: 'snare',
    tier: 'covenant',
    name: 'Minefield',
    damage: true,
    describe: (rank) =>
      `Lays ${MINEFIELD_TRAPS} snares in a ring around the bearer, renewed on each cast. Each roots and bites for ${minefieldRatio(rank)}% damage.`,
    patch: SNARE_PATCH,
    effect: MINEFIELD,
  },
  {
    id: 'lure',
    spell: 'snare',
    tier: 'covenant',
    name: 'Lure',
    describe: (rank) =>
      `Also drops a decoy for ${baitTime(rank)} seconds that draws every non-boss within ${LURE_REACH} tiles, and roots them all when it ends.`,
    patch: SNARE_PATCH,
    effect: LURE,
  },
  {
    id: 'liveWire',
    spell: 'snare',
    tier: 'covenant',
    name: 'Live Wire',
    describe: () => 'A snared enemy is struck by a free Lightning Rod.',
    // The snare release notes each snare it lays, which the effect watches
    patch: SNARE_PATCH,
    effect: LIVE_WIRE,
  },
  {
    id: 'thunderstorm',
    spell: 'lightningRod',
    tier: 'covenant',
    name: 'Thunderstorm',
    describe: () =>
      `The field covers the whole area and strikes a random enemy every ${STORM_EVERY} seconds.`,
    patch: ROD_PATCH,
    effect: THUNDERSTORM,
  },
  {
    id: 'conductor',
    spell: 'lightningRod',
    tier: 'covenant',
    name: 'Conductor',
    describe: () =>
      `An ally's Storm hit on an enemy inside the field arcs to every other enemy in it for the rod's strike damage.`,
    effect: CONDUCTOR,
  },
  {
    id: 'grounding',
    spell: 'lightningRod',
    tier: 'covenant',
    name: 'Grounding',
    describe: () => 'An enemy that dies in the field leaves a free Snare.',
    effect: GROUNDING,
  },
  {
    id: 'railshot',
    spell: 'aimedShot',
    tier: 'covenant',
    name: 'Railshot',
    describe: () => 'The arrow pierces everything in a line to the edge of the screen.',
    patch: AIMED_PATCH,
  },
  {
    id: 'openingVolley',
    spell: 'aimedShot',
    tier: 'covenant',
    name: 'Opening Volley',
    describe: () => 'Before the party is noticed, also fires at every elite and captain in sight.',
    patch: AIMED_PATCH,
  },
  {
    id: 'rodBolt',
    spell: 'aimedShot',
    tier: 'covenant',
    name: 'Rod Bolt',
    describe: () => 'Plants a free Lightning Rod where the shot lands.',
    patch: AIMED_PATCH,
  },
  {
    id: 'chainLightning',
    spell: 'chargedArrow',
    tier: 'covenant',
    name: 'Chain Lightning',
    describe: () => `The chain keeps jumping while a new target is within ${CHAINING_REACH} tiles.`,
    patch: CHARGED_PATCH,
  },
  {
    id: 'stormOfArrows',
    spell: 'chargedArrow',
    tier: 'covenant',
    name: 'Storm of Arrows',
    describe: () => 'Fires one arrow at every enemy in reach.',
    patch: CHARGED_PATCH,
  },
  {
    id: 'overload',
    spell: 'chargedArrow',
    tier: 'covenant',
    name: 'Overload',
    describe: () =>
      `A Shocked target explodes for ${BLAST_RATIO}% damage and ${BLAST_BUILDUP} Shock buildup within ${BLAST_RADIUS} tiles, which can set off the next Shocked enemy.`,
    patch: CHARGED_PATCH,
  },
];

const RANGER_UPGRADES: Upgrade[] = [
  ...COVENANTS,
  ...SNARE_LINES,
  ...ROD_LINES,
  ...AIMED_LINES,
  ...CHARGED_LINES,
];

export default RANGER_UPGRADES;
