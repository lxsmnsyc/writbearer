# Outcome: run-sim-tiers

## Built

- `test/support/run-sim.ts`:
  - `PickMode = 'random' | 'focus'`. `pickUpgrades(merc, tier, rng, mode = 'random')`. ut-offers had already switched it to `offerTier` and `pickUpgrade` with a random card. `focus` takes the card for the spell holding the most legendaries. On a tie, or when no spell holds one, it takes the earliest spell (the first spell first). Shards are spent the same way in both modes (first spell below the cap).
  - `RunOptions.pick` and a last `pick` argument on `runSet`.
  - `bossLevelOf(phase)`, used by `simulateRun` and `report`.
  - `PhaseResult.aliveAtBoss` and `PhaseRow.meanAliveAtBoss`: the share of the party's mercs alive as the boss fight begins. The table's columns are now "Living merc level at boss" and "Mercs alive at boss".
- `tools/run-sim.ts`: `--pick random|focus`. `--seeds`, `--phases` and `--areas` must be whole numbers (`--seeds must be a whole number, not 2.5.`).
- `test/sim/run-sim.test.ts`: `bossLevelOf` gives 10, 18, 26. In focus mode a Vanguard, a Cleric and a Warden put every common and elite on the spell of their first legendary. The share alive stays in (0, 1].
- Deleted, with no caller left in `src/`, `test/`, `tools/` or `e2e/`:
  - The v2 helpers `cannotUpgrade`, `applyUpgrade`, `offerUpgrades`, `upgradeOf` (`src/sim/builds.ts`), and their 2 tests in `test/sim/builds.test.ts`.
  - `seesAmbushes`, `springAmbush`, `ambushersArrive` (`src/content/jobs/warden/upgrades.ts`), their calls and Never Surprised comments in `src/game/game/route.ts` and `src/game/objective.ts`, and the `first` local that only fed `ambushersArrive`.
  - 18 icon keys in `src/ui/icons.ts`: `pinDown`, `eagleEye`, `killshot`, `rearguard`, `spikeField`, `killingGround`, `arcVolley`, `thunderhead`, `renew`, `cleanse`, `resurrection`, `martyr`, `wallOfFaith`, `veil`, `holyLight`, `turnUndead`, `consecrate`, `purge`. Also 15 icon imports used only by them. `GiAnkh`, `GiSunbeams` and `GiSkullCrack` stay because other keys use them.
  - `RENEWED` (`src/sim/statuses.ts`), the "Cleanse lifts it" sentence (`src/sim/control.ts`), the `spikeField` and `trapField` looks (`src/render/zones.ts`).
- Kept:
  - `consecrate` is still the id of the Abbess's boss move. Icons are looked up only for merc spells, job kinds, monsters, items and bosses, never for boss moves, so its key was unused.
  - `EAGLE_EYE` (`src/content/ranger.ts`) is no job's spell or upgrade, but 2 tests use it as a test passive. Only its icon key went.
  - `rampart` is not a zone look. Its icon key belongs to the Vanguard tree list, which the brief does not name, so it stays.
- `nodes/run-sim-tiers/reports/`: the 6 raw outputs, one table per party.

## Report

Numbers only, no game number changed. 32 seeds (`S1` to `S32`), 3 phases, the 7 parties of `test/sim/bosses.test.ts` at level 5. `pnpm sim:run --seeds 32 --phases 3 --areas N --pick MODE`. Offers: a legendary at the run start and on the phase 1 and 2 bosses, a common per Fight area, an elite per Elite area and Labyrinth. The Labyrinth is still skipped and counted as cleared.

Each cell: share of runs that beat the boss, the mean level of the living mercs as the boss fight begins, and the share of mercs alive then. "not reached": no run reached that boss. Boss levels: 10, 18, 26.

### Random picks

| Party | Phase | 6 areas | 8 areas | 10 areas |
| --- | --- | --- | --- | --- |
| vanguard, ranger, cleric | 1 | 50%, L6.7, 100% alive | 38%, L7.3, 100% alive | 34%, L7.5, 97% alive |
| vanguard, ranger, cleric | 2 | 0%, L8.0, 100% alive | 0%, L10.0, 100% alive | 0%, not reached |
| vanguard, ranger | 1 | 0%, L6.7, 89% alive | 0%, L7.0, 100% alive | 0%, L8.0, 100% alive |
| warden, duelist, arcanist | 1 | 0%, L6.1, 57% alive | 0%, L7.0, 33% alive | 0%, L7.5, 50% alive |
| warden, ranger, cleric | 1 | 3%, L6.3, 83% alive | 3%, L6.6, 90% alive | 0%, L7.4, 80% alive |
| vanguard, sellsword, cleric | 1 | 34%, L6.4, 100% alive | 31%, L7.4, 100% alive | 19%, L7.6, 90% alive |
| vanguard, sellsword, cleric | 2 | 0%, L9.0, 100% alive | 0%, L10.0, 100% alive | 0%, not reached |
| vanguard, duelist, cleric | 1 | 38%, L6.5, 92% alive | 16%, L7.1, 100% alive | 6%, L7.4, 80% alive |
| vanguard, duelist, cleric | 2 | 0%, L9.0, 100% alive | 0%, not reached | 0%, not reached |
| vanguard, arcanist, cleric | 1 | 22%, L6.6, 94% alive | 22%, L7.2, 96% alive | 22%, L7.6, 89% alive |
| vanguard, arcanist, cleric | 2 | 0%, L9.0, 67% alive | 0%, not reached | 0%, not reached |

