import { EventPriority } from '../../../core/event-emitter';
import type { Lifecycle } from '../../../core/lifecycle';
import type { Upgrade } from '../../../sim/builds';
import { SimEvents, type UnitDamageEvent } from '../../../sim/events';
import { castLinked, countOf } from '../../../sim/links';
import type Sim from '../../../sim/sim';
import { strike } from '../../../sim/sim';
import type { Passive, Skill } from '../../../sim/skill';
import { hostiles } from '../../../sim/targeting';
import {
  DamageFlags,
  DamageKind,
  DamagePriority,
  Element,
  Race,
  Range,
  Rank,
  Side,
} from '../../../sim/types';
import type Unit from '../../../sim/unit';
import { type Zone, within } from '../../../sim/zone';
import { PRAYER_REACH, SMITE_REACH, flockOf } from '../../cleric';
import listen from '../../passives';
import { rankOf } from '../../skills';

// The Cleric's 12 legendaries and its common and elite lines, from
// docs/design/16-builds.md. Numbers are first guesses. A line reads its count
// with `countOf` where it runs, so lines stack with no cap. A line wraps the
// release of the spell as the lines before it left it; a legendary wraps last.

const n = countOf;

// A share left after `count` cuts of `share` each, never 0
const left = (share: number, count: number): number => (1 - share) ** count;

const pct = (value: number): string => `${Math.round(value * 100)}%`;

// A line that only grows a number a legendary reads where it runs
const NUMBER: Partial<Skill> = {};

// Starts and stops several lifecycles as one.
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

// The zone a call sets, if it sets one
function made(sim: Sim, run: () => void): Zone | undefined {
  const count = sim.zones.length;
  run();
  return sim.zones.length > count ? sim.zones[sim.zones.length - 1] : undefined;
}

// Runs `extra` on each unit in a zone, after what the zone already does.
function alsoPulse(zone: Zone, extra: (p: Unit) => void): void {
  const base = zone.pulse;
  zone.pulse = (p, z) => {
    base?.(p, z);
    extra(p);
  };
}

// Read again after a spell may have changed it
const isAlive = (u: Unit): boolean => u.alive;

// Undead and Occult units, which Smite burns harder
const isBane = (e: Unit): boolean => e.race === Race.Undead || e.element === Element.Occult;

// Numbers of Smite and its lines, read by the legendaries of other spells
const SMITE_BASE = 110;
const SMITE_PER_RANK = 10;
const SMITE_BANE = 1.5;
const EXORCISM_BELOW = 0.3;
const EXPLODE_REACH = 2;
const JUDGEMENT_TIME = 3;
const HOLY_GROUND_RADIUS = 1.2;
// Its own kind, so it does not stop the AI from casting Sacred Ground
const HOLY_GROUND_KIND = 'holyGround';
const HOLY_GROUND_TIME = 3;

const smiteRatioOf = (u: Unit): number =>
  SMITE_BASE +
  SMITE_PER_RANK * rankOf(u, 'smite') +
  12 * n(u, 'clBrightStrike') +
  24 * n(u, 'clBrighterStrike');
const baneOf = (u: Unit): number =>
  SMITE_BANE + 0.05 * n(u, 'clBane') + 0.1 * n(u, 'clGreaterBane');
const smiteReach = (u: Unit): number => SMITE_REACH + 0.5 * n(u, 'clLongReach');
const exorcismBelow = (u: Unit): number => Math.min(1, EXORCISM_BELOW + 0.03 * n(u, 'clLowBar'));
const holyGroundTime = (u: Unit): number => HOLY_GROUND_TIME + 0.6 * n(u, 'clHolyTrail');

// ---------- Ward ----------

const HOST_SHARE = 0.5;
const REFLECT_REACH = 2;

const hostShare = (u: Unit): number => Math.min(1, HOST_SHARE + 0.05 * n(u, 'clWideHost'));

const reflectShare = (u: Unit): number =>
  1 + 0.1 * n(u, 'clBrightBurst') + 0.2 * n(u, 'clBrighterBurst');

// A line that adds Ward each time a cast raises the target's pool
function thickLine(amount: number): (spell: Skill, count: number) => Partial<Skill> {
  return (spell, count) => ({
    release(u, target, sim) {
      const before = target?.ward ?? 0;
      spell.release(u, target, sim);
      if (target?.alive && target.ward > before) {
        target.ward += amount * count;
      }
    },
  });
}

