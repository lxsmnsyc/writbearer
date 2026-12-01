# Outcome: fit-parties

## Verdict

A party without a Warden can win every rating-1 seed. Vanguard, Ranger, Cleric and Arcanist wins all 16 seeds at rating 1 (6 on the first try, 10 by replay), with no bearer death and no capped area. A run with no Warden among its six recruits offers exactly the other six jobs, so this party is always on offer in such a run.

No game number changed. The fix is in the sim's steering of the bearer (`test/support/dodge.ts`, `test/support/run-sim.ts`): before it, the same party won 15 of 16 and lost S12 at phase 2 area 3 (Silence). No job's skill design changed, and I recommend no rule change for this goal.

The other 14 parties without a Warden win 6 to 14 seeds of 16. Parties with two or more melee strikers and no second ranged merc lose most. The cause is below, under open faults.

## Why the bearer died

I tallied every hit on the bearer in the first tries of one party: Vanguard, Ranger, Sellsword, Cleric, 16 seeds, rating 1 (`--hits`, `reports/hits-before.txt`). The top sources were:

- Rift Vulture: 22 hits, 2304 damage
- Penitent slingers: 104 hits, 2199 damage
- the ground (falls and traps): 63 hits, 2088 damage
- Kiln Brutes: 54 hits, 2017 damage

The Vulture's dive and the Kiln Brute's slag pot are area hits with a warning. So are the lines of the phase 2 boss (`gatekeeper`). The bearer should step out of most of them.

I put temporary probes on each warning that started under the bearer, over 6 and 8 seeds of phases 1 and 2. The sim bearer was struck by 4 of 4 Rift Vulture dives and 16 of 28 `gatekeeper` lines. A trace of each dive showed the cause. The bearer picked an escape spot 3 tiles away, by how near it was to where the bearer wanted to stand. That spot often lay across the warning. So the bearer walked back through the middle, or along a line instead of across it. This is a sim fault, not a game fault.

## Sim faults fixed

- Warnings: the bearer now takes the shortest open way out of a warning. It walks 16 directions in 0.2 tile steps, and runs 0.8 tiles past the edge. Where it wants to stand only breaks near ties. A wall closes a direction. After the fix the probes counted 0 of 11 and 0 of 28 `gatekeeper` lines and 0 of 2 Vulture dives on the bearer.
- Burning ground: the bearer now steps out of a monster's zone that hurts each second, such as the Kiln Brute's slag fire. Zones of the party's own side are not avoided.
- Collapse: the bearer keeps 3 tiles ahead of the falling edge wherever it goes. Before, it could stand behind the mercs on the side the floor falls from, and fall again and again (20% of its health each time).
- The boss tests (`test/sim/bosses.test.ts`) keep the old way out, through `dodge`'s `shortest` option. With the shortest way, two mercs (Vanguard, Ranger) beat the phase 2 boss in 6 of 6 seeds, over the test's limit of 3. And the Warden, Duelist, Arcanist party lost the Abbess in 6 of 6, under the test's floor of 5. In seed 1 the bearer stood still after her Consecrate circles, and Penitents killed it in 4 seconds once the Warden was out of reach. Those thresholds were set with the old dodge. Whether they should hold with the shortest way is a question for the boss fits.
- Two run sim tests moved seeds: the full run at the standard party from S16 to S2, and the won-by-replay test from S2 to S5. With the new dodge S16 reaches the Creditor at level 28, not 29, and S2 wins on the first try.
- Counter tests in `test/sim/run-sim.test.ts`: a circle with the goal across it, a line along the goal, and a monster's and a merc's burning ground. All three fail on the old `dodge.ts`.

Tried and dropped, each on 16 seeds of phases 1 and 2, first tries only:

- no Rally against shooters
- no flight from shooters
- the bearer close behind the mercs when only shooters are up
- a chase of 11 tiles for strikers

Together they lifted Vanguard, Duelist, Cleric, Arcanist from 6 to 7 wins, and dropped Vanguard, Ranger, Cleric, Arcanist from 9 to 4. None was kept.

## Rating 1: every party without a Warden, and the Warden party

16 seeds (S1 to S16), focus picks, replay rule. Reports: `reports/after/` (this node's sim) and `reports/before/` (the sim at 9547849, before this node's fixes). Capped areas are those the party could not finish within the area cap.