Rows left out: every other phase 2 boss and every phase 3 boss, which no run reached.

### Focus picks

| Party | Phase | 6 areas | 8 areas | 10 areas |
| --- | --- | --- | --- | --- |
| vanguard, ranger, cleric | 1 | 44%, L6.7, 94% alive | 41%, L7.2, 100% alive | 50%, L7.8, 94% alive |
| vanguard, ranger, cleric | 2 | 3%, L8.0, 100% alive | 0%, not reached | 0%, L11.0, 100% alive |
| vanguard, ranger | 1 | 0%, L6.7, 83% alive | 0%, L7.7, 83% alive | 3%, L8.0, 100% alive |
| warden, duelist, arcanist | 1 | 0%, L6.2, 53% alive | 0%, L6.0, 33% alive | 0%, L7.5, 50% alive |
| warden, ranger, cleric | 1 | 0%, L6.4, 94% alive | 3%, L6.8, 93% alive | 0%, L7.3, 78% alive |
| vanguard, sellsword, cleric | 1 | 34%, L6.6, 95% alive | 19%, L7.4, 100% alive | 16%, L7.6, 100% alive |
| vanguard, sellsword, cleric | 2 | 0%, L9.0, 100% alive | 0%, L11.0, 100% alive | 0%, not reached |
| vanguard, duelist, cleric | 1 | 34%, L6.6, 87% alive | 22%, L7.3, 100% alive | 19%, L7.2, 100% alive |
| vanguard, arcanist, cleric | 1 | 41%, L6.5, 98% alive | 38%, L7.3, 100% alive | 47%, L7.8, 96% alive |
| vanguard, arcanist, cleric | 2 | 3%, L8.0, 100% alive | 0%, L10.0, 100% alive | 0%, L10.0, 100% alive |

Rows left out: every other phase 2 boss and every phase 3 boss. Only 2 runs in all 1344 beat a phase 2 boss (focus, 6 areas, 1 of 32 each for vanguard, ranger, cleric and vanguard, arcanist, cleric). Neither reached the phase 3 boss.

### Where runs end, summed over the 7 parties (224 runs per set)

| Set | Bearer died | Party died | Lost in phase 1 | Lost in phase 2 | Lost in phase 3 | Most lost at |
| --- | --- | --- | --- | --- | --- | --- |
| random, 6 | 69 | 155 | 177 | 47 | 0 | 1:horde 67, 1:boss 46, 1:hunt 30 |
| random, 8 | 99 | 125 | 189 | 35 | 0 | 1:horde 80, 1:hunt 48, 1:ambush 19 |
| random, 10 | 103 | 121 | 198 | 26 | 0 | 1:horde 68, 1:hunt 39, 1:ambush 33 |
| focus, 6 | 66 | 158 | 175 | 47 | 2 | 1:horde 72, 1:boss 39, 1:hunt 30 |
| focus, 8 | 99 | 125 | 185 | 39 | 0 | 1:horde 80, 1:hunt 42, 1:ambush 26 |
| focus, 10 | 94 | 130 | 181 | 43 | 0 | 1:horde 67, 1:ambush 37, 1:hunt 32 |

No boss outlasted its 300 s cap in any set.

### Against the first report (`nodes/run-sim/outcome.md`, old offers)

Share beating the phase 1 boss, old / random / focus:

| Party | 6 areas | 8 areas | 10 areas |
| --- | --- | --- | --- |
| vanguard, ranger, cleric | 44 / 50 / 44% | 31 / 38 / 41% | 22 / 34 / 50% |
| vanguard, ranger | 0 / 0 / 0% | 0 / 0 / 0% | 0 / 0 / 3% |
| warden, duelist, arcanist | 0 / 0 / 0% | 0 / 0 / 0% | 0 / 0 / 0% |
| warden, ranger, cleric | 0 / 3 / 0% | 0 / 3 / 3% | 0 / 0 / 0% |
| vanguard, sellsword, cleric | 31 / 34 / 34% | 13 / 31 / 19% | 9 / 19 / 16% |
| vanguard, duelist, cleric | 34 / 38 / 34% | 9 / 16 / 22% | 9 / 6 / 19% |
| vanguard, arcanist, cleric | 22 / 22 / 41% | 19 / 22 / 38% | 13 / 22 / 47% |

