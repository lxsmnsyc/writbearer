---
id: strip-item-rolls
title: Remove quality, affixes, item tiers, refine and pack weight
status: done
priority: must
type: refactor
milestone: hub-items
size: M
risk: medium
verify: pnpm typecheck && pnpm test
exclusive: []
owns:
  - src/sim/item.ts
  - src/ui/items.tsx
  - test/sim/item-tiers.test.ts
  - test/gen/item-roll.test.ts
  - test/sim/affixes-to-effects.test.ts
  - docs/roadmaps/writbearer/nodes/strip-item-rolls/
shared:
  - src/gen/loot.ts
  - src/content/items.ts
  - src/game/inventory.ts
  - src/game/save.ts
  - src/game/game/state.ts
  - src/sim/unit/gear.ts
  - src/ui/inventory.tsx
  - test/support/run-sim.ts
reserves: []
provides: []
depends_on:
  - on: strip-crafting
    kind: hard
    why: the smith and Bench that set refine and roll Magic items must be gone first
added: 2026-12-12
spent: 225000
---

# Remove quality, affixes, item tiers, refine and pack weight

## Goal

Items lose their per-copy rolls: no quality (Magic, Rare and the rest), affixes, Rare names, base tiers (Exceptional, Elite), refine, item level or weight. An item is its base plus sockets and cards. Pack weight and the bearer's burden go; the pack has slots only.

## Context

- Source: `docs/design/06-items-inventory.md` "Item rework" (Recipes, Slots: "The pack ... has slots only, no weight").
- Today: `Quality`, `Tier`, `Item` fields in `src/sim/item.ts` L56-156, refine L249-274; `AFFIXES`, `RARE_*`, `TIERS` in `src/content/items.ts`; rolling in `src/gen/loot.ts` `rollItem` L205-273, `pickAffixes`, `tierBase`, `rollElement`; `PACK_WEIGHT`, `HEAVY_SPEED` in `inventory.ts`; `bearer.burden` in `state.ts` L239; weight bar in `src/ui/inventory.tsx` L282-290; `qualityColor` in `src/ui/items.tsx`; `ItemSave` fields in `save.ts` L31-49.
- Uniques and sets: `src/content/uniques.ts` and `sets.ts` stop dropping in `loot-gold-cards`. Leave their tables; `items-design` decides their fate.

## Acceptance

- [ ] `Item` has no quality, affixes, tier, refine, itemLevel or weight; item tooltips show base stats, requirements, sockets and cards.
- [ ] The pack has slots only; nothing slows the bearer by load.
- [ ] `SAVE_VERSION` bumps; an old save's items load as their base with their cards kept.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Deletion through the item type and its readers. M, risk medium for the save.

## Notes for the worker

- Requirements (STR, DEX) stay.
- Changeset: minor.
