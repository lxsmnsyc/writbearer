# Log: escort-xp

- Added `taken` (weight of kills, uncapped) to the area's xp record, and `areaDrained(stage)` in `spawn-steps/xp.ts`.
- `checkObjective` no longer closes the area on a failed Escort. Each tick, a failed objective with a drained area calls `levelMercs` (top-up, close). No offers, no chest.
- run-sim: a failed Escort levels only if `areaDrained` before the area closes. The sim loop stops at the failure, so only kills before it count.
- Tests: two replace the old "forfeits" test.
