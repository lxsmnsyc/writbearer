import { EventPriority } from '../../../core/event-emitter';
import type { Upgrade } from '../../../sim/builds';
import { SimEvents } from '../../../sim/events';
import { castLinked, countOf } from '../../../sim/links';
import { effectiveDiscipline } from '../../../sim/morale';
import type Sim from '../../../sim/sim';
import { ARROW_SPEED, strike } from '../../../sim/sim';
import type { Passive, Skill } from '../../../sim/skill';
import type { ActiveStatus, StatusDef } from '../../../sim/status';
import { BURN, CHILL, FREEZE } from '../../../sim/statuses';
import { hostiles } from '../../../sim/targeting';
import { DamageFlags, DamageKind, DamagePriority, Element, Range, Rank } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import { setZone } from '../../../sim/zone';
import listen from '../../passives';
import { inReach, isElite, rankOf } from '../../skills';
import {
  FIREBALL,
  FIREBALL_RADIUS,
  FROST_NOVA,
  FROST_SHARD,
  NOVA_RADIUS,
  blast,
  castAs,
  fireballRatio,
  fireboltBurn,
  fireboltRatio,
  novaChill,
  novaRatio,
  shardRatio,
} from './spells';

// The Arcanist's 12 legendaries and its common and elite lines, from
// docs/design/16-builds.md. Numbers are first guesses. A line reads its count
// with `countOf` where it runs, so lines stack with no cap. Every spell with
// lines or legendaries gets one `release` that reads all the totals, so the
// upgrades of a spell never replace each other's numbers.

const n = countOf;

// A share left after `count` cuts of `share` each, never 0
const left = (share: number, count: number): number => (1 - share) ** count;

// Rounded for text, so 3 x 0.2 reads 0.6
const num = (value: number): string => `${Math.round(value * 100) / 100}`;

const pct = (value: number): string => `${Math.round(value * 100)}%`;

// A line that only grows a number a legendary or a core release reads
const NUMBER: Partial<Skill> = {};

// Runs `fn` with the unit standing at a spot, for a spell that works around
// the caster. Stand-in: spells.ts is not ours to give Frost Nova a centre.
function standingAt(u: Unit, at: { x: number; z: number }, fn: () => void): void {
  const { x, z } = u;
  u.x = at.x;
  u.z = at.z;
  try {
    fn();
  } finally {
    u.x = x;
    u.z = z;
  }
}

// ---------- Frost Nova ----------

const GLACIER_TIME = 8;
const GLACIER_SLOW_SHARE = 0.5;
const ARMOR_WAIT = 8;
const RING_REACH = 8;
// Reuses the look of a frost field; the old Rimefield upgrade is gone
const GLACIER_KIND = 'rimefield';

/** Slowed by 50% on a glacier. Refreshed each tick it stands on one. */
export const GLACIER_SLOW: StatusDef = {
  id: 'glacierSlow',
  name: 'Glacier',
  duration: 0.5,
  immunity: 0,
  slow: 1 - GLACIER_SLOW_SHARE,
};

const novaRadius = (u: Unit): number => NOVA_RADIUS + 0.2 * n(u, 'arWideRing');
const novaPoints = (u: Unit): number => 8 * n(u, 'arBitterRing') + 16 * n(u, 'arBittererRing');
const novaBuildup = (u: Unit): number =>
  novaChill(rankOf(u, 'frostNova')) + 3 * n(u, 'arDeepChill') + 5 * n(u, 'arDeeperChill');

/** Frost Nova as the lines leave it: damage, buildup and radius. */
const novaLine: Partial<Skill> = {
  wants: (u) => blast(u, FROST_NOVA, u, novaRadius(u)).length > 0,
  elite: (u) => blast(u, FROST_NOVA, u, novaRadius(u)).some((v) => isElite(v.target)),
  release(u) {
    const ratio = novaRatio(rankOf(u, 'frostNova')) + novaPoints(u);
    const chill = novaBuildup(u);
    for (const v of blast(u, FROST_NOVA, u, novaRadius(u))) {
      if (!v.target.alive) {
        continue;
      }
      v.target.aware = true;
      strike(u, v.target, {
        kind: DamageKind.Magical,
        element: Element.Frost,
        range: Range.Ranged,
        ratio,
        flags: DamageFlags.Skill | v.flags,
        buildup: [{ status: CHILL, amount: chill }],
      });
    }
  },
};

