import { strike } from '../sim/sim';
import { type Skill, Targeting } from '../sim/skill';
import type { StatusDef } from '../sim/status';
import { CHILL } from '../sim/statuses';
import { DamageFlags, Element, Side } from '../sim/types';
import type Unit from '../sim/unit';
import { warn } from '../sim/warning';

// One skill for each mini-boss, in place of the fixed modifiers it had
// before (doc 18, "Mini-bosses"). A mini-boss keeps its base monster's own
// skills too. Numbers are first guesses.

// Seconds a ground warning shows before a skill that has no hit of its own takes effect
const SHOWN = 0.8;
// Toll: how far the bell wakes a pack round the nearest sleeper
const TOLL_REACH = 3;
// Vigil: the share of health it mends, and the share of health below which it does
const VIGIL = { heal: 0.12, below: 0.85, r: 1.5, lasts: 3 };
// Close Ranks: reach, armor added, seconds it lasts
const RANKS = { reach: 4, armor: 40, lasts: 6 };
// Volley: how near the target must be, arrows, their spread, how wide each
// lands, seconds shown first, and the hit
const VOLLEY = { reach: 9, arrows: 3, spread: 1.6, r: 0.9, windup: 1, ratio: 90 };
// Horn Blink: how far from the party it must be, how near it lands, seconds
// shown first
const BLINK = { far: 6, land: 1.5, windup: 0.8 };
// Cold Tide: how wide, seconds shown first, and the hit
const TIDE = { r: 3, windup: 1.2, ratio: 70 };
// Rally Cry: reach, attack added in percent, seconds it lasts
const RALLY = { reach: 6, attack: 30, lasts: 8 };

/** Keeping vigil: a mark over the First Keeper while its Cantors mend it. */
export const VIGILANT: StatusDef = {
  id: 'vigilant',
  name: 'Vigilant',
  duration: VIGIL.lasts,
  immunity: 0,
  buff: true,
};

/** Closed ranks: armor from the Shield-Oath's call. */
export const CLOSED_RANKS: StatusDef = {
  id: 'closedRanks',
  name: 'Closed Ranks',
  duration: RANKS.lasts,
  immunity: 0,
  buff: true,
  modifiers: () => [{ stat: 'armor', add: RANKS.armor }],
};

/** Rallied: attack from the Last Herald's cry. */
export const RALLIED: StatusDef = {
  id: 'rallied',
  name: 'Rallied',
  duration: RALLY.lasts,
  immunity: 0,
  buff: true,
  modifiers: () => [
    { stat: 'atkMin', percent: RALLY.attack },
    { stat: 'atkMax', percent: RALLY.attack },
  ],
};

// The monsters within reach of a unit, itself included
function near(u: Unit, reach: number): Unit[] {
  const out: Unit[] = [];
  for (const m of u.sim.living(Side.Monster)) {
    if (u.distanceTo(m) <= reach) {
      out.push(m);
    }
  }
  return out;
}

// Shows a ring on the ground, then does `then` once it has filled
function show(u: Unit, x: number, z: number, r: number, then: () => void): void {
  warn(u.sim, {
    x,
    z,
    shape: { kind: 'circle', r },
    windup: SHOWN,
    spare: Side.Monster,
    strike: () => undefined,
    source: u,
    done: then,
  });
}

// The nearest other monster still asleep, or null
function sleeper(u: Unit): Unit | null {
  let best: Unit | null = null;
  for (const m of u.sim.living(Side.Monster)) {
    if (
      m !== u &&
      !m.aware &&
      m.kind !== 'hornPost' &&
      (!best || u.distanceTo(m) < u.distanceTo(best))
    ) {
      best = m;
    }
  }
  return best;
}

/**
 * The Bell-Ringer. It tolls its hand bell, and the nearest sleeping pack
 * wakes and runs for the party.
 */
export const TOLL: Skill = {
  id: 'toll',
  name: 'Toll',
  describe: () => 'Tolls a bell that wakes the nearest sleeping pack.',
  cost: 0,
  cooldown: 10,
  windup: 0.1,
  recovery: 0.4,
  targeting: Targeting.Self,
  wants(u) {
    return sleeper(u) !== null;
  },
  elite() {
    return false;
  },
  release(u) {
    const next = sleeper(u);
    if (!next) {
      return;
    }
    // The pack that will wake is shown first
    show(u, next.x, next.z, TOLL_REACH, () => {
      for (const m of u.sim.living(Side.Monster)) {
        if (!m.aware && next.distanceTo(m) <= TOLL_REACH) {
          m.aware = true;
          m.lastSeen = { x: u.x, z: u.z };
        }
      }
    });
  },
};

/**
 * The First Keeper. A vigil that mends it, kept up only while one of its
 * Cantors still lives to sing it.
 */
export const VIGIL_OF_KEEPERS: Skill = {
  id: 'keepersVigil',
  name: 'Keeper’s Vigil',
  describe: () =>
    `Mends ${VIGIL.heal * 100}% of its health while one of its Cantors lives to sing.`,
  cost: 0,
  cooldown: 8,
  windup: 0.1,
  recovery: 0.4,
  targeting: Targeting.Self,
  wants(u) {
    if (u.hp >= u.derived.maxHp * VIGIL.below) {
      return false;
    }
    for (const m of u.sim.living(Side.Monster)) {
      if (m.kind === 'cantor') {
        return true;
      }
    }
    return false;
  },
  elite() {
    return false;
  },
  release(u) {
    // A ring shows on it, then it mends and a mark stays over it
    show(u, u.x, u.z, VIGIL.r, () => {
      if (u.alive) {
        u.heal(u, u.derived.maxHp * VIGIL.heal);
        u.addStatus(VIGILANT, u);
      }
    });
  },
};

