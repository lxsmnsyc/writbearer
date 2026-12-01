import type RNG from '../../core/rng';
import type Sim from '../../sim/sim';
import type Unit from '../../sim/unit';
import ABBESS from './abbess';
import BROOD_MOTHER from './brood-mother';
import GATEKEEPER from './gatekeeper';
import HOLLOWED_SAINT from './hollowed-saint';
import type { BossDef } from './types';

export type { BossDef } from './types';

/** Every built boss, by id, the parked Hollowed Saint too. A boss pair adds its defs here. */
export const BOSSES: ReadonlyMap<string, BossDef> = new Map(
  [BROOD_MOTHER, GATEKEEPER, ABBESS, HOLLOWED_SAINT].map((def) => [def.id, def]),
);

/**
 * The designed five bosses of each of phases 1 and 2 (doc 17 "Bosses"), fixed
 * so a seed keeps its meaning as bosses land. Phase 3 has none: its last area
 * is the tomb. The Hollowed Saint and the Faceless Regent are parked, in no
 * pool. Each pool holds at least one built boss; the others fall back to it.
 */
export const POOLS: readonly (readonly string[])[] = [
  ['broodMother', 'drownedReeve', 'lanternEater', 'abbess', 'drownedChoir'],
  ['gatekeeper', 'siegeCrew', 'bridgeWarden', 'ossuaryBishop', 'usurper'],
];

/** The stream area the roll uses: `BOSS_ROLL + depth`. */
export const BOSS_ROLL = 7000;

const poolOf = (layer: number): readonly string[] =>
  POOLS[Math.min(Math.max(layer, 0), POOLS.length - 1)];

/**
 * An id that is built, or the first built id of its pool. `built` is the
 * registry's ids; tests pass their own.
 */
export function resolveBoss(
  id: string,
  built: ReadonlySet<string> = new Set(BOSSES.keys()),
): string {
  if (built.has(id)) {
    return id;
  }
  const pool = POOLS.find((p) => p.includes(id)) ?? POOLS[0];
  return pool.find((p) => built.has(p)) ?? POOLS[0][0];
}

/**
 * Rolls a phase's boss from its pool of five.
 * Pass `streams.area(1, Stream.Map, BOSS_ROLL + depth)`, so no other stream
 * moves.
 */
export function rollBoss(rng: RNG, depth: number, built?: ReadonlySet<string>): string {
  return resolveBoss(rng.pick(poolOf(depth)), built);
}

/**
 * Spawns a boss by id, or the phase's first boss when there is no id. A boss
 * has no level.
 */
export function spawnBoss(sim: Sim, phase: number, x: number, z: number, id?: string): Unit {
  const def = BOSSES.get(resolveBoss(id ?? poolOf(phase)[0])) ?? BROOD_MOTHER;
  return def.spawn(sim, x, z);
}
