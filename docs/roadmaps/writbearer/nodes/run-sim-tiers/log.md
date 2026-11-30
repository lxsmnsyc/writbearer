# Log: run-sim-tiers

- Branch renamed to feat/run-sim-tiers, reset to batch/writbearer (1459ea3).
- ut-offers had already moved `pickUpgrades` to `offerTier` with a random card. Added the `focus` mode, `bossLevelOf`, "Living merc level at boss" and "Mercs alive at boss", whole-number checks and `--pick` in tools/run-sim.ts.
- v2 helpers: callers outside their own tests were `test/support/build.ts` (`withUpgrade`) and `test/sim/item-bonuses.test.ts`. Both switched to `pickUpgrade` (not owned, see Deviations). Helpers and their two tests deleted.
- Ambush no-ops, 18 stale icon keys and their 15 imports, `RENEWED`, the Cleanse comment, `spikeField` and `trapField` looks deleted. `rampart` is not a zone look; its icon key is the Vanguard tree's and was not on the list.
- 6 sim sets (6, 8, 10 areas, random and focus) started in parallel, 32 seeds.
- First `pnpm test` ran beside the 6 sims and hit 21 timeouts; rerun alone: 101 files pass.
- All 6 sets done. Raw outputs in reports/. Outcome written.
