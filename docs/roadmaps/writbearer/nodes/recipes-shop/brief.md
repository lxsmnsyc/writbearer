---
id: recipes-shop
title: Recipes and the Guild House item merchant
status: todo
priority: must
type: feature
milestone: hub-items
size: L
risk: medium
verify: pnpm vitest run test/game/recipes.test.ts
exclusive: [e2e-port]
owns:
  - src/game/recipes.ts
  - src/game/game/merchant.ts
  - src/ui/merchant.tsx
  - test/game/recipes.test.ts
  - e2e/merchant.spec.ts
  - docs/roadmaps/writbearer/nodes/recipes-shop/
shared:
  - src/sim/item.ts
  - src/content/items.ts
  - src/game/inventory.ts
  - src/game/save.ts
  - src/gen/stage/havens.ts
  - src/ui/app.tsx
  - test/support/run-sim.ts
reserves: []
provides: []
depends_on:
  - on: items-design
    kind: contract
    via: items-v2
  - on: item-slots
    kind: hard
    why: built items fit the new slots, and both edit item.ts and inventory.ts
  - on: guild-hub
    kind: behavior
    via: hub-run
added: 2026-12-12
---

# Recipes and the Guild House item merchant

## Goal

The Guild House item merchant sells components and builds recipes, as DotA 2: components plus a gold fee combine into a stronger item; a built item can go into a larger one. Sockets fall with tier (Base 3 or 4, Built 2, Advanced 1, Unique 0). An item with cards in it cannot go into a recipe. Items sell back for part of their price. The merchant opens only at the Guild House.

## Context

- Source: `docs/design/06-items-inventory.md` "The shop", "Recipes". Contract: `../../contracts/items-v2.md` (recipe types and the content table).
- Guild House spot for the merchant: left by `guild-hub`.

## Acceptance

- [ ] Building a recipe takes the parts and the fee and yields the item with its tier's socket count (test).
- [ ] A part holding a card is refused, with the reason shown (test).
- [ ] Selling returns the documented share (test).
- [ ] The run sim buys and builds at each Guild House visit by a simple rule, and `run-sim.test.ts` still passes.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`
- [ ] `pnpm test:e2e` passes, with `merchant.spec.ts` covering buy, build and sell.

## Sizing

New system, screen and run-sim rule; rubric: new module (medium), UI (medium), save (low). L.

## Notes for the worker

- Recipes read from the content table the contract names; do not hard-code items in the merchant.
- Changeset: minor.
