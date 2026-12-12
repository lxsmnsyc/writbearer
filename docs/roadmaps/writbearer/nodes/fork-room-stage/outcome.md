# Outcome: fork-room-stage

## Built

- Stage kind `fork` (`src/gen/stage/fork-room.ts`, built on `smallField`): safe, phase ground, edge trees, one signposted exit per road. `Ahead` gains `'fork'`.
- Route (`src/game/game/route.ts`): `GameState.node.inFork` (saved). Area exit: `['fork']`, one side east, no fight signposts. In the fork: the old road list (kinds, fights, sides) of the next column. `buildFork` draws layout from `Stream.Layout` id `4000 + stageIndex + 100*row`; map and area streams are untouched.
- `joinArea` (`areas.ts`): area -> fork sets `inFork`; Event -> fork too (drops `inEvent`); fork -> `goTo` next area. The behind-area collapse is the existing one.
- `SAVE_VERSION` stays 8: `node.inFork` is optional, so a v8 save loads (read as false). `joinArea` branches on the exit's `ahead === 'fork'`, so a v8 save's area with old roads still takes them. A save inside a fork resumes there (stage and node are saved whole).
- Signpost text, HUD place name and landmark entry for `fork`.

## Deviations

- Event areas: area -> Event -> fork (was Event -> roads). `test/gen/event-nodes.test.ts` assertion changed to match. The phase-3 Camp is unchanged (area -> Camp -> down, no fork).
- Edited outside the owned and shared lists: `src/render/landmarks.ts` (Record<Ahead> needs `fork`), `test/render/landmarks.test.ts` (kind list), `src/render/draw/hud.ts` (place name `Fork`).
- `test/game/fork-room-flow.test.ts` (extra file) drives a real GameState with a mocked renderer: collapse behind, save and load in a fork, v8 save accepted.
- No stage-snapshot change: the snapshot builds plans directly.

## Gotchas for fork-room-rewards

- Rewards should queue where `joinArea` enters a fork (both from area and from Event). Area clear logic (`prize`, bonus) uses `here(g)` only when the stage has an objective; the fork has none, so it is null there.
- `eventAhead` is false while `inFork`; the Event stands before the fork, so moving it into the fork means changing `joinArea` and `eventAhead`.
- Boss areas and last-column areas of phase 3 get no fork (exit stays `down`).
- Not tested: a run-sim walk through forks (run-sim builds stages itself, ignoring the route).
