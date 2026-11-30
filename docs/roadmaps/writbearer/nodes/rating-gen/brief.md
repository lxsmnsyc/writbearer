---
id: rating-gen
title: Rating 3 extra Elite and rating 6 extra affix
status: todo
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
spent:
owns:
  - src/gen/map-rolls/rating-elite.ts
  - src/gen/stage/affix-roll.ts
  - test/gen/rating-gen.test.ts
  - docs/roadmaps/writbearer/nodes/rating-gen/
shared:
  - src/content/minibosses.ts
reserves: []
provides: []
depends_on:
  - on: rating-rules
    kind: contract
    via: rating
  - on: encounter-roll
    kind: contract
    via: encounter
  - on: split-spawn
    kind: hard
    why: owns src/gen/stage/affix-roll.ts, which split-spawn creates by moving rollAffixes out of packs.ts
---

# Rating 3 extra Elite and rating 6 extra affix

## Goal

Build the two rating changes that live in generation: from rating 3 each phase's map turns one more Fight room into an Elite, and from rating 6 elites and mini-bosses roll one more affix.

## Context

- Source: doc 18 "Ratings" (3 and 6) and "Details" ("Extra Elite"); `contracts/rating.md` (`extraElite`, `extraAffix`).
- Extra Elite: fill the no-op `addRatingElite` in `src/gen/map-rolls/rating-elite.ts` (encounter contract, `MAP_ROLLS` slot 2). It draws from the map stream after the encounter roll, only when `rulesFor(ctx.rating).extraElite`. It turns one Fight room of columns 3 to 6 into an Elite, never on a road to or from another Elite, and the room keeps its encounter and objective. Never an Ambush room. At ratings below 3 it draws nothing, so a seed shows the same map at ratings 0 to 2.
- Extra affix: `rollAffixes` and `AFFIX_COUNT` (1, 2, 2, 3 by phase) in `src/gen/stage/affix-roll.ts` after split-spawn. Mini-bosses carry fixed affixes in `src/content/minibosses.ts`; from rating 6 they roll one more, not already theirs. The rating reaches generation as `AreaPlan.rating` (encounter contract; absent means 1). Keep rating 1 draws unchanged.

## Acceptance

- [ ] At rating 3 every phase map holds one Elite more than at rating 2 for the same seed, in columns 3 to 6, with no road joining two Elites (test over 100 seeds).
- [ ] Rooms, kinds and encounters other than that one room are equal across ratings for a seed (test).
- [ ] Elites roll 2, 3, 3 and 4 affixes by phase at rating 6; a mini-boss has one rolled affix beside its own (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Two small rolls in modules prepared for them. S.

## Notes for the worker

- Draw nothing new at ratings 0 to 2 (extra Elite) and 0 to 5 (affix).