const glacierTime = (u: Unit): number => GLACIER_TIME + 0.6 * n(u, 'arLongWinter');

/** The area's ground freezes: enemies move 50% slower and Freeze lasts twice as long. */
const glacier = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    for (let i = sim.zones.length - 1; i >= 0; i--) {
      if (sim.zones[i].owner === u && sim.zones[i].kind === GLACIER_KIND) {
        sim.zones.splice(i, 1);
      }
    }
    setZone(sim, {
      kind: GLACIER_KIND,
      owner: u,
      x: u.x,
      z: u.z,
      r: novaRadius(u),
      life: glacierTime(u),
      element: Element.Frost,
    });
  },
});

// Freezes already lengthened, so each is doubled once
const DOUBLED = new WeakSet<ActiveStatus>();

const GLACIER_EFFECT: Passive = {
  id: 'glacier',
  setup: (unit) =>
    listen(unit.sim, SimEvents.Tick, EventPriority.Post, () => {
      const { sim } = unit;
      for (const z of sim.zones) {
        if (z.owner !== unit || z.kind !== GLACIER_KIND) {
          continue;
        }
        for (const e of hostiles(unit)) {
          if (!e.alive || Math.hypot(e.x - z.x, e.z - z.z) > z.r) {
            continue;
          }
          const on = e.statuses.get(GLACIER_SLOW.id);
          if (!on || on.remaining < 0.25) {
            e.addStatus(GLACIER_SLOW, unit);
          }
          const freeze = e.statuses.get(FREEZE.id);
          if (freeze && !DOUBLED.has(freeze)) {
            DOUBLED.add(freeze);
            freeze.remaining += freeze.remaining;
          }
        }
      }
    }),
};

// When a Nova last rose around each ally, per Arcanist
const ARMOR_SEEN = new WeakMap<Unit, Map<Unit, number>>();

/** A Nova fires around any ally hit in melee, once per ally every 8 seconds. */
const FROST_ARMOR_EFFECT: Passive = {
  id: 'frostArmor',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      const { sim } = unit;
      const ally = event.target;
      if (
        !unit.alive ||
        unit.disabled ||
        ally === unit ||
        ally.side !== unit.side ||
        event.range !== Range.Melee ||
        event.value <= 0
      ) {
        return;
      }
      let seen = ARMOR_SEEN.get(unit);
      if (!seen) {
        seen = new Map<Unit, number>();
        ARMOR_SEEN.set(unit, seen);
      }
      const wait = ARMOR_WAIT * left(0.16, n(unit, 'arReadyArmor'));
      if (sim.time - (seen.get(ally) ?? Number.NEGATIVE_INFINITY) < wait) {
        return;
      }
      seen.set(ally, sim.time);
      standingAt(unit, ally, () => {
        castAs(unit, FROST_NOVA).release(unit, null, sim);
      });
    }),
};

/** Fires a Frost Shard, free, at every enemy outside the ring within 8 tiles. */
const shardRing = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    const radius = novaRadius(u);
    for (const e of hostiles(u)) {
      const d = u.distanceTo(e);
      if (e.aware && d > radius && d <= RING_REACH) {
        castLinked(u, 'frostShard', e);
      }
    }
  },
});

// ---------- Fireball ----------

const METEOR_RADIUS = 5;
const METEOR_RATIO = 300;
const METEOR_CONTROL = 60;
const METEOR_TIME = 4;
const METEOR_BURN = 15;
const BARRAGE_SIGHT = 12;
const BARRAGE_PACKS = 4;
const THERMAL_TIMES = 3;

// Casters inside a Barrage, whose balls reach any pack in sight
const BARRAGING = new WeakSet<Unit>();

const fireballRadius = (u: Unit): number =>
  (n(u, 'arMeteor') > 0 ? METEOR_RADIUS : FIREBALL_RADIUS) +
  0.15 * n(u, 'arWideBlast') +
  0.3 * n(u, 'arWiderBlast');

function fireballPower(u: Unit): number {
  const base =
    n(u, 'arMeteor') > 0
      ? METEOR_RATIO + 24 * n(u, 'arBigRock')
      : fireballRatio(rankOf(u, 'fireball'));
  return base + 11 * n(u, 'arHotCore') + 23 * n(u, 'arHotterCore');
}