- Phase 1 wins rose mostly at 8 and 10 areas (one cell fell: vanguard, duelist, cleric, random, 10 areas, 9% to 6%), where the old offers gave almost nothing and the tiers give a common or elite per area. At 6 areas they barely moved, except vanguard, arcanist, cleric in focus mode (22% to 41%).
- Mercs still enter the phase 1 boss at L6.1 to L8.0 against a level 10 boss. Most cells are within 0.5 levels of the first report, the widest gap 1.2 (vanguard, ranger, focus, 8 areas). Tiers give no experience.
- Phase 2: the first report had 2 runs reach its boss (3% for vanguard, ranger, cleric at 6 and 8 areas) and none beat it. Now up to 4 parties per set reach it, at L8.0 to L11.0 against a level 18 boss, and 2 runs beat it. Phase 3 is still never reached at its boss.
- The parties without a Vanguard still lose nearly every run in phase 1. warden, duelist, arcanist enters its boss with a third to 57% of its mercs alive.
- Most losses are still phase 1 Hordes, Hunts and Ambushes, as in the first report.

### What the numbers say about areas per phase

- Phase 1 boss, random picks: more areas give fewer or equal wins for every party, strictly fewer for 4 (vanguard, ranger, cleric 50, 38, 34%; vanguard, duelist, cleric 38, 16, 6%). Focus picks flatten this, and 3 parties win more at 10 than at 6 (vanguard, ranger, cleric 44, 41, 50%; vanguard, arcanist, cleric 41, 38, 47%; vanguard, ranger 0, 0, 3%).
- Each 2 areas add about 0.5 merc levels at the phase 1 boss (L6.5, L7.2, L7.6 for the Vanguard parties). The gap to the boss stays 2 to 4 levels at every count.
- Phase 2 boss: 6 areas has the most parties reaching it (4 random, 3 focus, against 0 to 2 at 8 and 10) and the only 2 wins. The levels there (L8 to L11 against 18) leave a gap of 7 to 10 levels at every count.
- Losses in phase 1 grow with areas under random picks (177, 189, 198 of 224) and stay flat under focus (175, 185, 181).
- No count lets a party reach the final (phase 3) boss in this sim, so the brief's check that the party is levelled enough for the final boss cannot be read from these numbers. The level gap, not the area count, sets the result at every count tried.

## Deviations

- `test/support/build.ts` (`withUpgrade`) and `test/sim/item-bonuses.test.ts` called `applyUpgrade`. Neither is owned or shared. Both now call `pickUpgrade`, which has the same signature and result for a spell holding nothing, so the v2 helpers could go. All tests pass.
- `src/game/objective.ts`: also removed the `first` local in `bring`, which only fed `ambushersArrive`.
- The 6 raw reports are saved under `nodes/run-sim-tiers/reports/` instead of copied whole into this file.
- Focus mode spends shards the same way as random mode (first spell below the cap). The brief names only the card pick, and keeping shards the same isolates the effect of the pick.

## Stubs left

- None.

## Gotchas

- `pnpm test` run while 6 sim sets use the 8 cores fails 21 tests on the 5 s timeout. Run it alone.
- A 32-seed set of 7 parties takes 8 to 13 minutes with 6 sets at once.
- Two focus-mode runs at 6 areas (one each for 2 parties) entered phase 3; the "Enter" column then shows 3% for phase 3.

## Proposed learnings

- Run `pnpm test` with no sim set running beside it | parallel sim sets push tests past vitest's 5 s timeout | `tools/` | no

## Verification

- `pnpm vitest run test/sim/run-sim.test.ts test/sim/builds.test.ts`: 2 files, 29 passed.
- `pnpm typecheck`: passes.
- `rtk proxy pnpm lint`: passes. `oxlint tools/run-sim.ts`: clean.
- `pnpm test`: 101 files, 1048 passed, 1 skipped.
- `oxfmt` on the 14 changed files only.
- `pnpm test:e2e`: not run, left to the orchestrator.
- 6 sets of `pnpm sim:run --seeds 32 --phases 3`: all exit 0.

## Size

- Estimated M, actual M.
- Risk estimated low, measured low. Deletions of code with no caller, plus test-only code. The two test-support callers changed from `applyUpgrade` to `pickUpgrade`.
