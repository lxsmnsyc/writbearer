# Log

- Case-preserving sed rename legendary to covenant over src and test (30 files).
- `loadOffers` maps a saved `tier: 'legendary'` to `'covenant'`; no SAVE_VERSION bump. Test added in test/game/offers.test.ts.
- Fixed import sort in test/sim/builds.test.ts. Ran oxfmt on changed files.
- Upgrade ids in content do not hold the tier, so saved merc upgrades are unaffected.
- `pnpm lint` wrapper failed with an ESLint JSON parse error; `pnpm exec oxlint src test e2e` is clean.
- Test failures left: run-sim "replays a lost seed and reports the choice that won it" fails on batch/writbearer too (checked in a scratch worktree). pair-packs and encounter-looks time out at 5 s under memory load; each passes mostly when run alone.