/**
 * Fireball as the lines and legendaries leave it. A Barrage ball is this
 * with no reach limit; Meteor sets the ground alight; Thermal Shock triples
 * the hit on a Frozen enemy and ends its Freeze in a Frost Nova.
 */
function fireballCore(u: Unit, target: Unit | null, sim: Sim): void {
  if (!target?.alive) {
    return;
  }
  if (!BARRAGING.has(u) && u.distanceTo(target) > u.kit.reach + 1) {
    return;
  }
  const ratio = fireballPower(u);
  const thermal = n(u, 'arThermalShock') > 0;
  const at = { x: target.x, z: target.z };
  const frozen: Unit[] = [];
  for (const v of blast(u, FIREBALL, at, fireballRadius(u))) {
    if (!v.target.alive) {
      continue;
    }
    const cold = thermal && v.target.statuses.has(FREEZE.id);
    v.target.aware = true;
    strike(u, v.target, {
      kind: DamageKind.Magical,
      element: Element.Fire,
      range: Range.Ranged,
      ratio: cold ? ratio * THERMAL_TIMES : ratio,
      flags: DamageFlags.Skill | v.flags,
    });
    if (cold) {
      frozen.push(v.target);
    }
  }
  if (n(u, 'arMeteor') > 0) {
    setZone(sim, {
      kind: 'volcano',
      owner: u,
      x: at.x,
      z: at.z,
      r: fireballRadius(u),
      life: METEOR_TIME,
      element: Element.Fire,
      pulse: (e) => {
        if (e.side !== u.side && e.alive) {
          e.buildUp(BURN, u, METEOR_BURN);
        }
      },
    });
  }
  // A Frozen enemy's Freeze ends in a Nova around it
  for (const e of frozen) {
    e.removeStatus(FREEZE.id);
    standingAt(u, e, () => {
      castLinked(u, 'frostNova');
    });
  }
  if (n(u, 'arBarrage') > 0 && !BARRAGING.has(u)) {
    barrage(u, target, sim);
  }
}

// One ball at every other pack in sight, for Barrage
function barrage(u: Unit, target: Unit, sim: Sim): void {
  const radius = fireballRadius(u);
  // Enemies in sight that the first ball did not reach
  let rest = hostiles(u).filter(
    (e) =>
      e.aware &&
      u.distanceTo(e) <= BARRAGE_SIGHT &&
      Math.hypot(e.x - target.x, e.z - target.z) > radius,
  );
  BARRAGING.add(u);
  try {
    for (let i = 0; i < BARRAGE_PACKS; i++) {
      const pack = packCentre(rest, radius);
      if (!pack || (pack.size < 2 && !isElite(pack.centre))) {
        break;
      }
      const { centre } = pack;
      rest = rest.filter((e) => e.distanceTo(centre) > radius);
      fireballCore(u, centre, sim);
    }
  } finally {
    BARRAGING.delete(u);
  }
}

const fireballLine: Partial<Skill> = { release: fireballCore };

/** A 5-tile hit for 300% that sets the ground alight. It hurts the party unless Discipline is 60. */
const meteor: Partial<Skill> = {
  friendlyFire: (u) => effectiveDiscipline(u) < METEOR_CONTROL,
  // Counts foes only, and holds the cast while a friend would stand in the blast
  wants(u, target) {
    if (!target || !inReach(u, target)) {
      return false;
    }
    const radius = fireballRadius(u);
    const foes = meteorFoes(u, target, radius);
    if (!isElite(target) && foes.length < 2) {
      return false;
    }
    return !(effectiveDiscipline(u) < METEOR_CONTROL && friendsIn(u, target, radius));
  },
  elite: (u, target) =>
    target !== null && meteorFoes(u, target, fireballRadius(u)).some((e) => isElite(e)),
  release: fireballCore,
};

// Foes in the blast of a Meteor at a unit, never the party
function meteorFoes(u: Unit, at: Unit, radius: number): Unit[] {
  return hostiles(u).filter((e) => Math.hypot(e.x - at.x, e.z - at.z) <= radius);
}

// Whether any other member of the Arcanist's side stands in the blast
function friendsIn(u: Unit, at: Unit, radius: number): boolean {
  return u.sim.living(u.side).some((a) => a !== u && Math.hypot(a.x - at.x, a.z - at.z) <= radius);
}

