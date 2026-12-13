# Outcome: covenant-rename

## Built

- `Tier` is `'common' | 'elite' | 'covenant'`. Renamed `covenantsOf`, `findDamageCovenant`, `COVENANT_CAP`, `BOSS_COVENANT_LAYERS` and every `tier: 'legendary'` in the seven job upgrade files, the UI labels and the tests.
- `loadOffers` in `src/game/offers.ts` maps a saved `'legendary'` tier to `'covenant'`. `SAVE_VERSION` unchanged. Test in `test/game/offers.test.ts`.
- Changeset `.changeset/covenant-rename.md` (patch).
- `grep -rn legendar src test` finds only the save mapping and its test.

## Deviations

- Also edited `src/game/game/state.ts`, `src/sim/links.ts`, `test/gen/phases.test.ts`, `test/support/build.ts`, `test/sim/no-raises.test.ts`, `test/sim/run-sim.test.ts`: they used the name.

## Gotchas

- `pnpm lint` printed an ESLint JSON parse error; `pnpm exec oxlint src test e2e` passes.
- `test/sim/run-sim.test.ts` "replays a lost seed and reports the choice that won it" fails on `batch/writbearer` without this change.
- `pair-packs` and `encounter-looks` tests hit the 5 s timeout when the machine is loaded; some pass alone, one test in each still timed out alone.
- Docs under `docs/design` were not touched (not owned).
