---
id: rating-rules
title: Difficulty rating 0 to 8: the rules table and its game-side changes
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
verify: pnpm vitest run test/game/rating.test.ts test/game/offers.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent:
owns:
  - src/game/rating.ts
  - src/game/spawn-steps/rating.ts
  - src/content/area-effects.ts
  - test/game/rating.test.ts
  - docs/roadmaps/writbearer/nodes/rating-rules/
shared:
  - src/game/game/run.ts
  - src/game/game/state.ts
  - src/game/save.ts
  - src/game/offers.ts
  - src/game/hazards.ts
  - src/game/game/station.ts
  - src/game/director.ts
  - src/game/game/tomb.ts
  - test/support/run-sim.ts
reserves: []
provides: [rating]
depends_on:
  - on: split-spawn
    kind: contract
    via: area-spawn
  - on: encounter-roll
    kind: contract
    via: encounter
---

# Difficulty rating 0 to 8: the rules table and its game-side changes

## Goal

Add the rating of `docs/design/18-difficulty.md` as the one table `rulesFor` of `contracts/rating.md`, store it with the run (options, save, `&rating=` link), and build the changes that live in the game layer: rating 0's cut to every enemy, trap damage by rating, 2 offer cards from rating 5, Camps healing half from rating 7, and the director's floor of 1 at rating 8. Freeze the contract. The map changes (extra Elite, extra affix) are rating-gen's; area effects are area-effects'; the picker and unlocks are rating-ui's.

## Context

- Contract: `../../contracts/rating.md` (public: it holds until the user approves its Design section, which includes the trap scaling reading).
- Source: doc 18 "The rating", "Ratings", "Details"; doc 15 "Difficulty rating"; GOAL.md "Traps at rating 7" (2026-11-30).
- `GameState.rating` exists as 1 after encounter-roll (encounter contract stub). Set it from the run's options and save; `runLink` in `src/game/game/run.ts` writes `&rating=N` and the URL reader takes it. Accept any rating from a link here; rating-ui clamps to open ratings.
- Rating 0: 25% less health and damage on every enemy, bosses and the Creditor included. Monsters go through the `rating` area spawn step (`src/game/spawn-steps/rating.ts`, contract area-spawn). The Creditor is made by `reveal` from `src/game/game/tomb.ts`: apply the cut there with one call.
- Traps: shares in `src/game/hazards.ts` (`SPIKES`, `VENT` at 0.4, arrows, blades, floor lower). Scale each by `trapShare / 0.4`, as the contract's Design says.
- Offers: `TIER_CARDS = 3` in `src/sim/builds.ts`, used by `src/game/offers.ts`. Pass the rating's `offerCards` to every offer, the run's start included.
- Camps: `rest` in `src/game/game/station.ts` restores all; from rating 7 the Camp's fire and the fire after an Ambush restore half the missing health and mana. Blossoms, potions and Towns do not change. ws-stall also edits `station.ts`.
- Director: `scale(elite)` in `src/game/director.ts`; at rating 8 every fight and the Labyrinth's traps floor at 1.
- `src/content/area-effects.ts`: create it with the 16 ids, names and texts of doc 18 "Area effects", so area-effects and rating-ui build against them. area-effects owns their behavior.
- Keep `test/support/run-sim.ts` compiling; fit-story adds `--rating`.

## Steps

- [ ] `src/game/rating.ts`: `Rating`, `rulesFor`, `parseRating`, `DEFAULT_RATING`.
- [ ] State, save (`rating?`, absent is 1), link.
- [ ] Rating 0 step and the Creditor's cut; traps; offer cards; Camps; director floor.
- [ ] `src/content/area-effects.ts` names and texts.
- [ ] `test/game/rating.test.ts`.

## Acceptance

- [ ] `rulesFor` matches doc 18 for every rating (test).
- [ ] At rating 0 a placed monster, a boss and the Creditor spawn with 75% health and deal 75% damage; at 1 nothing changes (test).
- [ ] A spike trap takes 25%, 40%, 60% and 100% of max health at ratings 0, 1, 3 and 7 (test).
- [ ] Offers hold 2 cards at rating 5 (test); a Camp heals half the missing health at 7 (test); the director never scales below 1 at 8 (test).
- [ ] A save without a rating loads at 1; `&rating=3` starts at 3 (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

A table and six one-place changes, each with a test. M.

## Notes for the worker

- Rating 1 must add no generation draw and change no number.
- Do not build the picker or the unlock storage here.