// The enemy with the most others within a radius of it, among a list
function packCentre(list: Unit[], radius: number): { centre: Unit; size: number } | null {
  let best: Unit | null = null;
  let most = 0;
  for (const e of list) {
    let near = 0;
    for (const o of list) {
      if (e.distanceTo(o) <= radius) {
        near++;
      }
    }
    if (near > most) {
      most = near;
      best = e;
    }
  }
  return best ? { centre: best, size: most } : null;
}

// ---------- Frost Shard ----------

const SHATTER_SHARDS = 6;
const SHATTER_REACH = 6;
const SHATTER_SHARE = 0.5;
// Frost Shard has no Chill of its own; the shards of Shatter build as much as a Nova's
const SHATTER_CHILL = 33;

const shardPower = (u: Unit): number =>
  shardRatio(rankOf(u, 'frostShard')) + 9 * n(u, 'arSharpIce') + 17 * n(u, 'arSharperIce');

// Targets that were Frozen non-bosses as a shard's damage reached them. The
// shard's own hit may kill them and clear the Freeze before `onHit` runs.
const FROZEN_AT_HIT = new WeakSet<Unit>();

/** Notes a Frozen non-boss just before a Frost Shard hurts it. */
const SHATTER_EFFECT: Passive = {
  id: 'shatter',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Pre, (event) => {
      if (
        event.source !== unit ||
        event.element !== Element.Frost ||
        (event.flags & DamageFlags.Projectile) === 0 ||
        (event.flags & DamageFlags.Skill) === 0
      ) {
        return;
      }
      const t = event.target;
      if (t.statuses.has(FREEZE.id) && t.rank !== Rank.Boss) {
        FROZEN_AT_HIT.add(t);
      } else {
        FROZEN_AT_HIT.delete(t);
      }
    }),
};

// Kills a Frozen non-boss and sends 6 shards from it at the enemies around
function shatter(u: Unit, victim: Unit, sim: Sim): void {
  if (!FROZEN_AT_HIT.delete(victim)) {
    return;
  }
  if (victim.alive) {
    u.hit(victim, {
      kind: DamageKind.True,
      fixed: victim.hp + victim.derived.maxHp,
      flags: DamageFlags.Skill,
    });
  }
  const foes = hostiles(u)
    .filter((e) => e !== victim && Math.hypot(e.x - victim.x, e.z - victim.z) <= SHATTER_REACH)
    .sort((a, b) => a.distanceTo(victim) - b.distanceTo(victim));
  if (foes.length === 0) {
    return;
  }
  const chill = SHATTER_CHILL + 3 * n(u, 'arColdSplinters');
  const ratio = shardPower(u) * SHATTER_SHARE;
  for (let i = 0; i < SHATTER_SHARDS; i++) {
    sim.chain(u, victim, foes[i % foes.length], {
      speed: ARROW_SPEED * 1.2,
      homing: true,
      skill: 'frostShard',
      options: {
        kind: DamageKind.Magical,
        element: Element.Frost,
        range: Range.Ranged,
        ratio,
        flags: DamageFlags.Skill | DamageFlags.Projectile,
        buildup: [{ status: CHILL, amount: chill }],
      },
    });
  }
}

/** Frost Shard as the lines and Shatter leave it. */
function shardCore(u: Unit, target: Unit | null, sim: Sim): void {
  if (!target?.alive) {
    return;
  }
  const shatters = n(u, 'arShatter') > 0;
  sim.fire(u, target, {
    speed: ARROW_SPEED * 1.2,
    homing: true,
    skill: 'frostShard',
    options: {
      kind: DamageKind.Magical,
      element: Element.Frost,
      range: Range.Ranged,
      ratio: shardPower(u),
      flags: DamageFlags.Skill | DamageFlags.Projectile,
    },
    onHit: shatters
      ? (hit) => {
          shatter(u, hit, sim);
        }
      : undefined,
  });
  // Twin Bolts: a Firebolt too, free
  if (n(u, 'arTwinBolts') > 0) {
    castLinked(u, 'firebolt', target);
  }
}

