# run-sim log

- 2026-11-30: Started. No earlier work. Branch `feat/run-sim`, reset to `batch/writbearer`.
- Node cannot run the sim directly: `const enum` and imports without extensions. `tools/run-sim.ts` loads `test/support/run-sim.ts` through Vite's `runnerImport`, with the `~icons` alias of `vitest.config.ts`.
- The layer map always has 8 columns. `columnOf(area, areas)` spreads N areas over them, the boss last. Monster levels and the boss level follow the column, so they do not change with the area count; only the fights met (and so experience) change.
- The path is picked from a separate `map` area stream (9000 + phase), so the game's map draws are not moved.
- `pickUpgrades(merc, tier, rng)` holds every call into the upgrade rules. Today: Waystation (phases 2+) picks 1 of 3 offers at random, a Mastery reward picks 1 for a random living merc, a merc with none open gets 2 shards. Other tiers give nothing.
- Added the starter pack's potions for the bearer (drinks under 40%), as balance.test.ts does. Changed little.
- Traced runs: mercs level slowly (level 6 to 7 at the phase 1 boss, boss is 10) while monsters gain a level per column. Most losses are in Hunts, Hordes and Ambushes of phase 1. Reported, not tuned.
- 8 seeds, 3 phases, 7 parties: about 40 s.
- Same seed traced in two processes gave the same lines.
- Ran 32 seeds at 6, 8 and 10 areas; tables in outcome.md. No run beat the phase 2 boss.
