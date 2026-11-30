import { EventPriority } from '../../../core/event-emitter';
import type { Upgrade } from '../../../sim/builds';
import { castLinked, countOf } from '../../../sim/links';
import { SimEvents } from '../../../sim/events';
import knockback from '../../../sim/knockback';
import type Sim from '../../../sim/sim';
import { strike } from '../../../sim/sim';
import type { Passive, Skill } from '../../../sim/skill';
import type { ActiveStatus } from '../../../sim/status';
import { PETRIFY, ROOTED, SHIELD_WALL, STUN, SUNDERED, TAUNTED } from '../../../sim/statuses';
import { hostiles } from '../../../sim/targeting';
import { DamageFlags, DamageKind, DamagePriority, Element, Range, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import { setZone } from '../../../sim/zone';
import listen from '../../passives';
import { rankOf } from '../../skills';
import { CHALLENGE_RADIUS, challengeTime, crushEarth, crushRatio, taunt } from '../../vanguard';

// The Vanguard's 12 legendaries and its common and elite lines, from
// docs/design/16-builds.md. Numbers are first guesses. A line reads its count
// with `countOf` where it runs, so lines stack with no cap.

const n = countOf;

// A share left after `count` cuts of `share` each, never 0
const left = (share: number, count: number): number => (1 - share) ** count;

const floorAt = (value: number, min: number): number => Math.max(min, value);

// ---------- Intercept ----------

// Base numbers of the spell, which src/content/vanguard.ts keeps private
const interceptReach = (rank: number): number => 4 + rank * 0.5;
const OATH_RANGE = 6;
const OATH_COOLDOWN = 4;
const BULLDOZE_RATIO = 120;
const BULLDOZE_PER_RANK = 10;
const BULLDOZE_PUSH = 3;
const BULLDOZE_STUN = 1;
// How close to the dash an enemy must stand to be run through
const DASH_WIDTH = 0.9;

// The enemy nearest the bearer that is going for it.
function threatToBearer(u: Unit): Unit | null {
  const bearer = u.sim.bearer;
  if (!bearer?.alive) {
    return null;
  }
  const threats = u.sim
    .living(Side.Monster)
    .filter((e) => e.target === bearer && e.distanceTo(bearer) <= 4)
    .sort((a, b) => a.distanceTo(bearer) - b.distanceTo(bearer));
  return threats.at(0) ?? null;
}

// Intercept reaches farther by the Long Stride and Longer Stride lines. Both lines
// share this patch and read the total, so they add.
const reachLine = (spell: Skill): Partial<Skill> => ({
  wants(u, target, sim) {
    if (spell.wants(u, target, sim)) {
      return true;
    }
    const extra = 0.5 * n(u, 'vgLongStride') + n(u, 'vgLongerStride');
    const bearer = sim.bearer;
    return (
      threatToBearer(u) !== null &&
      bearer !== null &&
      u.distanceTo(bearer) > 1.5 &&
      u.distanceTo(bearer) <= interceptReach(rankOf(u, 'intercept')) + extra
    );
  },
});

const bulldozeRatio = (u: Unit): number =>
  BULLDOZE_RATIO +
  BULLDOZE_PER_RANK * rankOf(u, 'intercept') +
  13 * n(u, 'vgRam') +
  26 * n(u, 'vgBatteringRam');

// Runs the dash and reports where it began
function dashed(spell: Skill, u: Unit, target: Unit | null, sim: Sim): { x: number; z: number } {
  const x = u.x;
  const z = u.z;
  spell.release(u, target, sim);
  return { x, z };
}

/**
 * The dash hits every enemy in its path, knocks each 3 tiles away from the
 * bearer and stuns it 1 second.
 */
const bulldoze = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    const { x, z } = dashed(spell, u, target, sim);
    const lx = u.x - x;
    const lz = u.z - z;
    const length = Math.hypot(lx, lz);
    if (length === 0) {
      return;
    }
    const bearer = sim.bearer;
    for (const e of hostiles(u)) {
      const along = ((e.x - x) * lx + (e.z - z) * lz) / length;
      const across = ((e.x - x) * lz - (e.z - z) * lx) / length;
      if (along < 0 || along > length || Math.abs(across) > DASH_WIDTH) {
        continue;
      }
      strike(u, e, {
        range: Range.Melee,
        ratio: bulldozeRatio(u),
        flags: DamageFlags.Skill | DamageFlags.AoE,
      });
      if (!e.alive) {
        continue;
      }
      knockback(u, e, bearer ?? { x, z }, BULLDOZE_PUSH);
      e.addStatus(STUN, u, BULLDOZE_STUN);
    }
  },
});

