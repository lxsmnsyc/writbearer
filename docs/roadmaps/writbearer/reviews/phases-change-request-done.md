# Change request: phases v1 to v2

- From node: phases-core-3
- Status: done (applied by phases-core-3, 2026-12-01)

## Problem

The decisions of 2026-12-01 in `GOAL.md` ("Three phases, act 3 style", with its third and fourth rounds) and docs 17 and 18, which are settled. The contract is written for 4 phases of 8 areas, endless repeats and monster levels that no longer apply. A run is 3 phases of 5 areas, and endless is dropped.

## Proposed change

All numbers are first guesses and the fit nodes tune them.

- `PHASES`: 3 rows in doc 17 order. `Phase` keeps `affixes` until `affixes-to-effects` removes it (monsters roll no affix after that node).
- `AREAS_PER_LAYER = 5`: 4 fight columns, then a boss column (phases 1 and 2) or the tomb (phase 3).
- `TOMB_PHASE = 2`.
- `phaseOf`: 0 to 2. `columnOf`: 1 to 5 within the phase.
- `typicalLevel`: 9 at the phase 1 boss, 19 at the phase 2 boss, 29 at the tomb (`9 + 10 x phase`). Doc 18 "Levels over a run" holds the table. It replaces the 5 + 6 x phase rule and the "10, 16, 22, 28" values in Behavior.
- Remove `repeatOf` and `endlessScale` and their Behavior line and test values (done by `no-endless`; this change records it).
- `itemLevel` is unchanged.
- Contract tests: `columnOf` and `phaseOf` across a run of 15 areas.

## Affected nodes

Used by area-xp, monster-stats, boss-stats, pair-packs, encounter-roll-16, boss-pools, rating-gen, labyrinth-area, road-rewards, creditor-retune and fit-story. `plan.py impact phases-core` lists the rest.

## Workaround in place

None. Applied by phases-core-3.

## Decision

Accepted. phases is now v2, and monster-def is v4.