// A Frozen target counts as Frost, so Elemental Sense would never pick the
// Shard for it. Shatter wants it anyway, for a Frozen non-boss in reach.
const shardLine: Partial<Skill> = {
  release: shardCore,
  wants: (u, target) =>
    target !== null &&
    inReach(u, target) &&
    (FROST_SHARD.wants(u, target, u.sim) ||
      (n(u, 'arShatter') > 0 && target.statuses.has(FREEZE.id) && target.rank !== Rank.Boss)),
};

/** Freeze never wears off while the target keeps being hit. */
const PERMAFROST_EFFECT: Passive = {
  id: 'permafrost',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      if (event.value <= 0 || event.target.side === unit.side || event.source.side !== unit.side) {
        return;
      }
      const freeze = event.target.statuses.get(FREEZE.id);
      if (freeze) {
        freeze.remaining = Math.max(freeze.remaining, FREEZE.duration);
      }
    }),
};

// ---------- Firebolt ----------

const CONTAGION_RADIUS = 2;
const CONTAGION_BURN = 10;
const FONT_MANA = 2;

const boltPower = (u: Unit): number =>
  fireboltRatio(rankOf(u, 'firebolt')) + 9 * n(u, 'arHotBolt') + 17 * n(u, 'arHotterBolt');
const boltBurn = (u: Unit): number =>
  fireboltBurn(rankOf(u, 'firebolt')) + 2 * n(u, 'arKindling') + 4 * n(u, 'arTinder');

/** Firebolt as the lines leave it: damage and Burn buildup. */
const boltLine: Partial<Skill> = {
  release(u, target, sim) {
    if (!target?.alive) {
      return;
    }
    sim.fire(u, target, {
      speed: ARROW_SPEED * 1.2,
      homing: true,
      skill: 'firebolt',
      options: {
        kind: DamageKind.Magical,
        element: Element.Fire,
        range: Range.Ranged,
        ratio: boltPower(u),
        flags: DamageFlags.Skill | DamageFlags.Projectile,
        buildup: [{ status: BURN, amount: boltBurn(u) }],
      },
    });
  },
};

// The second of the last spread, per Arcanist
const SPREAD_AT = new WeakMap<Unit, number>();

/** Burn spreads every second, and burning enemies explode when they die. */
const CONTAGION_EFFECT: Passive = {
  id: 'contagion',
  setup: (unit) => {
    const spread = listen(unit.sim, SimEvents.Tick, EventPriority.Post, () => {
      const { sim } = unit;
      const second = Math.floor(sim.time);
      if (!unit.alive || SPREAD_AT.get(unit) === second) {
        return;
      }
      SPREAD_AT.set(unit, second);
      const foes = hostiles(unit);
      for (const e of foes) {
        if (!e.statuses.has(BURN.id)) {
          continue;
        }
        for (const o of foes) {
          if (o !== e && e.distanceTo(o) <= CONTAGION_RADIUS) {
            o.buildUp(BURN, unit, CONTAGION_BURN);
          }
        }
      }
    });
    // Enemies seen burning as they died, because death clears statuses
    const burning = new Set<Unit>();
    const before = listen(unit.sim, SimEvents.UnitDies, EventPriority.Pre, (event) => {
      const dying = event.source;
      if (dying.alive && dying.side !== unit.side && dying.statuses.has(BURN.id)) {
        burning.add(dying);
      }
    });
    const after = listen(unit.sim, SimEvents.UnitDies, EventPriority.Post, (event) => {
      const dying = event.source;
      if (!burning.delete(dying) || !unit.alive) {
        return;
      }
      for (const e of hostiles(unit)) {
        if (e.alive && Math.hypot(e.x - dying.x, e.z - dying.z) <= CONTAGION_RADIUS) {
          strike(unit, e, {
            kind: DamageKind.Magical,
            element: Element.Fire,
            range: Range.Ranged,
            ratio: boltPower(unit),
            flags: DamageFlags.Skill | DamageFlags.AoE,
          });
        }
      }
    });
    return {
      start: () => {
        spread.start();
        before.start();
        after.start();
      },
      stop: () => {
        spread.stop();
        before.stop();
        after.stop();
        burning.clear();
      },
    };
  },
};

