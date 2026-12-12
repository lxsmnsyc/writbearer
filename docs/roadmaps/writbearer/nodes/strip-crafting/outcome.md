# Outcome: strip-crafting

## Built
- The Guild stall panel (`src/ui/town.tsx`, "The Market") is market only: buy potions, sell items. `src/game/town.ts` keeps `WARES`, `buy`, `sellValue`, `sell`. `buy` and `sell` now live in `station.ts` (was `smith.ts`).

## Removed
- Files: `src/game/game/smith.ts`, `src/content/materials.ts`, `src/content/recipes.ts`, `test/sim/town.test.ts`, `e2e/town.spec.ts`.
- `EventKind 'town'`, `generateTown`, `?town` option, Town map labels, landmark, light, sign text.
- `Pack.materials`, the inventory pouch row, material and smith/bench/town icons, props `well`, `anvil`, `bench`, `chapel` (and their drawings).
- Smith, refine, socket, craft, salvage code in `town.ts` and `Game`.
- Event rewards: Penitents' alms now raise merc morale by 5 (was a Blessing); the cellar gives gold only (no iron).

## Save handling
- `RunSave.materials` is optional and ignored on load; new saves omit it. No version bump. Test in `test/sim/save.test.ts`. Old maps regenerate from the seed, so a saved run's future Town Events become Camps or story Events.

## Event weights
- `KIND_WEIGHT` is `{ event: 1, camp: 2 }` in every phase (was event 1, camp 2, town 2 in phases 1 and 2). Draw total changes 5 to 3 in phases 1 and 2, so phase 1 and 2 Event rolls shift. `event-nodes` test updated; `area-effects` phase-1 hashes (1:0, 99:0, 1234:0) and the stage snapshot (town entries) updated.

## Deviations
- Edited outside owned paths: `src/gen/stage/props.ts`, `src/render/*`, `src/content/events.ts`, `src/ui/icons.ts`, `src/ui/map.tsx`, `src/ui/inventory.tsx`, `src/game/game.ts`, `types.ts`, `input`-adjacent tests (`landmarks`, `no-hiring`, `phases`, `stage-snapshot`, `events`, `item-roll`, `run-sim`, `area-effects`).
- Removed the item-roll test "fires CheckItemRoll for a bench recipe" (the bench is gone) and the run-sim Town visit and its test (the sim no longer buys draughts).
- `e2e/town.spec.ts` removed, no market spec written (geometry of the Guild stall not verifiable without running e2e). E2E not run. `e2e/recruit.spec.ts` comment only.
- `grep refine`: `item.refine`, `refinable`, `MAX_REFINE`, refine modifiers and names stay in `sim/item.ts`, `gen/loot.ts`, `ui/items.tsx`, `save.ts`, and `sellValue`.

## Gotchas for strip-item-rolls
- `sellValue` still reads `item.refine`; `Item.refine` is saved and shown. Remove them together, keep `refine` optional in `ItemSave`.
- Run-sim seeds may flip with the lost Town draught buys; known gen timeouts (encounter-looks, pair-packs, wave-reach, labyrinth-area) fail under load.

## Tests after the rebase onto fork-room-stage
- `test/sim/town.test.ts` is deleted. The market is covered by `test/sim/market.test.ts` (buy a potion, refuse without gold, sell an item) and `test/sim/strippers.test.ts` (sell, sellValue).
- A saved stage holds the whole `Stage`, so an old save can hold a Town stage or an exit whose `ahead` is `'town'`. `resumeArea` (`src/game/game/run.ts`, `dropTown`) turns them into a Camp without a market spot. Test in `test/game/fork-room-flow.test.ts` (also loads a save with `materials`). The save keeps no townOpen/townMet flags.
- Conflicts in the rebase: `src/gen/stage.ts` (kept `generateFork`, dropped `generateTown`) and `test/render/landmarks.test.ts` (kept `fork`, dropped `town`).
- Removed a stray `src/ui/icons.ts-E` backup file committed by mistake.
