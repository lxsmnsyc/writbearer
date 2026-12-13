---
id: item-slots
title: Four generic item slots
status: done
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
spent: 330000
---

# Four generic item slots

## Goal

The 8 equipment slots become the 4 generic item slots of `contracts/items-v2.md`: any item goes in any slot, no slot kinds. The job weapon leaves the slots and becomes a tier (1 to 3) on the merc, saved as `MercSave.weapon`. A new merc starts with its tier-1 weapon and 4 empty slots. Saves from before this change are no longer valid: bump `SAVE_VERSION` once, refuse the old version without a crash, and let the title screen offer a new run (maintainer, 2026-12-13).

## Context

- `EquipSlot` in `src/sim/item.ts` L6-26; layout in `src/ui/inventory.tsx` L36-46; `starterGear` in `src/content/spawn.ts` L137-145; `equipment` in `MercSave`.

## Acceptance

- [ ] 4 slots that take any item; `EquipSlot`, `slotFor` and slot kinds are gone; the panel shows 4 slots and the weapon tier.
- [ ] An old save loads its gear as gold and its cards in the pack, or the vault when the pack is full (test).
- [ ] `SAVE_VERSION` bumped by one.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`
- [ ] `pnpm test:e2e` passes for `inventory.spec.ts`.

## Sizing

The slot model, the weapon tier and the save loader. M.

## Notes for the worker

- Changeset: minor.
