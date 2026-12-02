# Change request: encounter v1 to v2

- From node: encounter-roll-16
- Status: accepted and applied by encounter-roll-16 (contract v2)

## Problem

The decisions of 2026-12-01 in `GOAL.md` ("Three phases, act 3 style", with its third and fourth rounds) and docs 17 and 18, which are settled. The contract has `phase: 0 | 1 | 2 | 3`, 32 encounters in 4 pools of 8, opening columns of 8 columns, the `maze` objective, `ENCOUNTERS` indexed by 4 phases and an endless rule.

## Proposed change

- `EncounterDef.phase`: `0 | 1 | 2`. `ENCOUNTERS` has 3 rows of 8, 8 and 16. The 32 ids and their order inside a phase follow doc 17. Phase 3's pool is the old phase 3 followed by the old phase 4.
- `opens` counts fight columns 1 to 4 and is the value in doc 17's tables. Remove the "opens of 2 or less is column 1" rule.
- `objectives` never holds `ambush` or `maze`. The Labyrinth is an area kind (`labyrinth-area`).
- `MapRollContext` has no `endless`. `MAP_ROLLS` gains `rollLabyrinth` (`labyrinth-area`) and `rollEvents` (`event-nodes`) after `rollEncounters` and `addRatingElite`, before `rollAreaEffects`. Draws before them do not move.
- Remove the Endless behavior line and the `Ambush` words from `MapNode.encounter`. Camps, Events and Towns take no encounter and are not areas. A Labyrinth area takes an encounter's look by roll steps 1 to 4.
- Every fight column of every phase opens at least 3 encounters. Add it to the contract tests.

## Affected nodes

Used by pair-packs, large-monsters, encounter-looks, area-effects, rating-gen, labyrinth-area, event-nodes, trap-field-gate, the pairs nodes (`pairs-p1a` to `pairs-p4b`), fit-story and sim-fidelity.

## Workaround in place

None. The node waits for the request to be accepted.

## Decision

Accepted by the orchestrator, 2026-12-01. Applied in `encounter-roll-16`. The contract is v2 and frozen.