// When each Vanguard last Intercepted for each enemy, in sim time, for one area
const OATH_SEEN = new WeakMap<Unit, { area: number; seen: Map<Unit, number> }>();

/**
 * When an enemy within 6 tiles starts a blow on the bearer, the Vanguard
 * Intercepts by itself, once per enemy every 4 seconds.
 */
const OATHBOUND: Passive = {
  id: 'oathbound',
  setup: (unit) =>
    listen(unit.sim, SimEvents.Tick, EventPriority.Post, () => {
      const { sim } = unit;
      const bearer = sim.bearer;
      if (!unit.alive || unit.disabled || !bearer?.alive) {
        return;
      }
      // Forget the dead, and every enemy of an earlier area
      let book = OATH_SEEN.get(unit);
      if (!book || book.area !== sim.area) {
        book = { area: sim.area, seen: new Map<Unit, number>() };
        OATH_SEEN.set(unit, book);
      }
      const { seen } = book;
      for (const known of seen.keys()) {
        if (!known.alive) {
          seen.delete(known);
        }
      }
      const range = OATH_RANGE + 0.6 * n(unit, 'vgWatchful');
      for (const e of sim.living(Side.Monster)) {
        if (e.swing < 0 || e.swingTarget !== bearer || unit.distanceTo(e) > range) {
          continue;
        }
        if (sim.time - (seen.get(e) ?? -Infinity) < OATH_COOLDOWN) {
          continue;
        }
        seen.set(e, sim.time);
        castLinked(unit, 'intercept');
        return;
      }
    }),
};

/** The landing casts Challenge, free, with Challenge's own lines. */
const holdTheLine = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    castLinked(u, 'challenge');
  },
});

// ---------- Challenge ----------

const WHOLE_FIELD_RADIUS = 10;
const WHOLE_FIELD_CUT = 0.25;
const BANNER_SEEK = 10;
const BANNER_OFFSET = 3;
const BANNER_HOLD = 4;
const BANNER_LIFE = 10;
const BROKEN_STACKS = 5;
const BROKEN_RATIO = 80;
const BROKEN_PER_RANK = 6;

const roarTime = (u: Unit): number =>
  challengeTime(rankOf(u, 'challenge')) + 0.3 * n(u, 'vgLongRoar') + 0.6 * n(u, 'vgLongerRoar');
const roarRadius = (u: Unit): number =>
  CHALLENGE_RADIUS + 0.3 * n(u, 'vgLoudRoar') + 0.6 * n(u, 'vgLouderRoar');

/** Challenge as the time and radius lines leave it. */
function roar(u: Unit): void {
  const time = roarTime(u);
  const radius = roarRadius(u);
  for (const e of hostiles(u)) {
    if (u.distanceTo(e) <= radius) {
      taunt(u, e, time);
    }
  }
}
const roarLine: Partial<Skill> = {
  release(u) {
    roar(u);
  },
};

/** Taunts every enemy within 10 tiles. */
const wholeField = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    const time = roarTime(u);
    for (const e of hostiles(u)) {
      if (u.distanceTo(e) <= WHOLE_FIELD_RADIUS) {
        taunt(u, e, time);
      }
    }
  },
});

/** Enemies taunted by the Vanguard deal 25% less damage. */
const WHOLE_FIELD_EFFECT: Passive = {
  id: 'wholeField',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Pre, (event) => {
      if (event.value <= 0 || event.source.statuses.get(TAUNTED.id)?.source !== unit) {
        return;
      }
      const cut = Math.min(1, WHOLE_FIELD_CUT + 0.03 * n(unit, 'vgCowed'));
      event.value *= 1 - cut;
    }),
};

// The enemy with the most others within 3 tiles, among those near the bearer
function largestGroup(u: Unit, bearer: Unit): Unit | null {
  let best: Unit | null = null;
  let most = -1;
  for (const e of hostiles(u)) {
    if (bearer.distanceTo(e) > BANNER_SEEK) {
      continue;
    }
    let near = 0;
    for (const o of hostiles(u)) {
      if (e.distanceTo(o) <= 3) {
        near++;
      }
    }
    if (near > most) {
      most = near;
      best = e;
    }
  }
  return best;
}

/**
 * Also plants a banner 3 tiles from the bearer, toward the largest group of
 * enemies. Enemies within 4 tiles of it stay taunted to the Vanguard while it
 * stands. (The banner is a zone: it has no health or armor.)
 */
