# Outcome: boss-reward-room

## Built
- The boss field of phases 1 and 2 has one exit, `fork` (`generateArena` takes `ahead`; `placeExits` lays it). Gating on a live boss now reads `g.boss?.alive` in `tick.ts`, `input.ts` and `render/draw/exits.ts`, not only for `down` exits.
- `checkBoss` (`fight.ts`) no longer queues offers in the field: it levels the mercs and sets `g.owed = oweBoss(g)` (`rewards.ts`: covenant tier, stream `OFFER_STREAM.boss + stageIndex`, `key: true`). `enter()` pays it on entering the fork room: `pay` queues the offers and adds the key, and lays no chest.
- Reward room: `buildFork` with `aheadOf` returning `[]` for a boss node in the fork, `plan.haven = { portal: true }`. `generateFork` adds a `portal` prop (new `PropKind`, drawn in `props/dungeon.ts`) and sets `stage.portal`; no `stage.reward`, `stage.exit` is a spare spot.
- Phase 3 has no boss node, so it has no reward room.

## Keys storage
- `GameState.regionKeys` (0 to 2), saved as `keys` (optional, omitted at 0). The contract names it `GameState.keys`, but that field is the Set of pressed keys, so the field is `regionKeys` (change request: the name). `KEY_NAME` in `rewards.ts` gives "The first key" and "The second key".

## Portal and resolution screen flow
- `visitPortal` (`areas.ts`, called in `tick.ts` after `rest`): bearer within 1.8 of `stage.portal` with no offer open sets `g.resolutionOpen` (pauses the game). `src/ui/resolution.tsx` shows "Contract settled", the key line and a "Go through" button, which calls `Game.closeResolution` -> `closeResolution` -> `goDown(g, false)` (the old descend: next phase Waystation, persist).
- Manual check in a browser not done (no browser run); covered by `test/game/boss-reward.test.ts`.

## Save handling
- No version bump. `keys` is optional (older saves read 0). A save in a boss field before this change has an exit `down`: `checkBoss` sees no `fork` exit and pays offers and key at once, and the exit descends as before. A save in the new reward room resumes there; it does not pay twice (`owed` is not saved; the entry save holds offers and keys).
- Comment at `owed` in `state.ts`: do not persist between a clear and the crossing.

## Deviations
- `regionKeys` name (above). Edited outside the lists: `src/gen/stage.ts`, `src/gen/stage/arena.ts`, `types.ts`, `props.ts`, `src/render/draw/exits.ts`, `src/render/draw/props/dungeon.ts`, `src/game/game/{input,tick,run,saving,rewards}.ts`, `src/game/game.ts`, `.changeset/boss-reward-room.md` (all small).
- Boss pay uses `kind: 'hunt'` in `Owed` only as a placeholder (chest not laid).
- e2e not run.

## Gotchas for guild-hub
- The portal ends in `goDown(g, false)` in `areas.ts` (via `closeResolution`); swap that call for the return to the Guild House. Keys are read from `g.regionKeys`.
- A fork with `stage.portal` has no exits; `stage.exit` is a dummy spot.
- The offer/key payment is tied to `g.owed` on entering the fork; do not persist between boss death and the crossing.
