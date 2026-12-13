# Outcome: pick-screen

## Built

- Pick screen `src/ui/pick-screen.tsx`: 6 recruit cards (job figure, spells, traits), toggle pick/unpick with instant state, count and reason line ("Pick N more", "pick a fighter"), Confirm disabled until 4 with a fighter.
- `src/game/game/recruits.ts` now holds `pickProblem` (pure rule), `openPick`, `confirmPick`. Confirm spawns the 4 mercs at the Guild House entrance. `GameState.picking` pauses the game. `Game.setOut()` opens the pick screen from the title (button now "Pick the party"). `Game.recruits`, `pickProblem`, `confirmPick` for the UI.
- Removed: recruit figures, `Wanderer`, `recruiting`, `seeking`, `hire`, `meet`, `recruitAt`, `RecruitDialog`, `OfferCard`, `GUILD_RECRUITS`, `Stage.recruits`. The exit gate (`hasFighter`) stays as a second guard.
- Resume: a save skips the pick screen; a Guild House save whose party is under 4 or has no fighter reopens it and drops its partial party, since no area was entered (`run.ts`).
- Tests: `test/sim/pick-screen.test.ts` (same seed same 6, 4 + fighter rule); `recruits.test.ts` and `no-hiring.test.ts` updated; guild stage snapshot updated. Changeset `.changeset/pick-screen.md` (minor).
- e2e changed (not run, no browser): `e2e/recruit.spec.ts` rewritten, `e2e/support/guild.ts` (`pick`, `confirmParty`, `hire` now picks a party of 4 and confirms), `e2e/compendium.spec.ts` (button name).

## Deviations

- Edited outside owned paths: `src/game/game/{areas,encounter,input,render,tick,types}.ts`, `src/game.ts`, `src/gen/{place,stage}.ts`, `src/gen/stage/types.ts`, `src/ui/offer.tsx`, `test/sim/no-hiring.test.ts`, `test/gen/__snapshots__/stage-snapshot.test.ts.snap`, `e2e/compendium.spec.ts`.
- `StartPicker` and `PickScreen` are default exports (lint rule for single export files).
- `data-recruits` on the canvas now lists the 6 offers (`name/kind:0,0`) while the title or pick screen is up, so `seed.spec.ts` still works; empty afterwards.
- Old saves with `stage.recruits` load; the field is ignored. No SAVE_VERSION bump.

- Also `e2e/CLAUDE.md` (the fighter rule now says pick) and `test/game/pick-resume.test.ts` (resume skips the pick; an empty Guild House save reopens it).

## Gotchas

- The helper `hire` now means pick 4 and confirm.
- The 2 recruits left are gone; the pick is not saved before confirm (a reload at the pick screen starts a new run on the title).
- Full `pnpm test`: only the guild snapshot failed before update.
