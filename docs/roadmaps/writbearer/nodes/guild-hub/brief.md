---
id: guild-hub
title: The Guild House is the hub: three roads, returns, no Waystation
status: done
priority: must
type: feature
milestone: hub-items
size: M
risk: high
verify: pnpm vitest run test/game/guild-hub.test.ts test/gen/phases.test.ts
exclusive: [e2e-port]
owns:
  - test/game/guild-hub.test.ts
  - e2e/guild-hub.spec.ts
  - docs/roadmaps/writbearer/nodes/guild-hub/
shared:
  - src/gen/stage/havens.ts
  - src/gen/stage.ts
  - src/game/game/areas.ts
  - src/game/game/route.ts
  - src/game/game/run.ts
  - src/game/game/state.ts
  - src/game/game/station.ts
  - src/game/save.ts
  - src/ui/station.tsx
  - src/ui/app.tsx
  - test/support/run-sim.ts
  - test/sim/waystation.test.ts
  - e2e/waystation.spec.ts
reserves: []
provides: []
depends_on:
  - on: boss-reward-room
    kind: hard
    why: the portal it adds is where the return to the Guild House starts
  - on: pick-screen
    kind: hard
    why: both rewrite the Guild House stage in havens.ts and the start in run.ts
added: 2026-12-12
spent: 215000
---

# The Guild House is the hub: three roads, returns, no Waystation

## Goal

Every phase starts at the Guild House. It has 3 roads, one per phase: phase 1's opens at the start, phase 2's after phase 1's boss, phase 3's after phase 2's boss with both keys. A finished phase's road is closed. Each road leads to the phase's first fork room, which gives no rewards. On each return the party vault, the consumables stall and the item merchant open, and every merc rests to full health and mana. The Waystation is removed.

## Context

- Source: `docs/design/17-phases.md#the-guild-house`, `GOAL.md` "Seventh round". Contract: `../../contracts/hub-run.md`.
- Today: `descend` (`areas.ts` L293-319) rolls the next map and builds the Waystation (`buildWaystation` L322-334, `generateWaystation` in `havens.ts` L71-86); vault in `station.ts` works where `stage.station` is set; `describeSave` names the Waystation.
- Regions are open (`regions`, outline). Until they exist, the first fork room of phases 1 and 2 offers the two areas of column 1 (one road in phase 1, whose column 1 has one area), as phase 3's does.
- Item merchant: built by `recipes-shop`. Leave a spot and no panel.

## Acceptance

- [ ] After phase 1's boss portal, the party stands in the Guild House at full health and mana; phase 1's road is shut, phase 2's open (test).
- [ ] Phase 3's road opens only with 2 keys (test).
- [ ] No Waystation stage remains; the vault opens at the Guild House (e2e `guild-hub.spec.ts` replaces `waystation.spec.ts`).
- [ ] A save made in the Guild House between phases loads there.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`
- [ ] `pnpm test:e2e` passes.

## Sizing

Rewires the phase loop. M by lines, risk high: every run passes through it and the run sim depends on it.

## Notes for the worker

- Bump `SAVE_VERSION` if the save shape changes (see `GOAL.md` "Numbered resources").
- Changeset: minor.
