# Outcome: run-sim

## Built

- `test/support/run-sim.ts`: a headless whole-run simulation with no DOM.
  - `simulateRun({ seed, party, phases, areasPerPhase, trace? })` plays one run and returns a `RunResult` per phase: whether it reached and beat the boss, the boss's id and level, the mean merc level entering the boss, mercs lost, the bearer's lowest health share, fight time, and how each objective was cleared.
  - `runSet`, `report` and `formatReport` sum runs into one Markdown table per party.
  - `pickUpgrades(merc, tier, rng)` holds every call into the upgrade rules (`offerUpgrades`, `applyUpgrade`). `Tier` is `'area' | 'elite' | 'boss' | 'mastery' | 'waystation'`. Today only `waystation` (1 of 3 offers at random, phases 2+) and `mastery` (1 offer, for a random living merc on a Mastery road) give anything; a merc with no open upgrade gets `SHARD_CARD` (2) shards. It is called for each living merc on every cleared area and boss.
  - `spendShards(merc)` spends each shard on the first spell below the rank cap, on recruiting and on each level.
  - `columnOf(area, areas)` spreads any area count over the map's 8 columns, the boss last.
  - `parseParty('a,b,c')` checks job kinds.
- `tools/run-sim.ts`, run as `pnpm sim:run`. Options: `--seeds`, `--phases` (1 to 4), `--areas`, `--party` (repeatable; default is the 7 parties of `test/sim/bosses.test.ts`), `--trace` (a line per fight area). It loads the runner through Vite's `runnerImport`, because Node cannot run `const enum` or extensionless imports.
- `test/sim/run-sim.test.ts`: 4 seeds of 1 phase and the report's shape, the same seed twice gives the same report, and `columnOf`. It gates no numbers.
- `package.json`: the `sim:run` script.

## How the run is walked

- Each phase rolls its map with the game's `generateLayerMap(streams.area(1, Stream.Map, phase), …)` and its boss with `rollBoss`. The path picks each next area at random among the roads on, from a separate stream (`Stream.Map` area 9000 + phase), so the map's own draws do not move.
- With 8 areas each area is its column. With 6 some columns are skipped (0, 1, 2, 4, 5, boss); with 10 some are met twice (0, 0, 1, 2, 3, 3, 4, 5, 6, boss). Monster levels follow the column, so boss levels (10, 18, 26) are the same at every area count. Only the number of fights, and so experience, changes.
- A fight area is generated with the game's `generateStage`, its mini-boss picked as `route.ts` does, its objective played with the game's `ObjectiveRun` (no level director). The bearer steers as `balance.test.ts` and `bosses.test.ts` do: behind the nearest merc while a monster that sees it is within 7 tiles, else toward the objective's goal, out of any ground warning (`dodge`). It drinks the starter pack's potions below 40% health. Bosses: the bearer keeps 5 tiles from the boss.
- Caps: 180 s per fight area, 300 s per boss. A fight area at its cap counts as cleared and the run goes on; a boss still alive at its cap ends the run.
- Health, mana, deaths (permanent) and experience carry between areas in one `Sim`. A Camp restores the living to full health and mana.

## Objectives counted as cleared without play

- Labyrinth (`maze`): skipped. It needs the bearer through traps, levers and gates, and holds no packs. Counted cleared at once.
- Vault: played, but the key is taken the moment its holder dies (the game makes the bearer walk to the dropped key).
- Any fight area that reaches the 180 s cap: counted cleared. The tables below show how many (the middle number of "played/at cap/skipped"). Over the 21 sets of 32 seeds they are a few Hunts, Hordes, Vaults and Silences and one Escort, against hundreds played.
- Event and Town areas are skipped. A Camp only heals.
- Not modelled: loot (no potions past the starter pack), gold, wages, morale and desertion, mutators' effects, the level director's threat scale, Horn-Bearer alarms, the Waystation's other services.

## Report

Numbers only; no game number was changed. Parties are those of `test/sim/bosses.test.ts`, starting at level 5 (`START_LEVEL`). Seeds `S1` to `S32`.

### Summary: share of runs that beat the phase 1 boss (level 10), and the mean merc level entering it

