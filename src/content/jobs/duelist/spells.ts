import type { Lifecycle } from '../../../core/lifecycle';
import { Hunt } from '../../../sim/ai';
import { SimEvents } from '../../../sim/events';
import { countOf } from '../../../sim/links';
import { strike } from '../../../sim/sim';
import { type Passive, type Skill, type StatRow, Targeting } from '../../../sim/skill';
import type { StatusDef } from '../../../sim/status';
import { allowed } from '../../../sim/targeting';
import { DamageFlags, Range, Rank, Side, ValuePriority } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import listen from '../../passives';
import { inReach, isElite, rankOf } from '../../skills';

// The Duelist's spells and innate, from docs/design/16-builds.md. Numbers are
// first guesses. The spells are exported so the elite upgrades can patch them.

// How far from the Duelist an elite may stand for a Duel to begin
export const DUEL_RANGE = 2.5;
// How far Shadowstep reaches for a caster or healer
export const SHADOWSTEP_RANGE = 8;
// How far Lunge reaches
export const LUNGE_RANGE = 4;
// The chance to parry a melee hit, in percent
export const RIPOSTE_CHANCE = 15;

export const duelTime = (rank: number): number => 4 + rank * 0.5;

// What each line adds to a base number of the spell, per copy held. The
// lines are declared in upgrades.ts; the spell code reads them here because
// it owns the numbers.
export const LINE_STEP = {
  longCall: 0.2,
  longDuel: 0.4,
  longerDuel: 0.7,
  farStep: 0.6,
  fartherStep: 1.3,
  longReach: 0.3,
  longerReach: 0.6,
} as const;

// Sums the copies of lines the unit holds, each times its step
const lineSum = (u: Unit, ...ids: (keyof typeof LINE_STEP)[]): number => {
  let sum = 0;
  for (const id of ids) {
    sum += LINE_STEP[id] * countOf(u, `dl${id[0].toUpperCase()}${id.slice(1)}`);
  }
  return sum;
};

/** How far from the Duelist an elite may stand for a Duel, with its lines. */
export const duelRange = (u: Unit): number => DUEL_RANGE + lineSum(u, 'longCall');
/** Seconds a Duel binds at a rank, with its lines. */
export const bindTime = (u: Unit, rank: number): number =>
  duelTime(rank) + lineSum(u, 'longDuel', 'longerDuel');
/** How far Shadowstep reaches, with its lines. */
export const stepRange = (u: Unit): number =>
  SHADOWSTEP_RANGE + lineSum(u, 'farStep', 'fartherStep');
/** How far Lunge reaches, with its lines. */
export const thrustRange = (u: Unit): number =>
  LUNGE_RANGE + lineSum(u, 'longReach', 'longerReach');
export const shadowstepRatio = (rank: number): number => 130 + rank * 10;
export const lungeRatio = (rank: number): number => 120 + rank * 10;
export const flurryRatio = (rank: number): number => 40 + rank * 4;
export const FLURRY_HITS = 4;

// Duelists whose Duel is being released with Kingslayer
export const KINGSLAYING = new WeakSet<Unit>();

// The power of a Duel with a boss: the party may still hit it
const KING = 2;

/**
 * Bound in a Duel. Both fighters carry it, each with the other as its source.
 * While it lasts, neither may target or be targeted by anyone else (area hits
 * still land). It ends when either dies.
 */
export const DUELING: StatusDef = {
  id: 'dueling',
  name: 'Duel',
  duration: 4,
  immunity: 0,
  endsWithSource: true,
  setup: (status): Lifecycle => {
    const { sim } = status.unit;
    const a = status.unit;
    const b = status.source;
    const forbid = (event: { source: Unit; target: Unit; allowed: boolean }): void => {
      // Only the pair may choose each other: a choice that crosses the bond is refused.
      const bound = (u: Unit): boolean => u === a || u === b;
      if (status.power >= KING) {
        // A boss duel: the party may still hit the boss, but nobody else
        // may pick the Duelist, and the pair pick only each other.
        const boss = a.rank === Rank.Boss ? a : b;
        const duelist = boss === a ? b : a;
        if (bound(event.source)) {
          event.allowed = event.target === (event.source === a ? b : a);
        } else if (event.target === duelist) {
          event.allowed = false;
        }
        return;
      }
      if (bound(event.source) !== bound(event.target)) {
        event.allowed = false;
      }
    };
    return {
      start: () => {
        sim.on(SimEvents.CheckTarget, ValuePriority.Post, forbid);
      },
      stop: () => {
        sim.off(SimEvents.CheckTarget, ValuePriority.Post, forbid);
      },
    };
  },
};