/** Host Ward. Ward goes to the whole party, each at half of the pool. */
const hostWard = (spell: Skill): Partial<Skill> => ({
  release(u, _target, sim) {
    const share = hostShare(u);
    for (const p of flockOf(u)) {
      const before = p.ward;
      spell.release(u, p, sim);
      p.ward = Math.max(before, Math.round(p.ward * share));
    }
  },
});

// What a Ward took since it was set: damage soaked, Ward left, and the pool that broke
interface Soak {
  soaked: number;
  left: number;
  pool: number;
}
type Soaks = WeakMap<Unit, WeakMap<Unit, Soak>>;

// Per watcher, then per Cleric, then per holder
const REFLECT_SOAK: Soaks = new WeakMap();
const MEND_SOAK: Soaks = new WeakMap();

/**
 * Calls `onBreak` for an ally of the unit whose Ward a blow just used up,
 * with the damage that Ward took, never more than its pool. A Ward that
 * rises between hits starts a new count. Each watcher and each Cleric keeps
 * its own count, so none takes it from another.
 */
function watchWards(
  unit: Unit,
  books: Soaks,
  onBreak: (holder: Unit, absorbed: number) => void,
): Lifecycle {
  let soaks = books.get(unit);
  if (!soaks) {
    soaks = new WeakMap();
    books.set(unit, soaks);
  }
  const book = soaks;
  const before = new WeakMap<UnitDamageEvent, number>();
  const note = (event: UnitDamageEvent): void => {
    const { target } = event;
    if (target.side !== unit.side || target.ward <= 0) {
      return;
    }
    before.set(event, target.ward);
    const soak = book.get(target);
    if (!soak || target.ward > soak.left) {
      book.set(target, { soaked: 0, left: target.ward, pool: target.ward });
    }
  };
  const settle = (event: UnitDamageEvent): void => {
    const was = before.get(event);
    const { target } = event;
    const soak = book.get(target);
    if (was === undefined || !soak) {
      return;
    }
    before.delete(event);
    soak.soaked += was - target.ward;
    soak.left = target.ward;
    if (target.ward > 0) {
      return;
    }
    book.delete(target);
    onBreak(target, Math.min(soak.soaked, soak.pool));
  };
  return together(
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Block, note),
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, settle),
  );
}

/** Reflecting Ward. A Ward that breaks bursts on enemies within 2 tiles for what it took. */
const REFLECTING_WARD: Passive = {
  id: 'clReflectingWard',
  setup: (unit) =>
    watchWards(unit, REFLECT_SOAK, (holder, absorbed) => {
      if (!unit.alive || absorbed <= 0) {
        return;
      }
      for (const e of hostiles(unit)) {
        if (e.alive && Math.hypot(e.x - holder.x, e.z - holder.z) <= REFLECT_REACH) {
          unit.hit(e, {
            kind: DamageKind.Magical,
            element: Element.Radiant,
            range: Range.Ranged,
            fixed: absorbed * reflectShare(unit),
            flags: DamageFlags.Skill | DamageFlags.AoE,
          });
        }
      }
    }),
};

/** Mending Ward. A Ward that breaks casts Heal, free, on its holder. */
const MENDING_WARD: Passive = {
  id: 'clMendingWard',
  setup: (unit) =>
    watchWards(unit, MEND_SOAK, (holder) => {
      if (holder.alive) {
        castLinked(unit, 'heal', holder);
      }
    }),
};

// ---------- Heal ----------

const MARTYR_SHARE = 0.5;
const MARTYR_DELAY = 8;
const RAISE_MANA = 20;
const RAISE_COOLDOWN = 20;
const WRATH_REACH = 8;

const raiseShare = (rank: number): number => 0.1 + rank * 0.05;
const martyrShare = (u: Unit): number => Math.min(1, MARTYR_SHARE + 0.05 * n(u, 'clStrongRise'));
const wrathShare = (u: Unit): number => 1 + 0.1 * n(u, 'clRighteous') + 0.2 * n(u, 'clWrathful');

// A line that heals a flat amount more than the cast
function mendLine(amount: number): (spell: Skill, count: number) => Partial<Skill> {
  return (spell, count) => ({
    release(u, target, sim) {
      spell.release(u, target, sim);
      if (target?.alive) {
        u.heal(target, amount * count);
      }
    },
  });
}

