import { EventPriority } from '../core/event-emitter';
import { SimEvents } from '../sim/events';
import { strike } from '../sim/sim';
import { type Passive, type Skill, type StatRow, Targeting } from '../sim/skill';
import { hostiles } from '../sim/targeting';
import { DamageFlags, DamageKind, Element, Race, Range, Side } from '../sim/types';
import type Unit from '../sim/unit';
import { setZone } from '../sim/zone';
import listen from './passives';
import { isElite, rankOf } from './skills';

// How far the Cleric's prayers reach, in tiles.
export const PRAYER_REACH = 6;
// 20 a rank, not doc 16's 10: the other spells' gains are halved, but at 10
// three mercs beat the layer-1 boss in only 4 of 6 seeds, and
// test/sim/bosses.test.ts needs 5.
export const healBase = (rank: number): number => 40 + rank * 20;
export const healAmount = (u: Unit, rank: number): number => healBase(rank) + u.derived.matkMax;
// Allies below this share of health are worth a Heal.
export const HEAL_BELOW = 0.7;

// The living party within reach of the Cleric, the bearer included.
export function flockOf(u: Unit): Unit[] {
  return u.sim.living(Side.Party).filter((p) => u.distanceTo(p) <= PRAYER_REACH);
}

// The ally most in need, by share of health. The bearer comes first when
// it is in danger at all.
export function neediest(
  u: Unit,
  below: number,
  skip: (p: Unit) => boolean = () => false,
): Unit | null {
  const hurt = flockOf(u).filter((p) => p.hp < p.derived.maxHp * below && !skip(p));
  const bearer = hurt.find((p) => p === u.sim.bearer);
  if (bearer) {
    return bearer;
  }
  return hurt.sort((a, b) => a.hp / a.derived.maxHp - b.hp / b.derived.maxHp).at(0) ?? null;
}

/** Cleric, Mercy tier 1. Mends one ally, or the bearer. */
export const HEAL: Skill = {
  id: 'heal',
  name: 'Heal',
  describe: () => 'Mends one ally, or the bearer.',
  rows: [
    { label: 'Heal', value: healBase, note: '+ magic attack' },
    { label: 'Range', value: () => PRAYER_REACH, unit: ' tiles' },
  ],
  cost: 10,
  cooldown: 2.5,
  windup: 0.6,
  recovery: 0.3,
  targeting: Targeting.Ally,
  mends: true,
  aim: (u) => neediest(u, HEAL_BELOW),
  wants: (_u, target) => target !== null,
  elite: () => false,
  release(u, target) {
    if (target?.alive) {
      u.heal(target, healAmount(u, rankOf(u, 'heal')));
    }
  },
};

export const SMITE_REACH = 5;
export const smiteRatio = (rank: number): number => 110 + rank * 10;
// Smite burns the Undead and the Occult harder.
export const SMITE_BANE = 1.5;

/**
 * Cleric, Inquisition tier 1. Holy fire called down on an enemy.
 *
 * Rework (docs/design/21-spell-audit.md#cleric): make it a delayed circle that lands after a short warning, aimed at held enemies.
 */
export const SMITE: Skill = {
  id: 'smite',
  name: 'Smite',
  describe: () => 'Holy fire called down on an enemy, harder on the Undead and the Occult.',
  rows: [
    { label: 'Damage', value: smiteRatio, unit: '%', note: 'magical, Radiant' },
    {
      label: 'Vs Undead, Occult',
      value: (rank) => smiteRatio(rank) * SMITE_BANE,
      unit: '%',
      note: 'magical, Radiant',
    },
    { label: 'Range', value: () => SMITE_REACH, unit: ' tiles' },
  ],
  cost: 8,
  cooldown: 3,
  windup: 0.5,
  recovery: 0.3,
  targeting: Targeting.Enemy,
  wants: (u, target) => target !== null && u.distanceTo(target) <= SMITE_REACH,
  elite: (_u, target) => target !== null && isElite(target),
  release(u, target) {
    if (!target?.alive || u.distanceTo(target) > SMITE_REACH + 1) {
      return;
    }
    const bane = target.race === Race.Undead || target.element === Element.Occult;
    strike(u, target, {
      kind: DamageKind.Magical,
      element: Element.Radiant,
      range: Range.Ranged,
      ratio: smiteRatio(rankOf(u, 'smite')) * (bane ? SMITE_BANE : 1),
      flags: DamageFlags.Skill,
    });
  },
};

// The Cleric's later skills, from the skill-tree design. First numbers, for
// balance to settle.

// Awake enemies going for one of the party, that the Cleric may target. An
// elite in a Duel is not one of them (docs/design/16-builds.md, Duel).
export const after = (u: Unit, ally: Unit): Unit[] =>
  hostiles(u).filter((e) => e.aware && e.target === ally);

// Whether the Cleric already has a zone of this kind on the ground
export const placed = (u: Unit, kind: string): boolean =>
  u.sim.zones.some((z) => z.owner === u && z.kind === kind);

// The bearer first, then the rest of the flock
export const bearerFirst = (u: Unit, pick: (p: Unit) => boolean): Unit | null => {
  const flock = flockOf(u).filter(pick);
  return flock.find((p) => p === u.sim.bearer) ?? flock.at(0) ?? null;
};