/** The unit a unit is bound to in a Duel, or null. */
export const partnerOf = (u: Unit): Unit | null => u.statuses.get(DUELING.id)?.source ?? null;

/**
 * Binds `a` and `b` in a Duel for `time` seconds. With `king`, a boss may
 * still be hit by the party. Returns whether it began.
 */
export function beginDuel(a: Unit, b: Unit, time: number, king = false): boolean {
  if (partnerOf(a) || partnerOf(b)) {
    return false;
  }
  const power = king ? KING : 1;
  const first = a.addStatus(DUELING, b, time, power);
  const second = b.addStatus(DUELING, a, time, power);
  if (!first || !second) {
    // Either side refused it (immune, dead): neither is bound.
    a.removeStatus(DUELING.id);
    b.removeStatus(DUELING.id);
    return false;
  }
  a.target = b;
  b.target = a;
  return true;
}

const isAlive = (u: Unit): boolean => u.alive;
const dueling = (u: Unit): boolean => partnerOf(u) !== null;

/**
 * Duelist spell 1. Binds the Duelist and one elite: neither can target or be
 * targeted by anyone else for a few seconds.
 */
export const DUEL: Skill = {
  id: 'duel',
  name: 'Duel',
  describe: () =>
    'Binds the Duelist and one elite: neither can target or be targeted by anyone else.',
  rows: [
    { label: 'Duration', value: duelTime, unit: ' s' },
    { label: 'Range', value: () => DUEL_RANGE, unit: ' tiles' },
  ],
  cost: 14,
  cooldown: 16,
  windup: 0.4,
  recovery: 0.3,
  targeting: Targeting.Enemy,
  wants(u, target) {
    return (
      target !== null &&
      isElite(target) &&
      !dueling(u) &&
      !dueling(target) &&
      u.distanceTo(target) <= duelRange(u)
    );
  },
  elite(_u, target) {
    return target !== null && isElite(target);
  },
  release(u, target) {
    if (
      !target?.alive ||
      dueling(u) ||
      dueling(target) ||
      u.distanceTo(target) > duelRange(u) + 0.5
    ) {
      return;
    }
    target.aware = true;
    u.face(target);
    beginDuel(
      u,
      target,
      bindTime(u, rankOf(u, 'duel')),
      KINGSLAYING.has(u) && target.rank === Rank.Boss,
    );
  },
};

// Whether a monster casts spells or heals, the targets Shadowstep looks for
function isCaster(e: Unit): boolean {
  return e.hunt === Hunt.Support || e.skills.length > 0 || e.weapon.matk > 0;
}

// The nearest caster or healer the Duelist may target
export function casterFor(u: Unit): Unit | null {
  let best: Unit | null = null;
  for (const e of allowed(u, u.sim.living(Side.Monster))) {
    if (e.aware && isCaster(e) && u.distanceTo(e) <= stepRange(u)) {
      if (!best || u.distanceTo(e) < u.distanceTo(best)) {
        best = e;
      }
    }
  }
  return best;
}

// Moves `u` to a point `gap` tiles from `target` along the bearing `angle`,
// if the ground there is open. Returns whether it moved.
export function stepTo(u: Unit, target: Unit, angle: number, gap: number): boolean {
  const x = target.x + Math.cos(angle) * gap;
  const z = target.z + Math.sin(angle) * gap;
  if (u.sim.nav && !u.sim.nav.walkable(x, z)) {
    return false;
  }
  u.x = x;
  u.z = z;
  u.face(target);
  return true;
}

/**
 * Duelist spell 2. Teleports behind a caster or healer, then hits it from
 * behind, so a shield cannot block it.
 */
export const SHADOWSTEP: Skill = {
  id: 'shadowstep',
  name: 'Shadowstep',
  describe: () => 'Teleports behind a caster or healer and hits it from behind, past its shield.',
  rows: [
    { label: 'Damage', value: shadowstepRatio, unit: '%', note: 'physical' },
    { label: 'Range', value: () => SHADOWSTEP_RANGE, unit: ' tiles' },
  ],
  cost: 10,
  cooldown: 10,
  windup: 0.25,
  recovery: 0.3,
  targeting: Targeting.Enemy,
  closes: true,
  aim: (u) => casterFor(u),
  wants: (_u, target) => target !== null,
  elite(_u, target) {
    return target !== null && isElite(target);
  },
  release(u, target) {
    if (!target?.alive || u.distanceTo(target) > stepRange(u) + 0.5) {
      return;
    }
    // Behind is opposite to where the target faces.
    const back = target.angle + Math.PI;
    const gap = u.kit.reach * 0.8;
    if (!stepTo(u, target, back, gap) && !stepTo(u, target, back, gap * 0.5)) {
      return;
    }
    strike(u, target, {
      ratio: shadowstepRatio(rankOf(u, 'shadowstep')),
      flags: DamageFlags.Skill,
    });
  },
};