const standard = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    const bearer = sim.bearer;
    if (!bearer) {
      return;
    }
    const group = largestGroup(u, bearer);
    if (!group) {
      return;
    }
    const d = bearer.distanceTo(group) || 1;
    const x = bearer.x + ((group.x - bearer.x) / d) * BANNER_OFFSET;
    const z = bearer.z + ((group.z - bearer.z) / d) * BANNER_OFFSET;
    const r = BANNER_HOLD + 0.8 * n(u, 'vgRallyPoint');
    for (let i = sim.zones.length - 1; i >= 0; i--) {
      if (sim.zones[i].owner === u && sim.zones[i].kind === 'banner') {
        sim.zones.splice(i, 1);
      }
    }
    const hold = (e: Unit): void => {
      if (e.side !== u.side && e.alive) {
        taunt(u, e, 1.5);
      }
    };
    setZone(sim, {
      kind: 'banner',
      owner: u,
      x,
      z,
      r,
      life: BANNER_LIFE,
      element: Element.Neutral,
      pulse: hold,
    });
    for (const e of hostiles(u)) {
      if (Math.hypot(e.x - x, e.z - z) <= r) {
        hold(e);
      }
    }
  },
});

const brokenRatio = (u: Unit): number =>
  BROKEN_RATIO + BROKEN_PER_RANK * rankOf(u, 'challenge') + 9 * n(u, 'vgRankBreaker');

/**
 * Every taunted enemy gets all 5 Sunder stacks and takes Earth damage.
 */
const brokenRanks = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    const power = Math.max(1, rankOf(u, 'sunder'));
    for (const e of hostiles(u)) {
      if (e.statuses.get(TAUNTED.id)?.source !== u) {
        continue;
      }
      for (let i = 0; i < BROKEN_STACKS; i++) {
        e.addStatus(SUNDERED, u, undefined, power);
      }
      strike(u, e, {
        range: Range.Melee,
        element: Element.Earth,
        ratio: brokenRatio(u),
        flags: DamageFlags.Skill | DamageFlags.AoE,
      });
    }
  },
});

// ---------- Shield Wall ----------

const PHALANX_REACH = 4;
const PHALANX_SPEED = 0.5;
const REFLECT_BASE = 50;
const REFLECT_PER_RANK = 5;

/** Seconds on the wall, `per` for each copy of the line `id`. */
const firmWall =
  (id: string, per: number) =>
  (spell: Skill): Partial<Skill> => ({
    release(u, target, sim) {
      spell.release(u, target, sim);
      const wall = u.statuses.get(SHIELD_WALL.id);
      if (wall) {
        wall.remaining += per * n(u, id);
      }
    },
  });

// Whether `guard` stands between `from` and `ally`, close enough to cover it.
function covers(guard: Unit, from: Unit, ally: Unit, reach: number): boolean {
  const dx = ally.x - from.x;
  const dz = ally.z - from.z;
  const l2 = dx * dx + dz * dz;
  if (l2 === 0 || guard.distanceTo(ally) > reach) {
    return false;
  }
  const t = ((guard.x - from.x) * dx + (guard.z - from.z) * dz) / l2;
  if (t <= 0 || t >= 1) {
    return false;
  }
  return Math.hypot(from.x + dx * t - guard.x, from.z + dz * t - guard.z) <= 1;
}

/**
 * Every ally within 4 tiles behind the wall gets its cover from the front:
 * physical blows stopped, magic halved.
 */
const PHALANX_EFFECT: Passive = {
  id: 'phalanx',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Block, (event) => {
      const { target } = event;
      if (
        !unit.alive ||
        !unit.statuses.has(SHIELD_WALL.id) ||
        target === unit ||
        target.side !== unit.side ||
        event.source.side === unit.side ||
        event.kind === DamageKind.True ||
        !covers(unit, event.source, target, PHALANX_REACH + 0.4 * n(unit, 'vgWideLine'))
      ) {
        return;
      }
      if (event.kind === DamageKind.Physical) {
        event.value = 0;
        event.flags |= DamageFlags.Blocked;
      } else {
        event.value *= 0.5;
      }
    }),
};

/** The formation can advance at half speed while the wall stands. */
const phalanx = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    const wall = u.statuses.get(SHIELD_WALL.id);
    if (wall) {
      wall.def = { ...wall.def, slow: PHALANX_SPEED };
    }
  },
});