// A fallen merc within reach that can still be raised
const fallen = (u: Unit): Unit | null =>
  [...u.sim.units].find(
    (p) =>
      p.side === Side.Party &&
      !p.alive &&
      !p.torn &&
      p !== u.sim.bearer &&
      u.distanceTo(p) <= PRAYER_REACH,
  ) ?? null;

// When each Cleric last raised a merc
const RAISED = new WeakMap<Unit, number>();

const canRaise = (u: Unit, sim: Sim): boolean =>
  sim.time - (RAISED.get(u) ?? -RAISE_COOLDOWN) >= RAISE_COOLDOWN && u.mana >= RAISE_MANA;

/** Resurrection. Heal can raise a dead merc; a raise costs 20 mana and waits 20 seconds. */
const resurrection = (spell: Skill): Partial<Skill> => ({
  aim: (u, sim) => (canRaise(u, sim) ? fallen(u) : null) ?? spell.aim?.(u, sim) ?? null,
  release(u, target, sim) {
    if (target && !target.alive) {
      if (canRaise(u, sim) && target.revive(raiseShare(rankOf(u, 'heal')))) {
        RAISED.set(u, sim.time);
        u.mana = Math.max(0, u.mana - RAISE_MANA);
      }
      return;
    }
    spell.release(u, target, sim);
  },
});

// When each Cleric that died rises, and in which area
const RISES = new WeakMap<Unit, { at: number; area: number }>();
// The area in which each Cleric already used Martyr: it works once per area
const MARTYRED = new WeakMap<Unit, number>();

/** Martyr. When the Cleric dies, the dead allies rise, and the Cleric rises 8 seconds later. Once per area. */
const MARTYR: Passive = {
  id: 'clMartyr',
  setup: (unit) =>
    together(
      listen(unit.sim, SimEvents.UnitDies, EventPriority.Post, (event) => {
        if (event.source !== unit || MARTYRED.get(unit) === unit.sim.area) {
          return;
        }
        MARTYRED.set(unit, unit.sim.area);
        for (const p of unit.sim.units) {
          if (p !== unit && p.side === unit.side && p !== unit.sim.bearer && !p.alive && !p.torn) {
            p.revive(martyrShare(unit));
          }
        }
        RISES.set(unit, { at: unit.sim.time + MARTYR_DELAY, area: unit.sim.area });
      }),
      listen(unit.sim, SimEvents.Tick, EventPriority.Post, () => {
        const rise = RISES.get(unit);
        if (!rise || unit.sim.time < rise.at) {
          return;
        }
        RISES.delete(unit);
        if (rise.area === unit.sim.area && !unit.alive) {
          unit.revive(martyrShare(unit));
        }
      }),
    ),
};

/** Wrath. Each Heal also strikes the nearest enemy of the healed ally for the healed amount. */
const wrath = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    const before = target?.hp ?? 0;
    spell.release(u, target, sim);
    if (!target?.alive || target.hp <= before) {
      return;
    }
    const healed = target.hp - before;
    let nearest: Unit | null = null;
    for (const e of hostiles(u)) {
      if (
        e.alive &&
        e.distanceTo(target) <= WRATH_REACH &&
        (!nearest || e.distanceTo(target) < nearest.distanceTo(target))
      ) {
        nearest = e;
      }
    }
    if (nearest) {
      strike(u, nearest, {
        kind: DamageKind.Magical,
        element: Element.Radiant,
        range: Range.Ranged,
        fixed: healed * wrathShare(u) * (isBane(nearest) ? baneOf(u) : 1),
        flags: DamageFlags.Skill,
      });
    }
  },
});

// ---------- Sacred Ground ----------

const FIELD_RADIUS = 60;
const FIELD_RATIO = 20;
const FIELD_PER_RANK = 2;
const FIELD_BANE = 2;

// Burn a second of Hallowed Field, before the Undead and Occult bonus
const fieldRatio = (u: Unit): number =>
  FIELD_RATIO +
  FIELD_PER_RANK * rankOf(u, 'sacredGround') +
  2 * n(u, 'clHolyFire') +
  4 * n(u, 'clHolierFire');

// The newest ground of the Cleric, from a call that sets it
function groundLine(change: (u: Unit, zone: Zone, count: number) => void) {
  return (spell: Skill, count: number): Partial<Skill> => ({
    release(u, target, sim) {
      const zone = made(sim, () => {
        spell.release(u, target, sim);
      });
      if (zone) {
        change(u, zone, count);
      }
    },
  });
}

