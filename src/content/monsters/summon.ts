import type Sim from '../../sim/sim';
import type Unit from '../../sim/unit';
import type { MonsterKind } from './table';

// spawn.ts imports the defs, so a def cannot import spawn.ts: lint refuses
// the cycle, and a dynamic import of it at load time races the defs' own
// load. spawn.ts hands its function over here when it loads instead.
type Spawner = (sim: Sim, kind: MonsterKind, x: number, z: number) => Unit;

let spawner: Spawner | null = null;

/** Called once by spawn.ts, so a def's monster can summon through spawnMonster. */
export function setSpawner(fn: Spawner): void {
  spawner = fn;
}

/**
 * Spawns a monster that another monster summons or drops, through
 * spawnMonster, so the area's spawn steps apply to it. Throws before spawn.ts
 * has loaded, which never happens during a fight.
 */
export function summon(sim: Sim, kind: MonsterKind, x: number, z: number): Unit {
  if (!spawner) {
    throw new Error('summon called before spawn.ts loaded');
  }
  return spawner(sim, kind, x, z);
}
