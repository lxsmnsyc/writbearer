# Outcome: encounter-roll-16

## Done

- Pools are 8, 8 and 16 (`ENCOUNTERS` has 3 rows). Phase 3 merges the old phase 3 and 4 files into `src/gen/encounters/phase3.ts`; `phase4.ts` is gone. `EncounterDef.phase` is `0 | 1 | 2`.
- `opens` counts fight columns 1 to 4 and holds doc 17's values. Opening counts per column: phase 1 is 6, 7, 8, 8; phase 2 is 4, 7, 8, 8; phase 3 is 5, 8, 13, 16. The "2 or less opens in column 1" rule is removed.
- No objective list holds `ambush` or `maze`. The map (`graph.ts`, not mine) can still lay either. Step 6 refits such a room to one of its encounter's objectives, so neither stands in a rolled map. The Ambush pool filter in the roll is gone.
- `stone?: boolean` on `EncounterDef` replaces `STONE_ENCOUNTERS` in `hazards.ts`. `holdsTrapField` reads the flag. Eight encounters carry it, as before.
- Contract `encounter` is v2, frozen. The change request is in `reviews/encounter-change-request-done.md`. The contract names `rollLabyrinth` and `rollEvents` for their nodes; `MAP_ROLLS` is unchanged here.
- Left over from phases-core-3: `lastHerald` is now a phase 3 mini-boss (`layer: 2`). The fallback `FACTIONS` rows cap `from` at the last column, so rows with `from` of 5 or more can roll in a 5-column phase.
- Tests: every phase and fight column opens at least 3 (loop over all), the exact opening counts, no ambush or maze, the stone flag, no walked path meets an encounter twice, and a pinned step 5 count. The "refill is rarer" check is strict again.
- Changeset `.changeset/encounter-roll-16.md` (`patch`).

## Final order of each pool (it decides seeds)

Doc 17's table order. Phases 1 and 2 changed order from the earlier files: the Rim and the Blight Seam moved last, and the Carrion Field, Tithe Barn and Mill Weir moved up.

- Phase 1: burnedVillage, blightedWood, drownedFen, pilgrimRoad, carrionField, titheBarn, millWeir, rim.
- Phase 2: cliffTerraces, chasmBridges, necropolis, emberKilns, siegeLines, signalTowers, plaguePits, blightSeam.
- Phase 3: floodedCellars, cloister, sunkenStreets, cistern, scriptorium, barracks, hollowedMarket, royalKennels, hollowedWarrens, palacePlazas, throneHalls, darkGardens, armory, cathedral, reliquary, royalCrypts.

## Draw order and saved seeds

`rollEncounters` keeps its place in `MAP_ROLLS`, after `rollMutators`, so no draw of `generateLayerMap` moves. Every map keeps its rooms, kinds, rewards and mutators. These change for saved seeds:

- every room's encounter (new pools, order and openings);
- the objective, challenge and mutators of any room refitted to a new encounter, which includes every former Ambush and Labyrinth room;
- every map draw after the encounter roll (rating elites, area effects), since the fit draws a different number of times.

The boss roll has its own stream and does not change.

## Step 5

Over 220 seeds, step 5 fires in 0 of 1013 phase 1 rooms, 0 of 1319 phase 2 rooms and 0 of 1758 phase 3 rooms. It is far under 1% of phase 1 maps, so the fit node needs no ninth encounter.

## Files outside the owned list

- `test/gen/__snapshots__/stage-snapshot.test.ts.snap` (shared): regenerated, since stages with an encounter changed.
- `test/game/area-effects.test.ts`: the 10 seed hashes of "keeps the rooms of a seed" changed, because the hashed map holds the encounter and fitted objective.
- `src/gen/stage/factions.ts`: the fallback `from` gate is capped at the last column (`min(from, 4)`).
- `src/content/minibosses.ts` and `test/game/minibosses.test.ts`: `lastHerald` moved to layer 2.

## Checks

`pnpm typecheck`, `pnpm lint`, the full vitest run, the brief's verify command and `pnpm test:e2e --workers 2` (24 passed) pass. `run-sim` and `encounter-looks` timed out once under the full run's load and passed alone.

## Not done, left as it was

- `siteKeepers` and `lairPack` in `factions.ts` still gate on the absolute stage index (`< 2`, `< 4`). Phase 1 keeps the old feel; phases 2 and 3 always take the strongest pack. A fit node may make them phase-relative.
- The layer 3 `FACTIONS` rows stay as unused data (`graph.test.ts` builds a biome 3 area from them).
- `effects.ts` and `graph.ts` still name `maze` and `ambush`; `labyrinth-area` owns the removal.
- Until labyrinth-area lands, rolled maps hold no Labyrinth and no Ambush: `graph.ts` can still lay `maze` and `ambush`, and step 6 of the encounter roll refits those rooms to a listed objective. labyrinth-area re-adds the Labyrinth as its own area kind and removes `maze` and `ambush` from `src/gen/graph.ts` and `src/gen/map-rolls/effects.ts`.
