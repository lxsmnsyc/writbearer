---
id: pair-packs
title: Areas form from their encounter's pair, with a budget by column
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
verify: pnpm vitest run test/gen/pair-packs.test.ts test/gen/stage.test.ts test/gen/balance.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 380000
owns:
  - src/gen/stage/packs.ts
  - src/gen/stage/factions.ts
  - src/gen/stage/budget.ts
  - src/gen/stage/threat.ts
  - test/gen/pair-packs.test.ts
  - docs/roadmaps/writbearer/nodes/pair-packs/
shared:
  - src/gen/stage/arena.ts
  - test/gen/__snapshots__/stage-snapshot.test.ts.snap
reserves: []
provides: []
depends_on:
  - on: split-spawn
    kind: hard
    why: owns packs.ts, factions.ts, budget.ts and threat.ts as split-spawn leaves them
  - on: encounter-roll
    kind: contract
    via: encounter
  - on: monster-registry
    kind: contract
    via: monster-def
  - on: phases-core
    kind: contract
    via: phases
---

# Areas form from their encounter's pair, with a budget by column

## Goal

Replace the layer faction table with the encounter's pair. Every fight area's packs come from its encounter's large and small monster (or their stand-ins): large packs of 1 large and 2 to 4 small, swarms of the small, the lair as the farthest large pack, and the site and watch as swarms. The threat budget is set by the column within the phase and restarts each phase. Elite areas hold one more large pack. Only large monsters roll elite affixes.

## Context

- Source: doc 18 "How an area forms from its pair", "Sizes" (threat), "Elite areas" (one more large pack), "Threat budget"; doc 17 "Encounters" (`FACTIONS` keyed by encounter, `from` gates gone).
- Contracts: `../../contracts/encounter.md` (`pairOf`, `Pack.large`, `plan.encounter`, Crowded), `../../contracts/monster-def.md` (`def.threat`, `def.size`), `../../contracts/phases.md` (`columnOf`).
- After split-spawn: `placePacks`, `appointCaptains` and `packOf` in `packs.ts`; `FACTIONS`, `siteKeepers`, `lairPack`, `approachPack` in `factions.ts`; `areaBudget`, `ELITE_FROM` in `budget.ts`; `THREAT` in `threat.ts`.
- Rules to build:
  - `threatOf(kind)`: 8 for the encounter's large monster or a large stand-in; a def's `threat`; else `THREAT`.
  - Large monsters per fight area: 2 in columns 1 and 2, 3 in columns 3 to 5, 4 in columns 6 and 7; one more in an Elite area. The rest of the budget buys swarms of the small monster, sized 6 to 12 at threat 1, 4 to 8 at 2, 3 to 5 at 3.
  - `areaBudget(column, elite, scale)`: `24 + 6 x (column - 1)`, x 1.4 in an Elite area, from the column within the phase (phase 4's fights run from column 2). It restarts each phase.
  - The lair is the farthest large pack; from column 4 of every phase its large monster is an elite (`ELITE_FROM` by column). In an Elite area it is always an elite.
  - The Church's site and the watch become swarms of the small monster.
  - Only a large monster is ever a pack's elite; the pack shares its first affix at half strength, as today. Elite counts stay 1, 2, 2 and 3 by phase.
  - Boss fields: the two packs straying on the near side are swarms of the small monster of the encounter in `BOSS_LOOK` (`approachPack`).
  - Crowded: swarms hold 25% more when `plan.effects` includes `crowded`.
  - An area with no encounter (tests, old saves) keeps today's faction packs.
- Waves, mobs, captains' calls and mini-bosses are large-monsters'. Packs in the Labyrinth objective: none (doc 18).
- Re-record `test/gen/stage-snapshot.test.ts` with `-u` and say so in the outcome; check `test/gen/balance.test.ts` still passes or record why its numbers moved.

## Acceptance

- [ ] A fight area holds only its encounter's two monsters (or stand-ins), every large pack 1 large with 2 to 4 small, and the large count per column above (test over many seeds and every encounter).
- [ ] Budgets are 24 at column 1 and 60 at column 7 of every phase, x 1.4 in an Elite area (test).
- [ ] No small monster is ever an elite; the lair's large is an elite from column 4 (test).
- [ ] Boss field strays are swarms of the boss look's small monster (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

One generation path rewritten in owned modules, many rules but each testable. M.

## Notes for the worker

- Remove the monsters' own `from` gates; the encounter's opening column is the only gate.
- Leave `factions.ts` in place for areas with no encounter; delete only what no path reads.
- be-deep-moth and gs-terrain-patrols also touch pack code; keep `Pack` fields append-only.
