# Outcome: large-monsters

## Built

- `Unit.large`; `spawn-steps/large.ts` sets it on a `placed` monster when its pack's `large` index names it or `placeOf(kind).size` is large (not a mini-boss, never a call, summon or raise).
- `captains.ts`: `callFollowers(sim, captain, kinds?)` exported (for Last Call); a large captain calls without a count limit, 2 of its area's small monster every 12 s (first at 4 s), at most `BROOD_MOST` = 6 of its calls alive (a call that finds fewer free brings what fits). `followersOf` gives 2 when the pack's `large` is its captain.
- `areaOf(sim)` in `area-spawn.ts`.
- `waves.ts`: `fieldedPair(encounter)` (pair or stand-ins), Horde, Ritual and Ambush waves are swarms of the small monster, odd-indexed waves (every second) led by the large one, and the last wave of an Elite area too; Hunt and Escort mobs are small only; Crowded (`effects` has 'crowded') adds 25%. `placeEliteLarge` puts an elite large pack (large plus 3 small, captain, marked in a Hunt) at the farthest boss spot of an Elite area, and the Vault key goes to it.
- `route.ts`: `pickByEncounter`: no mini-boss in an Elite area; otherwise a quarter of the time, one whose base monster is the encounter's large or small (own or stand-in), from phase 1; once per run as before. `miniBossesBy(kinds)` in `minibosses.ts`, keyed by base monster.
- `rig.ts`: `LARGE_SIZE` 1.5 in `sizeOf` (not for a named mini-boss, which keeps 1.45). `view.ts` passes `large`.
- `test/game/large-monsters.test.ts`: 8 tests.

## Deviations

- Also edited, not in the brief: `sim/unit.ts` (the field), `render/view.ts`, `game/area-spawn.ts` (`areaOf`), `gen/stage/ambush.ts` (sets stage.encounter).
- The large step does not set calls (import cycle); captains do it lazily.
- A plan with no encounter keeps the old rules (waves from packs, mini-bosses by layer, Elite mini-boss), so tests with hand-made plans still work.
- The Crowded id 'crowded' is a guess until area-effects lands.

## Stubs left

- Pair-packs sets `Pack.large`; until then packs ignore the pair, and a large kind in a pack is flagged by its def's size.

## Gotchas

- The elite large pack replaces what the boss hand dealt at the last spot; the boss hand itself still draws as before.

## Rebase onto pair-packs

- Rebased onto batch/writbearer; only `waves.ts` conflicted. Packs now read `Pack.large` directly (no `Reflect.get` on a pack). `waves.ts` costs with `threatOf`, uses `isCrowded` and `leadsElite`, and an Elite-led last wave is led by the large monster, so `kinds[0]` is large. Hunt and Escort mobs hold only small monsters.
- `placeEliteLarge` stays: it replaces whatever pair-packs dealt at the farthest boss spot of an Elite area with an elite large pack, so the spot always holds one.
- Nothing new was built on Ambush waves or affixes; the Ambush stage only sets `encounter`, and the elite large pack takes the existing `rollAffixes`.
- Stubs removed: the three from pair-packs are done.

## Verification

- `pnpm typecheck` and `rtk proxy pnpm lint` clean. `pnpm vitest run --testTimeout 120000`: 112 files, 1153 passed, 1 skipped. `pnpm test:e2e --workers 2`: 25 passed.
- run-sim "one row per phase", wall time under a changing load: batch head 6.8, 12.4, 15.4 s; this branch 9.0, 11.2, 12.3, 12.8, 14.2, 13.3 s. No clear slowdown; the 60 s timeout seen before the rebase was load.

## Size

- Estimated M, actual M.

## Review fixes

- Vault key: `placeEliteLarge` returns its pack and `field.ts` gives it `key = 0` in an Elite Vault (then a mini-boss, then the lair).
- `callFollowers(sim, captain, kinds, capped = false)`: the timer path passes `true`, so only it keeps the 6-alive cap; Last Call's burst is uncapped. The `w.called++` before the cap check is kept on purpose (comment added).
- A mini-boss and its escort are never large, in a pack or a wave: `spawnMiniBoss` wraps its spawns in `spawnPlain` (exported by `spawn-steps/large.ts`).
- `sizeOf` (now exported): large is `LARGE_SIZE` (1.5), a mini-boss 1.45, an elite 1.25; none stack.
- Tests added: cadence and unaware, cap versus burst, escort and wave mini-boss, summon and raise, `sizeOf`, Crowded ratio between 1.15 and 1.35, Elite Horde over 12 seeds, Vault key over 40 seeds, mini-boss once a run. `minibosses.ts` now imports `spawn-steps/large`.
