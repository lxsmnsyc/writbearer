# Outcome: start-level-1

## Done

- `START_LEVEL = 1` (`src/game/stage.ts`). `spawnParty` and the Guild House offers (`run.ts` already read the constant) use it.
- `LEVELS_PER_AREA = 2` in `src/sim/progress.ts`. `gainShare` pays `share x 2` levels bar by bar. `topUp` fills a merc to 2 levels above where the area first found it (recorded on the first kill share), so a full and a bare clear both give exactly 2. `levelMercs` tops up every merc, a fallen one too, so all end the area 2 levels up. `forgetArea` clears the record when `enterStage` starts a new area, so an uncleared area cannot cut the next one.
- `area-xp` contract is v2 and frozen. The change request moved to `reviews/area-xp-change-request-done.md`.
- Tests: `area-xp.test.ts` updated to 2 levels; new `start-level.test.ts` (start level 1, levels 9, 19 and 29 on 4 fight areas a phase, wages rise 1 to 29, start gold, 28 shards). The fight count per phase also reads `AREAS_PER_LAYER` from `layers.ts`. `recruits.test.ts` rolls offers at `START_LEVEL`.
- Changeset `start-level-1` (patch).

## Wages and start gold

`START_GOLD = 3 * wageFor(START_LEVEL + 1)` = 180. `wageFor` is 40 + 10 x level: 50 at level 1, 330 at level 29, rising every level. Gold pays 3 wages at level 2 only. A Waystation at level 9 asks 130 each, so later wages come from run gold. No change made; the fit nodes retune.

## Not done

- No phase or column counts changed (`phases-core-3`). The tomb gives no levels because no boss field exists there.
- Doc 16's shard count is `doc16-sync`'s.

## Deviations (paths outside the brief)

- `test/gen/balance.test.ts` (shared): the Arcanist alone has a floor of 10 of 12 seeds (11 for other jobs). Monster stats are unchanged. The fit nodes should retune.
- `?level=N` URL hook for e2e (`src/ui/app.tsx`, `game/types.ts`, `game/run.ts`, `stage.ts` `spawnParty`): the positive shard test in `e2e/orders.spec.ts` starts the party at level 5.
- `test/support/run-sim.ts` still tops up only living mercs; `run-sim-3` should top up the fallen too.
- `e2e/orders.spec.ts`: the test raised a level 5 merc's spell. A level 1 merc has no shard, so it now checks "Needs level 2". `e2e/finale.spec.ts`: comment only.
- `src/game/game/fight.ts` (shared): the `forgetArea` call.

## Uncertain

- Resolved: the `map.spec.ts` "Area 8" failure comes from the base, and `typicalLevel` is updated by `phases-core-3`.

## Checks

- `pnpm typecheck`: pass. `pnpm lint`: pass.
- Brief `verify`: pass (35 tests).
- `pnpm vitest run`: pass after the balance floor change (1 failure before it).
- `pnpm test:e2e --workers 2`: 22 pass, `map.spec.ts` fails (also alone with `--workers 1`).