| Party | 6 areas | 8 areas | 10 areas |
| --- | --- | --- | --- |
| vanguard, ranger, cleric | 44%, L6.6 | 31%, L7.5 | 22%, L7.8 |
| vanguard, ranger | 0%, L6.5 | 0%, L6.5 | 0%, L8.0 |
| warden, duelist, arcanist | 0%, L6.2 | 0%, L6.0 | 0%, never reached |
| warden, ranger, cleric | 0%, L6.5 | 0%, L6.8 | 0%, L7.0 |
| vanguard, sellsword, cleric | 31%, L6.3 | 13%, L7.3 | 9%, L7.3 |
| vanguard, duelist, cleric | 34%, L6.3 | 9%, L7.3 | 9%, L7.3 |
| vanguard, arcanist, cleric | 22%, L6.6 | 19%, L7.3 | 13%, L7.4 |

- No run beat the phase 2 boss (level 18) in any set, and no run reached phase 3. The only parties to reach the phase 2 boss were vanguard, ranger, cleric at 6 areas (3%, L9.0) and at 8 areas (3%, L10.0).
- Mercs enter the phase 1 boss 2.5 to 4 levels below it. More areas give about 1 level more and cost more runs on the way.
- Most lost runs end in phase 1 Hordes, Hunts and Ambushes. Parties without a Vanguard lose all 3 mercs while the bearer stays near full health (bearer low 66% to 86%); parties with a Vanguard and a Cleric lose the bearer more often (bearer low 18% to 51%).

### 32 seeds, 3 phases of 8 areas

`pnpm sim:run --seeds 32 --phases 3 --areas 8`

#### vanguard, ranger, cleric

32 runs, 0 won. Ends: bearer died 15, party died 17, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 34% | 31% | 7.5 | 10 | 1.44 | 31% | 251 |
| 2 | 31% | 3% | 0% | 10.0 | 18 | 2.40 | 45% | 165 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 50/3/0, horde 8/1/0, maze 0/0/18, boss 10/0/0, vault 27/1/0, silence 3/1/0, collapse 2/0/0, escort 26/0/0, ambush 1/0/0
Lost at phase:area: 2:horde 4, 1:horde 13, 1:ambush 4, 2:vault 1, 2:boss 1, 1:boss 1, 2:collapse 1, 1:hunt 2, 1:vault 1, 2:silence 1, 1:escort 1, 2:hunt 1, 2:escort 1

#### vanguard, ranger

32 runs, 0 won. Ends: bearer died 7, party died 25, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 6% | 0% | 6.5 | 10 | 1.72 | 60% | 169 |
| 2 | 0% | 0% | 0% | - | 18 | - | - | - |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 40/0/0, horde 6/1/0, maze 0/0/13, vault 20/0/0, escort 16/0/0
Lost at phase:area: 1:hunt 11, 1:ambush 5, 1:horde 8, 1:vault 3, 1:escort 3, 1:boss 2

#### warden, duelist, arcanist

32 runs, 0 won. Ends: bearer died 1, party died 31, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 9% | 0% | 6.0 | 10 | 2.94 | 79% | 186 |
| 2 | 0% | 0% | 0% | - | 18 | - | - | - |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 38/1/0, horde 5/2/0, maze 0/0/14, vault 19/1/0, escort 15/0/0, ambush 1/0/0
Lost at phase:area: 1:hunt 11, 1:boss 3, 1:horde 8, 1:ambush 3, 1:vault 4, 1:escort 3

#### warden, ranger, cleric

32 runs, 0 won. Ends: bearer died 3, party died 29, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 16% | 0% | 6.8 | 10 | 2.91 | 66% | 227 |
| 2 | 0% | 0% | 0% | - | 18 | - | - | - |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 44/2/0, horde 8/0/0, maze 0/0/17, vault 22/0/0, escort 19/0/0, ambush 1/0/0
Lost at phase:area: 1:hunt 7, 1:ambush 4, 1:boss 5, 1:horde 10, 1:escort 3, 1:vault 3

#### vanguard, sellsword, cleric

32 runs, 0 won. Ends: bearer died 19, party died 13, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 19% | 13% | 7.3 | 10 | 1.44 | 26% | 214 |
| 2 | 13% | 0% | 0% | - | 18 | 2.50 | 24% | 138 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 46/0/0, horde 8/0/0, maze 0/0/17, vault 23/1/0, escort 22/0/0, ambush 2/0/0, boss 4/0/0, silence 1/0/0
Lost at phase:area: 1:boss 2, 1:hunt 9, 1:ambush 3, 1:horde 11, 2:escort 1, 1:vault 2, 1:escort 1, 2:horde 2, 2:hunt 1

