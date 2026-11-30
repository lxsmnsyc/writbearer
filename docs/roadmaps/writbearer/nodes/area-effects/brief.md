---
id: area-effects
title: The 16 area effects, dealt from a deck by rating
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
size: M
risk: medium
spike: false
verify: pnpm vitest run test/game/area-effects.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent:
owns:
  - src/content/area-effects/**
  - src/gen/map-rolls/effects.ts
  - src/game/spawn-steps/effects.ts
  - test/game/area-effects.test.ts
  - docs/roadmaps/writbearer/nodes/area-effects/
shared:
  - src/content/area-effects.ts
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
    kind: contract
    via: area-spawn
  - on: large-monsters
    kind: behavior
    via: encounter
---

# The 16 area effects, dealt from a deck by rating

## Goal

Build doc 18's area effects: 12 that work on every enemy of an area and 4 on its large monsters only, rolled with the layer map from rating 2 by the rating's count, dealt from a shuffled deck per phase so none repeats before all 16 have been dealt, with one more on an Elite area and one on each boss field from rating 7.

## Context

- Source: doc 18 "Area effects" (the two tables, "How effects roll"), "The Labyrinth objective" (no effects), "Mutators and phase modifiers" (clash rule).
- Contracts: `../../contracts/rating.md` (`fightEffects`, `bossEffect`, the ids, names and texts in `src/content/area-effects.ts`), `../../contracts/encounter.md` (`MapNode.effects`, the `rollAreaEffects` slot in `MAP_ROLLS`, `plan.effects` and `stage.effects`, Crowded read by pair-packs and large-monsters), `../../contracts/area-spawn.md` (the `effects` step).
- Roll: fill `src/gen/map-rolls/effects.ts`. Count per Fight or Ambush area from `rulesFor(ctx.rating).fightEffects`; an Elite area one more (from rating 2 only); a boss field one from rating 7 (the Creditor's tomb included, doc 18 open choice default); the Labyrinth none. The deck: all 16, shuffled per phase, dealt in column order; an area never holds one twice; reshuffle when empty. A boss draws only from Brutal, Quick, Armored, Warded, Enraged, Vampiric, Unshaken and Mending. An effect that repeats a rolled mutator is dealt again (Quick never with Frenzy). At ratings 0 and 1 it draws nothing.
- Behavior: the `effects` spawn step applies an area's effects to each monster spawned in it, placed or made. Build each from the code its table row names: elite affixes in `src/content/affixes.ts` (Aura: Might, Swift, Stoneskin, Warded, Venomous, Vampiric, Thorns, Mana Burn, Aura: Mending, Fire Enchanted) and new small rules for Enraged, Unshaken, Mending, Last Call (large-monsters' exported call, 3 at once below half health), Martyr and Shielded. Crowded has no spawn behavior: generation reads it.
- Bosses and the Creditor get their effect through the same step when they spawn.

## Acceptance

- [ ] At rating 4 every Fight area of a phase has 2 effects, never the same twice in an area, and no effect repeats in the phase before all 16 are dealt (test over many seeds).
- [ ] Ratings 0 and 1 roll nothing and draw nothing; the map's rooms and encounters are equal across ratings for a seed (test).
- [ ] Each of the 16 effects changes what its row says on a spawned monster (one test each).
- [ ] A boss at rating 7 has one effect from its pool; a Labyrinth has none (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Sixteen small effects reusing affix code, plus one roll. M.

## Notes for the worker

- Showing effects on the map, signpost and badge is rating-ui's.
- Effects pay nothing; do not touch rewards.
