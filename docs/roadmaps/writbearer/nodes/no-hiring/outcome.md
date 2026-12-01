# Outcome: no-hiring

## Done

- Removed the camp wanderer from `src/game/game/areas.ts` and `hiredLevel` from `src/game/game/recruits.ts`. Only the Guild House recruits remain.
- Removed `EventScene.mercLevel`, `cannotHire` and `hire` from `src/content/events.ts` and `src/game/game/encounter.ts`.
- Rewrote the `deserter` Event (id and layers kept). Choices: buy his kit for gold, hand him to the Guild for a bounty, or go on.
- Removed `Stage.recruit`, the `hires` parameter and the fire-side wanderers from `src/gen/stage.ts`, `src/gen/stage/field.ts`, `src/gen/stage/havens.ts`, `src/gen/stage/packs.ts`, `src/gen/stage/types.ts` and `src/gen/place.ts`. The Town no longer has a tavern fire.
- Cleaned comments and the title panel text (`src/ui/offer.tsx`) that mentioned hiring mid-run.
- Added `test/sim/no-hiring.test.ts` (every Event choice keeps the party size, no Town, Camp or field holds a recruit).
- Deleted the mid-run cases in `test/sim/recruits.test.ts`, `test/sim/town.test.ts`, `test/sim/events.test.ts` and `test/gen/graph.test.ts`.
- `e2e/recruit.spec.ts` is unchanged: it has no mid-run case.
- Added `.changeset/no-hiring.md` (patch).

## Not done

- The `hire`, `endTalk` and `onRecruit` code in `src/game/game/recruits.ts` stays, because the Guild House uses it.
- Design docs 01, 05, 11, 12 and the README still mention taverns and mid-run hires. They stay for the `docs-sync` node.

## Files outside the brief's owned and shared paths

- `src/gen/stage.ts`, `src/gen/place.ts`, `src/gen/stage/packs.ts`, `src/gen/stage/types.ts`: they used `hires` or `Stage.recruit`.
- `src/game/game/state.ts`, `src/game/game/types.ts`, `src/render/renderer.ts`, `src/render/draw/labels.ts`: comments only.
- `test/gen/graph.test.ts`, `test/gen/encounter-looks.test.ts`, `test/sim/area-xp.test.ts`: they tested the removed wanderers.

## Uncertain

- After the rebase onto `batch/writbearer` the stage snapshot needs no change. Story hashes are unchanged.
- The deserter's price and bounty (`10 + 5 * level`, `15 + 10 * level`) are first guesses for fit tuning.

## Checks

- `pnpm typecheck`: pass.
- `rtk proxy pnpm lint`: pass.
- `pnpm vitest run test/sim/no-hiring.test.ts test/sim/recruits.test.ts test/sim/town.test.ts`: pass.
- `pnpm vitest run --testTimeout 120000`: 113 files, 1158 passed.
- `pnpm test:e2e --workers 2`: 24 passed, `e2e/map.spec.ts` failed under load and passed when run alone.
