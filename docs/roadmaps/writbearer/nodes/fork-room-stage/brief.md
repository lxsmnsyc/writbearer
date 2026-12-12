---
id: fork-room-stage
title: Fork rooms: one exit per area, roads chosen in a safe room
status: done
priority: must
type: feature
milestone: hub-items
size: M
risk: medium
verify: pnpm vitest run test/gen/fork-room.test.ts test/gen/graph.test.ts
exclusive: []
owns:
  - src/gen/stage/fork-room.ts
  - test/gen/fork-room.test.ts
  - docs/roadmaps/writbearer/nodes/fork-room-stage/
shared:
  - src/gen/stage.ts
  - src/gen/stage/exits.ts
  - src/game/game/route.ts
  - src/game/game/areas.ts
  - src/game/game/state.ts
  - src/game/save.ts
  - src/render/draw/exits.ts
  - test/support/run-sim.ts
  - test/gen/stage-snapshot.test.ts
reserves: []
provides: []
depends_on:
  - on: hub-run-design
    kind: contract
    via: hub-run
added: 2026-12-12
spent: 300000
---

# Fork rooms: one exit per area, roads chosen in a safe room

## Goal

Every Fight, Elite and Labyrinth area has exactly 1 exit, into a fork room: a small safe room with no monsters, in the phase's ground and plainest look. The fork room holds the signposts and the 2 roads (1 when the next column has one area). Taking a road enters the next area. This node builds the room and the route; `fork-room-rewards` moves the rewards into it.

## Context

- Source: `docs/design/17-phases.md#fork-rooms`. Contract: `../../contracts/hub-run.md`.
- Today an area's exit count is `node.next.length`; `aheadOf`, `fightsAhead`, `goTo` in `src/game/game/route.ts` L59-133; `joinArea` in `areas.ts` L144-182 collapses the other roads; signposts in `src/gen/stage/exits.ts` and `src/render/draw/exits.ts`.
- The map graph (`src/gen/graph.ts`) does not change: the fork room is a stop between a node and its `next`, not a map node. Old seeds keep their maps.

## Acceptance

- [ ] Every area stage has 1 exit; the fork room after it has `next.length` roads with signposts (test).
- [ ] The fork room spawns no monsters and gives no level; the area behind collapses once the bearer enters it.
- [ ] Saving inside a fork room and loading returns to it.
- [ ] Events and the phase-3 Camp still work (they move into the fork room in `fork-room-rewards`; until then they keep their current place).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

New stage kind plus a route step. M, risk medium: every run crosses it.

## Notes for the worker

- Use the `map` stream as today; the fork room draws from its own stream so area stages do not change. Update the stage snapshot only for the exit change, and say so in the outcome.
- Changeset: minor.
