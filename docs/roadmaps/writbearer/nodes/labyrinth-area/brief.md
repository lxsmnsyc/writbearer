---
id: labyrinth-area
title: "The Labyrinth as a map area"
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
verify: pnpm vitest run test/gen/labyrinth-area.test.ts test/game/offers.test.ts test/game/bonus.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 690000
owns:
  - src/gen/map-rolls/labyrinth.ts
  - test/gen/labyrinth-area.test.ts
  - docs/roadmaps/writbearer/nodes/labyrinth-area/
shared:
  - src/gen/graph.ts
  - src/gen/map-rolls/index.ts
  - src/gen/stage/maze.ts
  - src/gen/stage/packs.ts
  - src/game/objective.ts
  - src/game/offers.ts
  - src/game/bonus.ts
  - src/render/draw/exits.ts
  - src/ui/icons.ts
  - test/game/offers.test.ts
  - test/game/bonus.test.ts
  - test/gen/objective.test.ts
reserves: []
provides: []
depends_on:
  - on: encounter-roll-16
    kind: hard
    why: needs the 3 pools and the 4 fight columns that node applies to the frozen encounter contract
  - on: start-level-1
    kind: contract
    via: area-xp
---

# The Labyrinth as a map area

## Goal

Make the Labyrinth its own map area, not an objective. It stands in dedicated columns, the map always offers a way into one, it gives the elite offer and the area's level, pays bonus gold, and takes the look of a rolled encounter. It fields no monsters.

## Context

- Source: doc 17 "Labyrinth areas" (columns, "The map guarantees a way in", reward, look); doc 18 "Labyrinth areas"; `reviews/three-phases-impact.md`, the `maze.ts`, `offers.ts` and `bonus.ts` rows.
- Add the `labyrinth` area kind to `src/gen/graph.ts` and mark areas in `src/gen/map-rolls/labyrinth.ts` (a new `MAP_ROLLS` entry after the encounter roll, from the `map` stream; the draws before it do not move). Columns: phase 1 columns 2 to 4, phase 2 columns 1 to 4, phase 3 columns 1 to 3. Never phase 1's column 1.
- A Labyrinth column holds at most 1 Labyrinth area for every 2 areas. Every road into a Labyrinth column offers both a Labyrinth area and a fight. When the rule cannot hold, re-roll the column. A map that fails after 20 re-rolls is a bug.
- `src/gen/stage/maze.ts`: the maze serves the Labyrinth area. It takes the look of a rolled encounter (`src/gen/stage/looks.ts`) and its layout is the maze. `src/gen/stage/packs.ts`: no packs. `src/game/objective.ts`: the `maze` objective becomes the area kind.
- `src/game/offers.ts`: the Labyrinth area gives the elite offer (the objective did).
- `src/game/bonus.ts`: `noLosses` counts mercs that went down, with or without a life. The Labyrinth area adds bonus gold: +50% of the road gold for no merc down and +25% for no trap hit.
- It rolls no area effects and no mutators. `area-effects` rolls only on Fight, Elite and boss areas, so this follows.
- The level is `start-level-1`'s: the area gives its 2 levels on clear.
- Trap damage follows `rulesFor(rating).trapShare` (`rating-rules`).
- Events that lead into a Labyrinth column are `event-nodes`'. Its guarantee extends this one.

## Steps

- [ ] The `labyrinth` kind and its map roll with the way-in rule.
- [ ] The maze takes an encounter's look; no packs, no monsters.
- [ ] Elite offer, level on clear and bonus gold.
- [ ] Remove the `maze` objective. Update `test/gen/objective.test.ts`.
- [ ] Icon and signpost label (`src/ui/icons.ts`, `src/render/draw/exits.ts`).
- [ ] Add a changeset (`minor`).

## Acceptance

- [ ] Over 1000 seeds, every path through a phase can take a Labyrinth area in each of that phase's Labyrinth columns, and never in phase 1's column 1 (`test/gen/labyrinth-area.test.ts`).
- [ ] No map needs more than 20 re-rolls of a column (test).
- [ ] A Labyrinth area has an encounter's look, no packs, no monsters, no effects and no mutators (test).
- [ ] Clearing one gives the elite offer and 2 levels. With no merc down, the road gold is 50% higher; with no trap hit, 25% higher (test).
- [ ] Draws before the Labyrinth marks are unchanged for a seed (test, as the other map rolls do).
- [ ] `pnpm vitest run test/gen/labyrinth-area.test.ts test/game/offers.test.ts test/game/bonus.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

New map roll, a changed objective and three game rules. Coupling is high. L.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- `gs-labyrinth` builds the leftovers (more trap kinds and maze kinds). Do not start them here.
- Until labyrinth-area lands, rolled maps hold no Labyrinth and no Ambush: `graph.ts` can still lay `maze` and `ambush`, and step 6 of the encounter roll refits those rooms to a listed objective. labyrinth-area re-adds the Labyrinth as its own area kind and removes `maze` and `ambush` from `src/gen/graph.ts` and `src/gen/map-rolls/effects.ts`.