#### vanguard, duelist, cleric

32 runs, 0 won. Ends: bearer died 19, party died 13, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 22% | 9% | 7.3 | 10 | 1.50 | 18% | 225 |
| 2 | 9% | 0% | 0% | - | 18 | 2.67 | 67% | 81 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 48/0/0, horde 8/0/0, maze 0/0/16, vault 23/0/0, boss 3/0/0, escort 20/1/0, ambush 2/0/0, silence 1/0/0
Lost at phase:area: 1:hunt 6, 1:ambush 3, 2:vault 1, 1:horde 12, 2:silence 1, 1:escort 2, 1:boss 4, 1:vault 2, 2:hunt 1

#### vanguard, arcanist, cleric

32 runs, 0 won. Ends: bearer died 18, party died 14, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 25% | 19% | 7.3 | 10 | 1.34 | 23% | 233 |
| 2 | 19% | 0% | 0% | - | 18 | 2.50 | 72% | 99 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 47/0/0, horde 8/0/0, maze 0/0/20, vault 26/1/0, boss 6/0/0, escort 24/0/0, ambush 3/0/0, silence 2/0/0
Lost at phase:area: 1:boss 2, 1:hunt 8, 1:ambush 3, 2:vault 1, 1:horde 12, 1:escort 1, 2:escort 1, 2:horde 2, 2:hunt 1, 2:silence 1

### 32 seeds, 3 phases of 6 areas

`pnpm sim:run --seeds 32 --phases 3 --areas 6`

#### vanguard, ranger, cleric

32 runs, 0 won. Ends: bearer died 14, party died 18, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 53% | 44% | 6.6 | 10 | 1.44 | 51% | 238 |
| 2 | 44% | 3% | 0% | 9.0 | 18 | 1.93 | 42% | 104 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 46/3/0, horde 8/0/0, maze 0/0/19, vault 27/0/0, escort 20/0/0, boss 14/0/0, silence 3/2/0, collapse 1/0/0
Lost at phase:area: 1:horde 11, 1:ambush 1, 2:vault 1, 2:ambush 1, 2:silence 1, 1:escort 1, 2:escort 4, 2:horde 4, 2:collapse 1, 1:boss 3, 2:hunt 1, 1:hunt 2, 2:boss 1

#### vanguard, ranger

32 runs, 0 won. Ends: bearer died 2, party died 30, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 25% | 0% | 6.5 | 10 | 1.94 | 73% | 172 |
| 2 | 0% | 0% | 0% | - | 18 | - | - | - |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 40/0/0, horde 6/1/0, maze 0/0/12, vault 20/0/0, escort 15/0/0
Lost at phase:area: 1:horde 9, 1:ambush 1, 1:boss 8, 1:hunt 8, 1:vault 4, 1:escort 2

#### warden, duelist, arcanist

32 runs, 0 won. Ends: bearer died 0, party died 32, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 19% | 0% | 6.2 | 10 | 3.00 | 86% | 193 |
| 2 | 0% | 0% | 0% | - | 18 | - | - | - |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 38/2/0, horde 5/2/0, maze 0/0/12, vault 18/1/0, escort 14/0/0
Lost at phase:area: 1:horde 9, 1:hunt 8, 1:escort 4, 1:boss 6, 1:vault 5

#### warden, ranger, cleric

32 runs, 0 won. Ends: bearer died 1, party died 31, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 34% | 0% | 6.5 | 10 | 2.97 | 78% | 242 |
| 2 | 0% | 0% | 0% | - | 18 | - | - | - |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 41/2/0, horde 8/0/0, maze 0/0/14, vault 24/0/0, escort 16/0/0
Lost at phase:area: 1:horde 10, 1:ambush 1, 1:boss 11, 1:escort 4, 1:hunt 5, 1:vault 1

#### vanguard, sellsword, cleric

