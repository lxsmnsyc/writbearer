# Log: arcanist-tiers

- Rewrote `upgrades.ts`: 12 legendaries (3 per spell) and 32 lines, ids prefixed `ar`.
- One core `release` per spell reads every total with `countOf`, so lines and legendaries never replace each other's numbers (fold order cannot drop a legendary).
- Tests: 26 in `test/sim/arcanist-upgrades.test.ts`. Fast check passes; `pnpm test` shows only load timeouts in other files, which pass alone.