/** Each Firebolt hit gives 2 mana to every ally. */
const FONT_EFFECT: Passive = {
  id: 'font',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      if (
        event.source !== unit ||
        event.element !== Element.Fire ||
        event.kind !== DamageKind.Magical ||
        (event.flags & DamageFlags.Skill) === 0 ||
        (event.flags & DamageFlags.Projectile) === 0
      ) {
        return;
      }
      for (const ally of unit.sim.living(unit.side)) {
        ally.mana = Math.min(ally.derived.maxMana, ally.mana + FONT_MANA);
      }
    }),
};

// Whether the last hit the Arcanist landed on each unit was a Firebolt
const BOLT_LAST = new WeakMap<Unit, boolean>();

/** A Firebolt kill casts Frost Nova around the corpse, free. */
const EMBER_EFFECT: Passive = {
  id: 'emberAndRime',
  setup: (unit) => {
    const mark = listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Pre, (event) => {
      if (event.source === unit) {
        BOLT_LAST.set(
          event.target,
          event.element === Element.Fire &&
            event.kind === DamageKind.Magical &&
            (event.flags & DamageFlags.Skill) !== 0 &&
            (event.flags & DamageFlags.Projectile) !== 0,
        );
      }
    });
    const dies = listen(unit.sim, SimEvents.UnitDies, EventPriority.Post, (event) => {
      const dying = event.source;
      if (
        event.killer !== unit ||
        dying.side === unit.side ||
        !unit.alive ||
        BOLT_LAST.get(dying) !== true
      ) {
        return;
      }
      standingAt(unit, dying, () => {
        castLinked(unit, 'frostNova');
      });
    });
    return {
      start: () => {
        mark.start();
        dies.start();
      },
      stop: () => {
        mark.stop();
        dies.stop();
      },
    };
  },
};

const cooldownLine = (share: number) => (spell: Skill, count: number) => ({
  cooldown: spell.cooldown * left(share, count),
});
const costLine = (share: number) => (spell: Skill, count: number) => ({
  cost: spell.cost * left(share, count),
});
const cut = (share: number, count: number): string => `-${pct(1 - left(share, count))}`;

