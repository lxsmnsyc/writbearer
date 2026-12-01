---
id: rating-ui
title: Rating picker, unlocks, and area effects on the map and signpost
status: todo
priority: should
type: feature
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: M
risk: low
spike: false
verify: pnpm vitest run test/game/rating-unlock.test.ts
exclusive: [e2e-port]
fulfilled_by:
gate: false
added: 2026-11-30
spent:
owns:
  - src/ui/rating.tsx
  - src/game/ratings.ts
  - test/game/rating-unlock.test.ts
  - e2e/rating.spec.ts
  - docs/roadmaps/writbearer/nodes/rating-ui/
shared:
  - src/ui/app.tsx
  - src/ui/map.tsx
  - src/ui/compendium.tsx
  - src/game/compendium.ts
  - src/game/store.ts
  - src/game/game/saving.ts
  - src/game/game/run.ts
  - src/render/draw/exits.ts
  - src/render/draw/hud.ts
reserves: []
provides: []
depends_on:
  - on: rating-rules
    kind: contract
    via: rating
  - on: area-effects
    kind: behavior
    via: rating
---

# Rating picker, unlocks, and area effects on the map and signpost

## Goal

Let the player pick a rating before a run, keep the highest open rating between runs, open the next one on beating the Creditor, and show each area's effects where the player chooses roads: on the map, on the signpost and as badge chips.

## Context

- Source: doc 18 "Opening ratings", "Rewards by rating" (the rating shows on the end screen and in the compendium's run list), "What the player sees" (effects); doc 01 "Difficulty rating"; GOAL.md "Saved rating" (2026-11-30).
- Contract: `../../contracts/rating.md` (`Rating`, `parseRating`, `AREA_EFFECT_NAME`, `AREA_EFFECT_TEXT`, 20 ids after `../../contracts/rating.change-request.md`; `MapNode.effects` in the encounter contract).
- Storage: the compendium persists between runs (`src/game/compendium.ts`, `src/game/store.ts`). Keep the highest open rating there. Ratings 0 and 1 open at the start; beating the Creditor at N opens N + 1 (`endRun` with `sealed` in `src/game/game/saving.ts`); at 0 nothing opens. There is no endless mode.
- Picker: on the start screen (`src/ui/app.tsx`, `src/game/game/run.ts`). Default 1. A seed link whose rating is not open plays at the highest open rating, and the start screen says so (doc 18, "Opening ratings").
- Effects display: under the area's name on the map after its mutators, in a different color (`src/ui/map.tsx`); a line under the objective and mutators on the signpost (`src/render/draw/exits.ts`); chips with hover text on the badge (`src/render/draw/hud.ts`), as mutators show. From rating 7 the boss's effect shows on the map beside its name from the start of the phase, and the Creditor's shows beside the tomb.
- Follow ui-style rules for the picker: every state covered, instant feedback.

## Acceptance

- [ ] A fresh profile opens ratings 0 and 1; a win at 3 opens 4; a win at 0 opens nothing (test).
- [ ] A `&rating=6` link with 4 open plays at rating 4 and the start screen says so. The same holds for a seed link shared by another player (test).
- [ ] The map, signpost and badge show an area's effects, up to 6 on an Elite area at rating 8; the end screen and compendium run list show the rating (e2e: `e2e/rating.spec.ts`).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

UI on existing patterns (mutator display, start screen switch). M.

## Notes for the worker

- The rating gives no power; do not tie any reward to it. Higher ratings pay no more (maintainer, fourth round).
- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- `pnpm test:e2e` uses port 5199; only one copy may run.
