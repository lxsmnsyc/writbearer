# Outcome: encounter-looks

## Built

- `src/gen/ruins.ts` (Ruins plan, default export); `Plan` gains `'ruins'`; `Density` and `Layout.gaps` added; `layOut` takes an optional density (grove fill and lone trees; ruins `open`).
- `src/gen/stage/looks.ts`: `lookOf`, `phaseLook`, `bossLook`, `coverOf`, `decorOf`, `scatter`, `layPits`.
- `field.ts` uses the encounter's layout, density, cover, scattered props and pits; `ground.ts` takes the look's patch counts over the phase row; `arena.ts`, `havens.ts` (Camp, Event, Town), `ambush.ts` and `maze.ts` apply looks.
- `test/gen/encounter-looks.test.ts`: 12 tests, 24 seeds per encounter. Patch counts are checked against the row's minimum and maximum. Every objective an encounter lists is checked for reach of exits, sigils, rites, chests, keys, vault doors and recruits; pits and boss arenas too.
- `ground.ts`: a field with a look tries 240 places for a patch, not 60, so cramped bridges and pits still reach the row's minimum. Fields with no encounter are unchanged.
- Snapshot re-recorded: camp, event and town entries moved (first-encounter cover). Fight, objective, boss, ambush, guild and waystation entries did not move.

## Deviations

- Ground: every look's ground equals its phase's, except the Necropolis (flagstone in phase 2). Render reads `LAYERS[biome].ground`, so the Necropolis keeps rock. Fixing it needs a `Stage.ground` field and a render edit, outside owned paths.
- Boss fields take only cover and scattered props; they lay no patches.
- Labyrinth takes only non-blocking props; no ground patches.
- Camp cover prefers tree, pillar, wall, rubble from the look; phase 1 camps edge with house walls, phases 3 and 4 with rubble.
- New prop kind: none. `pit` is chasm cells.

## Verification

- `pnpm typecheck` clean; `rtk proxy pnpm lint` clean; `pnpm vitest run --testTimeout 60000`: 110 files, 1135 passed, 1 skipped (test/gen re-run after the fix round: 120 passed); `pnpm test:e2e`: 25 passed.
