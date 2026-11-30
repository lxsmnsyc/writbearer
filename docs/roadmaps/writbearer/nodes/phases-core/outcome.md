# Outcome: phases-core

## Built

- `src/gen/layers.ts`: `PHASES` (name, ground, affixes), `Phase`, `phaseOf`, `columnOf`, `repeatOf`, `itemLevel`, `typicalLevel`, `endlessScale`, `TOMB_PHASE`. `LAYERS`, `Layer`, `layerOf`, `layerIndexOf`, `areaOf` and `leadsDown` stay as aliases. `LAYERS` is now `PHASES`, so its names are the new phase names. `AREAS_PER_LAYER` is still 8, the one constant for 10.
- `src/content/bosses/index.ts`: `POOLS` is three pools of 4 (below). `poolOf` still clamps, so phase 4 or a stage with no boss id resolves to the last pool's first built boss.
- `src/game/offers.ts`: `bossGives` is true for the bosses of phases 1 to 3. A run gives 4 legendaries with the start. The tomb gives none.
- `src/gen/graph.ts`: `generateLayerMap(rng, opening, town, depth, tomb = false)`. With `tomb`, the map has 6 columns, no boss, and ends on a single Camp. No Camp stands in the column before it. Without `tomb` the code path and draws are as before.
- `src/game/game/route.ts`: `rollMap` rolls no boss in the story's phase 4. `inTombPhase`, `columnAt`. The Camp above the tomb reports `['down']` ahead, so its exit is the stair between two braziers, open from the start. `goTo` adds 1 to the index in phase 4. `biome` follows `repeatOf` in endless. `region` shows the phase name.
- `src/game/game/areas.ts`: `descend` goes to the tomb from phase 4's Camp. `src/game/game/run.ts`: restores through `columnAt`; the `?tomb` option starts at index 31.
- `test/gen/phases.test.ts`, 12 tests: the contract's values, 50 seeds of phases 1 to 3 ending on their pool's boss, phase 4 with no boss and a Camp last, a walk from column 1 to the tomb as column 8, legendaries, endless shape, and hashes of today's maps for 3 seeds x 3 phases.

### Boss pool order (decides old seeds' rolls)

1. `broodMother`, `drownedReeve`, `lanternEater`, `abbess`
2. `gatekeeper`, `siegeCrew`, `bridgeWarden`, `ossuaryBishop`
3. `drownedChoir`, `hollowedSaint`, `usurper`, `facelessRegent`

Old pools were 3 by layer: `[broodMother, drownedReeve, lanternEater]`, `[gatekeeper, siegeCrew, bridgeWarden]`, `[abbess, ossuaryBishop, drownedChoir]`, `[hollowedSaint, usurper, facelessRegent]`. Over 200 seeds the same stream rolls a different boss in 88 (phase 1), 96 (phase 2) and 200 (phase 3, whose pool is new). Built bosses: phase 1 rolls Brood Mother or Abbess (others fall back to the Brood Mother), phase 2 always the `Gatekeeper`, phase 3 always the Hollowed Saint.

### Old saves

- A save in phases 1 to 3 loads and plays on: its saved stage and node are used, the map re-rolls from the same stream and is identical.
- A save from the old fourth layer (index 24 to 31) resumes in its saved area; only the map node is clamped to the new 6-column map's last column. The saved old boss arena (index 31) keeps its boss and its stair and leads to the tomb. A road on past the map's end builds a boss arena at index 31 through `leadsDown`, then the tomb at 32. Such saves are rare.

## Deviations

- The contract's `columnOf` and brief's phase 4 table count the Waystation as column 1. The map has no Waystation column, so phase 4's map is 6 columns and its indexes run 25 to 30; the tomb is index 31 (was 32 as `LAYERS.length * 8`). `tomb.ts` reads `monsterLevel(stageIndex) + 2`, so the Creditor is 1 level lower until monster-stats replaces it.
- `src/game/game/run.ts` is not in the brief's owned or shared paths. It restores the node through `columnAt`, clamps a saved node into the map, and starts `?tomb` at index 31.
- Phase 4 columns 2 to 6 keep the node mix of phases 1 to 3, so Events and Camps can appear. Accepted: the same mix as phases 1 to 3; the sim tunes typical levels.
- `BossDef.layer` is untouched (boss-def v3 belongs to the bb-* and boss-stats nodes). `boss-pool.test.ts` no longer checks `def.layer` against the pool index.
- `test/sim/bosses.test.ts` and `test/game/offers.test.ts`, `test/gen/stage.test.ts` edited for the new pools, names and legendaries (they are not in owned or shared lists; the edits are the smallest that keep them true).

## Stubs left

- None.

## Gotchas

- `spawnBoss(sim, layer, ...)` with no id now picks by phase pool, not by old layer. Tests that meant the Abbess pass `'abbess'`.
- `bp-roll` and `bb-*`: the pool order above is final for the boss-def change request, part 1. `BOSSES` registry is unchanged.
- `stage.biome` is still 0 to 3 and `LAYERS[biome]` still reads the ground; `FACTIONS` in `packs.ts` still keys by old layer, and `minibosses` by `layer % 4`.
- `monsterLevel` still drives monster and loot levels. `itemLevel` and `typicalLevel` are added beside it, with no caller yet.
- Phase 4 map columns can hold Events or Camps as in phases 1 to 3, so "5 fight columns" is 5 columns of areas. No Camp stands in the column before the final Camp.
- `test/support/run-sim.ts` is untouched and still builds 8-column maps with a boss for phase 4 through `generateLayerMap` and `rollBoss`; sim-fidelity must switch it to `tomb = true` and the 6-column walk. `rollBoss(…, 3, false)` still returns the phase 3 pool's pick.
- Endless keeps the 8-column map with a boss in every phase, including phases 4, 8, ...

## Proposed learnings

- Index `phase * 8 + 7` is a boss area only outside the story's phase 4; use `inTombPhase` and the map's last column, not `leadsDown`, to find the way down | `leadsDown` still marks index 31, the tomb, as a way down | src/game | no

## Verification

- `pnpm typecheck`: clean. `rtk proxy pnpm lint`: clean (0 warnings, 0 errors).
- Brief's verify: `pnpm vitest run test/gen/phases.test.ts test/sim/boss-pool.test.ts test/game/boss-roll.test.ts test/game/offers.test.ts test/gen/graph.test.ts`: passes.
- Full suite `pnpm vitest run --testTimeout 60000`: 1063 passed, 1 skipped, 1 timed out at 60 s under load (`test/sim/run-sim.test.ts`, "reports one row per phase"). Rerun alone with `--testTimeout 300000`: 9 of 9 pass in 60 s.
- Default 5 s timeouts in `boss.test.ts` and `bosses.test.ts` under parallel load; they pass with `--testTimeout 60000`.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium: the map shape and index shift touch the run's flow.
