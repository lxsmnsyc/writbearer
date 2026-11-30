# Log: encounter-roll

- Read doc 17 and 18, the encounter contract and the brief. Wave-start readings apply: opens of 2 or less is open from column 1; Silence rooms take any open encounter.
- Ids: 32 `EncounterId`s in doc 17 order (`rim` for The Rim, `cathedral` for Cathedral of the Seal). monster-registry had not landed, so the 44 unbuilt monsters are the string union `PendingKind` in `src/gen/encounters/types.ts`; `PairMonster = MonsterKind | PendingKind`. `pairOf` defaults `built` to `kind in MONSTERS`.
- Roll: `rollEncounters(rng, map, ctx, pools = ENCOUNTERS)` takes one `rng.pick` a room. Ancestors are the union over every road into a room, with the last column each encounter was seen in. Step 5 takes fresh-but-in-column first, then the oldest-seen ancestor (ties by pick).
- Endless: there is no `repeatOf`. `rollMap` passes `ctx.phase = biome(g)`, the phase whose ground and monsters the area already has, and the roll clamps it to 0..3.
- Finding: the contract test "no walked path meets an encounter twice" cannot hold as a flat rule. Ancestors are a union over merging roads and the Labyrinth, Collapse and Escort pools hold 3 to 5. About 26% of Labyrinth rooms, 25% of Collapse and 10% of Escort rooms refill (step 5). Hunt rooms in columns 1 to 4 never do. The test checks that a repeat happens only when the room's pool minus its ancestors is empty.
- `seenAs` clears `encounter` and `effects` on an Ambush, as it clears the objective.
- `test/support/run-sim.ts` runs `MAP_ROLLS` after its own `generateLayerMap` and copies `encounter` and `effects` into its plans.
- Rework 2026-12-01: rebased on batch/writbearer (repeatOf, tomb phase). The roll now picks the encounter first and fits the objective after (doc 17 step 6). Repeat rate fell from 40% to 22.9% of walks. The earlier finding about rare-objective refills no longer applies.
