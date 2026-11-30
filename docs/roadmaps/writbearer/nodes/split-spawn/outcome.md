# Outcome: split-spawn

## Built

- `src/gen/stage/` split: `threat.ts` (THREAT), `factions.ts` (Faction, FACTIONS, MIXED, factionPool, approachPack, siteKeepers, lairPack, packOf), `budget.ts` (areaBudget, ELITE_FROM, ELITE_THREAT, BUDGET_BASE/STEP, ELITE_BUDGET), `level.ts` (monsterLevel), `affix-roll.ts` (rollAffixes, AFFIX_COUNT). `packs.ts` keeps Pack, placePacks, appointCaptains, shoots, PACK_DISTANCE and re-exports packOf. `src/gen/stage.ts` still re-exports the same names.
- `src/game/stage-spawn.ts`: spawnStage, assassinAmong. `src/game/stage.ts` re-exports assassinAmong. `followersOf` is exported from `src/game/captains.ts`.
- `src/game/area-spawn.ts`: SpawnSource, SpawnContext, AreaSpawnStep, setArea, spawnTagged, plus `contextOf(sim)` used by spawnMonster.
- `src/game/spawn-steps/`: `index.ts` (AREA_SPAWN_STEPS in contract order) and no-op `large`, `endless`, `rating`, `effects`, `xp`.
- `spawnMonster` runs AREA_SPAWN_STEPS after SPAWN_STEPS. enterStage and joinStage call setArea.
- Tagged `placed`: packs (with pack and index), mini-bosses, horn posts and the boss in spawnStage; mini-bosses, mobs and wave monsters in objective.ts. All other sites stay `made`.
- `test/game/area-spawn.test.ts`.

## Deviations

- packOf is defined in `factions.ts`, because approachPack needs it and factions/packs would be an import cycle. `packs.ts` re-exports every moved symbol (FACTIONS, MIXED, factionPool, approachPack, siteKeepers, lairPack, packOf, THREAT, areaBudget, ELITE_*, BUDGET_*, rollAffixes, AFFIX_COUNT, monsterLevel), so no existing import path changed and `arena.ts`, `bosses.ts`, `waves.ts`, `src/gen/stage.ts` and the deep-* tests are untouched.
- `threat.ts`, `level.ts` and `spawn-steps/index.ts` also have a default export, for the prefer-default-export lint rule. Named exports are as in the contract.
- Escort refugees and the disguised assassin are not tagged: they are made by the private `spawn()` in `src/content/spawn.ts`, never reach spawnMonster and pass no step, so a tag would do nothing.
- Contract `area-spawn` left at `status: draft`: the brief does not say to freeze it. The orchestrator should freeze it.

## Stubs left

- The five step modules are no-ops. Owners: large-monsters (large), monster-stats (endless), rating-rules (rating), area-effects (effects), area-xp (xp). `level.ts` goes when monster-stats and area-xp drop its callers.

## Gotchas

- The tag is a module-level variable set during `spawnTagged`. It is not saved and it nests. Only the first monster made inside a site gets `pack` and `index`; later ones (mini-boss escorts, boss adds) keep the source alone. Tests that watch steps need `vi.mock('../../src/game/spawn-steps')`, as `test/game/area-spawn.test.ts` does.
- Mini-boss escorts and anything a boss spawns inside its own spawn call are `placed`.
- `ctx.stage` is null until enterStage or joinStage runs for that Sim.

## Proposed learnings

- Do not import between sibling modules in `src/gen/stage/` in both directions | oxlint no-cycle fails | src/gen/stage | yes

## Verification

- `pnpm typecheck`: pass. `rtk proxy pnpm lint`: pass, no errors.
- `pnpm vitest run test/game test/gen` plus deep-church, deep-dread, deep-guard: 220 of 222 pass. flow.test.ts and spawn.test.ts timed out at 5 s under load; both pass alone (8 tests) with `--testTimeout 60000`. The stage snapshot test passes unchanged.
- deep-* tests: 26 pass. area-spawn.test.ts: 3 pass.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured low.
