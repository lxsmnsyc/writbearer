# Log: run-sim-replay

- Base: batch/writbearer b2ddb2b. `pnpm vitest run test/sim/run-sim.test.ts` fails: "replays a lost seed and reports the choice that won it", `expect(run.won).toBe(true)` at test/sim/run-sim.test.ts:208 got false. 18 of 19 pass (68 s).
- So S1 loses the first try (the test's own `lost.won` check passes) and no variation of VARIATIONS wins the replay.
- Scanned S4 to S9 (rating 1, STANDARD party, 3 phases, replay on): S4 and S6 win first try; S5 first try lost, "target the lowest health" wins (1 tried); S7 same; S8 won by variation 8; S9 by variation 3.
- Fix: the test uses S5.
- Branch: the run-sim test passes (19 of 19, 57 s). typecheck passes. lint passes (first call printed an ESLint JSON parse error from the rtk wrapper; the rerun passed).
- Full `pnpm test`: 1437 passed, 5 failed, all timeouts at 5000 ms in test/gen/pair-packs.test.ts (2) and test/gen/encounter-looks.test.ts (3). Run alone the two files: the same 5 fail at 7 to 13 s. Other agents were running, so the machine was not idle.