32 runs, 0 won. Ends: bearer died 18, party died 14, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 41% | 31% | 6.3 | 10 | 1.16 | 29% | 221 |
| 2 | 31% | 0% | 0% | - | 18 | 2.20 | 56% | 78 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 46/0/0, horde 8/0/0, maze 0/0/17, vault 24/0/0, escort 19/0/0, boss 10/0/0, silence 3/0/0, collapse 1/0/0
Lost at phase:area: 1:horde 11, 1:ambush 1, 2:vault 2, 2:silence 2, 1:escort 1, 1:hunt 4, 2:escort 2, 2:collapse 1, 1:boss 3, 2:horde 2, 2:hunt 1, 1:vault 2

#### vanguard, duelist, cleric

32 runs, 0 won. Ends: bearer died 18, party died 14, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 47% | 34% | 6.3 | 10 | 1.25 | 30% | 227 |
| 2 | 34% | 0% | 0% | - | 18 | 2.36 | 55% | 86 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 46/0/0, horde 9/0/0, maze 0/0/17, vault 25/1/0, escort 19/0/0, boss 11/0/0, silence 2/0/0, collapse 1/0/0
Lost at phase:area: 1:horde 10, 1:ambush 1, 2:vault 1, 2:silence 3, 1:boss 4, 1:hunt 4, 1:escort 1, 2:collapse 1, 2:hunt 2, 2:escort 2, 2:horde 2, 1:vault 1

#### vanguard, arcanist, cleric

32 runs, 0 won. Ends: bearer died 11, party died 21, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 50% | 22% | 6.6 | 10 | 1.81 | 42% | 238 |
| 2 | 22% | 0% | 0% | - | 18 | 2.57 | 64% | 169 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 45/2/0, horde 9/0/0, maze 0/0/18, vault 26/2/0, escort 19/0/0, boss 7/0/0, silence 1/1/0, collapse 1/0/0
Lost at phase:area: 1:horde 10, 1:ambush 1, 2:vault 1, 2:ambush 1, 2:silence 1, 1:boss 9, 1:escort 2, 2:escort 2, 1:hunt 3, 2:horde 2

### 32 seeds, 3 phases of 10 areas

`pnpm sim:run --seeds 32 --phases 3 --areas 10`

#### vanguard, ranger, cleric

32 runs, 0 won. Ends: bearer died 18, party died 14, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 31% | 22% | 7.8 | 10 | 1.56 | 31% | 297 |
| 2 | 22% | 0% | 0% | - | 18 | 1.71 | 32% | 140 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 90/0/0, maze 0/0/25, vault 26/2/0, boss 7/0/0, horde 13/1/0, escort 24/0/0, ambush 2/0/0, silence 1/0/0, collapse 1/0/0
Lost at phase:area: 2:horde 3, 1:hunt 1, 1:ambush 6, 1:boss 3, 1:horde 11, 2:silence 2, 1:escort 1, 2:escort 1, 1:vault 3, 2:collapse 1

#### vanguard, ranger

32 runs, 0 won. Ends: bearer died 12, party died 20, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 3% | 0% | 8.0 | 10 | 1.47 | 42% | 193 |
| 2 | 0% | 0% | 0% | - | 18 | - | - | - |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 75/0/0, maze 0/0/16, vault 17/0/0, horde 8/0/0, escort 14/0/0
Lost at phase:area: 1:hunt 8, 1:ambush 6, 1:horde 9, 1:vault 4, 1:escort 4, 1:boss 1

#### warden, duelist, arcanist

32 runs, 0 won. Ends: bearer died 0, party died 32, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 0% | 0% | - | 10 | 3.00 | 85% | 199 |
| 2 | 0% | 0% | 0% | - | 18 | - | - | - |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 74/0/0, maze 0/0/15, vault 12/0/0, escort 12/0/0, horde 7/1/0
Lost at phase:area: 1:vault 9, 1:horde 9, 1:escort 4, 1:ambush 4, 1:hunt 6

#### warden, ranger, cleric

32 runs, 0 won. Ends: bearer died 3, party died 29, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 6% | 0% | 7.0 | 10 | 2.94 | 66% | 269 |
| 2 | 0% | 0% | 0% | - | 18 | - | - | - |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 80/1/0, maze 0/0/21, vault 20/1/0, horde 10/1/0, escort 17/0/0, ambush 2/0/0
Lost at phase:area: 1:hunt 6, 1:ambush 8, 1:vault 3, 1:horde 10, 1:escort 3, 1:boss 2