/** Hallowed Field. The ground covers the whole area and burns every enemy. */
const hallowedField = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    const zone = made(sim, () => {
      spell.release(u, target, sim);
    });
    if (!zone) {
      return;
    }
    zone.r = FIELD_RADIUS;
    alsoPulse(zone, (e) => {
      if (u.alive && e.side !== u.side && e.alive && e.aware && hostiles(u).includes(e)) {
        strike(u, e, {
          kind: DamageKind.Magical,
          element: Element.Radiant,
          range: Range.Ranged,
          ratio: fieldRatio(u) * (isBane(e) ? FIELD_BANE : 1),
          flags: DamageFlags.Skill | DamageFlags.AoE,
        });
      }
    });
  },
});

/** Sanctuary. No ally on the Cleric's ground can drop below 1 health. */
const SANCTUARY: Passive = {
  id: 'clSanctuary',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Pre, (event) => {
      const { target } = event;
      if (
        target.side === unit.side &&
        target.alive &&
        unit.sim.zones.some(
          (z) =>
            z.owner === unit &&
            (z.kind === 'sacredGround' || z.kind === HOLY_GROUND_KIND) &&
            within(z, target),
        )
      ) {
        event.flags |= DamageFlags.NonLethal;
      }
    }),
};

/** Bulwark of Faith. Each second, the Ward of every ally on the ground is cast again, free. */
const bulwark = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    const zone = made(sim, () => {
      spell.release(u, target, sim);
    });
    if (!zone) {
      return;
    }
    alsoPulse(zone, (p) => {
      if (p.side === u.side && p.alive) {
        castLinked(u, 'ward', p);
      }
    });
  },
});

// ---------- Smite ----------

// A Smite blow on a target, with every line the spell holds
function smiteStrike(u: Unit, target: Unit): void {
  strike(u, target, {
    kind: DamageKind.Magical,
    element: Element.Radiant,
    range: Range.Ranged,
    ratio: smiteRatioOf(u) * (isBane(target) ? baneOf(u) : 1),
    flags: DamageFlags.Skill,
  });
}

// Smite as the lines leave it: reach, damage and bane read from the counts
const SMITE_LINE: Partial<Skill> = {
  wants: (u, target) => target !== null && u.distanceTo(target) <= smiteReach(u),
  release(u, target) {
    if (target?.alive && u.distanceTo(target) <= smiteReach(u) + 1) {
      smiteStrike(u, target);
    }
  },
};

/** Exorcism. Smite destroys a non-boss Undead or Occult below 30%, and it explodes on its kind. */
const exorcism = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    const doomed =
      target?.alive === true &&
      isBane(target) &&
      target.rank !== Rank.Boss &&
      !target.named &&
      target.hp < target.derived.maxHp * exorcismBelow(u) &&
      u.distanceTo(target) <= smiteReach(u) + 1;
    if (!doomed) {
      spell.release(u, target, sim);
      return;
    }
    // Worn to 1 health, so the spell as the other legendaries leave it kills the target
    target.hp = 1;
    target.aware = true;
    spell.release(u, target, sim);
    if (isAlive(target)) {
      u.hit(target, { kind: DamageKind.True, fixed: 2, flags: DamageFlags.Skill });
    }
    for (const e of hostiles(u)) {
      if (
        e !== target &&
        e.alive &&
        isBane(e) &&
        Math.hypot(e.x - target.x, e.z - target.z) <= EXPLODE_REACH
      ) {
        smiteStrike(u, e);
      }
    }
  },
});

// When each enemy last hurt an ally, by Cleric
const HURT_AT = new WeakMap<Unit, Map<Unit, number>>();

/** Judgement, the watch: notes each enemy that hurts an ally. */
const JUDGEMENT: Passive = {
  id: 'clJudgement',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      if (event.value > 0 && event.target.side === unit.side && event.source.side !== unit.side) {
        let book = HURT_AT.get(unit);
        if (!book) {
          book = new Map();
          HURT_AT.set(unit, book);
        }
        book.set(event.source, unit.sim.time);
      }
    }),
};

/** Judgement. Smite also strikes every enemy that hurt an ally in the last 3 seconds. */
const judgement = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    const book = HURT_AT.get(u);
    if (!book) {
      return;
    }
    for (const [e, at] of book) {
      if (sim.time - at > JUDGEMENT_TIME || !e.alive) {
        book.delete(e);
      } else if (e !== target && hostiles(u).includes(e)) {
        smiteStrike(u, e);
      }
    }
  },
});

