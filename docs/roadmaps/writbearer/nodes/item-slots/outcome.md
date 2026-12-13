# Outcome: item-slots

## Built
- `src/sim/item.ts`: `EquipSlot`, `EQUIP_SLOTS`, `slotFor` and `item.weaponOf` are gone. `ITEM_SLOTS = 4`, `ItemSlot` (a number 0 to 3), `SLOT_INDEXES`. `Unit.equipment` stays a `Map<ItemSlot, Item>` (not the contract's array; accepted, internal) to keep churn small. recipes-shop and card-percent read it as a Map keyed 0 to 3.
- `src/sim/weapon.ts` (new, items-v2 shape): `WeaponTier`, `JobWeapon`, `WeaponLevel`, `weaponOf(job, level)`, `nextWeaponCost`, plus `weaponKindOf`, `hasShield`, `tierDamage`, `tierModifiers`. `Unit.weaponLevel` (null for non-mercs). `recalc` (`sim/unit/gear.ts`) takes damage and matk from the tier; a new recalc source `weapon` adds the tier's armor and block (Vanguard only).
- `spawnMerc` sets tier 1 and equips nothing. `def.starterGear` is no longer read.
- `equipFromPack(..., into?)` and `Game.equip(merc, uid, slot?)`: any non-potion, non-card item goes in the slot asked for, else the first free one, else slot 0 (the replaced item returns to the pack). Job and STR/DEX gates are gone from equip.
- Panel (`src/ui/inventory.tsx`): 4 slots, drop on a specific slot, a Weapon line "name, tier N of 3". Figure (`render/view.ts`, `effects.ts`) reads the weapon kind and shield from the job and tier. Stripper now takes the first worn item; the weapon cannot be stripped.
- Tests: `test/sim/slots.test.ts`; `e2e/inventory.spec.ts` rewritten (not run, no browser).

## Save
- `SAVE_VERSION` 8 to 9. `MercSave.weapon` and `MercSave.items` (length 4, null for empty) replace `equipment`. `readSave` returns null for any other version without a crash, so the title screen shows no Continue and offers a new run (test with a mocked v8 record). The stale record stays in IndexedDB until the next run's save overwrites it.
- Brief's acceptance "old save loads gear as gold" is dropped by the maintainer's 2026-12-13 decision (refuse instead).

## Stubs left
- job-kits: the 7 weapon lines live in `JOB_WEAPONS` in `src/sim/weapon.ts` (numbers from the contract, tier names invented for the Vanguard); they may move into job modules. `def.starterGear` fields and the old weapon/shield/armor bases in `src/content/items.ts` remain.
- hidden-stats: none. Note from hidden-stats: crit, cooldownCut and manaCostCut combine per modifier. `itemModifiers` still emits one modifier per item and per card (nothing pre-summed), and the weapon tier adds its own separate list.
- item-abilities, recipes-shop: nothing. No weapon upgrade at the Guild House (`nextWeaponCost` exists, no purchase or UI); `ItemType`, `usableBy`, `meetsRequirements` and `canSocket` are unchanged.

## Deviations
- Edited outside owned paths: `src/sim/{unit,strip}.ts`, `src/sim/ai/stripper.ts`, `src/game/game.ts`, `src/render/{view,effects}.ts`, `src/content/jobs/sellsword/upgrades.ts` (`heldKind`), tests `loot, cards, deep-church, item-bonuses, lives, save, sets, strippers, uniques, arcanist, arcanist-upgrades, jobs, fork-room-flow, run-sim`.
- `arcanist-upgrades.test.ts` plays the Arcanist bare-handed (the tier-1 staff matk freezes the foe at once and hides buildup).
- `run-sim.test.ts` winning seeds S30/S34 became S2/S11 (no starter gear, tier weapons).
- Weapon-type items in a slot no longer change attack; gear tests that checked that were rewritten around armor.

## Gotchas
- `Unit.weapon` is now only the bare weapon of non-mercs.
- A merc is identified by `hasWeapon(unit.kind)`; a monster with a job's kind would not get a weapon unless spawned by `spawnMerc`.
