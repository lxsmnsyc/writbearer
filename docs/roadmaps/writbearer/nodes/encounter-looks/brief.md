---
id: encounter-looks
title: Encounter looks and the Ruins layout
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
risk: low
spike: false
verify: pnpm vitest run test/gen/encounter-looks.test.ts test/gen/fields.test.ts test/gen/stage.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 345000
owns:
  - src/gen/stage/looks.ts
  - src/gen/ruins.ts
  - test/gen/encounter-looks.test.ts
  - docs/roadmaps/writbearer/nodes/encounter-looks/
shared:
  - src/gen/fields.ts
  - src/gen/stage/field.ts
  - src/gen/stage/ground.ts
  - src/gen/stage/props.ts
  - src/gen/stage/arena.ts
  - src/gen/stage/havens.ts
  - src/gen/stage/maze.ts
  - src/gen/stage/ambush.ts
  - test/gen/__snapshots__/stage-snapshot.test.ts.snap
reserves: []
provides: []
depends_on:
  - on: encounter-roll
    kind: contract
    via: encounter
---

# Encounter looks and the Ruins layout

## Goal

Lay each area out by its encounter: the encounter's ground, layout, density, patch counts and props, as doc 17's tables set them. Add the Ruins ground plan that 8 encounters use. Boss fields take the look of their boss's encounter; Camps, Events and Towns take the look of their phase's first encounter; a Labyrinth keeps its maze with its encounter's look.

## Context

- Source: doc 17 phase tables ("Look", "Layout"), "Other areas", "Boss fields" lines, "New in this doc" (Ruins), "Reading the older docs" (`GROUND` counts are phase defaults).
- Contract: `../../contracts/encounter.md` (`EncounterLook`, `Layout`, `BOSS_LOOK`, `stage.encounter`). Areas with no encounter keep today's look.
- `planFor(rng, biome)` and `layOut` in `src/gen/fields.ts` pick and lay grove, cavern, bridges or halls by layer. New: the plan comes from the encounter; `density` thins or thickens a grove; `open` widens Ruins streets. Draw any new choice after existing draws, or from a forked stream, so areas with no encounter keep their fields (terrain contract rule).
- Ruins: loose shells of house walls, 2 to 4 tiles a side, each with one or two gaps, on open ground with streets between (doc 17). Put the generator in `src/gen/ruins.ts` and register it as a plan.
- Ground patches: `GROUND` in `src/gen/stage/ground.ts` by layer; an encounter's own counts override the row.
- Props: existing kinds cover the tables (`gibbet`, `pike`, `banner`, `altar`, `candle`, `stall`, `sarcophagus`, `anvil`, `brazier`, `rubble`, `wall`, `pillar`, `tree`). "As rubble", "as house walls" and "as dead trees" mean those kinds. A new prop kind only if a row names an object no kind can stand for; list it in the outcome.
- gs-terrain-deep and gs-terrain-ledges also edit `fields.ts`; keep the plan table append-only.

## Acceptance

- [ ] Each of the 32 encounters lays out with its layout and ground, and its patch counts within its row's ranges (test over many seeds).
- [ ] A Ruins field is fully reachable from entrance to every exit and keeps its shells' gaps open (test, through the existing reach check).
- [ ] A boss field's look is its `BOSS_LOOK` encounter's; a Camp's is its phase's first encounter's (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

One new plan and a look applied through existing generators. M.

## Notes for the worker

- Re-record the stage snapshot with `-u` and say which fields moved.
- Chasm cells for "burial pits" and the Rim: the bridges plan's chasm, as doc 17 says.
