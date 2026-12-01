---
id: rating-gen
title: Rating 3 extra Elite and rating 6 extra area effect on Elite areas
status: done
priority: must
type: feature
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: S
risk: low
spike: false
verify: pnpm vitest run test/gen/rating-gen.test.ts test/gen/graph.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 89061
owns:
  - src/gen/map-rolls/rating-elite.ts
  - test/gen/rating-gen.test.ts
  - docs/roadmaps/writbearer/nodes/rating-gen/
shared:
  - src/gen/map-rolls/effects.ts
reserves: []
provides: []
depends_on:
  - on: rating-rules
    kind: contract
    via: rating
  - on: encounter-roll
    kind: contract
    via: encounter
  - on: area-effects
    kind: hard
    why: the rating 6 extra effect is added in src/gen/map-rolls/effects.ts, which area-effects fills
  - on: phases-core-3
    kind: hard
    why: Elite columns 2 to 4 need 4 fight columns; the frozen phases contract still says 8
---

# Rating 3 extra Elite and rating 6 extra area effect on Elite areas

## Goal

Build the two rating changes that live in generation: from rating 3 each phase's map turns one more Fight area into an Elite, and from rating 6 Elite areas roll 1 more area effect than Fight areas, on top of the Elite's usual extra one. Monsters carry no affix any more, so there is no affix change at rating 6.

## Context

- Source: doc 18 "The rating" (3 and 6), "Details" ("Extra Elite") and "How effects roll" (the Elite column); `contracts/rating.md` (`extraElite`, `extraEffects`, replacing `extraAffix`); `GOAL.md`, "Rating 6" (2026-12-01).
- Extra Elite: fill the no-op `addRatingElite` in `src/gen/map-rolls/rating-elite.ts` (encounter contract, `MAP_ROLLS` slot 2). It draws from the map stream after the encounter roll and the Labyrinth marks, only when `rulesFor(ctx.rating).extraElite`. It turns one Fight area of columns 2 to 4 into an Elite, never on a road to or from another Elite, and the area keeps its encounter and objective. Never a Labyrinth area and never an Event. At ratings below 3 it draws nothing, so a seed shows the same map at ratings 0 to 2.
- Extra effect: `area-effects` rolls the Elite's usual extra effect from rating 2 in `src/gen/map-rolls/effects.ts`. This node adds the second extra from rating 6, `rulesFor(ctx.rating).extraEffects`, so an Elite area rolls 5 effects at ratings 6 and 7 and 6 at rating 8 (a Fight area rolls 3, 3 and 4, plus 2). Keep the draws at ratings below 6 unchanged.
- The rating reaches generation as `AreaPlan.rating` (encounter contract; absent means 1). Keep rating 1 draws unchanged.

## Acceptance

- [ ] At rating 3 every phase map holds one Elite more than at rating 2 for the same seed, in columns 2 to 4, with no road joining two Elites (test over 100 seeds).
- [ ] Areas, kinds and encounters other than that one area are equal across ratings for a seed (test).
- [ ] An Elite area holds 2, 3, 5, 5 and 6 effects at ratings 3, 4, 6, 7 and 8, and a Fight area 1, 2, 3, 3 and 4 (test with the roll from `area-effects`).
- [ ] `pnpm vitest run test/gen/rating-gen.test.ts test/gen/graph.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Two small rolls in modules prepared for them. S.

## Notes for the worker

- Draw nothing new at ratings 0 to 2 (extra Elite) and 0 to 5 (extra effect).
- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
