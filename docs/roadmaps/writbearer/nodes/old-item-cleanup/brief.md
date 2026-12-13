---
id: old-item-cleanup
title: Remove the old gear, Uniques, sets and their code
status: done
priority: must
type: refactor
milestone: hub-items
size: M
risk: medium
verify: pnpm typecheck && pnpm vitest run test/sim/save.test.ts test/sim/compendium.test.ts test/gen/loot.test.ts
owns:
  - src/content/uniques.ts
  - src/content/sets.ts
  - src/gen/loot.ts
  - src/game/compendium.ts
  - src/ui/items.tsx
  - src/render/draw/items.ts
  - test/sim/uniques.test.ts
  - test/sim/sets.test.ts
  - docs/roadmaps/writbearer/nodes/old-item-cleanup/
shared:
  - src/content/items.ts
  - src/sim/item.ts
  - src/game/save.ts
  - src/game/game/state.ts
  - src/game/game/listeners.ts
  - src/ui/compendium.tsx
  - src/ui/icons.ts
  - src/render/sprites.ts
  - src/render/looks/held.ts
reserves: []
provides: []
depends_on:
  - on: job-kits
    kind: hard
    why: tests and the compendium still read the old bases until the new pool and the weapon tiers exist, and both nodes edit src/content/items.ts
  - on: items-design
    kind: contract
    via: items-v2
added: 2026-12-13
spent: 400000
---

# Remove the old gear, Uniques, sets and their code

## Goal

Delete what items-v2 "Existing items and old saves" removes, and the code that only served it, so no dead item path is left: the gear bases, the 8 Uniques, the sets, job and requirement gates, and the per-copy fields of `Item`. Potions, gold, cards and gems stay.

## Context

- Source: `../../contracts/items-v2.md` "Existing items and old saves" and "Left out". Outcomes of item-slots (stubs left), card-percent and job-kits.
- Known dead code: `BASES` gear in `src/content/items.ts` (keep `POTIONS`, `GOLD`, `STARTER_PACK`, `BASE_BY_ID` over the pool and potions); `src/content/uniques.ts` and `sets.ts` with `applySets` calls in `game/state.ts` and `game/listeners.ts`; `usableBy`, `meetsRequirements`, `requirementText`, `checksRequirements`, `Requirements`, `ItemBase.jobs`, `ItemBase.requirements`, `specialOf`, `Item.unique`, `uniqueValues`, `effect`, `piece`, `name`, `bonuses`, `rolls` where nothing live reads them; the unique and set paths in `gen/loot.ts`, `game/save.ts` and `game/compendium.ts` (its `uniques` and `pieces` lists); the unique and set glint in `render/draw/items.ts`; `meetsRequirements` in `ui/items.tsx`; the old weapon, shield and armor `ItemType` members (the contract's `ItemType` is Gear, Gold, Potion, Card).
- Check each candidate with a grep before deleting. A field recipes-shop or the shop UI reads stays. Old icons and sprites of removed bases go with them.
- `SAVE_VERSION` is already bumped by item-slots; do not bump it again, and drop the `uniqueValues` and `piece` fields from the save shape only if the version-9 shape does not need them (they are never written by a v9 run).

## Acceptance

- [ ] `grep -rn "usableBy\|meetsRequirements\|requirementText\|specialOf\|UNIQUE_BY_ID\|PIECE_BY_ID\|applySets" src test` prints nothing, and `src/content/uniques.ts` and `src/content/sets.ts` do not exist.
- [ ] `BASES` holds no weapon, shield, head, body, cloak, boots or accessory base; `BASE_BY_ID` still resolves every pool item, potion, card and gem (test).
- [ ] The compendium lists the pool, potions and cards; its saved data of the old shape loads without a crash (test in `compendium.test.ts`).
- [ ] A v9 save round-trips a merc with items and cards; a v8 save is still refused (existing tests pass).
- [ ] `uniques.test.ts` and `sets.test.ts` are deleted; every other test passes with no edit beyond a removed old-gear fixture replaced by a pool item.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

M. Size medium (about 14 files, mostly deletions), coupling medium (shares `items.ts`, `item.ts`, `save.ts` with finished nodes), blast radius medium (save and compendium), verifiability low (typecheck and grep), uncertainty low.

## Notes for the worker

- Delete, do not leave a deprecated alias. The compiler lists what is left.
- Do not change any number in the pool or any weapon tier.
- Changeset: patch.
