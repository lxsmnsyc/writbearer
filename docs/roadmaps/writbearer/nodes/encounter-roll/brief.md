---
id: encounter-roll
title: The 32 encounters as data, rolled per area with no repeats on a path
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
verify: pnpm vitest run test/gen/encounter-roll.test.ts test/gen/graph.test.ts test/gen/stage.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 470000
owns:
  - src/gen/encounters/**
  - src/gen/map-rolls/index.ts
  - src/gen/map-rolls/encounters.ts
  - test/gen/encounter-roll.test.ts
  - docs/roadmaps/writbearer/nodes/encounter-roll/
shared:
  - src/gen/graph.ts
  - src/gen/stage/types.ts
  - src/gen/stage.ts
  - src/game/game/route.ts
  - src/game/game/state.ts
  - test/support/run-sim.ts
reserves: []
provides: [encounter]
depends_on: []
---

# The 32 encounters as data, rolled per area with no repeats on a path

## Goal

Write doc 17's 32 encounters as data (name, pair, stand-ins, look, layout, objectives, opening column) and roll one for every Fight, Elite and Ambush room of each layer map, after every existing map draw, by doc 17's rules: no walked path meets an encounter twice, a column never shows one twice, and the roll never depends on the pool's size. Carry the encounter from the map node to the area plan and the stage. Freeze `contracts/encounter.md`.

## Context

- Contract: `../../contracts/encounter.md` (public: it holds until the user approves its Design section). It names every type, the stand-in rule, the map-roll list and two readings the user must confirm (opening column 1, Silence rooms).
- Source: doc 17 "Encounters", the four phase tables, "Choosing an area's encounter", "Other areas"; doc 18 "Monster pairs" (pair per encounter), "Before a pair is built" (stand-ins), "Changes to monsters already designed" (the Tithe-Taker moves to the Tithe Barn, the Hollow soldier serves only the Rim, the Husk only the Burned Village).
- Monster ids: use the `PAIR_KINDS` ids of `../../contracts/monster-def.md` for monsters not built yet. If monster-registry has not landed, declare them as a string union in `src/gen/encounters/types.ts` and note it; the registry's `PairKind` replaces it.
- Stand-ins: for each unbuilt monster pick a built monster of the same faction (doc 13 tables give factions). Prefer a large-ish built monster for a large slot (the Hollow Shieldbearer, Ossuary Priest, Drowned Bell, Cantor, Revenant Knight, Gilded Effigy, Whisperer, Skulker) and a swarm kind for a small slot. Write the choice in each row and list every stand-in in the outcome (doc 18 asks for that list).
- Map draws: `generateLayerMap` in `src/gen/graph.ts` ends with `rollMutators`; `rollMap` in `src/game/game/route.ts` makes the map stream's RNG. Seeds must keep their maps (`src/gen/CLAUDE.md`). Run the existing map tests before and after.
- Boss field looks: `BOSS_LOOK` from doc 17's "Boss fields" lines (Brood Mother and Lantern-Eater: Blighted Wood; Drowned Reeve: Drowned Fen; Abbess: Pilgrim Road; `Gatekeeper` and Siege Crew: Siege Lines; Bridge-Warden: Chasm Bridges; Ossuary Bishop: Necropolis; Drowned Choir: Flooded Cellars; Hollowed Saint and Faceless Regent: Hollowed Warrens; Usurper: Barracks).
- Looks: each row's look as data only (ground, layout, density, patch counts, existing `PropKind`s). encounter-looks applies them.
- `test/support/run-sim.ts` builds `AreaPlan`s from map nodes: add `encounter` there so the sim's areas get theirs.

## Steps

- [ ] `src/gen/encounters/`: types, four phase files, `index.ts` with `ENCOUNTERS`, `encounterById`, `pairOf`, `BOSS_LOOK`.
- [ ] `src/gen/map-rolls/`: `index.ts` with `MAP_ROLLS`, `encounters.ts` with the roll, and no-op `rating-elite.ts` and `effects.ts` for rating-gen and area-effects.
- [ ] `MapNode.encounter`/`effects`, `AreaPlan` and `Stage` fields, `GameState.rating = 1`; `rollMap` runs `MAP_ROLLS`; `buildStage` copies the encounter, effects and rating into the plan, and generation copies them onto the stage.
- [ ] `test/gen/encounter-roll.test.ts` per the contract, over at least 200 seeds per phase.

## Acceptance

- [ ] The contract tests pass, and every phase opens on more than one encounter across seeds.
- [ ] Every stage of a story run carries the encounter of its map node; Camps, Events, Towns and Waystations carry none.
- [ ] Maps before the roll are unchanged for a fixed seed.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Data plus one roll over the map graph, with tests. M.

## Notes for the worker

- Record each phase's encounter order in the outcome: it decides seeds, as boss pools do.
- Do not show encounter names on the map or signpost: that choice is still open.
- Do not change packs, looks or layouts here. The area keeps today's monsters until pair-packs lands.