/** Holy Ground. A kill by Smite lays a small Sacred Ground, cast free, for 3 seconds. */
const holyGround = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    const living = target?.alive === true;
    spell.release(u, target, sim);
    if (!living || isAlive(target)) {
      return;
    }
    const zone = made(sim, () => {
      castLinked(u, 'sacredGround', target);
    });
    if (zone) {
      zone.kind = HOLY_GROUND_KIND;
      zone.r = HOLY_GROUND_RADIUS;
      zone.life = holyGroundTime(u);
    }
  },
});

// ---------- The upgrades ----------

// The common and elite lines that cut a share of the cooldown or the mana
function cutLine(
  id: string,
  spell: string,
  tier: 'common' | 'elite',
  name: string,
  what: 'cooldown' | 'cost',
  share: number,
): Upgrade {
  return {
    id,
    spell,
    tier,
    name,
    describe: (_rank, count = 1) =>
      `-${pct(1 - left(share, count))} ${what === 'cooldown' ? 'cooldown' : 'mana'}.`,
    patch: (base, count) => ({ [what]: base[what] * left(share, count) }),
  };
}

const CLERIC_UPGRADES: Upgrade[] = [
  // Ward
  {
    id: 'clHostWard',
    spell: 'ward',
    tier: 'legendary',
    name: 'Host Ward',
    describe: () => `Wards the whole party, each at ${pct(HOST_SHARE)} of the pool.`,
    patch: (spell) => hostWard(spell),
  },
  {
    id: 'clReflectingWard',
    spell: 'ward',
    tier: 'legendary',
    name: 'Reflecting Ward',
    damage: true,
    describe: () =>
      `A Ward that breaks bursts on enemies within ${REFLECT_REACH} tiles for the damage it absorbed.`,
    effect: REFLECTING_WARD,
  },
  {
    id: 'clMendingWard',
    spell: 'ward',
    tier: 'legendary',
    name: 'Mending Ward',
    describe: () => 'A Ward that breaks casts Heal, free, on its holder.',
    effect: MENDING_WARD,
  },
  {
    id: 'clThickWard',
    spell: 'ward',
    tier: 'common',
    name: 'Thick Ward',
    describe: (_rank, count = 1) => `+${4 * count} Ward.`,
    patch: thickLine(4),
  },
  cutLine('clQuickWard', 'ward', 'common', 'Quick Ward', 'cooldown', 0.1),
  cutLine('clLightWard', 'ward', 'common', 'Light Ward', 'cost', 0.1),
  {
    id: 'clBrightBurst',
    spell: 'ward',
    tier: 'common',
    name: 'Bright Burst',
    damage: true,
    describe: (_rank, count = 1) => `+${10 * count}% of the absorbed damage to the burst.`,
    patch: NUMBER,
  },
  {
    id: 'clWideHost',
    spell: 'ward',
    tier: 'common',
    name: 'Wide Host',
    requires: 'clHostWard',
    describe: (_rank, count = 1) => `+${5 * count}% to each ${pct(HOST_SHARE)} share.`,
    patch: NUMBER,
  },
  {
    id: 'clThickerWard',
    spell: 'ward',
    tier: 'elite',
    name: 'Thicker Ward',
    describe: (_rank, count = 1) => `+${8 * count} Ward.`,
    patch: thickLine(8),
  },
  cutLine('clQuickerWard', 'ward', 'elite', 'Quicker Ward', 'cooldown', 0.2),
  {
    id: 'clBrighterBurst',
    spell: 'ward',
    tier: 'elite',
    name: 'Brighter Burst',
    damage: true,
    describe: (_rank, count = 1) => `+${20 * count}% of the absorbed damage to the burst.`,
    patch: NUMBER,
  },

  // Heal
  {
    id: 'clResurrection',
    spell: 'heal',
    tier: 'legendary',
    name: 'Resurrection',
    describe: (rank) =>
      `Can raise a dead merc with ${pct(raiseShare(rank))} health, for ${RAISE_MANA} more mana, once every ${RAISE_COOLDOWN} seconds. Torn bodies stay dead.`,
    patch: (spell) => resurrection(spell),
  },
  {
    id: 'clMartyr',
    spell: 'heal',
    tier: 'legendary',
    name: 'Martyr',
    describe: () =>
      `When the Cleric dies, every dead ally in the area rises at ${pct(MARTYR_SHARE)}, and the Cleric rises ${MARTYR_DELAY} seconds later.`,
    effect: MARTYR,
  },
  {
    id: 'clWrath',
    spell: 'heal',
    tier: 'legendary',
    name: 'Wrath',
    damage: true,
    describe: () =>
      'Each Heal also strikes the nearest enemy of the healed ally for the healed amount as Radiant damage, with the bonus of Smite against the Undead and the Occult.',
    patch: (spell) => wrath(spell),
  },
  {
    id: 'clDeepMend',
    spell: 'heal',
    tier: 'common',
    name: 'Deep Mend',
    describe: (_rank, count = 1) => `+${6 * count} health.`,
    patch: mendLine(6),
  },
  cutLine('clQuickMend', 'heal', 'common', 'Quick Mend', 'cooldown', 0.1),
  cutLine('clLightMend', 'heal', 'common', 'Light Mend', 'cost', 0.1),
  {
    id: 'clRighteous',
    spell: 'heal',
    tier: 'common',
    name: 'Righteous',
    damage: true,
    describe: (_rank, count = 1) => `+${10 * count}% of the healed amount to the strike.`,
    patch: NUMBER,
  },
  {
    id: 'clStrongRise',
    spell: 'heal',
    tier: 'common',
    name: 'Strong Rise',
    requires: 'clMartyr',
    describe: (_rank, count = 1) =>
      `+${5 * count}% to the ${pct(MARTYR_SHARE)} the dead rise with.`,
    patch: NUMBER,
  },
  {
    id: 'clDeeperMend',
    spell: 'heal',
    tier: 'elite',
    name: 'Deeper Mend',
    describe: (_rank, count = 1) => `+${12 * count} health.`,
    patch: mendLine(12),
  },
  cutLine('clQuickerMend', 'heal', 'elite', 'Quicker Mend', 'cooldown', 0.2),
  {
    id: 'clWrathful',
    spell: 'heal',
    tier: 'elite',
    name: 'Wrathful',
    damage: true,
    describe: (_rank, count = 1) => `+${20 * count}% of the healed amount to the strike.`,
    patch: NUMBER,
  },

  // Sacred Ground
  {
    id: 'clHallowedField',
    spell: 'sacredGround',
    tier: 'legendary',
    name: 'Hallowed Field',
    damage: true,
    describe: (rank) =>
      `The ground covers the whole area, heals every ally and burns every enemy for ${FIELD_RATIO + FIELD_PER_RANK * rank}% Radiant damage a second, doubled on the Undead and the Occult.`,
    patch: (spell) => hallowedField(spell),
  },
  {
    id: 'clSanctuary',
    spell: 'sacredGround',
    tier: 'legendary',
    name: 'Sanctuary',
    describe: () => 'No ally on the ground can drop below 1 health.',
    effect: SANCTUARY,
  },
  {
    id: 'clBulwark',
    spell: 'sacredGround',
    tier: 'legendary',
    name: 'Bulwark of Faith',
    describe: () => 'Each second, the Ward of every ally on the ground is cast again, free.',
    patch: (spell) => bulwark(spell),
  },
  {
    id: 'clRichGround',
    spell: 'sacredGround',
    tier: 'common',
    name: 'Rich Ground',
    describe: (_rank, count = 1) => `+${count} health a second.`,
    patch: groundLine((u, zone, count) => {
      alsoPulse(zone, (p) => {
        if (p.side === u.side) {
          u.heal(p, count);
        }
      });
    }),
  },
  {
    id: 'clWideGround',
    spell: 'sacredGround',
    tier: 'common',
    name: 'Wide Ground',
    describe: (_rank, count = 1) => `+${(0.2 * count).toFixed(1)} tiles of radius.`,
    patch: groundLine((_u, zone, count) => {
      zone.r += 0.2 * count;
    }),
  },
  {
    id: 'clLongGround',
    spell: 'sacredGround',
    tier: 'common',
    name: 'Long Ground',
    describe: (_rank, count = 1) => `+${(0.8 * count).toFixed(1)} s of ground.`,
    patch: groundLine((_u, zone, count) => {
      zone.life += 0.8 * count;
    }),
  },
  cutLine('clQuickGround', 'sacredGround', 'common', 'Quick Ground', 'cooldown', 0.1),
  {
    id: 'clHolyFire',
    spell: 'sacredGround',
    tier: 'common',
    name: 'Holy Fire',
    damage: true,
    describe: (_rank, count = 1) => `+${2 * count}% Hallowed Field burn a second.`,
    patch: NUMBER,
  },
  {
    id: 'clRicherGround',
    spell: 'sacredGround',
    tier: 'elite',
    name: 'Richer Ground',
    describe: (_rank, count = 1) => `+${2 * count} health a second.`,
    patch: groundLine((u, zone, count) => {
      alsoPulse(zone, (p) => {
        if (p.side === u.side) {
          u.heal(p, 2 * count);
        }
      });
    }),
  },
  {
    id: 'clLongerGround',
    spell: 'sacredGround',
    tier: 'elite',
    name: 'Longer Ground',
    describe: (_rank, count = 1) => `+${(1.6 * count).toFixed(1)} s of ground.`,
    patch: groundLine((_u, zone, count) => {
      zone.life += 1.6 * count;
    }),
  },
  {
    id: 'clHolierFire',
    spell: 'sacredGround',
    tier: 'elite',
    name: 'Holier Fire',
    damage: true,
    describe: (_rank, count = 1) => `+${4 * count}% Hallowed Field burn a second.`,
    patch: NUMBER,
  },

  // Smite
  {
    id: 'clExorcism',
    spell: 'smite',
    tier: 'legendary',
    name: 'Exorcism',
    describe: () =>
      `Destroys any non-boss Undead or Occult below ${pct(EXORCISM_BELOW)} health, and it explodes against others of its kind within ${EXPLODE_REACH} tiles.`,
    patch: (spell) => exorcism(spell),
  },
  {
    id: 'clJudgement',
    spell: 'smite',
    tier: 'legendary',
    name: 'Judgement',
    describe: () =>
      `Also strikes every enemy that hurt an ally in the last ${JUDGEMENT_TIME} seconds.`,
    patch: (spell) => judgement(spell),
    effect: JUDGEMENT,
  },
  {
    id: 'clHolyGround',
    spell: 'smite',
    tier: 'legendary',
    name: 'Holy Ground',
    describe: () =>
      `A kill lays a small Sacred Ground, cast free, for ${HOLY_GROUND_TIME} seconds.`,
    patch: (spell) => holyGround(spell),
  },
  {
    id: 'clBrightStrike',
    spell: 'smite',
    tier: 'common',
    name: 'Bright Strike',
    describe: (_rank, count = 1) => `+${12 * count}% damage.`,
    patch: SMITE_LINE,
  },
  {
    id: 'clBane',
    spell: 'smite',
    tier: 'common',
    name: 'Bane',
    describe: (_rank, count = 1) =>
      `+${5 * count}% to the half again on the Undead and the Occult.`,
    patch: SMITE_LINE,
  },
  {
    id: 'clLongReach',
    spell: 'smite',
    tier: 'common',
    name: 'Long Reach',
    describe: (_rank, count = 1) => `+${0.5 * count} tiles of reach.`,
    patch: SMITE_LINE,
  },
  cutLine('clQuickStrike', 'smite', 'common', 'Quick Strike', 'cooldown', 0.1),
  {
    id: 'clLowBar',
    spell: 'smite',
    tier: 'common',
    name: 'Low Bar',
    requires: 'clExorcism',
    describe: (_rank, count = 1) => `+${3 * count}% to the ${pct(EXORCISM_BELOW)} that destroys.`,
    patch: NUMBER,
  },
  {
    id: 'clBrighterStrike',
    spell: 'smite',
    tier: 'elite',
    name: 'Brighter Strike',
    describe: (_rank, count = 1) => `+${24 * count}% damage.`,
    patch: SMITE_LINE,
  },
  {
    id: 'clGreaterBane',
    spell: 'smite',
    tier: 'elite',
    name: 'Greater Bane',
    describe: (_rank, count = 1) => `+${10 * count}% to the bonus on the Undead and the Occult.`,
    patch: SMITE_LINE,
  },
  {
    id: 'clHolyTrail',
    spell: 'smite',
    tier: 'elite',
    name: 'Holy Trail',
    requires: 'clHolyGround',
    describe: (_rank, count = 1) =>
      `+${(0.6 * count).toFixed(1)} s to the ${HOLY_GROUND_TIME} s ground.`,
    patch: NUMBER,
  },
];

export default CLERIC_UPGRADES;