// The damage of a blow before the wall took any of it
const BEFORE = new WeakMap<object, number>();

/**
 * Blocked blows and projectiles go back at their sender for their own damage
 * plus 50 + 5r%.
 */
const REFLECT_EFFECT: Passive = {
  id: 'shieldReflect',
  setup: (unit) => {
    const record = listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Reduce, (event) => {
      if (event.target === unit) {
        BEFORE.set(event, event.value);
      }
    });
    const send = listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      const before = BEFORE.get(event);
      if (
        before === undefined ||
        before <= 0 ||
        !unit.alive ||
        !unit.statuses.has(SHIELD_WALL.id) ||
        event.flags & (DamageFlags.Reflected | DamageFlags.Flank | DamageFlags.DoT) ||
        event.kind === DamageKind.True ||
        event.value >= before ||
        event.source.side === unit.side ||
        !event.source.alive
      ) {
        return;
      }
      const extra =
        REFLECT_BASE +
        REFLECT_PER_RANK * rankOf(unit, 'shieldWall') +
        6 * n(unit, 'vgRebound') +
        11 * n(unit, 'vgHardRebound');
      unit.hit(event.source, {
        kind: DamageKind.True,
        fixed: Math.floor(before * (1 + extra / 100)),
        flags: DamageFlags.Reflected,
      });
    });
    return {
      start: () => {
        record.start();
        send.start();
      },
      stop: () => {
        record.stop();
        send.stop();
      },
    };
  },
};

// Enemies each wall has already answered
const ANSWERED = new WeakMap<ActiveStatus, Set<Unit>>();

/**
 * Each blocked melee blow casts Crush on the attacker, once per enemy per wall.
 */
const COUNTERBLOW_EFFECT: Passive = {
  id: 'counterblow',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      const wall = unit.statuses.get(SHIELD_WALL.id);
      if (
        !wall ||
        event.target !== unit ||
        !(event.flags & DamageFlags.Blocked) ||
        event.range !== Range.Melee ||
        event.source.side === unit.side ||
        !event.source.alive
      ) {
        return;
      }
      const done = ANSWERED.get(wall) ?? new Set<Unit>();
      ANSWERED.set(wall, done);
      if (done.has(event.source)) {
        return;
      }
      done.add(event.source);
      castLinked(unit, 'crush', event.source);
    }),
};

// Blows the ward listeners have already cut, so two lines cut a blow once
const WARDED = new WeakSet<object>();

// Warded Face and Sealed Face stop more of the magic the wall lets through.
// The wall halves it. The two lines add their points, to all of it at most.
function wardEffect(id: string): Passive {
  return {
    id,
    setup: (unit) =>
      listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Barrier, (event) => {
        if (
          event.target !== unit ||
          event.kind !== DamageKind.Magical ||
          event.flags & DamageFlags.Flank ||
          WARDED.has(event) ||
          !unit.statuses.has(SHIELD_WALL.id)
        ) {
          return;
        }
        WARDED.add(event);
        const extra = Math.min(0.5, 0.05 * n(unit, 'vgWardedFace') + 0.1 * n(unit, 'vgSealedFace'));
        event.value *= floorAt(1 - 2 * extra, 0);
      }),
  };
}

// ---------- Crush ----------

const RIFT_LENGTH = 10;
const RIFT_TIME = 6;
const COFFIN_TIME = 8;
const COFFIN_BURST = 3;
const COFFIN_RADIUS = 2;
const TREMOR_RANGE = 8;

const crushDamage = (u: Unit): number =>
  crushRatio(rankOf(u, 'crush')) + 15 * n(u, 'vgHeavyBlow') + 30 * n(u, 'vgHeavierBlow');
const crushBuild = (u: Unit): number =>
  crushEarth(rankOf(u, 'crush')) + 4 * n(u, 'vgStoneWeight') + 8 * n(u, 'vgStoneMass');

// One Crush blow with the lines it holds
function crushStrike(u: Unit, target: Unit): void {
  strike(u, target, {
    ratio: crushDamage(u),
    flags: DamageFlags.Skill,
    buildup: [{ status: PETRIFY, amount: crushBuild(u) }],
  });
}

/** Crush as the damage and Earth lines leave it. */
function crushRelease(u: Unit, target: Unit | null): void {
  if (!target?.alive || u.distanceTo(target) > u.kit.reach + 0.5) {
    return;
  }
  crushStrike(u, target);
}
const crushLine: Partial<Skill> = {
  release(u, target) {
    crushRelease(u, target);
  },
};

