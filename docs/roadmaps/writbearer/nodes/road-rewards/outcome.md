# Outcome: road-rewards

## Done

- `Reward` is `gold | items | lives`. `REWARDS`, `REWARD_NAME`, the map icon, the signpost text and `BONUS_PAYS` follow. `SAVE_VERSION` is 6, so a save with a removed reward kind is rejected, not converted.
- The fork rule: `rollRewards` still skips a kind taken at the same fork, and a new `settleRewards` map roll (last in `MAP_ROLLS`, so it sees every added road) repairs the clashes the Labyrinth's added roads and fights make. It draws nothing: a clash takes the first free kind, so no later roll moves. It throws if a fork has more roads than kinds. A Labyrinth area counts as a road with its own reward. Over 1000 seeds no fork shows a kind twice (`test/game/road-rewards.test.ts`).
- `REWARDS` in `rewards.ts` has entries for the three kinds. Items pays 2 extra Magic or better items. Lives adds 4 lives to a pool. A met bonus challenge doubles the chest's gold on every kind and adds nothing else. The Elite doubling (`ELITE_TIMES`, `times`) is gone.
- Respite is gone: its entry and revive, `sim.spared` (set in `areas.ts`, read in `death.ts` and `mutators.ts`), and the run sim's Respite heal and note.
- Cards and Materials no longer have a reward entry. Their drops from monsters are untouched.

## Lives, and what `merc-lives` takes over

- `Unit.lives` (0 by default) and `Unit.addLife(n)` in `src/sim/unit.ts`. Saved as `MercSave.lives`.
- The pool of lives not yet given is `GameState.spareLives`, saved as `RunSave.spareLives`. Opening a Lives chest calls `giveSpareLives`, which opens the screen `src/ui/lives.tsx` and pauses the game. `Game.giveLife(i)` gives one life to merc `i`. Closing the screen keeps the rest. A merc's panel shows a button with the lives left, which opens the screen again. There is no pause menu in the game, so the merc panel stands in for it.
- A life does nothing in a fight. `merc-lives` builds: starting lives by rating, spending a life on a fall, the stand-up after 10 seconds and at the clear, the Labyrinth gold `lost()` call, and showing a merc's lives in its panel and on the field. It may move the pool or the screen if it wants lives shown elsewhere.

## Deviations

- `ELITE_TIMES`, the Respite note and `payReward` left `test/support/run-sim.ts`. The run sim no longer heals on a reward, so its phase results shift; the fit nodes retune.
- `docs/design/14-gauntlets.md` still lists the old reward kinds. It is outside this node's files.

## Files outside the owned list

`src/game/game/{rewards,state,run,saving,areas}.ts`, `src/game/game.ts`, `src/game/save.ts`, `src/game/mutators.ts`, `src/sim/{unit,sim}.ts`, `src/sim/mechanics/death.ts`, `src/gen/graph.ts`, `src/gen/map-rolls/index.ts`, `src/ui/{app,map,icons,merc-panel}.tsx|ts`, `src/render/draw/exits.ts`, and tests `item-roll`, `objective`, `recruits`, `run-sim`, `offers` and `test/support/run-sim.ts`. Changeset `.changeset/road-rewards.md` (`minor`).
