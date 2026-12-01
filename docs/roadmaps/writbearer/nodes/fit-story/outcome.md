# Outcome: fit-story

## Verdict

Every rating-1 seed is beatable, when the party holds a guard for the bearer. With the standard party (Vanguard, Ranger, Cleric) the bearer dies in most runs at every rating. With a Warden added (`--parties guard`: Vanguard, Warden, Ranger, Cleric) all 16 seeds win at ratings 0, 1 and 2, and none is unbeatable at rating 1. The Warden's Living Shield is the game's answer to a bearer with 199 health, so this is a party pick and not a number.

Why the bearer died, for the standard party:

- Sim fault, mended: the Horde and Labyrinth stalls, bearer potions, the Creditor's potions (below).
- Not mended by steering: a bearer with 199 health takes 2 to 4 hits from the monsters that go for it (slingers 33, large monsters 70 and more) while the mercs are 1 to 3 tiles off. Tried and rejected: standing farther back, a tight guard, a wider merc leash, shouts (kept, no clear gain), a bearer with 400 and 700 health, half the threat budget, 0.7 and 0.5 times monster attack in phases 2 and 3. None lifted the standard party past a quarter of the seeds at the phase 2 boss without making monsters harmless to the mercs. A Warden did: 17 of 32 seeds won on the first try at rating 1, against 2 of 16.

## Game bugs found and fixed

- A Horde's waves could come from a pocket the party cannot walk to (props and traps laid after the waves sealed it). `dropCutOffSpots` in `src/gen/stage/field.ts` now moves such a wave to the nearest reachable place. Test: `test/gen/wave-reach.test.ts` scans 360 Hordes; before the fix seeds 4, 9, 13 and 24 (at column 9) had cut-off waves. The scan covers Hordes and Rituals (a Ritual's waves come from the same code). The snapshot key `hornOfTheRoad/ritual/7/13` changed because one of that Ritual's waves stood in a cut-off pocket and moved; no other snapshot key changed. This was the S9 Horde. The other capped Hordes came from the sim fault below.

## Sim faults fixed

- Horde: after a stall the bearer went to the middle of the area, and never to a caster that does not come. It now walks to the nearest living monster. Capped Hordes at rating 1: 6 to 0.
- Labyrinth: the bearer walked to the nearest key or lever even when a closed gate cut it off. It now picks the nearest it can reach. Capped Labyrinths (seed S15, phase 3): 2 to 0.
- Area cap 300 s to 900 s. At ratings 3 and up, fights with many falls run past 300 s and were counted as capped. With 900 s no area is capped at any rating.
- Creditor cap 300 s to 600 s. The sim carried 12 healing potions into the tomb, and the Creditor drinks the pack's potions below 40%, which doubled its fight (201 s to 115 s at rating 1). The sim now keeps 4 (`TOMB_KEEP`). A player who knows the rule would do the same.
- The bearer drinks below 60% of its health (was 40%). The Creditor keeps its own 40%.
- The bearer shouts Focus at the nearest monster going for it, and Rally when the mercs are 6 tiles off.
- The report lists the unbeatable seeds with their failed area. `--parties guard` plays the Warden party.

## Numbers changed

| Number | Old | New |
| --- | --- | --- |
| Penitent slinger attack (`src/content/monsters/church.ts`, phase 1 small band 12 to 44) | 31 to 35 | 22 to 26 |

This is the only game number changed. Slingers hit the bearer 103 times in 16 runs, for 3420 damage, more than any other monster, and killed it in the first area (level 1) of seeds S6 and S12. Doc 18's first-guess line for stat bands says so. Every other first guess held: the other bands, the boss rows, the Creditor and the soul curve, the threat budget, the weights, levels per area, and the ratings table.

## Ratings 0 to 8: Warden party, 16 seeds (S1 to S16), focus picks, replay rule

Reports: `reports/guard-r0.txt` to `guard-r8.txt`. Level at bosses is the mean party level at the phase 1 boss, the phase 2 boss and the tomb. Sim minutes count fight, Labyrinth, Event and boss ticks.

