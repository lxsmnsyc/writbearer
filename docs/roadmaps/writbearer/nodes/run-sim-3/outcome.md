# Outcome: run-sim-3

## Built

- `test/support/run-sim.ts` plays the three-phase game: 5 columns a phase (4 in phase 3), the map rolls with the rating, Labyrinth and Event roads, lives, and the tomb at index 14. The old area count, `columnOf` and the `final` lever are gone: the run always ends at the Creditor when `phases` is 3.
- Calls the game's own code where it can: `generateLayerMap` and `MAP_ROLLS`, `generateStage`, `ObjectiveRun`, `Hazards` (traps), `workWalkUps` (key, levers, plates), `startLives`, `topUp`, `clearTier`, `bossGives`, `pickEvent` and the Event's `begin`, `reveal`, `rulesFor(rating).campHeal`, `LIVES_CHEST`.
- Lives: each merc starts with the rating's lives. A fall spends one and the merc stands up in 10 s. A merc with none stays down until the area clears. The clear tops up every merc, fallen ones too, then stands them all up at full health (`standUpAll`). A fall in the tomb stands up or stays down by the same rule and counts as a soul. The run is lost when the bearer falls, or every merc is down with no life waiting.
- Roads (fixed policy): a Labyrinth when the party is under 50% health, at any rating (7 and 8 included), else a Lives road, else the draw. One draw is always taken, so a choice never moves later draws. Lives chests go to the merc with the fewest lives. The report gives the Labyrinth share of areas played.
- Labyrinth: played in full. The bearer walks to the key and levers, then the hall; traps and gates run as in the game; bonus gold (`LabyrinthGold`) is paid on the road gold. The bearer drinks sooner there (trap share + 20%).
- Events: a story Event is entered as a stage, rolled from its own stream, and the party takes the first choice it can afford and fights what comes out. A Camp heals the rating's share of missing health and mana. A Town buys healing draughts (the game's Town heals nothing).
- Replay of a lost seed: the run is deterministic, so a replay plays the seed again to the failed area with the base choices, then switches to a variation from that area's road choice on. Eight variations in order: target the lowest health; casters then lowest health; tight guard; near spacing; other upgrade picks; always take the Labyrinth; never take the Labyrinth; and lowest health with tight guard and other picks. The seed counts as unbeatable only if all lose. `RunResult.replay` names the choice that won, or says none did. A win by a variation can be combat luck. A seed lost under all 8 is the strong signal. Both are said in the report.
- `pnpm sim:run`: `--rating N` (0 to 8), `--no-replay`, `--phases 1 to 3`; `--areas` and `--final` are removed; the default party is the standard one (vanguard, ranger, cleric), `--parties all` runs the other 10.
- `test/sim/run-sim.test.ts`: 16 tests, including the S12 test turned back on, level 29 at the tomb (seed S16), the stand-up rule, the Labyrinth road, a replay won by a choice (S2, rating 1), a replay lost on every choice (S3, rating 8) and same seed same report.

## Review round

- Stall: the first fix pushed the bearer on after 90 s, but the flee ran first and the hold-behind rule kept the bearer back. Now, after 90 s in an area, or 20 s with no health change on either side while an enemy is awake, the player widens the mercs' leash to 16 tiles, and the bearer stops holding behind the mercs and walks to the goal (or the nearest awake enemy if there is none). The flee still applies, since dropping it killed the bearer far more often.
- Capped areas are reported as sim faults, listed by seed and area in each report, and not counted as cleared (no level, no offer). They still end the area after 300 s so the run goes on. S1 to S16, rating 1: 6 capped areas after replay, all Hordes (S1 3:4, S4 2:3, S7 2:2, S9 1:3, S14 1:4, S15 1:3). In S9 two Cantors stand awake 37 tiles off in a corner and the bearer, ordered to walk to them, does not move: they look unreachable. Target of none is not met; the cause is the Horde's far casters, not the steering. Rating 8: 2.
- Potions: the pack keeps 12 potion units beyond the mercs' belts (the strongest healing first); the rest are dropped at each area entry and before the tomb. 12 is a guess at what a player carries. The Creditor drinks pack potions below 40% (`tomb.ts`): this is game design, noted for the fit node.
- Reaction: the bearer's orders reach it 0.4 s late (flee, dodge and guard alike). With no delay, the first-try bearer deaths on S1 to S16 were 12; with it, 14.
- Road policy: Labyrinth under 50% health at any rating. Labyrinth share at rating 1 is 18% of areas played (30 of 168); at rating 8, 0%.
- Report: says that sim time counts only fight, Labyrinth, Event and boss ticks.