/**
 * Splits the ground in a 10-tile line for 6 seconds. Nothing crosses it, and
 * enemies on it are Petrified.
 */
const rift = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    if (!target) {
      return;
    }
    const d = u.distanceTo(target) || 1;
    const dx = (target.x - u.x) / d;
    const dz = (target.z - u.z) / d;
    const life = RIFT_TIME + 0.6 * n(u, 'vgDeepRift');
    // The tiles under the line shut for as long as it lasts
    const tiles: [number, number][] = [];
    for (let along = 1; along <= RIFT_LENGTH; along += 0.5) {
      const tx = Math.floor(u.x + dx * along);
      const tz = Math.floor(u.z + dz * along);
      if (!tiles.some((t) => t[0] === tx && t[1] === tz)) {
        tiles.push([tx, tz]);
      }
    }
    sim.nav?.block(tiles, life);
    // Five discs, two tiles apart
    for (let i = 0; i < RIFT_LENGTH / 2; i++) {
      const along = 1 + i * 2;
      setZone(sim, {
        kind: 'rift',
        owner: u,
        x: u.x + dx * along,
        z: u.z + dz * along,
        r: 1,
        life,
        element: Element.Earth,
        blocks: true,
        pulse: (e) => {
          if (e.side !== u.side) {
            e.addStatus(PETRIFY, u, 2);
          }
        },
      });
    }
  },
});

interface Coffin {
  at: number;
  x: number;
  z: number;
  area: number;
}
const COFFINS = new WeakMap<Unit, Coffin[]>();

/** A target Crush Petrifies becomes a wall for 8 seconds, then bursts. */
const stoneCoffin = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    if (!target?.alive || !target.statuses.has(PETRIFY.id)) {
      return;
    }
    const wall = target.statuses.get(PETRIFY.id);
    if (wall) {
      wall.remaining = Math.max(wall.remaining, COFFIN_TIME);
    }
    // The wall shuts its tile
    sim.nav?.block([[Math.floor(target.x), Math.floor(target.z)]], COFFIN_TIME);
    const list = COFFINS.get(u) ?? [];
    COFFINS.set(u, list);
    list.push({ at: sim.time + COFFIN_TIME, x: target.x, z: target.z, area: sim.area });
  },
});

const STONE_COFFIN_EFFECT: Passive = {
  id: 'stoneCoffin',
  setup: (unit) =>
    listen(unit.sim, SimEvents.Tick, EventPriority.Post, () => {
      const { sim } = unit;
      const list = COFFINS.get(unit);
      if (!list) {
        return;
      }
      for (let i = list.length - 1; i >= 0; i--) {
        const c = list[i];
        if (c.area !== sim.area) {
          list.splice(i, 1);
        } else if (sim.time >= c.at) {
          list.splice(i, 1);
          const ratio = crushDamage(unit) * (COFFIN_BURST + 0.6 * n(unit, 'vgTombBurst'));
          for (const e of hostiles(unit)) {
            if (Math.hypot(e.x - c.x, e.z - c.z) <= COFFIN_RADIUS) {
              strike(unit, e, {
                range: Range.Melee,
                ratio,
                flags: DamageFlags.Skill | DamageFlags.AoE,
              });
            }
          }
        }
      }
    }),
};

// Held down by the earth or a stun
const pinned = (e: Unit): boolean =>
  e.statuses.has(STUN.id) || e.statuses.has(ROOTED.id) || e.statuses.has(PETRIFY.id);

/**
 * Each Crush repeats, free, on every stunned, rooted or Petrified enemy within
 * 8 tiles. A repeat is one more blow with the Crush lines, from where the
 * Vanguard stands, so it also follows a Crush that Counterblow casts.
 */
const tremor = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    for (const e of hostiles(u)) {
      if (e !== target && e.alive && pinned(e) && u.distanceTo(e) <= TREMOR_RANGE) {
        crushStrike(u, e);
      }
    }
  },
});

// ---------- The upgrades ----------

// A line that only grows a number its spell or legendary reads at the cast
const NUMBER: Partial<Skill> = {};

const pct = (value: number): string => `${Math.round(value * 100)}%`;

