# Change request: area-xp v1 to v2

- From node: start-level-1
- Status: applied

## Problem

The decisions of 2026-12-01 in `GOAL.md` ("Three phases, act 3 style", with its third and fourth rounds) and docs 17 and 18, which are settled. The contract says a clear gives exactly one level, lists "Fight, Elite or Ambush" areas and boss fields of phases 1 to 3, and counts `START_LEVEL` 5 implicitly.

## Proposed change

- Add `export const LEVELS_PER_AREA = 2`. `killShare` and `gainShare` scale a share by it. `topUp` fills the merc to its next 2 levels and returns the levels gained (2, or less if a kill share already gave some).
- Behavior: a full clear and a bare clear each give exactly 2 levels.
- Clearing a Fight, Elite or Labyrinth area, or a boss field of phase 1 or 2, tops every living merc up before the offers. Events (Camps and Towns included), Waystations, the Guild House and the tomb give nothing. There is no Ambush area.
- `START_LEVEL = 1`. A run's levels are 1, 9 at the phase 1 boss, 11 after it, 19 at the phase 2 boss, 21 after it and 29 at the tomb.
- Contract test: doc 18's example area still weighs 50, and a small kill now fills 2% of the area's 2 levels.

## Affected nodes

Used by sim-fidelity, run-sim-3, fit-story, labyrinth-area, creditor-retune and six-recruits.

## Workaround in place

None. The node waits for the request to be accepted.

## Decision

Applied by start-level-1 as area-xp v2, as the brief directs. Contract frozen.
