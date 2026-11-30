# Outcome: fit-final

## Answer: is the party fit for the Creditor?

No, not with 3 phases and not with 4. The Creditor is not the obstacle: the mercs die on the way to it.

- **4 phases (the main case), 8 areas, today's numbers:** 0 of 352 runs reach the Creditor (11 parties x 32 seeds, focus picks), and 0 of 352 with random picks. For the 4-merc parties with focus picks, 45% beat the phase 1 boss, 1% the phase 2 boss and 1% the phase 3 boss. Living mercs enter the bosses at L7.0 to L7.2 against 10, L9 to L10 against 18, and L16 against 26 (1 run). No merc level at the Creditor can be given, because no run reached it. No souls were carried there either.
- **3 phases (comparison row):** 1 of 352 focus runs reaches the Creditor (vanguard, ranger, cleric, arcanist, mercs at L16.0 against its level 28, 0 souls, lost). It also loses at level 36 (`--creditor 36`). Random picks: 0 of 352. The first two phases play the same as in the 4-phase runs, seed for seed.
- **Where runs end:** most runs end in the areas of phase 2, from attrition. The sim heals only at Camps, and from 66% of runs entering phase 2 fewer than 10% reach its boss. With `--threat 0` (every area at the first area's threat budget), parties still wipe in phase 2 after coming in with low health from the phase 1 boss. The bearer stays level 1 with 199 health all run and causes 38 of the 128 baseline 4-merc losses.
- **The Creditor fight itself:** runs that reach it mostly win, even under its level. rest alone: mercs at L24 beat it in 4 of 6. rest + xp x2: L31.7, 15 of 20. Above L34, nearly every run that reaches it wins.
- **Only one setting family passes.** No lever in the brief's range (areas 8 to 12, xp x1.5 to x2, curve 1.5 to 1.3, flatter monster growth) passes, alone or paired. The targets (4-merc focus parties reach the Creditor in at least a third of runs and beat it in at least half of those) are met only when the sim also heals the party before every area (`--rest`), combined with xp x4 or xp x3 plus a flatter curve. `--rest` is an upper bound on healing the sim leaves out, not a game rule.

## Each lever's smallest setting meeting the targets

4 phases, 4-merc parties (vanguard, ranger, cleric, arcanist; vanguard, sellsword, cleric, ranger; warden, duelist, cleric, arcanist; vanguard, warden, ranger, cleric), focus picks, 32 seeds each, so 128 runs per set. "Reach" means the share of the 128 runs that reach the Creditor. The target is at least 43 of 128 reaching it, and at least half of those beating it. Run length counts areas walked. Fight time counts sim seconds in fight areas, boss arenas and the tomb only. It leaves out Camps, Events, Towns, Waystations, menus and walking between fights.

| Lever | Alone, best tried | Smallest passing setting | Reach | Beat | Run length | Fight time, full run |
| --- | --- | --- | --- | --- | --- | --- |
| Areas per phase (8, 10, 12) | 0% at every count | none, alone or with rest (rest + 10: 5%) | - | - | 32, 40, 48 | - |
| Experience per kill | x4: 4%, 5 of 5 beat | rest + x4 | 36% | 46 of 46 | 32 | 34.5 min |
| Level curve exponent | 1.0: 2%, 3 of 3 | rest + x3 + curve 1.4 | 37% | 46 of 47 | 32 | 34.6 min |
| Monster level growth | 0.25: 2%, 2 of 2 | none (rest + x3 + growth 0.75: 33%, 42 of 128, 1 short) | - | - | 32 | 33.6 min |
| Threat budget growth (added) | 0: 0% | none, and it lowers wins: fewer kills give less experience | - | - | 32 | - |
| Rest before every area (added) | 5%, 4 of 6 | needs xp, see the rows above | - | - | 32 | - |

Passing settings, in order of how far they move today's numbers:

- **rest + xp x4:** reach 36%, beat 46 of 46. Mercs arrive at L42.4 against 36, carrying 0.3 souls. Full run fight time 34.5 min.
- **rest + xp x3 + curve 1.4:** reach 37%, beat 46 of 47, L43.1, 34.6 min.
- **rest + xp x3 + curve 1.3:** reach 49%, beat 62 of 63, L49.8, 34.9 min.
- **Near misses:** rest + xp x3 + growth 0.75 (33%, 41 of 42; the Creditor at 28) and rest + xp x2 + curve 1.3 (30%, 38 of 39).

At every passing setting the mercs reach the Creditor 6 to 14 levels above it. The settings are sized to get runs through phases 2 and 3, not to win the last fight. A smaller XP lever paired with a cut in phase 2 attrition, such as more healing or fewer packs, might reach the target with mercs nearer 36. This sim cannot show that until it models the game's healing.

### Run length against 60 to 90 minutes

- The sim measures fight time only. A full 4-phase run of 32 areas holds 33 to 39 minutes of fighting in every set that reached the Creditor. With 12 areas per phase (48 areas) it holds 58 to 62 minutes.
- Sim fights last about 1 to 1.5 minutes each, under doc 01's 1.5 to 3. About 13 of the 32 areas are not fights (Camps, Events, Towns, the Labyrinth), plus 4 Waystations. At doc 01's 1 minute each, 8 areas per phase gives about 50 to 60 minutes a run, at or just under the 60 to 90 minute target. 10 areas per phase gives about 60 to 75 minutes. The sim does not measure the time outside fights.

## Built

- `test/support/run-sim.ts`:
  - `Levers` on `RunOptions.levers` and a last `levers` argument on `runSet`. All are sim-only overrides:
    - `final`: the last phase's boss area becomes the tomb, and every pool boss gives a legendary. With 4 phases that is 4 legendaries: the start and the bosses of phases 1 to 3.
    - `xpScale`, `curve` (`gainXpOn`, a copy of `gainXp` on `20 x level^curve` that calls `gainXp` itself at 1.5), `growth` (`levelAt`, which re-levels every monster and ward after `enterStage` and gives Horde waves the curve's level), `creditorLevel`, `threat` (`threatScale`, through `plan.scale`, the level director's input), and `rest`.
  - `playFinal`: `generateTomb` at index `phases x 8` on the game's tomb stream (2000), `carryParty`, the bearer walks to the sarcophagus (2.4 tiles), then `reveal` with the run's souls. Every merc death over the run is a soul. Dead mercs that were not torn apart rise, as `reveal` does. The Creditor drinks the pack's healing potions below 40% health. The fight ends on its death, the party's, or the 300 s cap.
  - `creditorLevelOf(phases, levers)`: 2 above the tomb's monsters, as `src/game/game/tomb.ts` has it. That is 36 after 4 phases and 28 after 3.
  - `FinalResult` on `RunResult.final`. `FinalRow` on `Report.final`. `Report.runAreas`, `meanRunTime`, `meanFullRunTime`. `report` takes `areasPerPhase` and `levers`.
  - `bossLevelOf(phase, growth)`. The trace now lists the aware monsters still up when the party wipes.
- `tools/run-sim.ts`: `--final`, `--xp`, `--curve`, `--growth`, `--creditor`, `--threat`, `--rest` and `--parties boss|four|all`. The default is `all`, the 7 `bosses.test.ts` parties plus the 4-merc parties. The table shows a Creditor line and a run length line.
- `test/sim/run-sim.test.ts`: the Creditor's level (36, 28, 20 at growth 0.5, the override), `levelAt`, `threatScale`, `gainXpOn` equal to `gainXp` on the game curve and faster on 1.3, and a `final` run ending at the Creditor. That run gives the same report twice for seed S3.
- `nodes/fit-final/`: `reports/` (41 raw sim outputs), `sets-table.md` (one row per set, 4-merc parties summed), `baseline-table.md` (per party), `summary.py` (builds both), `sets.sh` and `wave1.txt` to `wave5.txt` (the exact sets run).

## Raw tables

### Every set, 4-merc parties, focus picks unless named

Boss columns: the share of the 128 runs beating that phase's boss. With 3 phases, P3 is the Creditor. "Merc L at seal" and "Souls" are means over the runs that reached the Creditor. Fight min / run is the mean over every run. Fight min / full run is the mean over runs that reached the last boss.

| Set | P1 boss | P2 boss | P3 boss | Creditor L | Reach | Beat (of reached) | Merc L at seal | Souls | Areas | Fight min / run | Fight min / full run |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| p4-focus | 45% | 1% | 1% | 36 | 0% | 0 of 0 | - | - | 32 | 5.9 | - |
| p4-random | 38% | 2% | 0% | 36 | 0% | 0 of 0 | - | - | 32 | 5.5 | - |
| p3-focus | 45% | 1% | 0% | 28 | 1% | 0 of 1 | 16.0 | 0.0 | 24 | 5.9 | 19.4 |
| p3-random | 38% | 2% | 0% | 28 | 0% | 0 of 0 | - | - | 24 | 5.5 | - |
| p3-focus-cred36 | 45% | 1% | 0% | 36 | 1% | 0 of 1 | 16.0 | 0.0 | 24 | 5.9 | 20.7 |
| p4-areas10 | 44% | 0% | 0% | 36 | 0% | 0 of 0 | - | - | 40 | 7.2 | - |
| p4-areas12 | 30% | 3% | 1% | 36 | 0% | 0 of 0 | - | - | 48 | 8.2 | - |
| p4-xp1.5 | 47% | 3% | 1% | 36 | 0% | 0 of 0 | - | - | 32 | 6.5 | - |
| p4-xp2 | 51% | 3% | 2% | 36 | 1% | 0 of 1 | 29.0 | 1.0 | 32 | 6.9 | 36.9 |
| p4-xp3 | 54% | 3% | 2% | 36 | 2% | 1 of 2 | 33.0 | 0.5 | 32 | 7.5 | 37.0 |
| p4-xp4 | 58% | 11% | 7% | 36 | 4% | 5 of 5 | 39.8 | 0.0 | 32 | 9.3 | 39.0 |
| p4-curve1.4 | 43% | 2% | 0% | 36 | 0% | 0 of 0 | - | - | 32 | 6.1 | - |
| p4-curve1.3 | 44% | 2% | 1% | 36 | 0% | 0 of 0 | - | - | 32 | 6.3 | - |
| p4-curve1.2 | 49% | 2% | 1% | 36 | 0% | 0 of 0 | - | - | 32 | 6.6 | - |
| p4-curve1.0 | 53% | 8% | 6% | 36 | 2% | 3 of 3 | 46.3 | 0.0 | 32 | 8.4 | 41.8 |
| p4-growth0.75 | 46% | 1% | 0% | 28 | 0% | 0 of 0 | - | - | 32 | 6.0 | - |
| p4-growth0.5 | 50% | 3% | 2% | 20 | 0% | 0 of 0 | - | - | 32 | 6.6 | - |
| p4-growth0.25 | 52% | 7% | 3% | 12 | 2% | 2 of 2 | 15.5 | 0.0 | 32 | 7.2 | 32.5 |
| p4-threat0.5 | 45% | 2% | 1% | 36 | 0% | 0 of 0 | - | - | 32 | 6.4 | - |
| p4-threat0 | 60% | 3% | 2% | 36 | 0% | 0 of 0 | - | - | 32 | 7.6 | - |
| p4-rest | 69% | 12% | 8% | 36 | 5% | 4 of 6 | 24.2 | 0.2 | 32 | 10.2 | 38.1 |
| p4-rest-random | 62% | 10% | 5% | 36 | 2% | 3 of 3 | 23.7 | 0.0 | 32 | 9.0 | 37.1 |
| p4-rest-areas10 | 80% | 14% | 11% | 36 | 5% | 7 of 7 | 26.3 | 0.0 | 40 | 13.1 | 41.6 |
| p4-rest-xp1.5 | 70% | 20% | 13% | 36 | 9% | 9 of 11 | 28.3 | 0.2 | 32 | 12.1 | 34.8 |
| p4-rest-xp2 | 72% | 29% | 20% | 36 | 16% | 15 of 20 | 31.7 | 0.4 | 32 | 14.2 | 36.3 |
| p4-rest-xp3 | 80% | 42% | 34% | 36 | 23% | 29 of 30 | 37.3 | 0.2 | 32 | 18.1 | 35.6 |
| p4-rest-xp4 | 83% | 52% | 41% | 36 | 36% | 46 of 46 | 42.4 | 0.3 | 32 | 20.5 | 34.5 |
| p4-rest-curve1.3 | 70% | 20% | 14% | 36 | 8% | 10 of 10 | 31.0 | 0.4 | 32 | 12.2 | 35.9 |
| p4-rest-growth0.5 | 76% | 26% | 19% | 20 | 7% | 8 of 9 | 19.9 | 0.4 | 32 | 12.5 | 34.1 |
| p4-rest-threat0.5 | 75% | 15% | 5% | 36 | 1% | 0 of 1 | 19.0 | 0.0 | 32 | 10.2 | 34.9 |
| p4-xp2-growth0.75 | 50% | 4% | 1% | 28 | 0% | 0 of 0 | - | - | 32 | 6.9 | - |
| p4-xp2-growth0.5 | 56% | 10% | 4% | 20 | 3% | 4 of 4 | 24.5 | 0.8 | 32 | 7.9 | 27.6 |
| p4-xp2-curve1.3 | 56% | 7% | 2% | 36 | 1% | 1 of 1 | 39.0 | 0.0 | 32 | 7.8 | 43.7 |
| p4-xp2-areas12 | 36% | 6% | 3% | 36 | 2% | 1 of 2 | 35.0 | 1.0 | 48 | 9.6 | 58.3 |
| p4-threat0.5-xp2 | 54% | 3% | 1% | 36 | 0% | 0 of 0 | - | - | 32 | 7.4 | - |
| p4-rest-xp2-growth0.75 | 77% | 31% | 25% | 28 | 19% | 23 of 24 | 29.1 | 0.4 | 32 | 14.5 | 33.5 |
| p4-rest-xp2-curve1.3 | 80% | 45% | 40% | 36 | 30% | 38 of 39 | 42.2 | 0.3 | 32 | 19.6 | 35.5 |
| p4-rest-xp3-growth0.75 | 81% | 43% | 38% | 28 | 33% | 41 of 42 | 34.3 | 0.2 | 32 | 18.5 | 33.6 |
| p4-rest-xp3-curve1.4 | 81% | 49% | 42% | 36 | 37% | 46 of 47 | 43.1 | 0.1 | 32 | 20.4 | 34.6 |
| p4-rest-xp3-curve1.3 | 89% | 64% | 56% | 36 | 49% | 62 of 63 | 49.8 | 0.2 | 32 | 24.0 | 34.9 |

### Baseline per party

`baseline-table.md` holds every party of the 4 baseline sets (3 and 4 phases, both pick modes, all 11 parties). The full per-phase tables, with level at each boss, mercs lost, bearer low and losses by area, are in `reports/<set>.md`.

## Deviations

- Per the orchestrator (GOAL.md "Four phases and run length"), 4 phases is the main case. Levers were swept on 4 phases only. 3 phases has its baseline in both pick modes, plus one row with the Creditor at 36.
- The levers ran on the 4 new 4-merc parties with focus picks, since the acceptance names them. The baseline ran all 11 parties in both pick modes. rest also ran with random picks.
- The Creditor's level follows the game's formula, 2 above the tomb's monsters. That is 36 after 4 phases, 28 after 3, and lower under a flatter growth curve. `--creditor` fixes it.
- Two sim-only levers beyond the brief: `--threat` (budget growth, through the director's scale) and `--rest` (full heal before every area). The brief's levers alone never passed, and the traces pointed at phase 2 attrition, so these test that cause. `--rest` is an upper bound for the Life road rewards, loot, potions and Towns the sim leaves out. It is not a proposal as it stands.
- Levers outside the brief's ranges were also run (xp x3, x4; curve 1.2, 1.0; growth 0.25), because nothing inside the ranges passed.
- `--growth` re-levels each monster once, after it spawns on entering an area. Summons made later inherit the summoner's new level. The Creditor's raised mercs keep their own levels.
- No `src/` change. `TOMB_STREAM` (2000) and the 2.4 tile reach are copied from `src/game/game/areas.ts` and `tomb.ts` with a comment, so the sim does not import the game layer.
- No merc flees at the reveal: sim mercs have no traits, and the sim does not model morale.
- The sets ran on `batch/writbearer` at e5617d6. The commit is rebased onto 9136a44, whose new commits change only docs.

## Stubs left

- None.

## Gotchas

- `pnpm test` fails 2 to 4 tests on the 5 s timeout when the machine is loaded. Load was 11 from other processes after the sims had ended. The failing tests were rng, spawn, boss and concealment, none of which import the run sim. All 4 pass with `--testTimeout 60000`.
- A 32-seed set of 4 four-merc parties takes 5 to 30 minutes, longer when runs go deep (`--rest`, high xp). Three sets at once is the most this machine took well.
- `--growth` also lowers experience, because kill experience is 5, 35 or 150 per monster level. A flatter curve narrows the level gap only a little.
- `--threat` below 1 also lowers experience, through fewer kills, and lowers wins.
- `bossLevelOf` now takes a second argument. `[0, 1, 2].map(bossLevelOf)` passes the index as `growth`.

## Proposed learnings

- Measure healing before tuning experience | the run sim's losses are phase 2 attrition with healing only at Camps, so any XP number tuned on it is too high for a game that heals more | `test/support/` | no
- Model Life rewards, potions and Towns in the run sim before the maintainer picks numbers from it | `--rest` moved reach from 0% to 5% alone and from 4% to 36% with xp x4 | `test/support/run-sim.ts` | no

## Verification

- `pnpm sim:run --seeds 8 --phases 4 --final`: exit 0. `pnpm vitest run test/sim/run-sim.test.ts`: 9 passed.
- `pnpm typecheck`: passes. `rtk proxy pnpm lint`: passes.
- `pnpm test`: 101 files, 1049 passed, 1 skipped, 3 failed on the 5 s timeout under machine load (spawn, boss, concealment; rng timed out on an earlier run). Those 4 files pass alone with `--testTimeout 60000` (33 passed).
- `oxfmt` on the 3 changed source files only.
- 41 sets of `node tools/run-sim.ts --seeds 32 ...` (the `wave*.txt` lists): all exit 0.
- Same seed, same report: the `final` test, and the 3-phase and 4-phase baselines match row for row in phases 1 and 2.
- `pnpm test:e2e`: not run.

## Size

- Estimated L, actual L. The sets took about 4 hours of machine time.
- Risk estimated low, measured low. Only test support, the sim CLI and the sim's test changed. No game number changed.
