---
id: item-slots
title: Four or five equipment slots
status: todo
priority: must
type: feature
milestone: hub-items
size: M
risk: medium
verify: pnpm typecheck && pnpm vitest run test/sim/slots.test.ts
exclusive: [e2e-port]
owns:
  - src/sim/unit/gear.ts
  - test/sim/slots.test.ts
  - e2e/inventory.spec.ts
  - docs/roadmaps/writbearer/nodes/item-slots/
shared:
  - src/sim/item.ts
  - src/content/items.ts
  - src/content/spawn.ts
  - src/game/inventory.ts
  - src/game/save.ts
  - src/ui/inventory.tsx
reserves: []
provides: []
depends_on:
  - on: items-design
    kind: contract
    via: items-v2
  - on: strip-item-rolls
    kind: hard
    why: both rewrite the Item type and the inventory panel
added: 2026-12-12
---

# Four or five equipment slots

## Goal

The 8 equipment slots shrink to the 5 slots `contracts/items-v2.md` names: Weapon, Body, Head and 2 trinkets. A new merc starts with its job's weapon base only. Gear in a removed slot moves to the pack on load.

## Context

- `EquipSlot` in `src/sim/item.ts` L6-26; layout in `src/ui/inventory.tsx` L36-46; `starterGear` in `src/content/spawn.ts` L137-145; `equipment` in `MercSave`.

## Acceptance

- [ ] `EquipSlot` matches the contract; the panel shows only those slots.
- [ ] An old save with gear in a removed slot loads with that item in the pack, or the vault when the pack is full (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`
- [ ] `pnpm test:e2e` passes for `inventory.spec.ts`.

## Sizing

One enum and its readers. M.

## Notes for the worker

- Changeset: minor.
