# Outcome: guild-hub

## Built
- The Guild House is the hub (`generateGuild` in `src/gen/stage/havens.ts`, `buildGuild` in `areas.ts`): 3 east roads (`ahead: 'fork'`), one per phase. Road k is open only when k is the run's current phase (from `stageIndex`) and `regionKeys >= k`; the others get `closed` plus rubble, and `tick.ts` refuses a closed exit. It has the stall (`stage.town`) and now the vault post and strongbox (`stage.station`).
- A road leads to the phase's first fork room (`buildFirstFork` in `route.ts`: `buildFork` with `g.node = null`, no owed rewards, roads to column 1). Its roads then `goTo(0, k)` (a `kind: 'fork'` stage with `g.node === null`).
- `closeResolution` and a legacy boss `down` exit call `returnToGuild`: `stageIndex` to the next phase's start, new map, Guild House stage, every living merc to full health and mana, then one `persist`. `goDown` is now the tomb only.
- Removed: `generateWaystation`, `buildWaystation`, stage kind `waystation`, Waystation text (HUD, vault panel "Vault", map label, save description).
- Tests: `test/game/guild-hub.test.ts`; `test/sim/waystation.test.ts` now uses the Guild House (file name kept); stage snapshot updated (waystation entries gone, guild hash changed). `e2e/guild-hub.spec.ts` written (not run, no browser); `e2e/waystation.spec.ts` deleted. Changeset `guild-hub.md` (minor).

## Save handling
- No version bump. A saved stage of kind `guild` or `waystation` is rebuilt with `buildGuild` on load (`resumeArea`), so old one-road Guild House saves get 3 roads. An old Waystation save becomes the Guild House at the start of its phase, `node` null, `regionKeys = max(keys, phase)`.
- Pick reopens only when `stageIndex === 0` and the party is under 4 or has no fighter; a Guild House save between phases loads there (tested).
- `g.owed` is not saved, and nothing persists between a clear and the crossing. The save is taken on arrival.
- A saved first fork room (`node` null) resumes there.

## Spots for other nodes
- Item merchant (recipes-shop): free at about (mid.x - 4.5, mid.z + 2.4), west of the stall; no panel, no field (comment on `generateGuild`).
- Consumables stall (ws-stall): the existing stall, `stage.town`, panel `town.tsx`; unchanged.

## Deviations
- Edited outside the lists: `src/game/game/{tick,types}.ts`, `src/game/inventory.ts`, `src/game/game.ts`, `src/gen/{graph,map-rolls/labyrinth}.ts`, `src/gen/stage/types.ts`, `src/render/draw/{hud,light,props/town}.ts`, `src/ui/map.tsx`, `test/gen/{phases,graph,stage-snapshot}.test.ts` and snapshot (text and small edits).
- `?station` option now means the Guild House at the start of that area's phase, with `regionKeys` set to the phase index.
- Not done: Arcana draw, regions (the first fork room offers column 1's areas), covenant at the start still queued when the first road is taken from phase 1.

## Gotchas
- The Guild House uses `stage.index` 0, biome 0 and stream `GUILD_STREAM + phase`.
- The first fork room has `g.node === null` and `stage.kind === 'fork'`; code that reads `here(g)` there gets null.
- Dead mercs stand up in `enter()` (`standAtClear`), so the hub heals all.
