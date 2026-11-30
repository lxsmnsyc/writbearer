---
id: phases-core
title: Four phases of 8 columns, boss pools by phase, phase 4 to the tomb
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
size: M
risk: medium
spike: false
verify: pnpm vitest run test/gen/phases.test.ts test/sim/boss-pool.test.ts test/game/boss-roll.test.ts test/game/offers.test.ts test/gen/graph.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 266649
owns:
  - src/gen/layers.ts
  - src/game/game/areas.ts
  - test/gen/phases.test.ts
  - docs/roadmaps/writbearer/nodes/phases-core/
shared:
  - src/gen/graph.ts
  - src/game/game/route.ts
  - src/content/bosses/index.ts
  - src/game/offers.ts
  - src/gen/stage.ts
  - test/sim/boss-pool.test.ts
  - test/game/boss-roll.test.ts
  - test/support/run-sim.ts
reserves: []
provides: [phases]
depends_on: []
---

# Four phases of 8 columns, boss pools by phase, phase 4 to the tomb

## Goal

Turn the run into the four phases of `docs/design/17-phases.md`: phases 1 to 3 each end on a boss rolled from a pool of 4, phase 4 runs from its Waystation through 5 fight columns and a Camp to the Creditor's tomb, and the bosses of phases 1 to 3 each give a legendary. Add the depth helpers of `contracts/phases.md`, which replace monster level as the run's depth signal, and freeze that contract.

## Context

- Source: doc 17 "Summary", "Bosses", "Phase 4 and the tomb", "Other areas"; GOAL.md "Four phases and run length" (2026-11-30).
- `src/gen/layers.ts`: `LAYERS` (the four old layer names), `AREAS_PER_LAYER = 8`, `layerOf`, `layerIndexOf`, `areaOf`, `leadsDown`. The phases keep 8 columns: fit-final's report is in, and docs 17 and 18 design for 8. Keep `AREAS_PER_LAYER` the one constant to change for 10.
- Boss pools: `POOLS` in `src/content/bosses/index.ts` holds four pools of 3 by old layer. Doc 17 makes three pools of 4 (see `../../contracts/boss-def.change-request.md`, part 1). `resolveBoss` falls back to the first built boss of a pool; each new pool keeps one built boss.
- Legendaries: `BOSS_LEGENDARY_LAYERS = 2` and `bossGives` in `src/game/offers.ts`. A story run gives 4: the start and the bosses of phases 1 to 3.
- Phase 4: `rollMap` in `src/game/game/route.ts` sets the boss on the last column; `descend` in `src/game/game/areas.ts` goes to the tomb only below the last layer's boss. Doc 17's table: column 1 the last Waystation, columns 2 to 6 fights, column 7 a Camp (the existing "Camp before the boss" rule), column 8 the tomb. The last area of column 7 holds a stair down between two braziers, open from the start, as a boss field's way down. Doc 18 "Levels over a run" counts the same columns.
- `generateLayerMap(rng, opening, town, depth)` in `src/gen/graph.ts` lays the plan. Any phase 4 change must leave phases 1 to 3 maps unchanged for a seed, and must draw nothing new before the existing draws of phase 4's map except where the layout itself differs.
- Endless: phase n plays `repeatOf(n)`'s ground, encounters and pairs (doc 18 "Endless") instead of a random layer (`biome` in `route.ts`). Endless bosses still roll from all 12.
- The HUD's region text (`region` in `route.ts`) shows the phase's name; use doc 17's phase headings ("The outskirts and the approach", ...).
- `test/support/run-sim.ts` imports `AREAS_PER_LAYER`, `LAYERS`, `bossGives`, `rollBoss`: keep it compiling with the smallest edit; sim-fidelity owns it.

## Steps

- [ ] `layers.ts`: `PHASES`, `phaseOf`, `columnOf`, `repeatOf`, `itemLevel`, `typicalLevel`, `endlessScale`, `TOMB_PHASE`, per the contract. Old names stay as aliases.
- [ ] `POOLS`: three pools of 4 in doc 17's order. Record the id order and which old seeds roll a different boss in the outcome.
- [ ] `bossGives`: phases 1 to 3 in story.
- [ ] Phase 4: no boss roll; the Waystation as column 1; fights in columns 2 to 6; a Camp in column 7 with the stair down; the tomb as column 8. Towns stay in phases 1 and 2 (already so).
- [ ] Endless phases repeat phases 1 to 4 in order.
- [ ] `test/gen/phases.test.ts`: the contract's values; a story run's phase 4 map and walk end at the tomb; 4 legendaries per run.

## Acceptance

- [ ] Over 50 seeds, a story run's phases 1 to 3 end on a boss of their own pool, and phase 4 holds no boss, 5 fight columns and the tomb behind column 7 (test).
- [ ] The bosses of phases 1, 2 and 3 each give a legendary; the tomb gives none (test).
- [ ] Layer maps of phases 1 to 3 are unchanged for a fixed seed (test against today's output).
- [ ] An old save from phase 1 to 3 loads and plays on. State in the outcome what happens to a save from the old fourth layer.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

A data change plus one new map shape in a well-tested area. M.

## Notes for the worker

- Do not rename `LAYERS` callers across the codebase. Add the phase names and helpers beside them; aliases keep old callers working.
- `bp-roll` and `bb-*` read the pools; leave a note in the outcome for the boss-def change request.
- Run `pnpm vitest run test/gen -u` only for snapshots this change moves on purpose, and list them.
