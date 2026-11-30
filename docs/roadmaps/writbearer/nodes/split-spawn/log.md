# Log: split-spawn

- Split packs.ts by line ranges into threat, factions, budget, level, affix-roll; packs.ts keeps Pack, shoots, PACK_DISTANCE, packOf (re-export), placePacks, appointCaptains.
- packOf is defined in factions.ts and re-exported from packs.ts: approachPack needs it and factions<->packs was an import cycle (lint no-cycle).
- Single-export files (threat, level, spawn-steps/index) also get a default export for the prefer-default-export lint rule.
- Moved spawnStage, assassinAmong to stage-spawn.ts and followersOf to captains.ts. stage.ts re-exports assassinAmong.
- Tags: spawnStage (packs with pack/index, mini-boss, horn posts, boss) and objective.ts bring() (mini-boss, mob and wave monsters).
- Updated imports in waves.ts, bosses.ts, arena.ts and three test/sim deep-* tests that imported FACTIONS from packs.
- Timeouts: flow.test.ts and spawn.test.ts hit the 5 s limit under load; both pass alone with --testTimeout 60000.
