# Outcome: recipes-shop

## Built
- `src/game/recipes.ts`: the merchant's rules. `priceOf`, `partsOf`, `buildsInto`, `costToBuild`, `shopGroups` (components, then Tank, Support, Damage, Caster, Control; an item of two roles shows in both), `makeItem`, `buyComponent`, `buildItem`, `sellPrice`, `sellItem`, `nextWeapon`, `buyWeaponTier`. Every lookup reads `ITEM_POOL`; nothing names an item.
- `src/game/game/merchant.ts`: walk-up panel (`visitMerchant`, `closeMerchant`), `visitOf(g)` (the Guild House visit, `phaseOf(stageIndex) + 1`, 0 away from it), and `buy`, `build`, `sell`, `raiseWeapon`, which refuse away from the Guild House. `Game` gains `closeMerchant`, `merchantVisit`, `buyItem`, `buildItem`, `sellItem`, `raiseWeapon`.
- `src/ui/merchant.tsx` (panel "Merchant"): merc picker, the merc's weapon row with the next tier's cost, the pool by group with Buy (price) or Build (gold still owed), and a "Sell back" list of the merc's worn pool items and the pack's. Refusals show in the notice line.
- Guild House: a second stall at the spot guild-hub left, (mid.x - 4.5, mid.z + 4), and `Stage.merchant` at (mid.x - 4.5, mid.z + 2.4). Pushed last with a fixed seed, so no draw moves; the guild stage hashes change.
- `src/sim/item.ts` (additive): `ItemType.Gear = 10`, `ItemTier`, `SOCKETS`, `SELL_SHARE`, `ItemRole`, `Recipe`; `ItemBase` gains `tier`, `price`, `recipe`, `roles`, `modifiers`; `Item.visit`; `canBuildFrom`; `itemModifiers` adds `base.modifiers`.
- Tooltips: `itemLines` lists `base.modifiers`; `describe` in `src/gen/loot.ts` names the new stats, heals, and `Category.Kind` amplify and reduce.
- Save: `ItemSave.visit` (optional). No version bump.
- Tests: `test/game/recipes.test.ts` (14). `e2e/merchant.spec.ts` written, not run (no browser).
- Changeset: `.changeset/guild-house-item-merchant.md` (minor).

## Rules as coded
| Rule | Code |
|---|---|
| Buy | Tier 1 only, at `price`. Goes on the chosen merc's first free slot, else the pack. A pair or finished item bought plain is refused ("built, not bought"). |
| Build | Exact parts by id. Parts are taken from the merc's slots first, then the pack. A card-free copy is preferred. Fee is paid from the pack. The item takes the slot of the first worn part, else a free slot, else the pack. |
| Card in a part | When the only copies of a part hold cards: "The Whetstone holds a card, so it cannot go into a recipe." Nothing is taken. |
| Missing part | "The Blade Ring needs a Quick Gloves." Nothing is taken. The Build button shows `costToBuild` (fee plus full price of each part not held). |
| Sockets | `SOCKETS[tier]`: 3, 2, 1, set by `makeItem`. |
| Price | `priceOf`: plain price, or fee plus parts all the way down: 100, 300, 600. |
| Sell-back | `sellPrice`: full price when `item.visit` equals the current visit, else `floor(price * 0.5)`. Cards in it are lost. Only pool items (`ItemType.Gear` with a tier) are bought back. |
| Market stall | `sellValue` (`src/game/town.ts`) pays half for a pool item, never the full refund. Old bases keep the placeholder. |
| Weapon tier | `buyWeaponTier`: cost from `nextWeaponCost` (200, then 400), raises `Unit.weaponLevel`, `recalc`. Saved as `MercSave.weapon` already. Refused at tier 3 or short of gold. Not sold. |

