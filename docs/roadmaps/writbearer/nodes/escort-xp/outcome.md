# Outcome: escort-xp

## Built

- `src/game/spawn-steps/xp.ts`: `taken` on the area record, `areaDrained(stage)` (open, and every rolled monster's weight taken). A unit refused by the cap is still released.
- `src/game/game/fight.ts`: the failed Escort branch no longer calls `closeArea`. `checkObjective` calls `levelMercs` once a failed objective's area is drained.
- `test/support/run-sim.ts`: a failed Escort levels the party only when the area was drained.
- `test/sim/area-xp.test.ts`: kills after a failure pay and fill one level in total; no offers, no chest.
- Changeset `.changeset/escort-xp.md`, patch.

## Deviations

- None. Leaving the area needs no code: a new stage has its own record, so the old one is never paid again.

## Stubs left

- None.

## Gotchas

- "Every monster rolled" is the area's weight total. A wave mini-boss escort counts as a flat 4 (area-xp guess), so if the real escort is smaller the area never drains and no top-up comes.
- The sim stops its fight loop at the failure, so its kills after the failure are not played.

## Proposed learnings

- None.

## Verification

- `pnpm typecheck`, `rtk proxy pnpm lint`: pass, no warnings.
- `pnpm vitest run --testTimeout 60000`: 108 files, 1108 pass, 1 skipped.
- `pnpm vitest run test/sim/run-sim.test.ts --testTimeout 300000`: 14 of 14 pass.

## Size

- Estimated S, actual S.