| Rating | Won | First try | By replay | Unbeatable seeds (failed area) | Bearer deaths | Capped | Level at bosses | Sim min |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 16 | 11 | 5 | none | 0 | 0 | 9, 19, 29 | 27.8 |
| 1 | 16 | 9 | 7 | none | 0 | 0 | 9, 19, 29 | 28.6 |
| 2 | 16 | 5 | 11 | none | 0 | 0 | 9, 18.9, 28.9 | 28.1 |
| 3 | 11 | 4 | 7 | S3 2:2 silence, S7 2:4 hunt, S11 2:3 silence, S12 2:2 hunt, S14 1:4 horde | 5 | 0 | 9, 18.8, 28.8 | 24.8 |
| 4 | 10 | 5 | 5 | S1 2:2 hunt, S2 2:2 vault, S3 2:1 collapse, S9 1:4 escort, S11 2:3 silence, S15 2:2 vault | 6 | 0 | 8.6, 18.4, 28.4 | 22.0 |
| 5 | 11 | 5 | 6 | S3 2:1 collapse, S7 2:4 hunt, S9 1:4 escort, S11 2:3 silence, S15 2:2 vault | 4 | 0 | 8.7, 18.5, 28.5 | 23.2 |
| 6 | 6 | 1 | 5 | S1 1:5 boss, S3 2:1 collapse, S6 1:1 hunt, S7 2:4 labyrinth, S11 2:3 silence, S12 1:2 escort, S13 3:1 hunt, S14 1:4 horde, S15 1:3 horde, S16 2:1 hunt | 9 | 0 | 8.8, 18.3, 28.2 | 17.8 |
| 7 | 0 | 0 | 0 | all 16 (see `guard-r7.txt`), mostly phase 1 and 2 | 14 | 0 | 8.7 | 8.3 |
| 8 | 1 | 0 | 1 | 15 (see `guard-r8.txt`), mostly phase 1 | 11 | 0 | 9, 19, 29 (the one win) | 8.4 |

Standard party (Vanguard, Ranger, Cleric), 16 seeds: rating 1 wins 9 (1 first try, 8 by replay) and loses S1 1:5 boss, S3 2:1 collapse, S5 2:5 boss, S7 1:4 hunt, S11 2:3 silence, S12 1:1 hunt, S13 2:4 hunt, with 7 bearer deaths. Rating 8 wins 0 (`reports/std-r1.txt`, `std-r8.txt`).

Rating 8 beats 1 of 16 with the Warden party: very hard, and possible. Rating 7 beats none in 16, since a trap takes the bearer's full health and the sim bearer does not step off trap warnings (open fault below). The ladder falls from 16 at rating 2 to 11 at rating 3, then 10, 11, 6 at ratings 4 to 6. Sixteen seeds move a count by two or three, so I changed no rating number. I tried lives of 4, 3, 3, 3, 2, 2, 1, 1, 0 on an earlier build of the sim; it moved rating 3 from 10 to 11 and nothing else, so it was dropped.

## Creditor at level 29, rating 1

With the Warden party all 16 seeds reached the tomb at level 29 with 25.6 lives left, and all 16 won. The fight took 115 s, with 4.7 falls a run. Before the sim kept 4 potions and not 12, seed S14 timed out at 600 s with the Creditor drinking 14 potions. With the standard party 9 of 9 that reached it won.

## Run length

Sim time is 28.6 minutes a run at rating 1: phase 1 573 s, phase 2 547 s, phase 3 596 s (the Creditor 115 s of it). Walking, Waystations and menus are not counted, so the 45 to 60 minute target cannot be read from the sim. About 16 to 31 more minutes would be walking and menus, one to two minutes a column. I propose no change. If a measured run is short, levels per area is the first knob.

## Open faults and proposals

- The sim bearer does not step off trap warnings (Labyrinth traps, plates, the collapse floor). Rating 7 cannot be fitted before that is built. Collapse areas killed the bearer in 3 of the 16 standard-party seeds at rating 1 too.
- Mercs chase a kiting slinger away from the bearer (nearest merc 6 to 10 tiles off in seeds S12 and S26). A tether is a merc AI rule, not a number.
- The Creditor drinks the pack's potions. A party that carries 12 doubles the fight. A cap on its potions is a number for creditor-retune.
- Level 1 Hunts with slingers (S6, S12) still lose seeds at ratings 4 to 6.

## Checks

`pnpm typecheck` and `rtk proxy pnpm lint` pass. Full `pnpm vitest run --testTimeout 180000`: 134 files, 1434 passed, 1 skipped. A changeset covers the Horde fix and the slinger change.
