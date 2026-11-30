# Outcome: boss-stats

## Built

- `src/content/bosses/templates.ts`: the four boss templates built with `fixedStats`, with a worked-example comment for the bb-* nodes. Brood Mother 4400 hp, 50 to 60, armor 45. Abbess 3300, 45 to 55, 25. Gatekeeper 5400, 65 to 80, 95. Hollowed Saint 7200, 76 to 92, 70. Accuracy and evasion are the phase's (20/12, 26/18, 32/24).
- `src/content/monsters/creditor.ts`: the Creditor at 12000 hp, 80 to 95, armor 60, accuracy 40, evasion 32, mana 200. `reveal(sim, bearer, souls)` has no level; souls, Collect and raised mercs are unchanged. `breakSeal` calls it with no level.
- `src/content/bosses/shared.ts`: `FIXED_LEVEL`, `bossScale(phase, own)` and `scaleBoss(unit, scale)`. `bossScale` is `(L(n) + 9) / (L(own) + 9)` in endless and 1 in a story phase. `scaleBoss` applies it to health, attack, armor, accuracy and evasion through one bonus.
- `BossDef.spawn(sim, x, z, scale = 1)`. `BossDef.layer` is now `phase: 0 | 1 | 2` (Brood Mother 0, Abbess 0, Gatekeeper 1, Hollowed Saint 2). `spawnBoss(sim, phase, x, z, id?, areaPhase = phase)`.
- `src/game/stage-spawn.ts`: the boss call passes `phaseOf(stage.index)`.
- `src/content/monsters/table.ts`: the four boss entries read `BOSS_TEMPLATES`.
- `test/sim/boss-stats.test.ts`: bands in any story phase, the Creditor's numbers, the endless scale, `bossScale` by own phase.
- `test/support/run-sim.ts` and `test/sim/run-sim.test.ts`: `bossLevelOf`, `creditorLevelOf`, the `creditorLevel` lever and the level columns in the report are gone.

## Deviations

- Boss templates are in a new file, not the faction modules, to avoid editing monster-stats' files. The old entries in `blight.ts`, `church.ts` and `old-king.ts` (`broodMother`, `abbess`, `hollowedSaint`, `gatekeeper`) are unused; the orchestrator or monster-stats deletes them.
- `layer` renamed `phase` in `BossDef` (part 1 of the change request, needed here).
- Edited outside the brief's lists, for the signature change only: `test/sim/boss-pool.test.ts`, `test/sim/creditor.test.ts`, `test/sim/corpse.test.ts`, `test/sim/run-sim.test.ts`.
- Changed expectations:
  - `bosses.test.ts`: party levels are the level each boss is set for (10, 16, 10, 22), not the old 9, 18, 26, 34 less 4. Three mercs at that level beat the Gatekeeper and Saint at least 5 of 6, two do not. The no-Cleric party needs 4 levels over it for the Saint (5 of 6; at the set level it won 1 of 6). The Abbess is checked for three mercs only: two mercs also beat her, since her 3300 hp is low and her Penitents are level 1 until monster-stats.
  - `creditor.test.ts`: mercs are level 28, the doc's typical party. At level 32 two raised mercs no longer made the fight lose (6 of 6 won).
- The Saint is at the low end of its band, so a level-22 party can beat it.

## Stubs left

- Bosses and their summons spawn at `FIXED_LEVEL` (1). Accuracy and evasion read 1 over the written value until monster-stats makes spawn ignore level. The test allows `+1`.
- The Creditor's rating 0 cut is left to rating-rules: `breakSeal` reads no level and has one `reveal` call to extend.

## Gotchas

- `brood-mother.ts` calls `spawnBroodMother(sim, FIXED_LEVEL, x, z)`. If monster-stats drops that level parameter, change that one call. `shared.ts` `call()` also passes `FIXED_LEVEL` to `spawnMonster`.
- Phase 1 bosses are easy in the sim now (summons at level 1). fit-final should recheck after monster-stats.
- Endless scale applies where `phaseOf(stage.index) >= 4`. Index 31 in an old save still has scale 1.

## Proposed learnings

- A boss template is built with `fixedStats` in `src/content/bosses/templates.ts`, and its `spawn` calls `scaleBoss` | keeps endless scale in one place | src/content/bosses | no

## Contract changes for the orchestrator (boss-def v3)

- `BossDef.layer` becomes `phase: 0 | 1 | 2`.
- `spawn(sim, x, z, scale?)`.
- `spawnBoss(sim, phase, x, z, id?, areaPhase?)`: no level. `areaPhase` is the phase of the area, only used in endless.
- `bossScale(phase, own)` and `scaleBoss(unit, scale)` in `src/content/bosses/shared.ts`.

## Verification

- `pnpm typecheck`: clean. `rtk proxy pnpm lint`: clean.
- Scoped tests (`boss-stats`, `bosses`, `boss`, `boss-pool`, `creditor`, `corpse`, `run-sim`, `test/content`, `test/gen`, `test/game`, `compendium`): all pass. `test/game/flow.test.ts`, `test/game/spawn.test.ts` and `test/sim/boss.test.ts` timed out at the default 5 s under parallel load; rerun alone with `--testTimeout 60000`: 3 files, 14 tests pass.
- The brief's `verify` names `test/sim/boss.test.ts` and `bosses.test.ts`; both pass.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium: the boss sim tests needed new party levels.
