# Outcome: pair-packs

## Built

- `factions.ts`: `pairFor(encounterId)`, `swarmFaction`, `largeFaction`, `isCrowded`, `Pair`. `factionPool` returns the pair's pools for an area with an encounter. `approachPack(rng, layer, bossId?, crowded?)` gives swarms of the small monster of `BOSS_LOOK[bossId]`.
- `threat.ts`: `threatOf(kind, large?)` (8 for the area's large monster), `LARGE_THREAT`.
- `budget.ts`: `areaBudget` reads the column of the index it gets (24 + 6 per column, x 1.4 Elite, restarts each phase). `leadsElite(index, elite)` replaces the `index >= ELITE_FROM` check (column 4 of a phase).
- `packs.ts`: `Pack.large` (index of the large monster), `largeCount(column, elite)` (2, 3, 4, +1 Elite), `placePacks` forms site and watch swarms, the lair as the first large pack, the rest of the large packs wherever they fit, then swarms from the budget. Crowded makes swarms 25% larger.
- Edits outside owned paths: `field.ts` (stage gets `encounter` and `effects` at creation), `bosses.ts` (a dealt elite pack in an encounter area is a large pack), `arena.ts` (passes `bossId`, append only).
- `test/gen/pair-packs.test.ts`: 10 tests over every encounter, every column, 5 seeds.

## Deviations

- `areaBudget` takes the area index, not the column, so existing callers stay.
- Large packs always place (200 tries, then the nearest free spot), even above the budget. The budget only limits swarms.
- Snapshot `test/gen/__snapshots__/stage-snapshot.test.ts.snap` was re-recorded with `-u`. Areas with no encounter moved too, since budget and lair elite now follow the column.
- `test/sim/run-sim.test.ts`: threatScale case now uses index 6.
- `test/game/director.test.ts` uses index 14 (column 7) on purpose. Large packs are placed whatever the budget, so the threat scale moves only swarms.
- `field.ts` keeps the director's spots reachable: `layTrapField` checks them, and `dropCutOffSpots` removes any spot the final nav cannot reach. Horde seed 2 index 10 had a pit cut off two spawn spots, and ritual seed 2 index 10 had an altar seal one. The changed draws exposed both.

## Stubs left

- Waves, mobs and mini-bosses still draw from `factionPool`, now the pair's pools (swarm weighted 2 to 1). large-monsters owns their rules. For large-monsters:
  - `waves.ts:87` takes `kinds[0]` as the elite, which is usually a small monster, so a small monster can lead an elite wave. The led-wave test now uses `leadsElite`.
  - `waves.ts:70-74` costs wave monsters with `THREAT`, not `threatOf`.
  - Hunt and Escort mobs can still field a large pack through the `factionPool` weight.
- Packs in the Labyrinth: unchanged (no packs, as before).

## Gotchas

- Props laid after the spots (altar, candles, banner, pits) could seal a spot; `dropCutOffSpots` in `field.ts` removes those.
- Elite counts by phase are unchanged (1, 2, 2, 3 affixes).
- `ELITE_FROM` in `waves.ts` still compares the area index; `leadsElite` is the column rule.

## Proposed learnings

- Keep legacy and encounter pack paths on one draw order | a new draw shifts every later layout draw | src/gen/stage | no

## Verification

See the commit report: typecheck, lint, vitest, e2e results are in the hand-back message.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium (snapshot and spawn-pocket shifts).
