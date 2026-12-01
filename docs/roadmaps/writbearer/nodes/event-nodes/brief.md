---
id: event-nodes
title: "Events between columns, with Camp and Town as Event kinds"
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
risk: high
spike: false
verify: pnpm vitest run test/gen/event-nodes.test.ts test/gen/graph.test.ts test/game/flow.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 345000
owns:
  - src/gen/map-rolls/events.ts
  - src/gen/stage/ambush.ts
  - test/gen/event-nodes.test.ts
  - docs/roadmaps/writbearer/nodes/event-nodes/
shared:
  - src/gen/graph.ts
  - src/gen/map-rolls/index.ts
  - src/game/game/route.ts
  - src/game/game/areas.ts
  - src/game/game/station.ts
  - src/game/objective.ts
  - src/game/bonus.ts
  - src/content/events.ts
  - src/game/town.ts
  - src/ui/town.tsx
  - src/ui/map.tsx
  - src/render/draw/exits.ts
  - e2e/event.spec.ts
  - test/game/ambush.test.ts
  - test/game/flow.test.ts
  - test/gen/graph.test.ts
reserves: []
provides: []
depends_on:
  - on: encounter-roll-16
    kind: hard
    why: needs the 3 pools and the 4 fight columns that node applies to the frozen encounter contract
  - on: labyrinth-area
    kind: hard
    why: an Event keeps the Labyrinth guarantee and both edit the road marks in src/gen/graph.ts
  - on: no-hiring
    kind: hard
    why: both edit src/content/events.ts and src/game/town.ts; the hires leave first
  - on: rating-rules
    kind: contract
    via: rating
---

# Events between columns, with Camp and Town as Event kinds

## Goal

Make Events nodes between columns, as doc 17 "Events" says. An area that leads into an Event has exactly 1 exit, to the Event, and the Event holds the road choice. Camp and Town become Event kinds. A Camp Event always stands before the tomb. Remove the Event, Camp, Town and Ambush areas, the Ambush objective and the shortcuts from the map.

## Context

- Source: doc 17 "Events" (where an Event stands, kinds, source columns and chances, the Camp before the tomb, story event lists); `reviews/three-phases-impact.md`, the `graph.ts`, `events.ts`, `ambush` and `route.ts` rows.
- `src/gen/graph.ts` `kindFor`: remove the `camp`, `event`, `town` and `ambush` area kinds, `CAMP_FROM`, `EVENT_FROM`, `TOWN_COLUMNS` and the shortcuts. `src/gen/map-rolls/events.ts` rolls the Events after the Labyrinth marks, from the `map` stream: source columns 1 to 3, a chance per area of 25%, 30% and 25% for phases 1 to 3. Column 4 never leads to a random Event.
- Kind weights: a story Event 1, a Camp 2, a Town 2. A Town only in phases 1 and 2. A phase 3 Event is a story Event or a Camp. The Town has no tavern (`no-hiring`).
- The Camp before the tomb: every area of phase 3's column 4 has one exit, to a Camp Event, and the Camp leads to the tomb. This Camp does not use the chance table. It holds the stair down, between two braziers.
- An Event keeps the Labyrinth guarantee: when it leads into a Labyrinth column, one of its exits is a Labyrinth area and another a fight. An Event may follow a Labyrinth area.
- `src/content/events.ts`: `layers` become 0 to 2, `ALL_LAYERS = [0, 1, 2]`, `cellar` is `[1, 2]`. Keep Events' own `ambush` helper in `src/content/events.ts` and `src/content/spawn.ts`. It is a scene, not the objective.
- Ambush objective: delete `src/gen/stage/ambush.ts`, the `ambush` objective in `src/game/objective.ts`, `HOLDING` in `src/game/game/areas.ts`, `route.ts:189`, `src/game/bonus.ts` (`ambush: Infinity`), `src/gen/stage.ts`, `src/render/draw/exits.ts` and its icon in `src/ui/icons.ts`. Delete `test/game/ambush.test.ts`.
- `src/game/game/route.ts`: the Town only as an Event in phases 1 and 2. The Camp heals every merc and the bearer to full health and mana. Rating 7 halves it (`rating-rules` set the rule in `station.ts`; keep it).
- Signpost: an area with one exit shows the Event symbol, no branches (`src/render/draw/exits.ts`, `src/ui/map.tsx`).
- Saves with an old `camp`, `event`, `town` or `ambush` area need a guard (say which in `outcome.md`).

## Steps

- [ ] Remove the four area kinds, the Ambush objective and the shortcuts.
- [ ] The Event roll, kinds and weights.
- [ ] The Camp before the tomb.
- [ ] Event lists by phase.
- [ ] Signpost symbol and map display.
- [ ] Add a changeset (`minor`).

## Acceptance

- [ ] Over 1000 seeds, the share of areas in source columns that lead into an Event is near 25%, 30% and 25% by phase (test, with a stated tolerance).
- [ ] An area that leads into an Event has exactly 1 exit. Column 4 of phases 1 and 2 never leads into one (test).
- [ ] Every phase 3 column 4 area leads to a Camp, and the Camp leads to the tomb (test).
- [ ] No map holds an area of kind `camp`, `event`, `town` or `ambush`, and no shortcut (test).
- [ ] An Event before a Labyrinth column offers a Labyrinth area and a fight (test).
- [ ] The Camp heals to full, or half the missing amount at rating 7 (test).
- [ ] `pnpm vitest run test/gen/event-nodes.test.ts test/gen/graph.test.ts test/game/flow.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Touches the map, the game flow, the signpost and saves. Coupling and blast radius high. L, risk high.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- Events pay no level and take no column.
- rating-gen leaves out the column before a boss when it turns a Fight into rating 3's extra Elite, because the Camp before a boss still stood there. About 12% of phase maps then get no extra Elite. When the Camp leaves the map, let `addRatingElite` (`src/gen/map-rolls/rating-elite.ts`) use that column again and tighten its test to an extra Elite on every map.
- labyrinth-area pairs each Labyrinth with a fight beside it; 95.1% of paths meet a pair in every Labyrinth column. The misses are columns holding only Camps or Towns. Once Camps and Towns leave the map, every Labyrinth column must hold a pair on every path: tighten the test in `test/gen/labyrinth-area.test.ts` to 100%.