// ---------- Sanctuary ----------

export const wardBase = (rank: number): number => 30 + rank * 8;
export const wardAmount = (u: Unit, rank: number): number => wardBase(rank) + u.derived.matkMax;

/**
 * Sanctuary tier 1. A Ward on an ally or the bearer: a pool that takes
 * magical damage before its health does.
 *
 * Rework (docs/design/21-spell-audit.md#cleric): absorbs only magic; absorb both kinds, or give it a clear magic identity.
 */
export const WARD: Skill = {
  id: 'ward',
  name: 'Ward',
  describe: () => 'Gives an ally or the bearer a Ward that absorbs magical damage.',
  rows: [
    { label: 'Ward', value: wardBase, note: '+ magic attack' },
    { label: 'Range', value: () => PRAYER_REACH, unit: ' tiles' },
  ],
  cost: 10,
  cooldown: 4,
  windup: 0.4,
  recovery: 0.3,
  targeting: Targeting.Ally,
  aim: (u) =>
    bearerFirst(u, (p) => after(u, p).length > 0 && p.ward < wardAmount(u, rankOf(u, 'ward')) / 2),
  wants: (_u, target) => target !== null,
  elite: (u, target) => target !== null && after(u, target).some(isElite),
  release(u, target) {
    if (target?.alive) {
      target.ward = Math.max(target.ward, wardAmount(u, rankOf(u, 'ward')));
    }
  },
};

export const SACRED_RADIUS = 2.2;
export const SACRED_TIME = 8;
// Health a second at a rank, before magic attack: 2.5 a rank, rounded down
export const sacredBase = (rank: number): number => 6 + Math.floor(rank * 2.5);
export const sacredHeal = (u: Unit, rank: number): number =>
  sacredBase(rank) + Math.round(u.derived.matkMax * 0.25);

// The hurt ally with the most hurt allies around it, if two or more are
export const hurtCluster = (u: Unit): Unit | null => {
  const hurt = flockOf(u).filter((p) => p.hp < p.derived.maxHp * 0.8);
  const count = (p: Unit): number => hurt.filter((q) => q.distanceTo(p) <= SACRED_RADIUS).length;
  const best = hurt.sort((a, b) => count(b) - count(a)).at(0);
  return best && count(best) >= 2 ? best : null;
};

/** Sanctuary tier 2. Hallows the ground: allies on it are healed each second. */
export const SACRED_GROUND: Skill = {
  id: 'sacredGround',
  name: 'Sacred Ground',
  describe: () => 'Hallows the ground around an ally. Allies on it heal each second.',
  rows: [
    { label: 'Heal', value: sacredBase, note: '+ ¼ magic attack, per second' },
    { label: 'Duration', value: () => SACRED_TIME, unit: ' s' },
    { label: 'Radius', value: () => SACRED_RADIUS, unit: ' tiles' },
  ],
  cost: 18,
  cooldown: 14,
  windup: 0.7,
  recovery: 0.3,
  targeting: Targeting.Ally,
  mends: true,
  aim: (u) => (placed(u, 'sacredGround') ? null : hurtCluster(u)),
  wants: (_u, target) => target !== null,
  elite: () => false,
  release(u, target, sim) {
    if (!target) {
      return;
    }
    const heal = sacredHeal(u, rankOf(u, 'sacredGround'));
    setZone(sim, {
      kind: 'sacredGround',
      owner: u,
      x: target.x,
      z: target.z,
      r: SACRED_RADIUS,
      life: SACRED_TIME,
      element: Element.Radiant,
      pulse: (p) => {
        if (p.side === u.side) {
          u.heal(p, heal);
        }
      },
    });
  },
};

const AEGIS_CALM = 3;
const AEGIS_REACH = 8;
const AEGIS_WARD = 80;
const AEGIS_WARD_LEVEL = 4;
const aegisWard = (u: Unit): number => AEGIS_WARD + u.level * AEGIS_WARD_LEVEL;

/** Sanctuary capstone. Out of a fight, the bearer's Ward fills again. */
export const AEGIS: Passive = {
  id: 'aegis',
  setup: (unit) => {
    let quietSince = 0;
    return listen(unit.sim, SimEvents.Tick, EventPriority.Post, () => {
      const { sim } = unit;
      const bearer = sim.bearer;
      if (!bearer?.alive || !unit.alive) {
        return;
      }
      const fight = sim
        .living(Side.Monster)
        .some((e) => e.aware && e.distanceTo(bearer) <= AEGIS_REACH);
      if (fight) {
        quietSince = sim.time;
      } else if (sim.time - quietSince >= AEGIS_CALM) {
        bearer.ward = Math.max(bearer.ward, aegisWard(unit));
      }
    });
  },
};
export const aegisText = (): string => "Out of a fight, the Cleric refills the bearer's Ward.";

export const AEGIS_ROWS: readonly StatRow[] = [
  { label: 'Ward', value: () => AEGIS_WARD, note: `+ ${AEGIS_WARD_LEVEL} per Cleric level` },
  { label: 'After', value: () => AEGIS_CALM, unit: ' s', note: 'out of a fight' },
];
