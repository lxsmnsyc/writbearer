# gen-timeouts outcome

## Result

Tests only. No generator change. All 4 files pass alone and in the full `pnpm test` (137 files, 1462 passed, 1 skipped).

## Timings (loaded machine, not idle)

| Test | base 2ac6e1e | batch | after |
| --- | --- | --- | --- |
| looks: layout | 4.8 to 5.1 s | 3.4 s | 0.02 s |
| looks: scenery | 3.8 to 4.4 s | 3.4 s | 0.004 s |
| looks: objectives | 6.0 to 7.2 s | 5.2 s (fail) | 3 tests, 0.8 to 2.1 s |
| pair-packs: holds only the pair | 6.5 to 7.0 s (fail) | 4.3 s | 0.3 s |
| pair-packs: lair elite | 7.6 to 9.1 s (fail) | 6.2 s (fail) | 0.02 s |
| wave-reach | 3.6 to 3.7 s | 2.3 s | 6 tests, 1.3 to 2.2 s |
| labyrinth paths | 2.7 to 2.9 s | 1.7 s | 3 tests, 1.1 to 3.8 s |

## Cause

Not a regression. Base main was as slow as the batch (slower under load). The tests generate thousands of stages in one `it`, and repeat the same stages across tests (looks: layout and scenery use the same 768; pair-packs: the two big tests share the combat and elite stages). Under load one `it` goes past 5 s.

## Fix

- encounter-looks and pair-packs: stages are made once per file, memoized, and warmed in `beforeAll` (120 s hook timeout). The tests assert the same things on the shared stages. Objective test split per phase.
- wave-reach: one test per objective and index.
- labyrinth-area: path test split per phase.
- No per-test timeout added.

## Other files

No other test file timed out in the full run.