## Run sim
- `visitShop(pack, mercs, visit)` in `test/support/run-sim.ts`: each round, merc by merc, one step toward its aim (`AIMS`: Vanguard and Warden Briar Plate, Sellsword Reaver's Fang, Ranger and Duelist Executioner's Edge, Arcanist Sorcerer's Crown, Cleric Hymnal), then weapon tier 2. A step is the cheapest missing part, recursing, or the build fee when all parts are worn. Rounds go on until no merc can pay. Then the market buys healing draughts with what is left, as before.
- "Cheapest missing part" taken literally: a Vanguard buys Iron Plate for Briar Plate itself, then Iron Plate for Spiked Plate.
- `run-sim.test.ts` "plays the three phases and the tomb": the pinned seeds S2 and S11 no longer win once the sim buys items. A first-try scan of S1 to S48 with the standard party (Vanguard, Ranger, Cleric), rating 1, found 7 that meet the Creditor: S4 (level 27, it skips an area), S6, S7, S26, S28, S34, S47 (level 29). All 7 won. The test now pins S6 and S7.
- New options: `startGold` and `startKit: 'v1'` (each merc wears its old starter body armor, no item buys). New result field `goldLeft`.

## START_GOLD
Not set. `START_GOLD` stays 180 in `src/game/game/state.ts`, with a TODO. The measurement is not finished.

- Tool: `nodes/recipes-shop/gauge/gauge.mjs`. Run it as `node docs/roadmaps/writbearer/nodes/recipes-shop/gauge/gauge.mjs "$PWD" 48 [names]` from the repo root. It plays `simulateRun` with phases 1, rating 1, `replay: false`, seeds S1 to S48 over the 4 parties of `run-sim.test.ts` (192 runs a candidate, about 1 s a run).
- "Gold at visit 2" is `goldLeft` after phase 1, over the runs that beat the boss. The market spends what is left after the buy rule on potions, so this is phase 1's income.
- Done so far:

| Candidate | Runs | Phase 1 beaten | Mercs lost (mean) | Gold >= 400 at visit 2 (of beaten) | Mean gold at visit 2 |
| --- | --- | --- | --- | --- | --- |
| baseline v1 (180) | 192 | 69.3% | 1.78 | 100.0% | 1282 |
| 100 to 600 | not run | | | | |

- A 4-run smoke at S1 gave 600: 50% beaten, the same as the baseline on those 4 runs.
- The gold criterion passes for any candidate (phase 1 pays about 1,280). The beat share within 5 points of 69.3% decides.
- The pool holds the 12 components and the 5 pairs the buy rule needs, so phase 1 can be measured now. Phases 2 and 3 need job-kits' full pool and abilities.

## What job-kits must add
- The other 8 pairs and 10 finished items in `ITEM_POOL` (`src/content/items.ts`). Stubs are marked `STUB (recipes-shop)`.
- An `ability` on each of the 5 finished items here (Hymnal, Briar Plate, Reaver's Fang, Executioner's Edge, Sorcerer's Crown). They have stats and hidden stat only.
- Contract tests on the full pool (each role 3 finished items, every finished item one ability).
- The old `BASES` gear is still in `src/content/items.ts`. Old gear in a save loads; the merchant does not buy it back.

## Deviations
- `priceOf`, `buildsInto` and `costToBuild` live in `src/game/recipes.ts`, not `src/sim/item.ts`: they read the pool in `src/content/items.ts`, which imports `item.ts`. `costToBuild` takes `{ pack, merc }` in place of an item list.
- Content is `ItemBase` with optional pool fields, not a new `ItemDef`. `START_GOLD` stays in `src/game/game/state.ts`.
- Edited outside owned and shared paths (small): `src/game/town.ts`, `src/gen/loot.ts`, `src/gen/stage/types.ts`, `src/game/game/{state,types,tick,input}.ts`, `src/game/game.ts`, `src/ui/items.tsx`, the stage snapshot.
- Baseline for the gauge: the v1 starter weapons are now the tier-1 weapon, so `startKit: 'v1'` adds only the body armor.

## Gotchas
- `visitOf` is 0 outside the Guild House, so `sellPrice(item, 0)` is always the half price.
- The merchant panel is a separate stall from the market stall (`stage.town`); both pause the game.
- e2e `walkTo` steers by `data-bearer` with D = (+x, -z) and S = (+x, +z); it was not run.