| Party | Won | First try | By replay | Bearer deaths | Capped | Won before |
| --- | --- | --- | --- | --- | --- | --- |
| Vanguard, Ranger, Cleric, Arcanist | 16 | 6 | 10 | 0 | 0 | 15 |
| Vanguard, Warden, Ranger, Cleric | 16 | 10 | 6 | 0 | 0 | 16 |
| Vanguard, Duelist, Cleric, Arcanist | 14 | 4 | 10 | 2 | 0 | 11 |
| Vanguard, Sellsword, Cleric, Arcanist | 14 | 5 | 9 | 2 | 1 | 13 |
| Ranger, Sellsword, Cleric, Arcanist | 13 | 2 | 11 | 3 | 0 | 13 |
| Vanguard, Duelist, Ranger, Cleric | 13 | 2 | 11 | 3 | 0 | 12 |
| Duelist, Ranger, Cleric, Arcanist | 12 | 4 | 8 | 4 | 0 | 13 |
| Duelist, Ranger, Sellsword, Cleric | 12 | 2 | 10 | 4 | 0 | 10 |
| Vanguard, Ranger, Sellsword, Cleric | 12 | 3 | 9 | 4 | 0 | 12 |
| Duelist, Sellsword, Cleric, Arcanist | 11 | 1 | 10 | 5 | 1 | 9 |
| Vanguard, Duelist, Ranger, Arcanist | 10 | 4 | 6 | 6 | 0 | 7 |
| Vanguard, Duelist, Ranger, Sellsword | 10 | 1 | 9 | 6 | 0 | 4 |
| Vanguard, Duelist, Sellsword, Cleric | 9 | 1 | 8 | 7 | 0 | 10 |
| Vanguard, Ranger, Sellsword, Arcanist | 9 | 1 | 8 | 7 | 0 | 6 |
| Duelist, Ranger, Sellsword, Arcanist | 8 | 1 | 7 | 8 | 0 | 4 |
| Vanguard, Duelist, Sellsword, Arcanist | 6 | 1 | 5 | 10 | 0 | 2 |

Over the 15 parties without a Warden, wins went from 141 to 169 of 240. Each party's unbeatable seeds, with the failed area, are in the last lines of its report. The most common are S1 and S8 at the phase 1 boss (11 parties lose one or both) and level 1 Hunts with slingers.

The Warden party won 16 of 16 at rating 1 both before and after. The 2 capped areas are in Vanguard, Sellsword, Cleric, Arcanist and in Duelist, Sellsword, Cleric, Arcanist, one each.

## Ratings 0 to 2

| Party | Rating | Won | First try | By replay | Bearer deaths | Unbeatable seeds |
| --- | --- | --- | --- | --- | --- | --- |
| Vanguard, Warden, Ranger, Cleric | 0 | 16 | 16 | 0 | 0 | none |
| Vanguard, Warden, Ranger, Cleric | 1 | 16 | 10 | 6 | 0 | none |
| Vanguard, Warden, Ranger, Cleric | 2 | 16 | 7 | 9 | 0 | none |
| Vanguard, Ranger, Cleric, Arcanist | 0 | 16 | 13 | 3 | 0 | none |
| Vanguard, Ranger, Cleric, Arcanist | 1 | 16 | 6 | 10 | 0 | none |
| Vanguard, Ranger, Cleric, Arcanist | 2 | 15 | 3 | 12 | 1 | S13 2:4 hunt (a Kiln Brute) |

Reports: `reports/guard-r0.txt`, `after/vanguard,warden,ranger,cleric.txt`, `guard-r2.txt`, `vrca-r0.txt`, `after/vanguard,ranger,cleric,arcanist.txt`, `vrca-r2.txt`. At ratings 0, 1 and 2, fit-story's Warden party won 11, 9 and 5 seeds on the first try. With this node's sim it wins 16, 10 and 7.

No game number changed, so I did not rerun ratings 3 to 8. Doc 18's first guesses hold. I updated its fit-result line, which said a party with no Warden loses the bearer in most runs.

## Open faults and proposals

- Shooters and melee parties. Penitent slingers have reach 6 and speed 2.6, and step back 2.5 tiles when a merc comes within 3. They keep out of reach of melee mercs held to 7 tiles of the bearer. The traces show the mercs walk to a slinger, it steps back past their leash, and they return to the bearer. A party with one ranged merc or fewer loses level 1 Hunts and the phase 1 boss's slingers. Penitent slingers dealt 117 hits of 2492 damage on the bearer in `reports/hits-after.txt`, the most of any source. This is not needed for this node's goal, since a party with two ranged mercs wins. If every party is to win, the maintainer must pick a rule. One is a merc chase rule against shooters. Another is a Vanguard skill that blocks shots at the bearer. Both change how a job or the merc AI works, so I did not build either.
- Kiln Brute slag pot (`POT_WARN` 1.2 s, `FIRE_R` 2 tiles, `src/content/monsters/p2b/kiln-brute.ts`). The pot is aimed at the bearer. The bearer walks 2.4 tiles a second, so from the middle of the circle it needs 0.83 s to get out. The sim adds 0.4 s of reaction, 1.23 s in all. It still took 31 pot hits (2174 damage) in `reports/hits-after.txt`, and it killed S13 at rating 2. A windup of 1.5 s would leave a margin. I did not change it, since the goal was met without it.
- The Collapse still killed the bearer in 2 of 16 first tries of Vanguard, Ranger, Sellsword, Cleric (`hits-after.txt`), down from 3 before.

## Sim tools added

- `--parties nowarden` plays the 15 four-merc parties of the six jobs other than the Warden, then the Warden party.
- `--hits` prints the hits on the bearer in the first tries, by attacker. Area hits and hits over time are listed apart. It counts the hits that came with no merc within 2 tiles.

## Checks

`pnpm typecheck` and `rtk proxy pnpm lint` pass. Full `pnpm vitest run --testTimeout 180000`: 134 files, 1438 passed, 1 skipped. No changeset: the node changes only the sim and its tests, not the game.
