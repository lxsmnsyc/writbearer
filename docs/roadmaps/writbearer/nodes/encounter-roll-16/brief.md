---
id: encounter-roll-16
title: "Encounter pools of 8, 8 and 16, opening in columns 1 to 4"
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
risk: medium
spike: false
verify: pnpm vitest run test/gen/encounter-roll.test.ts test/gen/encounter-looks.test.ts test/gen/objective.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 223800
owns:
  - src/gen/encounters/**
  - src/gen/map-rolls/index.ts
  - src/gen/map-rolls/encounters.ts
  - src/gen/stage/looks.ts
  - test/gen/encounter-roll.test.ts
  - test/gen/encounter-looks.test.ts
  - docs/roadmaps/writbearer/contracts/encounter.md
  - docs/roadmaps/writbearer/nodes/encounter-roll-16/
shared:
  - src/gen/graph.ts
  - src/gen/stage/types.ts
  - src/gen/stage.ts
  - test/gen/objective.test.ts
  - test/gen/__snapshots__/stage-snapshot.test.ts.snap
reserves: []
provides: [encounter]
depends_on:
  - on: phases-core-3
    kind: hard
    why: the roll needs 5 columns and 3 phases; the frozen phases contract still says 8 columns and 4 phases
---

# Encounter pools of 8, 8 and 16, opening in columns 1 to 4

## Goal

Roll each Fight and Elite area's encounter from the 3 pools of doc 17: 8 encounters in phase 1, 8 in phase 2 and 16 in phase 3, with opening columns 1 to 4. Remove `ambush` and `maze` from every objective list. Every fight column of every phase opens at least 3 encounters. Replaces the roll rules `encounter-roll` built for 4 pools of 8 and 8 columns.

## Context

- Source: doc 17 "Encounters", the three encounter tables and "Choosing an area's encounter" (roll steps 1 to 6 and "At least 3 per column"); `reviews/three-phases-impact.md`, the `encounters` rows.
- `src/gen/encounters/phase1.ts` to `phase4.ts`, `index.ts`, `src/gen/map-rolls/encounters.ts`, `src/gen/stage/looks.ts`: merge `phase3.ts` and `phase4.ts` into one pool of 16, in doc 17's order. `ENCOUNTERS` has 3 rows. `EncounterDef.phase` is 0, 1 or 2.
- Opening columns count fight columns 1 to 4 and are the values of doc 17's tables. Remove the rule that reads `opens` of 2 or less as column 1.
- Objective lists: remove `'ambush'` and `'maze'` everywhere (`phase1.ts:15`, `phase2.ts:35`, `84` and others). Ritual is phase 3 only, and the Necropolis lists no Ritual.
- Camps, Events and Towns take no encounter. A Labyrinth area takes only a look, by steps 1 to 4 (`labyrinth-area`).
- `MapRollContext` has no `endless` after `no-endless`.
- The pair nodes (`pairs-p3a`, `pairs-p3b`, `pairs-p4a`, `pairs-p4b`) name encounter ids that already exist. Ids do not change.
- Contract: `../../contracts/encounter.change-request.md`. This node applies it once the orchestrator accepts it. Say in `outcome.md` the final order of each pool, since it decides old seeds' rolls.

## Steps

- [ ] Merge the phase 3 and phase 4 pools. Set `opens` from doc 17.
- [ ] Remove `ambush` and `maze` from objective lists.
- [ ] Update the roll for 4 fight columns and the pool sizes. The rule never reads a pool's size.
- [ ] Count how often step 5 fires. Report it in the test.
- [ ] Apply the contract change. Update the tests and the stage snapshot.
- [ ] Add a changeset (`patch`).

## Acceptance

- [ ] Pools hold 8, 8 and 16 encounters, and each column opens the count doc 17 states: phase 1 opens 6, 7, 8, 8; phase 2 opens 4, 7, 8, 8; phase 3 opens 5, 8, 13, 16 (`test/gen/encounter-roll.test.ts`).
- [ ] Every fight column of every phase opens at least 3 encounters. The test loops over every phase and every fight column 1 to 4, boss column excluded, and asserts the count is 3 or more.
- [ ] No walked path meets an encounter twice in any phase, over many seeds (test).
- [ ] No column shows one encounter twice, except when step 5 fires. The test reports how often step 5 fires. If it fires in more than 1% of phase 1 maps, record it in `outcome.md` for the fit node (a ninth encounter is its call).
- [ ] No objective list holds `ambush` or `maze`. Every Fight and Elite area's encounter lists its objective, Silence excepted (test).
- [ ] `pnpm vitest run test/gen/encounter-roll.test.ts test/gen/encounter-looks.test.ts test/gen/objective.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Data merge plus a rule rewrite on code that exists. Coupling is high: the map, looks and pairs read it. L.

## Notes for the worker

- A new pool order changes the rolls of seeds made before it. That is allowed. Record the order.
- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- trap-field-gate keeps the stone encounters as a set of ids in `src/gen/stage/hazards.ts` (`STONE_ENCOUNTERS`). Move it to a `stone` flag on the encounter data when you edit the pools, so a new encounter follows the rule.
