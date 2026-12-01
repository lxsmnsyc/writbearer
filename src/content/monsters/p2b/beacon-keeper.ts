import { EventPriority } from '../../../core/event-emitter';
import { Hunt } from '../../../sim/ai';
import { SimEvents } from '../../../sim/events';
import { ItemType } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { Race, Range, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';
import { summon } from '../summon';

// First numbers. fit-story tunes them.
// Seconds between wakes while the beacon burns
export const WAKE_EVERY = 10;
// The most wakes one beacon makes
export const WAKE_MOST = 3;
// A pack is every sleeper this near the first one found
const PACK_REACH = 6;

// Posts and banners are not packs
const OBJECTS = new Set(['hornPost', 'drownedBell', 'warBanner', 'beacon']);

interface Lit {
  keeper: Unit;
  // Seconds since the last wake, and how many wakes it has made
  t: number;
  woke: number;
}

// Fight state: not saved mid-fight. Each burning beacon and its keeper
const BEACONS = new WeakMap<Sim, Map<Unit, Lit>>();
// The keepers that have lit a beacon already
const LIT = new WeakMap<Sim, Set<Unit>>();
const WATCHED = new WeakSet<Sim>();

function beaconsOf(sim: Sim): Map<Unit, Lit> {
  let beacons = BEACONS.get(sim);
  if (!beacons) {
    beacons = new Map();
    BEACONS.set(sim, beacons);
  }
  return beacons;
}

// The nearest sleeper to the beacon, then every sleeper near it: one pack
function sleepingPack(sim: Sim, beacon: Unit): Unit[] {
  let first: Unit | null = null;
  let bestD = Infinity;
  for (const u of sim.living(Side.Monster)) {
    const d = u.distanceTo(beacon);
    if (!u.aware && !OBJECTS.has(u.kind) && d < bestD) {
      first = u;
      bestD = d;
    }
  }
  if (!first) {
    return [];
  }
  const pack: Unit[] = [];
  for (const u of sim.living(Side.Monster)) {
    if (!u.aware && !OBJECTS.has(u.kind) && u.distanceTo(first) <= PACK_REACH) {
      pack.push(u);
    }
  }
  return pack;
}

// Wakes the pack and sends it for the bearer, as a horn's call does
function wake(sim: Sim, beacon: Unit): void {
  const bearer = sim.bearer;
  for (const u of sleepingPack(sim, beacon)) {
    u.aware = true;
    u.lastSeen = bearer ? { x: bearer.x, z: bearer.z } : null;
  }
}

// While a beacon burns it wakes a pack every 10 seconds. It falls with its keeper.
function watch(sim: Sim): void {
  if (WATCHED.has(sim)) {
    return;
  }
  WATCHED.add(sim);
  sim.on(SimEvents.Tick, EventPriority.Post, (event) => {
    for (const [beacon, lit] of beaconsOf(sim)) {
      if (!beacon.alive) {
        beaconsOf(sim).delete(beacon);
        continue;
      }
      lit.t += event.dt;
      if (lit.t >= WAKE_EVERY && lit.woke < WAKE_MOST) {
        lit.t -= WAKE_EVERY;
        lit.woke++;
        wake(sim, beacon);
      }
    }
  });
  sim.on(SimEvents.UnitDies, EventPriority.Post, (event) => {
    for (const [beacon, lit] of beaconsOf(sim)) {
      if (lit.keeper === event.source) {
        beaconsOf(sim).delete(beacon);
        beacon.hp = 0;
        beacon.die(null);
      }
    }
  });
}

/** Whether a unit is a beacon that burns now. */
export function burns(unit: Unit): boolean {
  return unit.alive && beaconsOf(unit.sim).has(unit);
}

/**
 * Beacon Keeper. Lights a beacon as it wakes. Every 10 seconds while the
 * beacon burns, the nearest sleeping pack wakes and marches in, up to 3 times. Mercs break
 * the beacon as they break a horn post.
 */
export const LIGHT_BEACON: Skill = {
  id: 'lightBeacon',
  name: 'Light Beacon',
  describe: () =>
    `Lights a beacon when it wakes. Every ${WAKE_EVERY} seconds while it burns, the nearest sleeping pack wakes and marches in, up to ${WAKE_MOST} times.`,
  cost: 0,
  cooldown: 1,
  windup: 0.4,
  recovery: 0.3,
  targeting: Targeting.Self,
  wants(u) {
    return !(LIT.get(u.sim)?.has(u) ?? false);
  },
  elite() {
    return false;
  },
  release(u, _target, sim) {
    // Step 1: one beacon per keeper
    let lit = LIT.get(sim);
    if (!lit) {
      lit = new Set();
      LIT.set(sim, lit);
    }
    if (lit.has(u)) {
      return;
    }
    lit.add(u);
    // Step 2: it burns where the keeper stands
    const beacon = summon(sim, 'beacon', u.x, u.z);
    beaconsOf(sim).set(beacon, { keeper: u, t: 0, woke: 0 });
    watch(sim);
  },
};

// A watchman of the signal towers with a torch on a pole.
// Phase 2, large: the Signal Towers.
const BEACON_KEEPER: MonsterDef = {
  kind: 'beaconKeeper',
  name: 'Beacon Keeper',
  phase: 1,
  size: 'large',
  faction: 'guard',
  template: fixedStats(
    { hp: 1200, attack: [74, 86], armor: 62, accuracy: 26, evasion: 15 },
    {
      name: 'Beacon Keeper',
      range: Range.Melee,
      kit: { reach: 1.4, interval: 1.8, hitAt: 0.6, moveSpeed: 1.8, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
      skills: [LIGHT_BEACON],
    },
  ),
  threat: 8,
  card: monsterCard('beaconKeeper', 'Beacon Keeper', 2, {
    fits: [ItemType.Body],
    describe: '+8% max health.',
    modifiers: [{ stat: 'maxHp', percent: 8 }],
  }),
  bestiary: {
    who: 'The watchman of a signal tower, still waiting for an order to stand down.',
    how: 'Lights a beacon as it wakes. Every 10 seconds while it burns, the nearest sleeping pack wakes and marches in, up to 3 times. Break the beacon as you break a horn post, or kill the keeper: the beacon falls with it.',
  },
  icon: 'hollowSoldier',
};

export default BEACON_KEEPER;
