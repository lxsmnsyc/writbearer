# Outcome: merc-lives

## Done

- Start lives follow the rating (`rulesFor(rating).lives`). `startLives(sim)` in `src/game/lives.ts` is read by `spawnParty` and the Guild House `join`.
- A fall with a life spends it. `src/sim/mechanics/death.ts` sets `Unit.standIn` to `STAND_UP_TIME` (10 s, one constant in `src/sim/lives.ts`) less `Unit.standSooner`, never under `MIN_STAND_UP` (2 s). A tick listener there counts it down and calls `Unit.standUp()`.
- `Unit.standUp()` is the one revive path with the raise checks left out (`revive(unit, 1, true)`): full health, mana kept, torn flag cleared.
- A merc's body is never torn (`death.ts`), so a fallen merc stays drawn and always stands up. Monster bodies tear as before. The `restless` mutator now takes monster bodies only.
- A merc with no life stays down. `standAtClear(g)` (`src/game/lives.ts`) stands up every merc still down, fully healed. It runs at the end of `levelMercs` (objective done, boss down, failed Escort drained), so the new level counts in the health. `enter` also calls it outside the tomb as a safety.
- Every fall adds 1 soul and calls `bonus.lost()` and `labyrinthGold.lost()` (the TODO in `listeners.ts` is gone). `noLosses` still fails on any fall.
- The bearer has no lives; its death ends the run as before.
- Tomb: a merc with no life stays down. `endFinale` does not call the fight lost while a merc waits to stand up.
- Pale Choir set: the 3-piece bonus is back as "a merc wearing a piece stands up `CHOIR_STAND_UP` (4) seconds sooner" (`content/sets.ts`, `SetBonus.standUp`, set on `Unit.standSooner` by `applySets`).
- Saves: `lives` is always written. A save with no `lives` gives the rating's start lives (`loadMerc(..., startLives)`). A merc saved as down or torn loads standing at full health.
- Screens: party bar shows lives and "Down, up in Ns" or "Down until the area is cleared"; the merc sheet has a lives chip; a fallen merc shows its seconds or "Down" on the field (`drawStandUps` in `render/draw/hud.ts`).
- Tests: `test/sim/lives.test.ts`, `test/game/merc-lives.test.ts`. Changeset `merc-lives.md` (minor).

## Deviations

- `SAVE_VERSION` stays 7. `lives` is an optional field, so version 7 saves load.
- Old tests changed: `corpse`, `creditor` (tears its merc by hand), `save` (a down merc loads standing), `sets` (title).
- Files outside the brief: `src/game/stage.ts`, `game/recruits.ts`, `game/run.ts`, `game/tomb.ts`, `game/areas.ts`, `game/mutators.ts`, `src/render/renderer.ts`, `src/ui/app.tsx`, `src/ui/merc-panel.tsx`, `src/content/sets.ts`, `src/sim/unit/combat.ts`.
- `heal.ts` needed no change.

## Left for other nodes

- `creditor-retune`: `reveal` still raises any untorn fallen merc (including one waiting on a life) as a monster. Souls and the tomb rule are its.
- `run-sim-3`: `test/support/run-sim.ts` does not stand up the fallen at a clear; the S12 test stays skipped.
- Stand-up time and the Choir bonus are first guesses.

## Review fixes

- `reveal` (`src/content/creditor.ts`) raises no fallen merc and switches no party merc to the monster side. `Reveal.raised` is gone, with its tomb notice. In the tomb a merc with a life stands up after its timer; one with none stays down. The creditor test no longer expects two raised mercs to make the fight harder; `creditor-retune` retunes it.
- `standUp` puts the merc on the nearest open floor clear of enemy zones and enemy traps (rings out to 8 tiles), or beside the bearer if none is near. Stage hazards (spikes, vents) belong to the game layer and are not checked.
- `SAVE_VERSION` stays 7.

## Open question for the maintainer

Broken-morale desertion (`src/game/wages.ts`) still removes a merc for good. That sits against "no permanent merc death". Left as is.
