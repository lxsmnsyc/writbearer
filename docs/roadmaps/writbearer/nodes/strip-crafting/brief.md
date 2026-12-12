---
id: strip-crafting
title: Remove the Town, smith, Bench, materials and salvage
status: done
priority: must
type: refactor
milestone: hub-items
size: M
risk: medium
verify: pnpm typecheck && pnpm vitest run test/sim/market.test.ts test/gen/event-nodes.test.ts
exclusive: [e2e-port]
owns:
  - src/game/town.ts
  - src/game/game/smith.ts
  - src/content/materials.ts
  - src/content/recipes.ts
  - src/ui/town.tsx
  - test/sim/town.test.ts
  - e2e/town.spec.ts
  - docs/roadmaps/writbearer/nodes/strip-crafting/
shared:
  - src/gen/graph.ts
  - src/gen/map-rolls/events.ts
  - src/gen/stage/havens.ts
  - src/gen/stage.ts
  - src/game/game/station.ts
  - src/game/game/state.ts
  - src/game/game/run.ts
  - src/game/inventory.ts
  - src/game/save.ts
  - src/ui/app.tsx
  - test/support/run-sim.ts
  - test/gen/event-nodes.test.ts
reserves: []
provides: []
depends_on:
  - on: loot-gold-cards
    kind: hard
    why: materials stop dropping in that node; this one deletes the pouch and both edit the drop listener's imports
added: 2026-12-12
spent: 300000
---

# Remove the Town, smith, Bench, materials and salvage

## Goal

Remove what the item rework drops: the Town Event, the smith and refining, the Bench and its recipes, materials and the pouch, and salvage. The Guild House stall keeps only the market (potions and selling). `ws-stall` builds the full stall later.

## Context

- Source: `docs/design/06-items-inventory.md` "Item rework"; `GOAL.md` "Sixth round".
- Today: `EventKind 'town'`, `KIND_WEIGHT`, `TOWN_PHASES` in `src/gen/map-rolls/events.ts`; `generateTown` in `havens.ts` L137-159; `visitTown`/`closeTown` in `station.ts` L47-69; `townOpen`/`townMet` in `state.ts`; `?town` in `run.ts` L96-101; smith in `src/game/town.ts` and `src/game/game/smith.ts`; tabs in `src/ui/town.tsx`; `materials` in `Pack` (`inventory.ts`) and `RunSave.materials`.

## Acceptance

- [ ] No Town Event rolls; Event weights keep their order for the others, and the `event-nodes` test is updated to say what changed.
- [ ] The Guild stall opens a market only: buy potions, sell items.
- [ ] `grep -rn "refine\|salvage\|materials" src` finds none of the removed systems (item fields go in `strip-item-rolls`).
- [ ] An old save with materials loads, dropping them.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`
- [ ] `pnpm test:e2e` passes; `town.spec.ts` becomes a market spec or is removed.

## Sizing

Mostly deletion across about 12 files. M.

## Notes for the worker

- `refine` on items stays until `strip-item-rolls`; remove only the smith that sets it.
- Changeset: minor ("The Town, the smith and the Bench are gone").
