---
id: boss-reward-room
title: Boss reward room, key and the Guild portal
status: done
priority: must
type: feature
milestone: hub-items
size: M
risk: medium
verify: pnpm vitest run test/game/boss-reward.test.ts
exclusive: []
owns:
  - src/ui/resolution.tsx
  - test/game/boss-reward.test.ts
  - docs/roadmaps/writbearer/nodes/boss-reward-room/
shared:
  - src/gen/stage/fork-room.ts
  - src/game/game/fight.ts
  - src/game/game/areas.ts
  - src/game/game/route.ts
  - src/game/game/state.ts
  - src/game/save.ts
  - src/ui/app.tsx
  - test/support/run-sim.ts
reserves: []
provides: []
depends_on:
  - on: fork-room-rewards
    kind: hard
    why: the reward room is a fork room with no roads, built on that node's reward placement in areas.ts and fight.ts
added: 2026-12-12
spent: 345000
---

# Boss reward room, key and the Guild portal

## Goal

The boss field of phases 1 and 2 has 1 exit, to a reward room: a fork room with no roads. It holds every living merc's Covenant offer and the region's key. In place of roads stands the Guild's portal; using it shows a short resolution screen ("contract settled"), then the party stands in the Guild House. Until `guild-hub` lands, the portal leads into the next phase as `descend` does today.

## Context

- Source: `docs/design/17-phases.md#the-boss-reward-room`, `#regions` (keys).
- Today: `checkBoss` in `src/game/game/fight.ts` L171-187 levels the mercs and queues the Covenant offer; the boss exit is `'down'` (`route.ts` L42-72), and `leave` calls `descend` (`areas.ts` L293-319).
- Keys: what they are is open. Store them as `keys: number` on the run (0 to 2) with a plain name ("the first key", "the second key"); `guild-hub` reads the count.

## Acceptance

- [ ] Killing a phase 1 or 2 boss queues no offer in the field; the reward room holds the Covenant offer and the key (test).
- [ ] The portal opens the resolution screen; closing it moves on (test, plus a manual check in the outcome).
- [ ] Phase 3 has no reward room: the tomb still ends the run.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

One room variant, one screen, one counter. M.

## Notes for the worker

- Changeset: minor.
