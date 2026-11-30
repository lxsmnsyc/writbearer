# Log: ut-offers

- Renamed `src/game/mastery.ts` to `offers.ts`, test to `offers.test.ts`. One offer per living merc, 3 card ids drawn at queue time, so an open queue saves as is.
- Sources: `checkObjective` (clear), `checkBoss` in `fight.ts` (boss, via `offeredAt`), `joinArea` guild branch (run start, not saved until the first area is entered).
- Orchestrator: keep the v2 helpers (`applyUpgrade`, `cannotUpgrade`, `offerUpgrades`, `upgradeOf`) for run-sim and other tests.
- Touched `test/gen/item-roll.test.ts` fake `g` (adds `stage.kind`) because `spoilsOf` reads it for the Elite doubling.
- `e2e/waystation.spec.ts` no longer expects Waystation offers.
