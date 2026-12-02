# Change request: monster-def v3 to v4

- From node: phases-core-3
- Status: done (applied by phases-core-3, 2026-12-01)

## Problem

The decisions of 2026-12-01 in `GOAL.md` ("Three phases, act 3 style", with its third and fourth rounds) and docs 17 and 18, which are settled. The contract has `phase: 0 | 1 | 2 | 3`, `STAT_BANDS` by phase 0 to 3 with the old numbers, and the endless step of area-spawn. There are 3 phases and no endless, and doc 18 "Stat bands" has 3 rows.

## Proposed change

- `MonsterDef.phase` and `Place.phase` are `0 | 1 | 2`.
- `STAT_BANDS` has 3 rows, the numbers of doc 18 "Stat bands" (phase 1: small health 40 to 220, large 500 to 900; phase 2: small 70 to 400, large 900 to 1650; phase 3: small 110 to 600, large 1350 to 2450, with the other columns as in the doc). The old phase 3 and 4 rows leave.
- Remove the "Version 3 changes" line about the `endless` step and `endlessScaleFor` (done by `no-endless`). `MonsterOptions.atAreaPhase` goes with it.
- `resistLevel` thresholds are set for 3 phases.
- A monster of the old phase 4 encounters has `phase: 2`.

## Affected nodes

Used by monster-registry, every pairs node (`pairs-p1a` to `pairs-p4b`), be-deep-moth, be-minibosses and fit-story.

## Workaround in place

None. Applied by phases-core-3.

## Decision

Accepted. phases is now v2, and monster-def is v4.
