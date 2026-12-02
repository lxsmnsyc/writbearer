---
id: phases-core-3
title: "Three phases of 5 areas, the tomb at the end of phase 3"
status: done
priority: must
type: feature
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: L
risk: high
spike: false
verify: pnpm vitest run test/gen/phases.test.ts test/gen/graph.test.ts test/sim/monster-stats.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 387300
owns:
  - src/gen/layers.ts
  - src/game/game/areas.ts
  - src/content/monsters/stats.ts
  - src/content/monsters/place.ts
  - test/gen/phases.test.ts
  - docs/roadmaps/writbearer/contracts/phases.md
  - docs/roadmaps/writbearer/contracts/monster-def.md
  - docs/roadmaps/writbearer/nodes/phases-core-3/
shared:
  - src/gen/graph.ts
  - src/game/game/route.ts
  - src/game/game/run.ts
  - src/game/save.ts
  - src/game/offers.ts
  - src/content/bosses/shared.ts
  - src/content/bosses/types.ts
  - src/sim/resist.ts
  - test/gen/graph.test.ts
  - test/sim/monster-stats.test.ts
  - test/sim/boss-pool.test.ts
  - test/game/boss-roll.test.ts
  - test/gen/__snapshots__/stage-snapshot.test.ts.snap
  - test/support/run-sim.ts
reserves: []
provides: [phases]
depends_on:
  - on: no-endless
    kind: hard
    why: both rewrite src/gen/layers.ts, src/gen/graph.ts and src/game/game/route.ts; the endless parameters go first
---

# Three phases of 5 areas, the tomb at the end of phase 3

## Goal

Turn the run into three phases of 5 areas, as `docs/design/17-phases.md` settles: 4 fight columns, then a boss (phases 1 and 2) or the tomb (phase 3). Replace `src/gen/layers.ts` and its contract `phases`, rewrite the stat bands for 3 phases, and move the run's end to the tomb at index 14. Replaces `phases-core`.

## Context

- Source: doc 17 "Summary", "The map of a phase", "Phase 3 and the tomb"; doc 18 "Levels over a run", "Stat bands"; `reviews/three-phases-impact.md`, the first code table.
- `src/gen/layers.ts`: `PHASES` has 4 rows, `AREAS_PER_LAYER = 8`, `TOMB_PHASE = 3`, `typicalLevel` counts 6 levels a phase. Change to 3 rows, `AREAS_PER_LAYER = 5`, `TOMB_PHASE = 2`, and `typicalLevel` with 9, 19 and 29 at the phase 1 boss, the phase 2 boss and the tomb. Fix `areaOf`, `columnOf` and `isBossArea` for 5 columns. Keep the `affixes` field of `Phase` unused until `affixes-to-effects` removes it. Drop `endlessScale` and `repeatOf` (`no-endless` leaves them out first).
- `src/gen/graph.ts`: `generateLayerMap` makes 5 columns, the boss or the tomb last. `opening` is 1 for phase 1 and 2 elsewhere. Event, Camp, Town, Ambush and Labyrinth kinds are other nodes' work (`event-nodes`, `labyrinth-area`). The tomb follows column 4 directly until `event-nodes` puts the Camp between.
- `src/game/game/route.ts`: stage index maths for 5 columns. The Waystation stands before columns 1 of phases 2 and 3 and is not an area. `TOWN_LAYERS` is `event-nodes`'.
- `src/game/game/run.ts`, `src/game/game/saving.ts`, `src/game/save.ts`: `TOMB_INDEX = PHASES.length * AREAS_PER_LAYER - 1` becomes 14. Old saves store `stageIndex`, so add a guard or a version bump. Say which in `outcome.md`.
- `src/game/game/listeners.ts:40`, `src/game/offers.ts` (`BOSS_LEGENDARY_LAYERS`), `src/game/game/rewards.ts` (`BLESSING_FROM_LAYER`): a story run gives 3 legendaries, at the start and at the bosses of phases 1 and 2.
- `src/content/monsters/stats.ts` `STAT_BANDS`: 3 rows from doc 18 "Stat bands". Rewrite the written stats of built monsters into their phase's band, with `rescaleToPhase` where it fits. `src/sim/resist.ts` `resistLevel` takes 3 thresholds. The pair nodes write the new monsters to these bands.
- Boss pool contents are `boss-pools`'. This node only keeps `src/content/bosses/shared.ts` and `types.ts` correct for 3 phases (`phase < PHASES.length`).
- Contracts: `../../contracts/phases.change-request.md` and `../../contracts/monster-def.change-request.md`. This node applies both once the orchestrator accepts them.
- `test/support/run-sim.ts`: keep it compiling with the smallest edit. `run-sim-3` owns the real change.

## Steps

- [ ] `layers.ts` values and helpers. Update `test/gen/phases.test.ts`.
- [ ] `generateLayerMap` with 5 columns and the new `opening`.
- [ ] Stage index maths, the Waystations, `TOMB_INDEX = 14` and the save guard.
- [ ] Legendary count of 3.
- [ ] `STAT_BANDS` and the built monsters' stats.
- [ ] Contract changes applied. Regenerate the stage snapshot.
- [ ] Add a changeset (`minor`).

## Acceptance

- [ ] `AREAS_PER_LAYER` is 5, `TOMB_PHASE` is 2, and `typicalLevel` gives 9, 19 and 29 at the phase 1 boss, the phase 2 boss and the tomb (`test/gen/phases.test.ts`).
- [ ] `phaseOf` and `columnOf` are right across a whole run of 15 areas (test).
- [ ] Every map of a seed has 5 columns, ends in a boss (phases 1 and 2) or the tomb (phase 3), and has no endless path (`test/gen/graph.test.ts`).
- [ ] A save from before the change loads or is rejected cleanly (test).
- [ ] A story run offers 3 legendaries (test in `test/game/offers.test.ts` or `test/game/boss-roll.test.ts`).
- [ ] Every built monster sits inside its phase's band (`test/sim/monster-stats.test.ts`).
- [ ] `pnpm vitest run test/gen/phases.test.ts test/gen/graph.test.ts test/sim/monster-stats.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Uncertainty low (the same pattern as `phases-core`). Coupling and blast radius high: it changes the map shape and the save index. Size L, risk high.

## Notes for the worker

- Seeds made before this change do not keep their maps. Old runs are not promised.
- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- Put the pool order of ids and the changed constants in `outcome.md`.
