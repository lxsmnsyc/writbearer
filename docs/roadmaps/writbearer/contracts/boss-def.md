---
name: boss-def
version: 4
status: frozen
defined_by: bp-roll
---

# Contract: boss-def

## Purpose

One module per boss, registered in one place, and a fixed pool of five per phase, so the boss pairs (bb-*) can be built in parallel without editing shared tables. Used by bp-ground, bb-reeve-siege, bb-bishop-usurper, bb-bridge-lantern, bb-choir-regent.

## Interface

```ts
// src/content/bosses/types.ts
export interface BossDef {
  id: string; // 'drownedReeve'; also the monster kind
  name: string; // 'The Drowned Reeve'
  phase: 0 | 1; // the pool it belongs to; a parked boss (the Hollowed Saint) is in none
  template: Template; // MONSTERS[id]; the template stays in its monster module
  spawn(sim: Sim, x: number, z: number): Unit; // no level: stats are fixed
  arena?: (stage: Stage, rng: RNG) => void; // field variant: bridge, islands; not called yet, bp-ground wires it in src/gen/stage/arena.ts
  // field?: (sim: Sim, stage: Stage) => BossFieldRun | null; // added by bp-ground with the boss-field contract
  card: ItemBase;
  bestiary: BestiaryEntry;
  view: { kind: Kind; size: number };
  icon: IconName;
}

// src/content/bosses/index.ts
export const BOSSES: ReadonlyMap<string, BossDef>;
export const POOLS: readonly (readonly string[])[]; // the designed five of phase 1 and of phase 2, fixed
export const BOSS_ROLL: number;
export function resolveBoss(id: string, built?: ReadonlySet<string>): string; // unbuilt id -> first built id of its pool
export function rollBoss(rng: RNG, depth: number, built?: ReadonlySet<string>): string; // built: for tests
export function spawnBoss(sim: Sim, phase: number, x: number, z: number, id?: string): Unit; // no id: the phase's first boss
```

## Behavior

- The roll uses `streams.area(1, Stream.Map, BOSS_ROLL + depth)`; it never draws from the layer map's RNG.
- An id in a pool that is not built yet resolves to the first built id of that pool, so a seed keeps its meaning as bosses land.
- Phase 3 has no pool: its last area is the tomb. The Hollowed Saint and the Faceless Regent are in no pool.
- A moved boss takes its new phase's boss row (doc 18 "Bosses"): the Drowned Choir phase 1, the Usurper phase 2.
- `MapNode.boss` and `Stage.bossId` carry the id; old saves without it get the layer's current boss.

## Stub

The four current bosses registered as defs, unchanged.

## Contract tests

- `test/sim/boss-pool.test.ts`: determinism, no shift of other streams, fallback for unbuilt ids, each pool holds 5 and none repeats, the parked bosses are in no pool.

## Changes

- v1: initial.
- v2 (frozen by bp-roll, PR #34): `template` is `Template` (`MONSTERS[id]`), not a moved `MonsterTemplate`; `card` is `ItemBase`; `bestiary` is `BestiaryEntry`; `field` is left for bp-ground to add; `resolveBoss` and `BOSS_ROLL` exported, `rollBoss` takes an optional `built` set. `src/content/bosses.ts` stays as a barrel. `e2e/map.spec.ts` names the layer-1 boss ("Area 8: The Brood Mother"); a boss node that changes the layer-1 pool's first built boss updates it. Affects bp-ground, bb-*.
- v3 (2026-11-30, phases-core and boss-stats): pools are by phase, three pools of 4. `layer` becomes `phase: 0|1|2`. `spawn` is `(sim, x, z, scale?)` with no level. `spawnBoss` is `(sim, phase, x, z, id?, areaPhase?)`; endless scales a boss by `bossScale(areaPhase, phase)`. The change request is done.
- v4 (2026-12-01, boss-pools): two pools of 5, `BossDef.phase` is `0 | 1`, no Endless line, the Hollowed Saint and the Faceless Regent parked. Pool order, phase 1: `broodMother`, `drownedReeve`, `lanternEater`, `abbess`, `drownedChoir`. Phase 2: `gatekeeper`, `siegeCrew`, `bridgeWarden`, `ossuaryBishop`, `usurper`. The change request is done.
