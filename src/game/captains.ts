import { setLastCallCaller } from '../content/area-effects/run';
import { MONSTERS, type MonsterKind, spawnMonster } from '../content/roster';
import { type Pack, THREAT } from '../gen/stage';
import { fieldedPair } from '../gen/stage/waves';
import type Sim from '../sim/sim';
import { Side } from '../sim/types';
import type Unit from '../sim/unit';
import { warn } from '../sim/warning';
import { areaOf } from './area-spawn';

// Captains at work. Once a captain is in the fight, it calls more of its
// pack on a beat, up to a few times. Where they will come is shown on the
// ground first. Killing the captain stops the calls, so it is the one to go
// for.

/** Seconds from a captain waking to its first call, and between calls. */
export const FIRST_CALL = 4;
export const CALL_EVERY = 12;
/** How many times a captain calls. */
export const CALLS = 3;
// How far behind the captain its followers come, away from the bearer, and
// how long the ground warns of them first
const BEHIND = 4;
const ARRIVE = { r: 1.6, windup: 1.2 };
// How far apart the followers come, as a ring
const SPREAD = 0.8;

// How many a captain calls each time: three, one more each layer down
const FOLLOWERS = 3;
// A large monster calls two, again and again, with this many of its calls alive at most
const LARGE_FOLLOWERS = 2;
export const BROOD_MOST = 6;

// The followers a captain calls: the cheapest of its pack, as many as it
// calls at once.
export function followersOf(pack: Pack, layer: number): string[] {
  const rest = pack.kinds.filter((_, i) => i !== pack.captain);
  const cheap = [...rest].sort((a, b) => THREAT[a] - THREAT[b]);
  const pool = cheap.slice(0, Math.ceil(cheap.length / 2));
  if (pool.length === 0) {
    return [];
  }
  // A pack whose captain is its large monster calls two at a time
  const count =
    pack.large !== undefined && pack.large === pack.captain ? LARGE_FOLLOWERS : FOLLOWERS + layer;
  return Array.from({ length: count }, (_, i) => pool[i % pool.length]);
}

const isMonsterKind = (k: string): k is MonsterKind => k in MONSTERS;

// The calls each captain has made, to count those still alive
const brood = new WeakMap<Unit, Unit[]>();

const alive = (captain: Unit): Unit[] => (brood.get(captain) ?? []).filter((m) => m.alive);

// A large monster calls two of its encounter's small monsters
function callsOf(sim: Sim, u: Unit): readonly string[] {
  const id = areaOf(sim)?.encounter;
  if (u.calls.length > 0 || !id) {
    return u.calls;
  }
  const { small } = fieldedPair(id);
  return Array.from({ length: LARGE_FOLLOWERS }, () => small);
}

// Last Call (area effects): a large monster calls `count` of its small monsters at once
setLastCallCaller((sim, u, count) => {
  const small = callsOf(sim, u).at(0);
  if (small) {
    callFollowers(
      sim,
      u,
      Array.from({ length: count }, () => small),
    );
  }
});

export default class Captains {
  // Seconds each captain has been in the fight, and how many times it has called
  private readonly woke = new WeakMap<Unit, { t: number; called: number }>();

  /** Works every captain in the fight. Returns those that called now. */
  update(sim: Sim, dt: number): Unit[] {
    const called: Unit[] = [];
    for (const u of sim.living(Side.Monster)) {
      if (u.large && u.calls.length === 0) {
        u.calls = callsOf(sim, u);
      }
      if (u.calls.length === 0 || !u.aware) {
        continue;
      }
      const w = this.woke.get(u) ?? { t: 0, called: 0 };
      this.woke.set(u, w);
      w.t += dt;
      // A large monster calls for as long as it lives, a few of its calls alive at a time
      if ((!u.large && w.called >= CALLS) || w.t < FIRST_CALL + w.called * CALL_EVERY) {
        continue;
      }
      // The call counts even when the brood is full, so the next one still
      // comes CALL_EVERY seconds on: the cadence is kept on purpose
      w.called++;
      if (u.large && alive(u).length >= BROOD_MOST) {
        continue;
      }
      callFollowers(sim, u, u.calls, true);
      called.push(u);
    }
    return called;
  }
}

/**
 * Shows where a captain's followers will come, behind it, then brings them
 * there, already in the fight. None come if it dies first. A large captain
 * never has more than BROOD_MOST of its calls alive on its timer (`capped`), so
 * a call that finds it full brings only what fits. An area effect's one-time
 * burst, as Last Call's, is not capped. Calls are made, not placed: no experience and
 * no large flag.
 */
export function callFollowers(
  sim: Sim,
  captain: Unit,
  kinds: readonly string[] = captain.calls,
  capped = false,
): void {
  const from = sim.bearer ?? captain;
  const d = Math.hypot(captain.x - from.x, captain.z - from.z) || 1;
  const want = {
    x: captain.x + ((captain.x - from.x) / d) * BEHIND,
    z: captain.z + ((captain.z - from.z) / d) * BEHIND,
  };
  const at = sim.nav?.free(want.x, want.z) ?? want;
  warn(sim, {
    ...at,
    shape: { kind: 'circle', r: ARRIVE.r },
    windup: ARRIVE.windup,
    spare: null,
    source: captain,
    strike: () => undefined,
    done: () => {
      const room = capped && captain.large ? BROOD_MOST - alive(captain).length : kinds.length;
      const made = alive(captain);
      brood.set(captain, made);
      for (const [i, kind] of kinds.filter(isMonsterKind).slice(0, Math.max(0, room)).entries()) {
        const a = (i / kinds.length) * Math.PI * 2;
        const r = i === 0 ? 0 : SPREAD;
        const m = spawnMonster(sim, kind, at.x + Math.cos(a) * r, at.z + Math.sin(a) * r);
        m.aware = true;
        made.push(m);
      }
    },
  });
}