#### vanguard, sellsword, cleric

32 runs, 0 won. Ends: bearer died 23, party died 9, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 9% | 9% | 7.3 | 10 | 1.16 | 24% | 253 |
| 2 | 9% | 0% | 0% | - | 18 | 2.00 | 0% | 105 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 81/0/0, maze 0/0/23, vault 22/0/0, boss 3/0/0, horde 12/0/0, escort 19/0/0, ambush 2/0/0, silence 2/0/0, collapse 1/0/0
Lost at phase:area: 2:horde 2, 1:hunt 7, 1:ambush 7, 1:horde 9, 1:vault 4, 1:escort 2, 2:ambush 1

#### vanguard, duelist, cleric

32 runs, 0 won. Ends: bearer died 24, party died 8, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 13% | 9% | 7.3 | 10 | 1.25 | 18% | 256 |
| 2 | 9% | 0% | 0% | - | 18 | 2.33 | 18% | 246 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 82/0/0, maze 0/0/25, vault 22/2/0, horde 12/0/0, escort 20/0/0, ambush 1/0/0, boss 3/0/0, silence 2/0/0, collapse 1/0/0
Lost at phase:area: 1:boss 1, 1:hunt 5, 1:ambush 8, 1:horde 8, 1:vault 5, 1:escort 2, 2:horde 2, 2:ambush 1

#### vanguard, arcanist, cleric

32 runs, 0 won. Ends: bearer died 16, party died 16, boss outlasted 0.

| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 100% | 16% | 13% | 7.4 | 10 | 1.84 | 29% | 279 |
| 2 | 13% | 0% | 0% | - | 18 | 2.00 | 58% | 193 |
| 3 | 0% | 0% | 0% | - | 26 | - | - | - |

Objectives played/at cap/skipped: hunt 82/0/0, maze 0/0/25, vault 25/2/0, horde 12/1/0, escort 20/0/0, boss 4/0/0, ambush 3/0/0, silence 2/0/0, collapse 1/0/0
Lost at phase:area: 1:hunt 7, 1:ambush 6, 1:horde 8, 2:silence 1, 1:escort 1, 1:boss 1, 1:vault 5, 2:horde 2, 2:ambush 1

## Deviations

- `pickUpgrades` takes a third argument, the upgrade stream (`rng`), so picks are deterministic. Every call into the upgrade rules is still inside it.
- A party may have 1 to 4 jobs: the `bosses.test.ts` parties have 2 and 3.
- The bearer drinks the starter pack's potions. The brief does not mention potions; leaving them out made the bearer die sooner and a player would drink them.
- The map has 8 columns, fixed by `AREAS_PER_LAYER`. Other area counts are mapped onto it (`columnOf`), not generated as a longer or shorter map.

## Stubs left

- `pickUpgrades` gives today's model. The upgrade tiers node (ut-rules) replaces its body only.

## Gotchas

- `tools/` is outside `tsconfig.json`'s `include` and the `lint` script's paths. `tools/run-sim.ts` was linted by path; it type-checks only through Vite at run time.
- The runner must be loaded with the `~icons` alias of `vitest.config.ts`; the project's `vite.config.ts` does not resolve those icons in SSR.
- Same seed and party give the same report across processes (checked by running a traced set twice).

## Proposed learnings

- Load sim code from a Node script through `runnerImport` from `vite` with the `~icons` alias | Node type stripping cannot run `const enum` or extensionless imports | `tools/` | no

## Verification

- `pnpm sim:run --seeds 8 --phases 3`: prints 7 tables in about 40 s (under 5 minutes).
- `pnpm vitest run test/sim/run-sim.test.ts`: 3 passed.
- `pnpm typecheck`: passes. `rtk proxy pnpm lint`: passes. `oxlint` on the 3 new files: clean. `pnpm test`: 100 files, 914 passed, 3 skipped.
- 32 seeds × 7 parties × 3 phases at 6, 8 and 10 areas: about 6 to 8 minutes each, the three run at once.

## Size

- Estimated L, actual M. The game's generation and objective code ran headless as it is; no faster tick was needed (one 3-phase run takes about 0.1 to 0.3 s).
- Risk estimated medium, measured low. New files only, plus one script line; no game code changed.
