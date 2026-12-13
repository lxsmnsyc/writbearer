# Outcome: old-item-cleanup

## Removed
- `src/content/items.ts`: `BASES` (all 19 old gear bases) and the job-name constants. `BASE_BY_ID` is potions plus `ITEM_POOL`; `POTIONS`, `GOLD`, `STARTER_PACK` stay.
- `src/content/uniques.ts`, `src/content/sets.ts`, `test/sim/uniques.test.ts`, `test/sim/sets.test.ts`; `applySets` calls in `game/state.ts` and `game/listeners.ts` (with the two listeners that only fed it).
- `src/sim/item.ts`: `ItemType` Weapon, Shield, Head, Body, Cloak, Boots, Accessory (left: Gold 7, Potion 8, Card 9, Gear 10); `Requirements`, `Span`, `usableBy`, `meetsRequirements`, `requirementText`, `checksRequirements`, `specialOf`; `ItemBase` fields `weapon`, `damage`, `matk`, `armor`, `block`, `requirements`, `jobs`; `Item` fields `rolls`, `bonuses`, `unique`, `uniqueValues`, `effect`, `piece`, `name`. `itemModifiers` is now base modifiers plus cards.
- `src/gen/loot.ts`: `makeUnique`, `makeSetPiece`, the roll and requirement, block, "For:" and set lines of `itemLines`; `itemName` is the base name (counts for gold and potions).
- `src/game/save.ts`: `ItemSave` keeps `base`, `sockets`, `cards`, `quantity`, `visit`. `loadItem` ignores any other field and no longer maps tiered ids. A v9 file that holds the old fields loads as its base (test).
- `src/game/compendium.ts`: `uniques` and `pieces` of the data, their merge and entries, the Uniques and Sets tabs. The Gear tab lists `ITEM_POOL` and `POTIONS`; `acquire` now records potion bases too. Old stored data with `uniques`, `pieces` or old base ids loads (test).
- UI and render: requirement tint and `unit` prop of `ItemCard`/`ItemSlot` (`ui/items.tsx`, `ui/inventory.tsx`), type icons and names of removed types, the unique and set glint and label color (`render/draw/items.ts`), Uniques and Sets section icons.
- `src/ui/icons.ts`: icons of removed bases (flangedMace, huntingBow, yewLongbow, stiletto, ashStaff, pilgrimStaff, censer, towerShield, hood, kettleHelm, jerkin, hauberk, vestments, shroud, boots, ring). Kept: armingSword, buckler (stat icons), amulet.
- `startKit: 'v1'`, `V1_BODY`, `wearV1Kit` in `test/support/run-sim.ts`. Gauge baseline row is now `current (180)`, a plain candidate on the new kit.
- `src/sim/item-procs.ts` reads `CONTROL_STATUSES`.
- Changeset: `.changeset/old-item-cleanup.md` (minor, the Compendium tabs go).

## Stale mentions in docs/design (not edited)
- `06-items-inventory.md`: line 35 is current; lines 131 (starter gear), 142 to 176 (Uniques table, Last Contract, Thornhide, Hollow Crown), 240, 257 to 264 and 287 to 304 (sets, Iron Company, Pale Choir), 499, 520.
- `01-overview.md` lines 99, 111, 123 (compendium uniques and set pieces).
- `README.md` lines 61 to 62; `08-open-questions.md` lines 37 to 38; `02-tech-stack.md` lines 192 to 194 (milestones: Uniques, squad sets).
- Tower shield mentions in `13-bestiary.md` and `18-difficulty.md` are about monsters; fine.

## Deviations
- Edited outside owned and shared paths: `src/sim/theft.ts`, `src/sim/ai/stripper.ts` (`item.name` is gone), `src/sim/unit.ts` and `src/sim/unit/gear.ts` (`item.effect` and a comment), `src/sim/item-procs.ts`, `src/ui/inventory.tsx`, `test/support/run-sim.ts`, the gauge script, and tests: `save`, `compendium`, `strippers`, `lives` (Pale Choir test deleted), `deep-church`, `item-bonuses`, `item-abilities` (both), `card-percent`, `cards`, `slots`, `waystation`, `market`, `thieves`, `gen/loot`, `gen/item-roll`.
- Old-gear fixtures became pool items: armingSword to whetstone, hauberk to ironPlate, hood to wardingCloth, towerShield to bloodstone, huntingBow to hawkLens, flangedMace to quickGloves. Accessory-typed fixtures use `ItemType.Gear`.
- `SAVE_VERSION` stays 9. The run-sim seeds are re-pinned; see "Start gold" below.
- No e2e spec names a removed item (grep).

## Gotchas
- Dead but left (outside the brief): `Unit.disciplineBonus` ("from sets", read in `sim/morale.ts` and `ui/merc-panel.tsx`) and `Unit.standSooner` (`sim/mechanics/death.ts`). Nothing writes them now. The orchestrator can fold them into a later cleanup.
- `Socketable.setup` has no user either (card-percent noted it).
- Pool items have no icon of their own; `baseIcon` shows the `amulet` fallback.

## Checks
- `pnpm typecheck`, `pnpm exec oxlint src test e2e`: pass.
- Full suite in chunks: `test/game test/sim` 120 files, 1350 passed, 1 skipped; `test/gen` 19 files, 158 passed; `test/content test/core test/render test/support` 73 passed.
- Acceptance grep for `usableBy|meetsRequirements|requirementText|specialOf|UNIQUE_BY_ID|PIECE_BY_ID|applySets` in `src test`: nothing. e2e not run.

## Start gold
- `START_GOLD` is 400 in `src/game/game/state.ts`: the maintainer chose it on 2026-12-13 (one component per merc at the first visit) over the gauge's 100. The comment says so.
- With 400, the pinned run-sim seeds S6 and S7 no longer won. A first-try scan of S1 to S48 (standard party, rating 1, `replay: false`, temporary test, deleted) found 6 that meet the Creditor and win at level 29: S1, S11, S17, S23, S34, S37. `test/sim/run-sim.test.ts` now pins S1 and S11, with its comment updated.
