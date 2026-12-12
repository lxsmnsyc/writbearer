---
id: fork-room-rewards
title: Area rewards and Events wait in the fork room
status: done
priority: must
type: feature
milestone: hub-items
size: M
risk: medium
verify: pnpm vitest run test/game/fork-rewards.test.ts test/game/road-rewards.test.ts test/gen/event-nodes.test.ts
exclusive: []
owns:
  - test/game/fork-rewards.test.ts
  - docs/roadmaps/writbearer/nodes/fork-room-rewards/
shared:
  - src/gen/stage/fork-room.ts
  - src/game/game/rewards.ts
  - src/game/game/fight.ts
  - src/game/game/areas.ts
  - src/game/game/station.ts
  - src/game/offers.ts
  - src/gen/map-rolls/events.ts
  - test/support/run-sim.ts
  - test/game/road-rewards.test.ts
  - test/gen/event-nodes.test.ts
reserves: []
provides: []
depends_on:
  - on: fork-room-stage
    kind: hard
    why: places rewards in the room that node builds, and edits areas.ts after it
added: 2026-12-12
spent: 310000
---

# Area rewards and Events wait in the fork room

## Goal

An area's rewards wait in its fork room: every living merc's upgrade offer, the area's chest (Gold, Cards or Lives), and a Labyrinth area's bonus gold. The Lives choice is made there. A rolled Event stands in the fork room; the party takes the rewards, finishes the Event, then picks a road. Phase 3's last fork room holds the Camp, and its one way on is the stair to the tomb.

## Context

- Source: `docs/design/17-phases.md#fork-rooms`, `#road-rewards`.
- Today: chests `layChest` in `src/game/game/rewards.ts` L109; offers queued on clear in `fight.ts` L147; Events are their own stage (`src/gen/map-rolls/events.ts`, `station.ts`).
- The chest kind for Items becomes Cards in `loot-gold-cards`; this node only moves the chest, whatever it holds.

## Acceptance

- [ ] Clearing an area queues no offer and lays no chest in the area; entering its fork room does (test).
- [ ] An Event rolled after a column stands in that fork room; leaving needs it finished (test).
- [ ] Phase 3's fork room after column 4 holds the Camp and one road down.
- [ ] `run-sim.test.ts` still passes.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Moves three existing reward paths. M.

## Notes for the worker

- An Event no longer takes its own stage. Keep `eventsSeen` and the Event stream draws unchanged so seeds keep their Events.
- Changeset: minor.
