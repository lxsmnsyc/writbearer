# Outcome: area-xp

## Built

- `src/sim/progress.ts`: `XP_WEIGHT`, `xpWeight`, `setXpWeight`, `areaWeight`, `killShare`, `gainShare`, `topUp`; `xpToNext` and `gainXp` unchanged. `killXp` and `KILL_XP` are gone.
- `src/game/spawn-steps/xp.ts`: the `xp` step, and `closeArea(stage)` and `takeKillShare(unit)`, which the game and the run sim both call for a kill's share. It pays once per unit and caps the kills so they never fill a whole level.
- `src/game/game/listeners.ts`: every living merc gains the full kill share. `lootLevel(g, monster)` is `itemLevel(stageIndex)`, plus 1 for a boss or a mini-boss.
- `src/game/game/fight.ts`: `levelMercs` tops up each living merc on a cleared objective (before the offers) and on a boss field. The director's `levelAhead` is the mean merc level minus `typicalLevel(index)`.
- `src/game/game/recruits.ts`: `hiredLevel(g)`, the lowest living merc's level. It falls back to `START_LEVEL` with no living merc. Camp offers (`areas.ts`) and Event offers (`encounter.ts`) use it.
- `src/game/game/smith.ts` and Events (`encounter.ts`) read `itemLevel`.
- `test/support/run-sim.ts`: kills use `takeKillShare` and `gainShare`. A cleared area, a skipped Labyrinth and a beaten boss call `topUp`. The `xpScale` and `curve` levers and `gainXpOn` are gone. `test/gen/balance.test.ts` does the same.
- `test/sim/area-xp.test.ts`, 11 tests.

## Deviations

- Edited outside the brief's lists, for call sites only: `src/game/game/areas.ts` (the Camp's offer level), `test/game/offers.test.ts` (the stub gets `effects` and `hooks`), `test/gen/balance.test.ts`, `test/sim/run-sim.test.ts` (the curve test goes with the lever), `test/sim/progress.test.ts` (the `killXp` test goes).
- `monsterLevel` is not deleted. monster-stats owns the spawn levels (`stage-spawn.ts`, `tomb.ts`, the objective and alarm levels in `fight.ts`, the mutators in `run.ts`, the `packs.ts` re-export). Whichever of the two nodes lands second deletes `src/gen/stage/level.ts`.
- Every boss field gives a level, endless phases included, since `checkBoss` only runs on one. The story has none in phase 4.
- A failed Escort gives no level and its area is closed, so partial kill xp is forfeited. To give a level instead, call `levelMercs(g)` in place of `closeArea(g.stage)` in the failed branch of `checkObjective` (`src/game/game/fight.ts`), and drop the `objective?.failed` check in `test/support/run-sim.ts`.
- `closeArea` runs on every clear (`levelMercs`, which `checkBoss` also calls) and in the sim after every area, time-capped ones included, so later kills pay nothing.
- The large flag is read with `Reflect.get(unit, 'large')` and `Reflect.get(pack, 'large')`, since large-monsters has not added them. large-monsters must name the fields `unit.large` (boolean) and `pack.large`, or this step reads nothing. A def of size large counts too.
- The area's total is exact for packs, the boss and a pack mini-boss's escort. A wave's mini-boss escort counts as a flat 4. A wave leader the large step flags, whose kind has no def of size large, counts 1 in the total and 5 on its unit. The cap and the clear keep the level at exactly one either way.
- The run sim gives a level on a cleared area only when the objective finished, not when the area hit its time cap.

## Stubs left

- None.

## Gotchas

- `takeKillShare` pays once per unit. A unit made during the fight, or a horn post, pays 0.
- A step cannot see `named`: it is set after `spawnMonster` returns. A pack's mini-boss is found from `ctx.pack.mini` (`stage-spawn.ts` now passes `{ pack }`); a wave's mini-boss is found by `unit.named` when it dies.
- Tests that mock `src/game/spawn-steps` skip the weights.
- Saved xp keeps its meaning (units of `xpToNext`), but it is a float between kills and the clear.

## Proposed learnings

- A spawn step cannot import content that imports the roster | oxlint no-cycle fails | src/game/spawn-steps | yes (lint)

## Verification

- `pnpm typecheck`: pass. `rtk proxy pnpm lint`: pass.
- Brief verify files (`area-xp`, `progress`, `recruits`, `item-tiers`) plus `test/game` and `test/gen/balance.test.ts`, with `--testTimeout 60000`: 27 files, 158 pass, 1 skipped.
- `pnpm vitest run test/sim/run-sim.test.ts --testTimeout 300000`: 8 of 8 pass.
- Rest of the suite with `--testTimeout 60000`: 105 files, 1074 pass, 1 skipped.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium: the total for waves needs a guess for escorts.