const VANGUARD_UPGRADES: Upgrade[] = [
  // Intercept
  {
    id: 'oathbound',
    spell: 'intercept',
    tier: 'legendary',
    name: 'Oathbound',
    describe: () =>
      `When an enemy within ${OATH_RANGE} tiles starts an attack on the bearer, Intercepts it by itself, once per enemy every ${OATH_COOLDOWN} seconds.`,
    effect: OATHBOUND,
  },
  {
    id: 'bulldoze',
    spell: 'intercept',
    tier: 'legendary',
    name: 'Bulldoze',
    damage: true,
    describe: (rank) =>
      `The dash hits every enemy in its path for ${BULLDOZE_RATIO + BULLDOZE_PER_RANK * rank}% damage, knocks each ${BULLDOZE_PUSH} tiles away from the bearer and stuns it ${BULLDOZE_STUN} second.`,
    patch: (spell) => bulldoze(spell),
  },
  {
    id: 'holdTheLine',
    spell: 'intercept',
    tier: 'legendary',
    name: 'Hold the Line',
    describe: () => 'The landing casts Challenge.',
    patch: (spell) => holdTheLine(spell),
  },
  {
    id: 'vgLongStride',
    spell: 'intercept',
    tier: 'common',
    name: 'Long Stride',
    describe: (_rank, count = 1) => `+${0.5 * count} tiles of reach.`,
    patch: reachLine,
  },
  {
    id: 'vgQuickGuard',
    spell: 'intercept',
    tier: 'common',
    name: 'Quick Guard',
    describe: (_rank, count = 1) => `-${pct(1 - left(0.1, count))} cooldown.`,
    patch: (spell, count) => ({ cooldown: spell.cooldown * left(0.1, count) }),
  },
  {
    id: 'vgLightStep',
    spell: 'intercept',
    tier: 'common',
    name: 'Light Step',
    describe: (_rank, count = 1) => `-${pct(1 - left(0.1, count))} mana.`,
    patch: (spell, count) => ({ cost: spell.cost * left(0.1, count) }),
  },
  {
    id: 'vgRam',
    spell: 'intercept',
    tier: 'common',
    name: 'Ram',
    damage: true,
    describe: (_rank, count = 1) => `+${13 * count}% Bulldoze damage.`,
    patch: NUMBER,
  },
  {
    id: 'vgWatchful',
    spell: 'intercept',
    tier: 'common',
    name: 'Watchful',
    requires: 'oathbound',
    describe: (_rank, count = 1) => `+${0.6 * count} tiles to the ${OATH_RANGE}-tile watch.`,
    patch: NUMBER,
  },
  {
    id: 'vgLongerStride',
    spell: 'intercept',
    tier: 'elite',
    name: 'Longer Stride',
    describe: (_rank, count = 1) => `+${count} tile of reach.`,
    patch: reachLine,
  },
  {
    id: 'vgQuickerGuard',
    spell: 'intercept',
    tier: 'elite',
    name: 'Quicker Guard',
    describe: (_rank, count = 1) => `-${pct(1 - left(0.2, count))} cooldown.`,
    patch: (spell, count) => ({ cooldown: spell.cooldown * left(0.2, count) }),
  },
  {
    id: 'vgBatteringRam',
    spell: 'intercept',
    tier: 'elite',
    name: 'Battering Ram',
    damage: true,
    describe: (_rank, count = 1) => `+${26 * count}% Bulldoze damage.`,
    patch: NUMBER,
  },

  // Challenge
  {
    id: 'wholeField',
    spell: 'challenge',
    tier: 'legendary',
    name: 'Whole Field',
    describe: () =>
      `Taunts every enemy within ${WHOLE_FIELD_RADIUS} tiles. Taunted enemies deal ${pct(WHOLE_FIELD_CUT)} less damage.`,
    patch: (spell) => wholeField(spell),
    effect: WHOLE_FIELD_EFFECT,
  },
  {
    id: 'standard',
    spell: 'challenge',
    tier: 'legendary',
    name: 'Standard',
    describe: () =>
      `Also plants a banner ${BANNER_OFFSET} tiles from the bearer, toward the largest group of enemies. Enemies within ${BANNER_HOLD} tiles of it stay taunted while it stands.`,
    patch: (spell) => standard(spell),
  },
  {
    id: 'brokenRanks',
    spell: 'challenge',
    tier: 'legendary',
    name: 'Broken Ranks',
    damage: true,
    describe: (rank) =>
      `Every taunted enemy gets all ${BROKEN_STACKS} Sunder stacks and takes ${BROKEN_RATIO + BROKEN_PER_RANK * rank}% Earth damage.`,
    patch: (spell) => brokenRanks(spell),
  },
  {
    id: 'vgLongRoar',
    spell: 'challenge',
    tier: 'common',
    name: 'Long Roar',
    describe: (_rank, count = 1) => `+${0.3 * count} s of taunt.`,
    patch: roarLine,
  },
  {
    id: 'vgLoudRoar',
    spell: 'challenge',
    tier: 'common',
    name: 'Loud Roar',
    describe: (_rank, count = 1) => `+${0.3 * count} tiles of radius.`,
    patch: roarLine,
  },
  {
    id: 'vgQuickRoar',
    spell: 'challenge',
    tier: 'common',
    name: 'Quick Roar',
    describe: (_rank, count = 1) => `-${pct(1 - left(0.1, count))} cooldown.`,
    patch: (spell, count) => ({ cooldown: spell.cooldown * left(0.1, count) }),
  },
  {
    id: 'vgRankBreaker',
    spell: 'challenge',
    tier: 'common',
    name: 'Rank Breaker',
    damage: true,
    describe: (_rank, count = 1) => `+${9 * count}% Broken Ranks damage.`,
    patch: NUMBER,
  },
  {
    id: 'vgCowed',
    spell: 'challenge',
    tier: 'common',
    name: 'Cowed',
    requires: 'wholeField',
    describe: (_rank, count = 1) => `+${3 * count}% to the ${pct(WHOLE_FIELD_CUT)} damage cut.`,
    patch: NUMBER,
  },
  {
    id: 'vgLongerRoar',
    spell: 'challenge',
    tier: 'elite',
    name: 'Longer Roar',
    describe: (_rank, count = 1) => `+${0.6 * count} s of taunt.`,
    patch: roarLine,
  },
  {
    id: 'vgLouderRoar',
    spell: 'challenge',
    tier: 'elite',
    name: 'Louder Roar',
    describe: (_rank, count = 1) => `+${0.6 * count} tiles of radius.`,
    patch: roarLine,
  },
  {
    id: 'vgRallyPoint',
    spell: 'challenge',
    tier: 'elite',
    name: 'Rally Point',
    requires: 'standard',
    describe: (_rank, count = 1) =>
      `+${0.8 * count} tiles to the banner's ${BANNER_HOLD}-tile hold.`,
    patch: NUMBER,
  },

  // Shield Wall
  {
    id: 'phalanx',
    spell: 'shieldWall',
    tier: 'legendary',
    name: 'Phalanx',
    describe: () =>
      `Every ally within ${PHALANX_REACH} tiles gets the cover, and the formation can advance at half speed.`,
    patch: (spell) => phalanx(spell),
    effect: PHALANX_EFFECT,
  },
  {
    id: 'shieldReflect',
    spell: 'shieldWall',
    tier: 'legendary',
    name: 'Reflect',
    damage: true,
    describe: (rank) =>
      `Blocked blows and projectiles go back at their sender for their own damage plus ${REFLECT_BASE + REFLECT_PER_RANK * rank}%.`,
    effect: REFLECT_EFFECT,
  },
  {
    id: 'counterblow',
    spell: 'shieldWall',
    tier: 'legendary',
    name: 'Counterblow',
    describe: () => 'Each blocked melee blow casts Crush on the attacker, once per enemy per wall.',
    effect: COUNTERBLOW_EFFECT,
  },
  {
    id: 'vgFirmStance',
    spell: 'shieldWall',
    tier: 'common',
    name: 'Firm Stance',
    describe: (_rank, count = 1) => `+${0.25 * count} s of wall.`,
    patch: firmWall('vgFirmStance', 0.25),
  },
  {
    id: 'vgWardedFace',
    spell: 'shieldWall',
    tier: 'common',
    name: 'Warded Face',
    describe: (_rank, count = 1) =>
      `+${Math.min(50, 5 * count)}% of non-physical damage stopped from the front, past the half.`,
    effect: wardEffect('vgWardedFace'),
  },
  {
    id: 'vgQuickBrace',
    spell: 'shieldWall',
    tier: 'common',
    name: 'Quick Brace',
    describe: (_rank, count = 1) => `-${pct(1 - left(0.1, count))} cooldown.`,
    patch: (spell, count) => ({ cooldown: spell.cooldown * left(0.1, count) }),
  },
  {
    id: 'vgRebound',
    spell: 'shieldWall',
    tier: 'common',
    name: 'Rebound',
    damage: true,
    describe: (_rank, count = 1) => `+${6 * count}% Reflect damage.`,
    patch: NUMBER,
  },
  {
    id: 'vgWideLine',
    spell: 'shieldWall',
    tier: 'common',
    name: 'Wide Line',
    requires: 'phalanx',
    describe: (_rank, count = 1) => `+${0.4 * count} tiles to the ${PHALANX_REACH}-tile cover.`,
    patch: NUMBER,
  },
  {
    id: 'vgFirmerStance',
    spell: 'shieldWall',
    tier: 'elite',
    name: 'Firmer Stance',
    describe: (_rank, count = 1) => `+${0.5 * count} s of wall.`,
    patch: firmWall('vgFirmerStance', 0.5),
  },
  {
    id: 'vgSealedFace',
    spell: 'shieldWall',
    tier: 'elite',
    name: 'Sealed Face',
    describe: (_rank, count = 1) =>
      `+${Math.min(50, 10 * count)}% of non-physical damage stopped from the front.`,
    effect: wardEffect('vgSealedFace'),
  },
  {
    id: 'vgHardRebound',
    spell: 'shieldWall',
    tier: 'elite',
    name: 'Hard Rebound',
    damage: true,
    describe: (_rank, count = 1) => `+${11 * count}% Reflect damage.`,
    patch: NUMBER,
  },

  // Crush
  {
    id: 'rift',
    spell: 'crush',
    tier: 'legendary',
    name: 'Rift',
    describe: () =>
      `Splits the ground in a ${RIFT_LENGTH}-tile line for ${RIFT_TIME} seconds. Enemies on it are Petrified.`,
    patch: (spell) => rift(spell),
  },
  {
    id: 'stoneCoffin',
    spell: 'crush',
    tier: 'legendary',
    name: 'Stone Coffin',
    describe: () =>
      `A target Crush Petrifies becomes a wall for ${COFFIN_TIME} seconds, then bursts for ${COFFIN_BURST * 100}% of Crush's damage.`,
    patch: (spell) => stoneCoffin(spell),
    effect: STONE_COFFIN_EFFECT,
  },
  {
    id: 'tremor',
    spell: 'crush',
    tier: 'legendary',
    name: 'Tremor',
    describe: () =>
      `Each Crush repeats on every stunned, rooted or Petrified enemy within ${TREMOR_RANGE} tiles.`,
    patch: (spell) => tremor(spell),
  },
  {
    id: 'vgHeavyBlow',
    spell: 'crush',
    tier: 'common',
    name: 'Heavy Blow',
    describe: (_rank, count = 1) => `+${15 * count}% damage.`,
    patch: crushLine,
  },
  {
    id: 'vgStoneWeight',
    spell: 'crush',
    tier: 'common',
    name: 'Stone Weight',
    describe: (_rank, count = 1) => `+${4 * count} Earth buildup.`,
    patch: crushLine,
  },
  {
    id: 'vgQuickBlow',
    spell: 'crush',
    tier: 'common',
    name: 'Quick Blow',
    describe: (_rank, count = 1) => `-${pct(1 - left(0.1, count))} cooldown.`,
    patch: (spell, count) => ({ cooldown: spell.cooldown * left(0.1, count) }),
  },
  {
    id: 'vgCheapBlow',
    spell: 'crush',
    tier: 'common',
    name: 'Cheap Blow',
    describe: (_rank, count = 1) => `-${pct(1 - left(0.1, count))} mana.`,
    patch: (spell, count) => ({ cost: spell.cost * left(0.1, count) }),
  },
  {
    id: 'vgDeepRift',
    spell: 'crush',
    tier: 'common',
    name: 'Deep Rift',
    requires: 'rift',
    describe: (_rank, count = 1) => `+${0.6 * count} s of chasm.`,
    patch: NUMBER,
  },
  {
    id: 'vgHeavierBlow',
    spell: 'crush',
    tier: 'elite',
    name: 'Heavier Blow',
    describe: (_rank, count = 1) => `+${30 * count}% damage.`,
    patch: crushLine,
  },
  {
    id: 'vgStoneMass',
    spell: 'crush',
    tier: 'elite',
    name: 'Stone Mass',
    describe: (_rank, count = 1) => `+${8 * count} Earth buildup.`,
    patch: crushLine,
  },
  {
    id: 'vgTombBurst',
    spell: 'crush',
    tier: 'elite',
    name: 'Tomb Burst',
    requires: 'stoneCoffin',
    describe: (_rank, count = 1) => `+${60 * count}% to the ${COFFIN_BURST * 100}% burst.`,
    patch: NUMBER,
  },
];

export default VANGUARD_UPGRADES;
