---
id: area-effects
title: The 20 area effects, dealt from a deck by rating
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
size: L
risk: medium
spike: false
verify: pnpm vitest run test/game/area-effects.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 259862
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

# The 20 area effects, dealt from a deck by rating

## Goal

Build doc 18's area effects: 14 that work on every enemy of an area and 6 on its large monsters only. Roll them with the layer map from rating 2 by the rating's count, dealt from a shuffled deck per phase so none repeats before all 20 have been dealt, with one more on an Elite area and one on each boss field from rating 7. They are the game's only monster modifier. `affixes-to-effects` removes the old modifier rolls after this node.

## Context

- Source: doc 18 "Area effects" (the two tables, "How effects roll"), "Labyrinth areas" (no effects), "Mutators and phase modifiers" (clash rule); `reviews/three-phases-impact.md`, section "Monster modifiers".
- Contracts: `../../contracts/rating.md` (`fightEffects`, `bossEffect`, the ids, names and texts in `src/content/area-effects.ts`), `../../contracts/encounter.md` (`MapNode.effects`, the `rollAreaEffects` slot in `MAP_ROLLS`, `plan.effects` and `stage.effects`, Crowded read by pair-packs and large-monsters), `../../contracts/area-spawn.md` (the `effects` step). `rating-rules` writes the 20 ids, names and texts (`../../contracts/rating.change-request.md`).
- Roll: fill `src/gen/map-rolls/effects.ts`. Count per Fight area from `rulesFor(ctx.rating).fightEffects`: 0, 0, 1, 1, 2, 2, 3, 3, 4 for ratings 0 to 8. An Elite area rolls 1 more from rating 2 (2, 3, 5 and 6 at ratings 2, 4, 6 and 8, with rating 6's second extra added by `rating-gen`). A boss field rolls 1 from rating 7, and the tomb is included. Only Fight, Elite and boss areas roll. A Labyrinth area and an Event roll none, and there is no Ambush area any more.
- Deck: all 20, shuffled per phase, dealt in column order. An area never holds one twice. Reshuffle when empty. A boss draws only from Brutal, Quick, Armored, Warded, Enraged, Vampiric, Unshaken, Mending and Enchanted. An effect that repeats a rolled mutator is dealt again, and Quick is never dealt with Frenzy. At ratings 0 and 1 it draws nothing. A large-only effect counts as one of the area's effects.
- Behavior: the `effects` spawn step applies an area's effects to each monster spawned in it, placed or made. Build each from the code its table row names. Take the working code from `src/content/affixes.ts` (Swift becomes Quick, Stoneskin becomes Armored, Fire, Frost and Storm Enchanted become Enchanted, Might becomes Brutal, and Mending, Warded, Vampiric, Thorns, Mana Burn, Venomous, Teleport and Multishot stay) and write new small rules for Enraged, Unshaken, Last Call (large-monsters' exported call, 3 at once below half health), Martyr, Shielded, Death Burst and Bound. Crowded has no spawn behavior: generation reads it. Leave `src/content/affixes.ts` in place. `affixes-to-effects` deletes it.
- The impact list gave Enchanted, Multishot, Bound and Teleport to `affixes-to-effects`. They are built here, because the deck holds all 20 from the start.
- Bosses and the Creditor get their effect through the same step when they spawn. `creditor-retune` makes `reveal` run it for the Creditor.

## Acceptance

- [ ] At rating 4 every Fight area of a phase has 2 effects, never the same twice in an area, and no effect repeats in the phase before all 20 are dealt (test over many seeds).
- [ ] An Elite area holds 1 more than a Fight area from rating 2 (test); rating 6's second extra is `rating-gen`'s.
- [ ] Ratings 0 and 1 roll nothing and draw nothing. The map's rooms and encounters are equal across ratings for a seed (test).
- [ ] Each of the 20 effects changes what its row says on a spawned monster (one test each). A large-only effect does nothing to a small monster.
- [ ] A boss at rating 7 has one effect from its pool, the tomb included. A Labyrinth area and an Event have none (test).
- [ ] `pnpm vitest run test/game/area-effects.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Twenty small effects reusing affix code, plus one roll. Size L because of the count, risk medium.

## Notes for the worker

- Showing effects on the map, signpost and badge is rating-ui's.
- Effects pay nothing. Do not touch rewards.
- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
