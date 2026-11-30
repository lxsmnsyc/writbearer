# Outcome: difficulty-design

## Built

- `docs/design/18-difficulty.md`: monster pairs for all 20 themes, 16 area effects (12 on every enemy, 4 on large monsters), the rating table 0 to 8 with opening rules, experience per fight area, and monster strength by a level table.
- `docs/design/17-phases.md`: a "Pairs" line under each phase's theme table, and a note under "New in this doc" that doc 18 adds 7 monsters.
- `docs/design/13-bestiary.md`: a "Monsters for the pairs" section with the large size rules, the 7 new monsters and their art.
- `docs/design/15-director.md`: a "Difficulty rating" section with the rating 8 floor.
- `docs/design/01-overview.md`: a "Difficulty rating" section under "Between runs".

## Decisions taken in doc 18

- **Pairs:** 20 distinct large monsters. New: Gibbet Keeper, Rotwood, Blight Mound, Siege Captain, Hollow Halberdier, Censer-Bearer, Hollowed Noble.
- **Large monsters:** 150% more health, 25% more attack, 10 more armor, 8 threat, always a captain that calls 2 small monsters every 12 seconds.
- **Experience:** weights small 1, large 5, elite +5, mini-boss 15, boss 30. Each living merc gets the full share, and the rest of the level on clear.
- **Levels, typical path:** 10, 16 and 22 at the bosses, 28 at the tomb. Most: 12, 20, 28 and 34.
- **Monster levels:** `2 + 6 × (p − 1) + min(c − 1, 5)` in phases 1 to 3, `20 + (c − 2)` in phase 4. Bosses 8, 14, 20. Tomb 25. The Creditor 30.

## Deviations

- None from the brief. Rewards by rating: none, stated in the doc.

## Stubs left

- None. The doc's "Open choices" lists 13 choices for the maintainer.

## Gotchas

- `src/game/game/tomb.ts` sets the Creditor at `monsterLevel + 2`. Doc 18 sets it from the table (30).
- `START_LEVEL + floor(stageIndex / 2)` for hires (`areas.ts`, `encounter.ts`) changes to the lowest living merc's level.
- Area effects and rating 3's extra Elite must draw after the theme roll in the `map` stream (`src/gen/CLAUDE.md`).
- Rating 7 traps at 100% contradict the 2026-11-29 "no instant kill" call. The maintainer's draft has it, and doc 18 flags it.
- Doc 01 says no meta progression. Doc 18 stores the open rating in the compendium and calls it not power.

## Proposed learnings

- None.

## Verification

- `check_prose.py docs/design/18-difficulty.md`: 0 errors, 1 warning (a long line of numbers).
- The checker on docs 13, 15, 17 and 01: no errors on added lines. Docs 13 and 01 have older errors ("magic", "Gatekeeper", "journey", "unlocks") on lines this node did not touch.
- No code changed, so no test run.

## Size

- Estimated M, actual M.
- Risk estimated low, measured low.
