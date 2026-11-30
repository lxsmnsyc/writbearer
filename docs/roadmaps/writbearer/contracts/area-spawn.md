---
name: area-spawn
version: 2
status: frozen
audience: internal
approved:
defined_by: split-spawn
---

# Contract: area-spawn

## Purpose

One place where every monster that enters an area passes, so the rules of docs 17 and 18 that touch each spawned monster live in their own modules instead of in `src/game/stage.ts` and `src/gen/stage/packs.ts`. Today `spawnStage` in `src/game/stage.ts` spawns packs, mini-bosses and the boss; waves, mobs, captains' calls, summons, raises, horn calls and mutators spawn elsewhere through `spawnMonster`. Used by large-monsters (large rules), monster-stats (endless multiplier), rating-rules (rating 0 cut), area-effects (effects), area-xp (kill weights), and the moved pack code that pair-packs and rating-gen own.

## Interface

```ts
// src/game/area-spawn.ts (new)
export type SpawnSource =
  | 'placed' // rolled with the area: packs, site keepers, the lair, quarry, mini-bosses, escorts, the boss, every wave and mob the area rolled
  | 'made'; // made during the fight: captains' calls, summons, raised dead, horn calls, mutator spawns
export interface SpawnContext {
  stage: Stage | null; // the area it spawns into; null outside an area (tests)
  source: SpawnSource;
  pack?: Pack; // the pack it belongs to, when placed from one
  index?: number; // its index in pack.kinds
}
export type AreaSpawnStep = (unit: Unit, ctx: SpawnContext, sim: Sim) => void;

// src/game/spawn-steps/index.ts (new): fixed order, one module per step
export const AREA_SPAWN_STEPS: readonly AreaSpawnStep[] = [
  large, // spawn-steps/large.ts, owned by large-monsters
  endless, // spawn-steps/endless.ts, owned by monster-stats
  rating, // spawn-steps/rating.ts, owned by rating-rules
  effects, // spawn-steps/effects.ts, owned by area-effects
  xp, // spawn-steps/xp.ts, owned by area-xp
];

// How the game tells the sim which area is live and how a spawn site tags its source
export function setArea(sim: Sim, stage: Stage | null): void; // called by enterStage and joinStage
export function spawnTagged(source: SpawnSource, fn: () => Unit, extra?: { pack?: Pack; index?: number }): Unit;

// Moved, no behavior change (src/gen/stage/)
// packs.ts: Pack, placePacks, appointCaptains, packOf, shoots, PACK_DISTANCE
// factions.ts: Faction, FACTIONS, MIXED, factionPool, approachPack, siteKeepers, lairPack
// budget.ts: areaBudget, ELITE_FROM, ELITE_THREAT, BUDGET_*
// threat.ts: THREAT
// level.ts: monsterLevel (to be deleted once its callers are gone)
// affix-roll.ts: rollAffixes, AFFIX_COUNT
// src/gen/stage.ts keeps re-exporting what it re-exports today.
// src/game/stage-spawn.ts: spawnStage, assassinAmong (moved from src/game/stage.ts)
// src/game/captains.ts: followersOf (moved from src/game/stage.ts)
```

## Behavior

- `spawnMonster` in `src/content/spawn.ts` runs `AREA_SPAWN_STEPS` on every unit it makes, after the template steps (`SPAWN_STEPS`). A unit made with no tag is `made`.
- Every spawn site that places what the area rolled wraps its call in `spawnTagged('placed', ...)`: `spawnStage`, waves and mobs as the objective code sends them, the boss and mini-boss spawns.
- A step reads only `unit`, `ctx` and `sim`, and keeps its own state in a WeakMap in its module. A step never spawns.
- The order of `AREA_SPAWN_STEPS` is fixed here. A node fills its own module and never edits `index.ts`.
- Generation draws do not move: split-spawn changes no stream and no generated stage.

## Stub

split-spawn creates the five step modules as no-ops (`export default function step(): void {}`), so each owner fills its own file.

## Contract tests

`test/game/area-spawn.test.ts`: a placed pack monster and a captain's call both pass through every step, tagged `placed` and `made`; the stage snapshot tests stay unchanged.

## Changes

- v1: initial.
- v2 (2026-11-30, monster-stats): monsters have no level. See "Version 2 changes" below.

## Version 2 changes

From monster-stats' outcome. Where this differs from the text above, this holds.

For the orchestrator to fold into the contracts. Nothing was edited there.

### monster-def

- `spawnMonster(sim, kind, x, z, options?: MonsterOptions)`: no level. `MonsterOptions = { elite?, rank?, name?, modifiers?, atAreaPhase? }`. `modifiers` apply to every spawn. Every monster spawns at level 0.
- `fixedStats`: every stat is exact at spawn (level 0). The "accuracy and evasion still add the unit's level" note is gone.
- New in `src/content/monsters/place.ts` (re-exported by `roster.ts`): `Place { phase; size }`, `placeOf(kind)`, `bandOf(kind, size?)`, `scaleWritten(unit, factors)`, `evenly(scale)`, `StatFactors`, `rescaleToPhase(unit, phase)`. A def's `phase` and `size` feed `placeOf`.
- `Unit.phase: number | null`: the phase a monster's written stats are for; null for mercs, the bearer, wards and bosses.
- `resistLevel(u)` (`src/sim/resist.ts`, default export): buildup thresholds read it in place of `u.level`; 13, 22, 30, 39 by phase for a monster.
- `spawnMiniBoss(sim, def, x, z)`, `spawnDisguisedAssassin(sim, x, z)`, `spawnBroodMother(sim, x, z)`; `RaiseOptions.make(sim, x, z)`, no `level` option.

### area-spawn

- `level.ts: monsterLevel` is deleted, with its re-exports in `packs.ts` and `src/gen/stage.ts`.
- The `endless` step multiplies by the monster's own phase: `endlessScaleFor(areaPhase, unit.phase)`, exported with `applyEndless(unit, stage)` from `spawn-steps/endless.ts`.
- `ObjectiveRun.update(sim, dt, pace)`, `Alarms.update(sim, dt, pack, pace)`, `new MutatorRun(sim)`: no level.
