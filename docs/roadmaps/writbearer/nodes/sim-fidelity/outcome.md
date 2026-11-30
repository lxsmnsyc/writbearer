# Outcome: sim-fidelity

## Built

- `test/support/run-sim.ts`:
  - Phase 4 walks the game's map: `generateLayerMap(..., tomb = true)`, 6 columns, no boss, areas from index 25, Camp last. `tombIndexOf(4)` is 31, `areasOf`, `indexOf` are new. Towns appear in phases 1 and 2, as `route.ts` rolls them. With fewer than 4 phases and `final`, the old rule holds (the last boss area becomes the tomb).
  - Healing the game has: Camps; the Respite road reward (`payReward`, and `sim.spared` in that area); the game's `Footing` for blossoms, with the party walking to one below 65% health; potions and gold from `rollDrops` and the chest (`rollPotion`, `rollGold`); the starter pack and all potions handed to the mercs' belts with `packToBelt` (`stockBelts`, one healing potion kept for the bearer); Towns through `raise`, `raiseCost` and `buy` from `src/game/town.ts` (`visitTown`). Mercs drink by their own belt rules.
  - Protection: mercs on `Stance.Advance` through `setToggles`; the bearer stays 4 tiles behind the mercs' middle while a monster is up within 14 tiles, runs to the open spot farthest from the monsters when one going for it is within 6, and keeps out of warnings.
  - `LossTrace`, `formatLoss`, `RunResult.loss`, `RunOptions.losses`, a last `losses` argument on `runSet`.
- `tools/run-sim.ts`: `--trace` now prints one block per lost seed (area, phase, killer and whether it went for the bearer, mercs alive and nearest merc distance at the bearer's death, the party's health and levels on entering and the typical level, potions left, faults: `bearer-killed`, `attrition`, `dry`, `underleveled`, `timeout`). `--follow` is the old per-area line.
- `test/sim/run-sim.test.ts`: 14 tests. New: phase 4 walk numbers, belts stocked with one healing potion kept, a hurt merc drinks, Respite heals and gold does not, a Town raises and buys, same seed gives the same run and the same trace, bearer survives seed S12 (lost to a horde before).
- `nodes/sim-fidelity/reports/`: `before-32.md` and `after-*.md` (raw outputs).

## Result of the baseline set

Set: `--seeds 32 --phases 4 --final --pick focus --parties four`, 4 four-merc parties, 128 runs, S1 to S32. Before is the old sim on the old game (5ea028e, `reports/before-32.md`). After is this branch rebased onto `batch/writbearer` 145ff7e, with boss-stats, area-xp and monster-stats in (`reports/after-rebase.md`). The two columns therefore differ in the game as well as the sim. The first after run, on 5ea028e, is kept in `reports/after-*.md`. Shares are of the 128 runs, mean of the 4 party tables.

| Phase | Enter before | Enter after | Reach before | Reach after | Beat before | Beat after |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 100% | 50% | 85% | 42% | 77% |
| 2 | 42% | 77% | 3% | 33% | 0% | 31% |
| 3 | 0% | 31% | 0% | 18% | 0% | 15% |
| 4 | 0% | 15% | 0% | 9% | 0% | 2% |

| | Before | After (rebased) |
| --- | --- | --- |
| Runs won | 0 | 3 |
| Lost, bearer died | 47 of 128 | 51 of 125 |
| Lost, party died | 81 | 64 |
| Lost, boss outlasted | 0 | 10 |
| Runs reaching the Creditor | 0 | 11 (3 beat it) |
| Living merc level at the phase 2 boss | 9 to 10 (2 parties) | 12.3 to 13.6 |

Per party after: bearer died 15, 15, 9, 12; party died 11, 13, 22, 18; boss outlasted 5, 2, 1, 2; won 1, 2, 0, 0.

Acceptance says bearer deaths fall "well below 38 of 128". In count they did not: 51 of 125 lost runs (47 of 128 before). The runs go much deeper (77% enter phase 2 and 31% enter phase 3, against 42% and 0%), so more runs reach the places where the bearer dies. This is not met, and the reason is below.

## Where the remaining losses come from (125 traces)

Fault tags: bearer-killed 51, underleveled 63 (mean merc level 3 or more under `typicalLevel`), attrition 39 (mercs came in below 60% health), timeout 10, dry 1 (no potions), none 18. A trace can carry several.

- Bearer deaths cluster in phase 2 and in Collapse and Horde areas. Once monsters are aware they see the whole map, `Hunt.Bearer` monsters run past the mercs, and 199 health lasts about 1.5 s under two melee monsters. With the game's own tools (Advance, the default `AttackingBearer` priority, fleeing) a 2-phase set of 16 seeds went from 11 bearer deaths to 6 and no lower. This is a game finding for fit-story: the bearer needs more health, or a hold-aggro tool, or phase 2 needs less pressure.
- Collapse areas: the killer is the bearer itself (the floor). The sim does not dodge it.

## Deviations

- Bearer-death acceptance not met in count (above).
- `src/game/game/*` is not imported. `TOWN_PHASES` (2), the 6 tomb columns and the +1 index are copied with comments.
- Not modelled: the director's relief blossoms (the sim has no director), the bonus challenge (no Respite revive of the dead), the Waystation stall and wages, Events, equipment. Chest and Respite are taken on a clear; Vault extras and the Horn-Bearer are left out.
- `--rest` stays as an upper-bound lever.
- Loot the sim skips or orders differently is listed in the header of `test/support/run-sim.ts`. The Gold reward multiplies the chest pile as the game does; drops roll one level higher for bosses and mini-bosses.
- `--trace` changed meaning: it was the per-area line, now `--follow`.
- The sim's loot, belts and Footing use the run's loot stream, so every seed differs from the old sim's, not only the phase 4 walk.

## Stubs left

- None.

## Gotchas

- Rebased onto 145ff7e: boss-stats, area-xp and monster-stats are in, their sim changes kept (`takeKillShare`, `gainShare`, `topUp`, `closeArea`; no `xpScale`, `curve`, `growth` or Creditor level). Monsters have no level, so the trace shows `typicalLevel(index)` and the fault is `underleveled`. Loot rolls at `itemLevel(index)`. The dead `--creditor` option is removed from `tools/run-sim.ts`.
- Mercs spawn with their own belt potions: `stockBelts` adds to them.
- A 32-seed party takes 3 to 10 minutes on a loaded machine. Keep it to three at once.
- Footing also applies water and embers to the sim. Embers burn at 4% a second.

## Proposed learnings

- Hunt.Bearer monsters see the whole map once aware, so the bearer's survival is geometry plus the mercs' "in the way" rule; a game number for the bearer's health should be read from a sim with fleeing, not without | the sim lost the bearer 63 times of 128 even when it fled | `src/sim` | no

## Verification

- `pnpm typecheck`: passes. `rtk proxy pnpm lint`: passes.
- `pnpm vitest run test/sim/run-sim.test.ts --testTimeout 300000`: 14 passed (whole file).
- `pnpm sim:run --seeds 4 --phases 4 --final` (brief's verify): exit 0, 11 party tables.
- `oxfmt` on the 3 changed source files only.
- Same seed, same report and same trace: the test.

## Size

- Estimated M, actual L: the bearer steering took four rounds of 16-seed sets.
- Risk estimated low, measured low. Only test support, the sim CLI and the test changed.
