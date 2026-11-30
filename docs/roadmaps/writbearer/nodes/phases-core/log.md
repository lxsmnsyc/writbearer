# Log: phases-core

- Map shape for phase 4: the Waystation is its own stage, so doc 17's column 1 is the Waystation and the tomb is column 8. The map has 6 columns: 5 of areas, then the Camp with the stair down. `generateLayerMap` takes a `tomb` flag (default false), so maps of phases 1 to 3 and endless are the same code path as before. Checked against the old code for 8 seeds x 3 depths: byte-identical.
- Phase 4 area indexes run 25 to 30 for map columns 0 to 5 (`goTo` adds 1 in the story's last phase), so `columnOf(index)` matches doc 17 and the tomb is index 31, one less than before (32). `columnAt` in `route.ts` is the inverse, for restoring a run.
- Endless keeps the 8-column map with a boss in every phase; only its biome now follows `repeatOf`.
- No Camp stands before the last Camp in phase 4, since two Camps would be joined. The existing rule that forces a Camp before the boss is skipped there.
- Old tests that spawned a boss by position (`spawnBoss(sim, 2, ...)` meaning the Abbess) now pass the id.
- Columns of phase 4 may hold Events or Camps as in phases 1 to 3, so "5 fight columns" means 5 columns of areas.
- Full suite run with `--testTimeout 60000` after the default 5 s timed out in parallel load on the sim tests (boss.test.ts, bosses.test.ts).