/**
 * The Shield-Oath. It calls its pack to close ranks: armor for it and the
 * monsters beside it for a few seconds.
 */
export const CLOSE_RANKS: Skill = {
  id: 'closeRanks',
  name: 'Close Ranks',
  describe: () =>
    `Gives itself and the monsters within ${RANKS.reach} tiles ${RANKS.armor} armor for ${RANKS.lasts} seconds.`,
  cost: 0,
  cooldown: 12,
  windup: 0.1,
  recovery: 0.4,
  targeting: Targeting.Self,
  wants(u, _target, sim) {
    return sim.foes(Side.Monster).some((p) => u.distanceTo(p) <= RANKS.reach + 2);
  },
  elite() {
    return false;
  },
  release(u) {
    show(u, u.x, u.z, RANKS.reach, () => {
      for (const m of near(u, RANKS.reach)) {
        m.addStatus(CLOSED_RANKS, u);
      }
    });
  },
};

/**
 * The Bone Quartermaster. A volley of three arrows, each shown on the ground
 * first, so the party can step out.
 */
export const VOLLEY_OF_ARROWS: Skill = {
  id: 'quartermasterVolley',
  name: 'Volley',
  describe: () => `Looses ${VOLLEY.arrows} arrows at once, each shown on the ground first.`,
  cost: 0,
  cooldown: 7,
  windup: 0.5,
  recovery: 0.5,
  targeting: Targeting.Enemy,
  wants(u, target) {
    return target !== null && u.distanceTo(target) <= VOLLEY.reach;
  },
  elite() {
    return false;
  },
  release(u, target, sim) {
    if (!target) {
      return;
    }
    // The arrows land across the line from it to the target. They overlap, and a
    // target inside two circles takes both.
    const a = Math.atan2(target.z - u.z, target.x - u.x) + Math.PI / 2;
    for (let i = 0; i < VOLLEY.arrows; i++) {
      const off = (i - (VOLLEY.arrows - 1) / 2) * VOLLEY.spread;
      warn(sim, {
        x: target.x + Math.cos(a) * off,
        z: target.z + Math.sin(a) * off,
        shape: { kind: 'circle', r: VOLLEY.r },
        windup: VOLLEY.windup,
        spare: Side.Monster,
        source: u,
        strike: (v) => {
          strike(u, v, {
            ratio: VOLLEY.ratio,
            flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
          });
        },
      });
    }
  },
};

/**
 * The Horn of the Road. It blinks to land beside the party, shown on the
 * ground first.
 */
export const HORN_BLINK: Skill = {
  id: 'hornBlink',
  name: 'Horn Blink',
  describe: () => 'Blinks to land beside the party, shown on the ground first.',
  cost: 0,
  cooldown: 9,
  windup: 0.2,
  recovery: 0.2,
  targeting: Targeting.Self,
  wants(u, _target, sim) {
    const bearer = sim.bearer;
    return bearer?.alive === true && u.distanceTo(bearer) > BLINK.far;
  },
  elite() {
    return false;
  },
  release(u, _target, sim) {
    const bearer = sim.bearer;
    if (!bearer?.alive) {
      return;
    }
    const a = Math.atan2(u.z - bearer.z, u.x - bearer.x);
    const want = {
      x: bearer.x + Math.cos(a) * BLINK.land,
      z: bearer.z + Math.sin(a) * BLINK.land,
    };
    const at = sim.nav?.free(want.x, want.z, 2) ?? want;
    warn(sim, {
      x: at.x,
      z: at.z,
      shape: { kind: 'circle', r: 0.8 },
      windup: BLINK.windup,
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
  },
};

/**
 * The Drowned Cantor. A cold tide rolls out round it, shown first, and
 * chills whoever it catches.
 */
export const COLD_TIDE: Skill = {
  id: 'coldTide',
  name: 'Cold Tide',
  describe: () =>
    `A tide of ${TIDE.r} tiles round it, shown first, that chills whoever it catches.`,
  cost: 0,
  cooldown: 10,
  windup: 0.4,
  recovery: 0.4,
  targeting: Targeting.Self,
  wants(u, _target, sim) {
    return sim.foes(Side.Monster).some((p) => u.distanceTo(p) <= TIDE.r + 1);
  },
  elite() {
    return false;
  },
  release(u, _target, sim) {
    warn(sim, {
      x: u.x,
      z: u.z,
      shape: { kind: 'circle', r: TIDE.r },
      windup: TIDE.windup,
      spare: Side.Monster,
      source: u,
      strike: (v) => {
        strike(u, v, {
          ratio: TIDE.ratio,
          element: Element.Frost,
          buildup: [{ status: CHILL, amount: 40 }],
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
      },
    });
  },
};

/**
 * The Last Herald. A cry that raises the attack of the monsters near it for
 * a few seconds.
 */
export const RALLY_CRY: Skill = {
  id: 'rallyCry',
  name: 'Rally Cry',
  describe: () =>
    `Raises the attack of the monsters within ${RALLY.reach} tiles by ${RALLY.attack}% for ${RALLY.lasts} seconds.`,
  cost: 0,
  cooldown: 14,
  windup: 0.1,
  recovery: 0.4,
  targeting: Targeting.Self,
  wants(u, _target, sim) {
    return sim.foes(Side.Monster).some((p) => u.distanceTo(p) <= RALLY.reach + 4);
  },
  elite() {
    return false;
  },
  release(u) {
    show(u, u.x, u.z, RALLY.reach, () => {
      for (const m of near(u, RALLY.reach)) {
        m.addStatus(RALLIED, u);
      }
    });
  },
};