const ARCANIST_UPGRADES: Upgrade[] = [
  // Frost Nova
  {
    id: 'arGlacier',
    spell: 'frostNova',
    tier: 'legendary',
    name: 'Glacier',
    describe: () =>
      `The whole area's ground freezes for ${GLACIER_TIME} seconds. Enemies move ${pct(GLACIER_SLOW_SHARE)} slower and Freeze lasts twice as long.`,
    patch: (spell) => glacier(spell),
    effect: GLACIER_EFFECT,
  },
  {
    id: 'arFrostArmor',
    spell: 'frostNova',
    tier: 'legendary',
    name: 'Frost Armor',
    describe: () =>
      `A Nova fires around any ally hit in melee, once per ally every ${ARMOR_WAIT} seconds.`,
    effect: FROST_ARMOR_EFFECT,
  },
  {
    id: 'arShardRing',
    spell: 'frostNova',
    tier: 'legendary',
    name: 'Shard Ring',
    describe: () =>
      `Fires a Frost Shard at every enemy outside the ring, within ${RING_REACH} tiles.`,
    patch: (spell) => shardRing(spell),
  },
  {
    id: 'arBitterRing',
    spell: 'frostNova',
    tier: 'common',
    name: 'Bitter Ring',
    describe: (_rank, count = 1) => `+${num(8 * count)}% damage.`,
    patch: novaLine,
  },
  {
    id: 'arDeepChill',
    spell: 'frostNova',
    tier: 'common',
    name: 'Deep Chill',
    describe: (_rank, count = 1) => `+${num(3 * count)} Chill buildup.`,
    patch: novaLine,
  },
  {
    id: 'arWideRing',
    spell: 'frostNova',
    tier: 'common',
    name: 'Wide Ring',
    describe: (_rank, count = 1) => `+${num(0.2 * count)} tiles of radius.`,
    patch: novaLine,
  },
  {
    id: 'arQuickRing',
    spell: 'frostNova',
    tier: 'common',
    name: 'Quick Ring',
    describe: (_rank, count = 1) => `${cut(0.08, count)} cooldown.`,
    patch: cooldownLine(0.08),
  },
  {
    id: 'arLongWinter',
    spell: 'frostNova',
    tier: 'common',
    name: 'Long Winter',
    requires: 'arGlacier',
    describe: (_rank, count = 1) => `+${num(0.6 * count)} s to the ${GLACIER_TIME} s freeze.`,
    patch: NUMBER,
  },
  {
    id: 'arBittererRing',
    spell: 'frostNova',
    tier: 'elite',
    name: 'Bitterer Ring',
    describe: (_rank, count = 1) => `+${num(16 * count)}% damage.`,
    patch: novaLine,
  },
  {
    id: 'arDeeperChill',
    spell: 'frostNova',
    tier: 'elite',
    name: 'Deeper Chill',
    describe: (_rank, count = 1) => `+${num(5 * count)} Chill buildup.`,
    patch: novaLine,
  },
  {
    id: 'arReadyArmor',
    spell: 'frostNova',
    tier: 'elite',
    name: 'Ready Armor',
    requires: 'arFrostArmor',
    describe: (_rank, count = 1) =>
      `${cut(0.16, count)} of the ${ARMOR_WAIT} s wait between Novas on one ally.`,
    patch: NUMBER,
  },

  // Fireball
  {
    id: 'arMeteor',
    spell: 'fireball',
    tier: 'legendary',
    name: 'Meteor',
    describe: () =>
      `A ${METEOR_RADIUS}-tile hit for ${METEOR_RATIO}% that sets the ground alight. It hurts the party unless the Arcanist's effective Discipline is ${METEOR_CONTROL} or more.`,
    patch: meteor,
  },
  {
    id: 'arBarrage',
    spell: 'fireball',
    tier: 'legendary',
    name: 'Barrage',
    describe: () => 'One ball at every pack in sight.',
    patch: fireballLine,
  },
  {
    id: 'arThermalShock',
    spell: 'fireball',
    tier: 'legendary',
    name: 'Thermal Shock',
    describe: () =>
      `A Frozen enemy takes ${THERMAL_TIMES} times the damage, and its Freeze ends in a Frost Nova.`,
    patch: fireballLine,
  },
  {
    id: 'arHotCore',
    spell: 'fireball',
    tier: 'common',
    name: 'Hot Core',
    describe: (_rank, count = 1) => `+${num(11 * count)}% damage.`,
    patch: fireballLine,
  },
  {
    id: 'arWideBlast',
    spell: 'fireball',
    tier: 'common',
    name: 'Wide Blast',
    describe: (_rank, count = 1) => `+${num(0.15 * count)} tiles of radius.`,
    patch: fireballLine,
  },
  {
    id: 'arQuickCast',
    spell: 'fireball',
    tier: 'common',
    name: 'Quick Cast',
    describe: (_rank, count = 1) => `${cut(0.08, count)} cooldown.`,
    patch: cooldownLine(0.08),
  },
  {
    id: 'arThinCast',
    spell: 'fireball',
    tier: 'common',
    name: 'Thin Cast',
    describe: (_rank, count = 1) => `${cut(0.08, count)} mana.`,
    patch: costLine(0.08),
  },
  {
    id: 'arBigRock',
    spell: 'fireball',
    tier: 'common',
    name: 'Big Rock',
    requires: 'arMeteor',
    describe: (_rank, count = 1) => `+${num(24 * count)}% to the ${METEOR_RATIO}% hit.`,
    patch: fireballLine,
  },
  {
    id: 'arHotterCore',
    spell: 'fireball',
    tier: 'elite',
    name: 'Hotter Core',
    describe: (_rank, count = 1) => `+${num(23 * count)}% damage.`,
    patch: fireballLine,
  },
  {
    id: 'arWiderBlast',
    spell: 'fireball',
    tier: 'elite',
    name: 'Wider Blast',
    describe: (_rank, count = 1) => `+${num(0.3 * count)} tiles of radius.`,
    patch: fireballLine,
  },

  // Frost Shard
  {
    id: 'arShatter',
    spell: 'frostShard',
    tier: 'legendary',
    name: 'Shatter',
    describe: () =>
      `A Frozen non-boss it hits dies, and ${SHATTER_SHARDS} shards fly out with Chill buildup.`,
    patch: shardLine,
    effect: SHATTER_EFFECT,
  },
  {
    id: 'arPermafrost',
    spell: 'frostShard',
    tier: 'legendary',
    name: 'Permafrost',
    describe: () => 'Freeze never wears off while the target keeps being hit.',
    effect: PERMAFROST_EFFECT,
  },
  {
    id: 'arTwinBolts',
    spell: 'frostShard',
    tier: 'legendary',
    name: 'Twin Bolts',
    describe: () => 'Each Frost Shard also fires a Firebolt.',
    patch: shardLine,
  },
  {
    id: 'arSharpIce',
    spell: 'frostShard',
    tier: 'common',
    name: 'Sharp Ice',
    describe: (_rank, count = 1) => `+${num(9 * count)}% damage.`,
    patch: shardLine,
  },
  {
    id: 'arQuickShard',
    spell: 'frostShard',
    tier: 'common',
    name: 'Quick Shard',
    describe: (_rank, count = 1) => `${cut(0.08, count)} cooldown.`,
    patch: cooldownLine(0.08),
  },
  {
    id: 'arThinShard',
    spell: 'frostShard',
    tier: 'common',
    name: 'Thin Shard',
    describe: (_rank, count = 1) => `${cut(0.08, count)} mana.`,
    patch: costLine(0.08),
  },
  {
    id: 'arColdSplinters',
    spell: 'frostShard',
    tier: 'common',
    name: 'Cold Splinters',
    requires: 'arShatter',
    describe: (_rank, count = 1) =>
      `+${num(3 * count)} Chill buildup on each of the ${SHATTER_SHARDS} shards.`,
    patch: NUMBER,
  },
  {
    id: 'arSharperIce',
    spell: 'frostShard',
    tier: 'elite',
    name: 'Sharper Ice',
    describe: (_rank, count = 1) => `+${num(17 * count)}% damage.`,
    patch: shardLine,
  },
  {
    id: 'arQuickerShard',
    spell: 'frostShard',
    tier: 'elite',
    name: 'Quicker Shard',
    describe: (_rank, count = 1) => `${cut(0.16, count)} cooldown.`,
    patch: cooldownLine(0.16),
  },

  // Firebolt
  {
    id: 'arContagion',
    spell: 'firebolt',
    tier: 'legendary',
    name: 'Contagion',
    describe: () =>
      `Burn spreads to enemies within ${CONTAGION_RADIUS} tiles every second, and burning enemies explode when they die.`,
    effect: CONTAGION_EFFECT,
  },
  {
    id: 'arFont',
    spell: 'firebolt',
    tier: 'legendary',
    name: 'Font',
    describe: () => `Each hit gives ${FONT_MANA} mana to every ally.`,
    effect: FONT_EFFECT,
  },
  {
    id: 'arEmberAndRime',
    spell: 'firebolt',
    tier: 'legendary',
    name: 'Ember and Rime',
    describe: () => 'A Firebolt kill casts Frost Nova around the corpse.',
    effect: EMBER_EFFECT,
  },
  {
    id: 'arHotBolt',
    spell: 'firebolt',
    tier: 'common',
    name: 'Hot Bolt',
    describe: (_rank, count = 1) => `+${num(9 * count)}% damage.`,
    patch: boltLine,
  },
  {
    id: 'arKindling',
    spell: 'firebolt',
    tier: 'common',
    name: 'Kindling',
    describe: (_rank, count = 1) => `+${num(2 * count)} Burn buildup.`,
    patch: boltLine,
  },
  {
    id: 'arQuickBolt',
    spell: 'firebolt',
    tier: 'common',
    name: 'Quick Bolt',
    describe: (_rank, count = 1) => `${cut(0.08, count)} cooldown.`,
    patch: cooldownLine(0.08),
  },
  {
    id: 'arThinBolt',
    spell: 'firebolt',
    tier: 'common',
    name: 'Thin Bolt',
    describe: (_rank, count = 1) => `${cut(0.08, count)} mana.`,
    patch: costLine(0.08),
  },
  {
    id: 'arHotterBolt',
    spell: 'firebolt',
    tier: 'elite',
    name: 'Hotter Bolt',
    describe: (_rank, count = 1) => `+${num(17 * count)}% damage.`,
    patch: boltLine,
  },
  {
    id: 'arTinder',
    spell: 'firebolt',
    tier: 'elite',
    name: 'Tinder',
    describe: (_rank, count = 1) => `+${num(4 * count)} Burn buildup.`,
    patch: boltLine,
  },
];

export default ARCANIST_UPGRADES;
