# Outcome: run-sim-replay

## Not a code bug

Seed S1 stopped being a seed that a replay wins. The game changed since the seed was picked (the test comment already records a move from S5 to S1 for the same reason). Cause: test/sim/run-sim.test.ts:204-208 pins seed 'S1'. On batch/writbearer b2ddb2b S1 loses its first try and none of the `VARIATIONS` of test/support/run-sim.ts wins the replay, so `run.won` is false. The replay code in test/support/run-sim.ts is unchanged and works: S5, S7, S8 and S9 are lost on the first try and won by a replay.

## Fix

test/sim/run-sim.test.ts: the test uses seed S5 (first try lost, won by "target the lowest health" after 1 variation). No game code, no change to test/support/run-sim.ts.

## Proof

- Command: `pnpm vitest run test/sim/run-sim.test.ts`
- Base (b2ddb2b): 1 failed, 18 passed. `expected false to be true` at run-sim.test.ts:208.
- Branch: 19 passed.
- `pnpm typecheck` and `pnpm lint` pass.
- Full `pnpm test`: 1437 passed, 5 failed.

## Gen timeouts

Reproduced, not fixed here. 3 in test/gen/encounter-looks.test.ts and 2 in test/gen/pair-packs.test.ts time out at 5000 ms. Run alone they take 7 to 13 s each, and all 5 fail. Other agents ran on the machine, so this was not an idle run. The cause is not the replay seed; they need their own node (speed up the gen, or raise their timeout).

## Deviations

None.
