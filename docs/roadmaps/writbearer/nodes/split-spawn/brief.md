---
id: split-spawn
title: Split the pack code and route every monster spawn through area steps
status: done
priority: must
type: refactor
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: M
risk: medium
spike: false
verify: pnpm typecheck && pnpm vitest run test/game/area-spawn.test.ts test/gen test/game
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 177889
owns:
  - src/gen/stage/packs.ts
  - src/gen/stage/factions.ts
  - src/gen/stage/budget.ts
  - src/gen/stage/threat.ts
  - src/gen/stage/level.ts
  - src/gen/stage/affix-roll.ts
  - src/game/stage-spawn.ts
  - src/game/area-spawn.ts
  - src/game/spawn-steps/**
  - test/game/area-spawn.test.ts
  - docs/roadmaps/writbearer/nodes/split-spawn/
shared:
  - src/gen/stage.ts
  - src/game/stage.ts
  - src/game/captains.ts
  - src/content/spawn.ts
  - src/game/objective.ts
reserves: []
provides: [area-spawn]
depends_on: []
---

# Split the pack code and route every monster spawn through area steps

## Goal

Make room for the doc 17 and 18 nodes before they fan out, with no change in behavior. Split `src/gen/stage/packs.ts` into modules by concern, move the spawning of an area's packs out of `src/game/stage.ts`, and add the area spawn steps of `contracts/area-spawn.md`: one fixed list of no-op step modules that every monster spawn passes through, each owned by one later node.

## Context

- Contract: `../../contracts/area-spawn.md`. It lists every module, the step order and the `placed`/`made` tag.
- `src/gen/stage/packs.ts` (324 lines) holds threat, factions, the budget, `monsterLevel`, affix rolls, `placePacks` and captains. Five later nodes and two open ones (be-deep-moth, gs-terrain-patrols) edit it. After the split, pair-packs owns `packs.ts`, `factions.ts`, `budget.ts` and `threat.ts`; rating-gen owns `affix-roll.ts`; monster-stats and area-xp delete `level.ts` once its callers are gone.
- `src/game/stage.ts` is shared by bp-ground, cc-el-weather and gs-terrain-patrols. Move `spawnStage`, its helpers and `assassinAmong` to `src/game/stage-spawn.ts`, and `followersOf` to `src/game/captains.ts`. Keep `src/game/stage.ts` exporting what callers import, by re-export where needed.
- Spawn sites to tag `placed`: `spawnStage` (packs, mini-bosses, the boss), waves and mobs sent by `src/game/objective.ts`. Every other site stays `made` by default: `captains.ts`, `alarms.ts`, `mutators.ts`, `brood.ts`, `bosses/shared.ts`, `src/sim/raise.ts`, `src/sim/ai/*`.

## Steps

- [ ] Move code from `packs.ts` into `factions.ts`, `budget.ts`, `threat.ts`, `level.ts` and `affix-roll.ts`. `src/gen/stage.ts` keeps its re-exports.
- [ ] Move `spawnStage` to `src/game/stage-spawn.ts` and `followersOf` to `captains.ts`.
- [ ] Add `src/game/area-spawn.ts` (`setArea`, `spawnTagged`, `SpawnContext`) and `src/game/spawn-steps/` with `index.ts` and five no-op steps in the contract's order.
- [ ] `spawnMonster` runs `AREA_SPAWN_STEPS` after `SPAWN_STEPS`. `enterStage` and `joinStage` call `setArea`.
- [ ] `test/game/area-spawn.test.ts` per the contract.

## Acceptance

- [ ] No generated stage changes: `test/gen/__snapshots__/stage-snapshot.test.ts.snap` passes unchanged.
- [ ] A placed pack monster and a captain's call pass every step, tagged `placed` and `made` (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Pure moves plus one hook in `spawnMonster` and tags at three sites. M because it touches seven files.

## Notes for the worker

- Nothing else goes into this change, so review is a check that code only moved.
- Do not change any stream, draw order or number.
- The five step modules are owned by other nodes afterwards. Create them as no-ops and leave them.