/**
 * Duelist spell 3. A thrust that closes the gap: the Duelist crosses it and
 * strikes.
 *
 * Rework (docs/design/21-spell-audit.md#duelist): make it a vector dash through a line, as the Cut Through Covenant does today.
 */
export const LUNGE: Skill = {
  id: 'lunge',
  name: 'Lunge',
  describe: () => 'A thrust that closes the gap to its target.',
  rows: [
    { label: 'Damage', value: lungeRatio, unit: '%', note: 'physical' },
    { label: 'Range', value: () => LUNGE_RANGE, unit: ' tiles' },
  ],
  cost: 8,
  cooldown: 6,
  windup: 0.3,
  recovery: 0.3,
  targeting: Targeting.Enemy,
  closes: true,
  wants: (u, target) => target !== null && u.distanceTo(target) <= thrustRange(u),
  elite(_u, target) {
    return target !== null && isElite(target);
  },
  release(u, target) {
    if (!target?.alive || u.distanceTo(target) > thrustRange(u) + 0.5) {
      return;
    }
    // Ends one reach from the target, on the side the Duelist came from.
    if (u.distanceTo(target) > u.kit.reach) {
      const from = Math.atan2(u.z - target.z, u.x - target.x);
      if (!stepTo(u, target, from, u.kit.reach * 0.8)) {
        return;
      }
    }
    strike(u, target, { ratio: lungeRatio(rankOf(u, 'lunge')), flags: DamageFlags.Skill });
  },
};

/**
 * Duelist spell 4, the filler. Four quick hits, each through the full damage
 * pipeline.
 *
 * Rework (docs/design/21-spell-audit.md#duelist): consider Blade Storm as a channel.
 */
export const FLURRY: Skill = {
  id: 'flurry',
  name: 'Flurry',
  describe: () => 'Quick hits on one target.',
  rows: [
    { label: 'Damage', value: flurryRatio, unit: '%', note: 'physical, per hit' },
    { label: 'Hits', value: () => FLURRY_HITS },
  ],
  cost: 8,
  cooldown: 3,
  windup: 0.3,
  recovery: 0.4,
  targeting: Targeting.Enemy,
  wants: (u, target) => inReach(u, target),
  elite(_u, target) {
    return target !== null && isElite(target);
  },
  release(u, target) {
    if (!target?.alive || u.distanceTo(target) > u.kit.reach + 0.5) {
      return;
    }
    const ratio = flurryRatio(rankOf(u, 'flurry'));
    for (let i = 0; i < FLURRY_HITS; i++) {
      // A hit that kills ends the flurry
      if (!isAlive(target)) {
        break;
      }
      strike(u, target, { ratio, flags: DamageFlags.Skill });
    }
  },
};

/**
 * Duelist innate. A melee hit on the Duelist may be parried: it is cancelled
 * and answered by a free counter. The counter never misses, so it cannot be
 * parried back.
 */
export const RIPOSTE: Passive = {
  id: 'riposte',
  setup: (unit) =>
    listen(unit.sim, SimEvents.CheckHit, ValuePriority.Post, (event) => {
      if (
        event.target !== unit ||
        !unit.alive ||
        !event.hit ||
        event.range !== Range.Melee ||
        event.source.side === unit.side ||
        event.flags & (DamageFlags.Sure | DamageFlags.Reflected) ||
        unit.disabled
      ) {
        return;
      }
      if (unit.sim.rng.random() * 100 >= RIPOSTE_CHANCE) {
        return;
      }
      event.hit = false;
      event.critical = false;
      unit.face(event.source);
      strike(unit, event.source, { flags: DamageFlags.BasicAttack | DamageFlags.Sure });
    }),
};

export const riposteText = (): string =>
  'May parry a melee hit and answer it with a free counter that never misses.';

export const RIPOSTE_ROWS: readonly StatRow[] = [
  { label: 'Parry chance', value: () => RIPOSTE_CHANCE, unit: '%', note: 'melee hits' },
];