## Sim faults fixed first

- Boss fights: the bearer stood 5 tiles from the boss in the middle of its adds and died within 16 s. It now steps back behind the mercs while adds are within 9 tiles.
- Bearer steering: stands 7 tiles behind the mercs (was 4), strays up to 9 (was 6), and flees from a monster on it from 10 tiles (was 6), 6 tiles a step (was 4).
- Not fixed: bearer deaths from monsters that charge it or shoot it (kiln brute, rift vulture, hollow archer, penitent slinger) with mercs 0.5 to 3 tiles away; the bearer's 199 health dies in 2 hits. With the fair Labyrinth mix these are 8 of 16 seeds lost after replay.

## Report

Standard party, 16 seeds, 3 phases. Full tables are in `run-rating-1.txt` and `run-rating-8.txt` here.

| | Rating 1 | Rating 8 |
| --- | --- | --- |
| Won | 8 of 16 (2 first try, 6 by replay) | 0 of 16 |
| Unbeatable (all 8 variations lost) | 8 | 16 |
| Phase 1 reach / beat boss | 100% / 94% | 0% / 0% |
| Phase 2 reach / beat boss | 50% / 50% | - |
| Phase 3 reach tomb / beat Creditor | 50% / 50% | - |
| Merc level at boss (1, 2, tomb) | 8.8, 18.6, 28.5 | - |
| Lives left at boss (1, 2, tomb) | 12.7, 18.4, 23.6 | - |
| Falls a phase (1, 2, 3) | 1.69, 1.13, 0.75 | 3.06 |
| Bearer lowest health (1, 2, 3) | 43%, 13%, 32% | 19% |
| Sim time a run (min) | 18.8 (25.4 for runs that reach the tomb) | 5.2 |
| Gold at the phase 2 / 3 Waystation vs wages | 1185 vs 444, 2523 vs 739 | - |
| Capped areas | 6 | 2 |

Winning choices at rating 1: always take the Labyrinth 3, near spacing 2, lowest health with tight guard and other picks 1.

## Flags for the fit nodes (numbers, not tuned here)

- Time: the sim counts fights, Labyrinths, Events and bosses only, 19 minutes a run at rating 1 (25 for runs that reach the tomb). Walking between areas, Waystations and menus are not counted, so the 45 to 60 minute target cannot be read from it yet.
- Gold: phase 1 ends with about 1185 gold against 444 of wages at the first Waystation (3 mercs at level 9, 130 each plus level gains). Start gold 180 pays for 3 wages at level 2 only. The sim buys draughts at every Town and pays no wages, so phase 1 gold is not short in the sim.
- Phase 2 is where the bearer dies at rating 1: 94% of runs reach the phase 2 boss column but only 50% survive it. Bearer low is 13%.
- Rating 8: no seed gets past phase 1, with no lives and 100% traps; the Labyrinth is allowed but the party is rarely under half health when it chooses a road.
- Level 29 at the tomb needs every area cleared. 28.5 is the mean at rating 1; a capped Horde or a failed Escort costs 2 levels.
- First area at level 1: a Hunt with casters (cantor, penitent slinger) that kite is slow for 3 level 1 mercs.

## Deviations

- Town: the game's Town has no healing, so "heal at Town Events" is the Market's draughts, as before.
- Wages are reported and not paid; the Waystation's other services are not played.
- A capped area ends after 300 s and the run goes on, with no level and no offer (the game would hold the party in it). It is listed as a sim fault.
- The default `--parties` is the standard party only, because a lost seed's replay costs up to 8 more runs. `--parties all` gives the old 11.

## Checks

- `pnpm typecheck`, `rtk proxy pnpm lint`: pass. `pnpm vitest run test/sim/run-sim.test.ts`: 16 passed. Full `pnpm vitest run --testTimeout 180000`: 133 files, 1433 passed, 1 skipped.
- `pnpm sim:run --seeds 16 --phases 3 --rating 1`: 342 s. `--rating 8`: 142 s.
- No game file changed, so no changeset.
