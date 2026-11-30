# Outcome: difficulty-design

## Built

- `docs/design/18-difficulty.md`: monster pairs for all 20 themes, 16 area effects (12 on every enemy, 4 on large monsters), the rating table 0 to 8 with opening rules, experience per fight area, and monster strength by a depth scale (fix round, 2026-11-30: monsters have no level).
- `docs/design/17-phases.md`: a "Pairs" line under each phase's theme table (phase 1's names the Pilgrim Road pair), and a note under "New in this doc" that doc 18 adds 7 monsters.
- `docs/design/13-bestiary.md`: a "Monsters for the pairs" section with the large size rules, the Pilgrim Road pair, the 7 new monsters and their art. One line in "Mini-bosses": Elite areas field none, and a mini-boss takes its area's depth scale.
- `docs/design/15-director.md`: a "Difficulty rating" section with the rating 8 floor and the strength signal against the typical merc level.
- `docs/design/01-overview.md`: a "Difficulty rating" section under "Between runs".

## Decisions taken in doc 18

- **Pairs:** 20 distinct large monsters. New: Gibbet Keeper, Rotwood, Blight Mound, Siege Captain, Hollow Halberdier, Censer-Bearer, Hollowed Noble.
- **Large monsters:** 150% more health, 25% more attack, 10 more armor, 8 threat, always a captain that calls 2 small monsters every 12 seconds.
- **Pilgrim Road:** Cantor and Penitent Slinger. The Cloister keeps Flagellant and Penitent.
- **Experience:** weights small 1, large 5, elite +5, boss 30. A mini-boss of an ordinary fight weighs as an elite large monster, 10. No weight reads depth or level. Each living merc gets the full share, and the rest of the level on clear.
- **Levels, typical path:** 10, 16 and 22 at the bosses, 28 at the tomb. Most: 12, 20, 28 and 34.
- **Depth scale:** step `6 × (p − 1) + min(c − 1, 5)` in phases 1 to 3, `18 + (c − 2)` in phase 4. Health `1 + 0.10 × step`, attack `1 + 0.07 × step`, accuracy, evasion and soft defense `1 + 0.06 × step`. Bosses fixed at steps 6, 12, 18. Tomb monsters step 23.
- **The Creditor:** fixed at step 25 (health 3.50, attack 2.75, hit and guard 2.50), balanced for four level-28 mercs. If the sim says otherwise, its scale moves.
- **Elite areas:** no mini-boss and no champion. The farthest boss spot takes an elite large monster.
- **Player view:** no monster level and no threat marker.

## Deviations

- None from the brief. Rewards by rating: none, stated in the doc.

## Stubs left

- None. The doc's "Open choices" lists 9 choices for the maintainer.

## Gotchas

- `src/game/game/tomb.ts` sets the Creditor at `monsterLevel + 2`. Doc 18 gives it a fixed scale.
- `spawnMonster` takes a level today. Doc 18 builds monsters at level 1 and multiplies by the depth scale. Monster attack did not grow with level before, so the attack scale is new difficulty.
- `src/game/game/smith.ts` reads `monsterLevel` for the craft item level. Doc 18 does not cover it. The build node must keep an item level by depth.
- `docs/design/17-phases.md` "Mini-bosses" (phase-themes text) still says an Elite area picks a mini-boss. `docs/design/13-bestiary.md` line 136 still says a mini-boss is a level above its area. Both are approved text this node did not rewrite. Doc 13 gains a line that overrides them.
- `START_LEVEL + floor(stageIndex / 2)` for hires (`areas.ts`, `encounter.ts`) changes to the lowest living merc's level.
- Area effects and rating 3's extra Elite must draw after the theme roll in the `map` stream (`src/gen/CLAUDE.md`).
- Rating 7 traps at 100% and the saved rating are settled by the maintainer (2026-11-30). Doc 18 lists them under "Settled".

## Proposed learnings

- None.

## Verification

- `check_prose.py docs/design/18-difficulty.md`: 0 errors, 1 warning (a long line of numbers, from the first round).
- The checker on docs 13, 15, 17 and 01: no errors on added lines. Docs 13 and 01 have older errors ("magic", "Gatekeeper", "journey", "unlocks") on lines this node did not touch.
- No code changed, so no test run.

## Size

- Estimated M, actual M.
- Risk estimated low, measured low.
