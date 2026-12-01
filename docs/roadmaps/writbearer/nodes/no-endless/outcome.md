# Outcome: no-endless

## Done

- Removed the endless parameters: `AreaPlan.endless`, `MapRollContext.endless`, `repeatOf`, `endlessScale`, the `rollBoss` endless argument and the `ALL` boss list.
- Deleted `src/game/spawn-steps/endless.ts`, its entry in `AREA_SPAWN_STEPS`, the boss scale (`bossScale`, `scaleBoss`, the `scale` argument of `BossDef.spawn`) and `evenly`.
- Removed the mode flag, `chosenEndless`, `GameOptions.endless`, `Game.isEndless`, `Game.setEndless`, the saved `endless` field, `Compendium.reach`, `deepest` and the "Endless: deepest phase" entry.
- Removed the start screen mode choice. The `endless` link parameter is no longer read, so `?endless` and `&endless` start a story run. Share links no longer add `&endless`.
- Removed the endless-only wandering merc (`hires`) from fields, Camps and Towns, since only endless set it.
- Deleted `e2e/endless.spec.ts`. Removed the endless cases from the tests, and added `test/game/no-endless.test.ts`. `e2e/seed.spec.ts` checks that an `&endless` link starts a story run.
- Applied the `endless` step removal to `contracts/area-spawn.md`. Added the changeset `.changeset/no-endless.md` (`patch`).

## Old saves

A save with `endless: true` is rejected: `isSave` (now exported from `src/game/save.ts`) returns false, so the game shows no Resume button and starts a new run. It gives no message. A save with `endless: false` loads as before, and the stored field is ignored.

## Not done, and deviations

- `MonsterOptions.atAreaPhase` stays. The change request lists it for removal, but Events and alarms use it to move a monster to the area's phase, which has nothing to do with endless. The `repeatOf` call inside it is gone.
- I edited `src/gen/stage/havens.ts`, which the brief does not list. It held the `hires` branches of Camp and Town.
- `Stage.recruit` in `src/gen/stage/types.ts` and its use in `packs.ts` stay. Nothing sets it now. Removing it needs the recruit pickup code, which other nodes touch.
- The change request's affix and `effects` lines are not applied. They belong to other nodes.
- `test/gen/__snapshots__/stage-snapshot.test.ts.snap` was updated. The endless entries are gone. The camp and town keys lost the `/false/` part. Three mini-boss hashes changed, because their plans were endless fields and no longer draw for a merc.

## Uncertain

- `Stage.recruit` and the recruit UI path are now dead code. A later node may remove them.

## Checks

- `pnpm typecheck`: pass.
- `rtk proxy pnpm lint`: pass.
- `pnpm vitest run --testTimeout 120000` (full suite, with `-u` for the snapshot above): 113 files passed.
- Verify command: covered by the full run, which passed.
- `pnpm test:e2e --workers 2`: 17 passed, 6 failed under load (map, recruit, seed, shouts, town, waystation). All six pass when rerun alone with `--workers 1`.
