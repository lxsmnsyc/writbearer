# Outcome: rating-gen

## Done

- `src/gen/map-rolls/rating-elite.ts`: `addRatingElite`. From `rulesFor(rating).extraElite` (rating 3) it picks one Fight area of columns 2 to 4 with `rng.pick` and sets its kind to `elite`. It skips a Labyrinth, an Ambush, any area with an Elite on a road in or out, and the column before a boss (that column keeps its Camp). The area keeps its encounter, objective, reward and challenge. If the area has no mutator it draws one that its objective allows, since an Elite always holds a mutator. Below rating 3 it draws nothing.
- `src/gen/map-rolls/effects.ts`: an Elite area rolls `fightEffects` + 1 (from rating 2) + `extraEffects`. Counts: Elite 2, 3, 5, 5, 6 and Fight 1, 2, 3, 3, 4 at ratings 3, 4, 6, 7, 8. Draws at ratings below 6 are unchanged.
- `test/gen/rating-gen.test.ts`: 100 seeds x 3 phases.
- `.changeset/rating-gen.md` (minor).

## Deviations

- Some maps have no area that fits the rule (for example a phase whose columns 2 to 4 hold only Camps, Events, a Town, a Labyrinth, or Fights beside an Elite). There the roll adds nothing. About 12% of phase maps over 100 seeds. The test asserts the Elite count rises by 0 or 1, and by 1 in over 80% of maps, not by 1 every time. A fix needs the rule to widen (the column before a boss, column 1) or `generateLayerMap` to leave room, so it is the maintainer's call.
- Columns 2 to 4 are read as indexes 1 to 3. In phases with a boss, index 3 is left out (see above).

## Checks

- `pnpm typecheck`, `rtk proxy pnpm lint`: clean.
- `pnpm vitest run test/gen/rating-gen.test.ts test/gen/graph.test.ts`: 18 passed.
