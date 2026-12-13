---
id: recipes-shop
title: Recipes and the Guild House item merchant
status: done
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
spent: 450000
---

# Recipes and the Guild House item merchant

## Goal

The Guild House item merchant sells Base items and builds recipes, as DotA 2: each item has one recipe of exact parts plus a gold fee (`contracts/items-v2.md`). The shop lists the pool grouped by role (12 components, 13 pairs, 15 finished items) and sells each party merc's next weapon tier for gold. Sockets fall with tier (3, 2, 1). An item with cards in it cannot go into a recipe. Items sell back for 50%, or 100% in the visit of purchase. The merchant opens only at the Guild House. This node also sets `START_GOLD` by the run-sim measurement in the contract's "Gauging start gold".

## Context

- Source: `docs/design/06-items-inventory.md` "The shop", "Recipes". Contract: `../../contracts/items-v2.md` (recipe types and the content table).
- Guild House spot for the merchant: left by `guild-hub`.

## Acceptance

- [ ] Building a recipe takes the parts and the fee and yields the item with its tier's socket count (test).
- [ ] Buying a weapon tier takes its gold and raises `MercSave.weapon` (test).
- [ ] A part holding a card is refused, with the reason shown (test).
- [ ] Selling returns the documented share (test).
- [ ] The run sim buys and builds at each Guild House visit by the contract's buy rule, and `run-sim.test.ts` still passes.
- [ ] `START_GOLD` is set by the 48-seed measurement in the contract; the table of candidates and results is in this node's outcome.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`
- [ ] `pnpm test:e2e` passes, with `merchant.spec.ts` covering buy, build and sell.

## Sizing

New system, screen and run-sim rule; rubric: new module (medium), UI (medium), save (low). L.

## Notes for the worker

- Recipes read from the content table the contract names; do not hard-code items in the merchant.
- Changeset: minor.
