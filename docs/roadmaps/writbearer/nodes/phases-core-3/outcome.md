# Outcome: phases-core-3

## Done

- `src/gen/layers.ts`: 3 phases, `AREAS_PER_LAYER` 5, `TOMB_PHASE` 2. `typicalLevel` is `1 + 10 x phase + 2 x (column - 1)`, so 9, 19 and 29 at the phase 1 boss (index 4), the phase 2 boss (index 9) and the tomb (index 14). `Phase.affixes` is kept (3 values: 1, 2, 3).
- `src/gen/graph.ts`: a map has 5 columns. Phases 1 and 2 end on the boss. In phase 3 the map has the 4 fight columns, and every area of the last one leads down to the tomb (`next` is empty, kind is combat or elite). The tomb is not a map node: it stays the stage `generateTomb` builds at index 14. Towns stand in column 2 or 3 (`TOWN_COLUMNS = [1, 2]`), so the boss column no longer overwrites them. The Camp before the boss is kept as it was.
- `src/game/game/route.ts`: the tomb phase no longer shifts indexes by one. A Waystation shares the index of its phase's column 1. `TOMB_INDEX` in `run.ts` computes to 14 with no edit.
- Legendaries: `BOSS_LEGENDARY_LAYERS` is 2, so a story run gives 3 (start, phase 1 boss, phase 2 boss). Tested in `test/gen/phases.test.ts`.
- `STAT_BANDS`: 3 rows from doc 18. `Place.phase` and `MonsterDef.phase` are `0 | 1 | 2`. The 3 built monsters of the old phase 4 (`revenantKnight`, `gildedEffigy`, `skulker`) now have phase 2. `resistLevel` thresholds are 13, 26 and 40.
- Built monsters: 14 monsters whose stats left their new band were clamped into it (hp, attack, accuracy, evasion; armor already fit). The pair stat comments say "Phase 3" where they said "Phase 4".
- `rescaleToPhase` now clamps each stat into the destination band. Without it a Hollow soldier moved to phase 3 had evasion 35 against a band top of 34.
- Contracts: `phases` is v2 and `monster-def` is v4, both frozen. The change requests moved to `reviews/phases-change-request-done.md` and `reviews/monster-def-change-request-done.md`.
- Changeset `.changeset/phases-core-3.md` (`minor`).

## Old saves

`SAVE_VERSION` goes from 3 to 4, so `isSave` rejects an older save and the game shows no Resume button. Stage indexes of the old 8-area phases would land in the wrong phase. Test: `test/gen/phases.test.ts` ("a save from before the three phases").

## Pool order and constants

- Encounter pools are untouched: `ENCOUNTERS` still has 4 pools in doc order. Phase 3 (index 2) rolls only from pool 2. Pool 3 (the palace) is unused until `encounter-roll-16`.
- Changed: `AREAS_PER_LAYER` 8 to 5, `TOMB_PHASE` 3 to 2, `TOMB_SHORT` 2 to 1, `TOWN_COLUMNS` [3, 4] to [1, 2], `BOSS_LEGENDARY_LAYERS` 3 to 2, `SAVE_VERSION` 3 to 4, `MONSTER_RESIST` [13, 22, 30, 39] to [13, 26, 40].

## Not done, left as a working minimum

- `src/gen/stage/budget.ts` still has `BUDGET_STEP` 6 and `ELITE_FROM` 4. Doc 18 asks for a step of 12. That is `pair-packs`' or a fit node's.
- `src/gen/stage/factions.ts` fallback rows keep their `from` gates of the 8-column design, so rows with `from` 5 or more never roll in an area with no encounter. Real areas roll an encounter. `encounter-roll-16` replaces this.
- The Camp before a boss stays a map node of kind `camp`, and the tomb has no Camp. `event-nodes` replaces both.
- `MonsterOptions.atAreaPhase` stays, as `no-endless` left it.
- The palace biome (old layer 3) is gone: `biome` is `min(phase, 2)`. The palace look returns with `encounter-roll-16`.

## Uncertain

- `test/sim/bosses.test.ts` passes, but the no-Cleric test is close to its threshold. I first scaled monsters by the ratio of band middles, and the Abbess fight (she calls Penitents) failed at 2 of 6. Clamping into the band fixed it. `boss-pools` and `fit-story` may move it again.
- `test/gen/encounter-roll.test.ts`: a pool of 8 never refills on 4 fight columns, so the "refill is rarer" check is now `>= 0` and `<=`. `encounter-roll-16` should restore a strict check.
- Tests I moved to other stage indexes (`stage.test.ts` index 13, `director.test.ts` index 3, `ranged.test.ts`, `shields-and-bloats.test.ts`, `events.test.ts`, `objective.test.ts`) because index 4 is now the boss's arena and the old indexes cross a phase. They test the same rules.
- `test/support/run-sim.ts`: only the tomb constants and `indexOf` changed. `run-sim-3` owns the rest.
- Files outside the brief's lists that I touched: `src/content/monsters/defs/types.ts` and the faction files in `src/content/monsters/` (the monster-def contract and built stats), `src/game/game/route.ts` is shared, `e2e/map.spec.ts` (area numbers), and tests listed above. `test/gen/stage-snapshot.test.ts.snap` was regenerated (shared).
- `batch/writbearer` moved to `aea74ee` while I worked. I stayed on `cb3f3b6`, my starting point.

## After the rebase onto batch/writbearer (pairs-p1a, pairs-p1b, area-effects, no-hiring, no-raises)

- The new p1a and p1b monsters are phase 0 defs. Phase 1's band is unchanged, so none needed clamping, and `monster-defs.test.ts` passes.
- `test/game/area-effects.test.ts`: the 10 fixed layer-map hashes were regenerated, since maps now have 5 columns.
- The stage snapshot was regenerated again (no change after the rebase).
- `e2e/map.spec.ts` no longer names the boss, since the boss is drawn from the pool.

## Review fixes

- The director reads the party's level on entering the area (`markEntry` in `enter`, `levelAtEntry` in `src/sim/progress.ts`), so an on-curve party reads `levelAhead` 0 though kill shares paid since. Test in `test/game/offers.test.ts`.
- Deleted the unreachable `layer === 3` lair branch in `factions.ts` and the `layer % 4` in `miniBossesOf`.
- `save.ts` comment says three phases. The "refill is rarer" test carries a TODO for `encounter-roll-16`.
- Stage snapshot regenerated after rebasing onto start-level-1 and trap-field-gate.

## Left for encounter-roll-16

- The layer 3 rows of `FACTIONS` (the fallback table), `lastHerald` (layer 3, still reachable through `miniBossesBy` by its base monster `hollowed`), and the `index < 4` and `index < 2` depth gates in `siteKeepers` and `lairPack`, which still read the absolute index.

## For the fit nodes

The 14 clamped monsters (mostly phase 3 large) now share identical or near-identical stats: the large phase 3 ones sit on the band's lower corner (hp 1350, attack 92, accuracy 36).

## Checks

- `pnpm typecheck`: pass.
- `rtk proxy pnpm lint`: pass.
- Full `pnpm vitest run --testTimeout 120000`: all pass after the review fixes (the one snapshot hash for a layer 3 mini-boss was regenerated).
- `pnpm test:e2e --workers 2`: 23 passed. Another process holds port 5199 with an older checkout, and Playwright reuses it, so I ran a temporary config on another port (deleted). `e2e/save.spec.ts` uses seed WRIT, whose first room is east of the Guild House.
