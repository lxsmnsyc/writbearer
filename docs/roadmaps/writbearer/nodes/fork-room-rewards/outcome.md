# Outcome: fork-room-rewards

## Built
- Clear (`checkObjective`, `fight.ts`) no longer queues offers or lays the chest. It notes `g.owed` (`Owed` in `rewards.ts`: reward, bonus met, mutator count, Labyrinth gold share, monster kinds, offer tier and stream). `enter()` in `areas.ts` pays it on entering a fork room (`pay`: `queueOffers`, then `layChest`). Levels still come at the clear.
- Fork room (`src/gen/stage/fork-room.ts`): sets `stage.reward` (first of 6 fixed spots off the roads, no RNG draw), and takes `plan.haven`: `{ camp: true }` (fire, `stage.rest`) or `{ scene }` (Event spot and scenery).
- Route (`route.ts`): an area's exit is always `['fork']` (boss: `down`). In the fork, `aheadOf` gives the next column's kinds, or `['down']` from a map's last column. `eventAhead` is removed. `buildFork` picks the Event from the old Event stream id (`stageIndex + 100*row + 50`), so `eventsSeen` and Event draws are unchanged.
- `exitsOpen`: a fork room with an Event not yet chosen shuts the roads. The Camp does not gate.
- Lives choice, Cards and Gold chests open in the fork as before. Chest prop gains `kinds` (monsters of the area), because the area collapses after the party crosses and a Cards chest could not read `sim.units`.

## Save handling
- No version bump. `owed` is not saved: saves are taken on entering an area, and the fork-entry save already holds the offers (`offers`) and the chest prop.
- Old save with an area whose exit has old roads or an Event/Camp exit (`ahead` is a kind, `event` or `camp`): clear pays at once in the area (no `fork` exit); `joinArea` sends an `event`/`camp` exit to the old Event stage (`inEvent`), then to a fork room (`inFork` and `inEvent` both set, so the fork holds no second Event).
- Tests: `test/game/fork-rewards.test.ts` (roads-and-no-fork pays at clear).

## Deviations
- Edited `test/game/offers.test.ts` (stub stage gets `exits: []`, `sim.units`), `test/gen/phases.test.ts` (last area leads to `fork`), `src/gen/stage/props.ts`, `src/gen/stage/types.ts`, `src/gen/stage.ts`, `src/game/game/state.ts`, `run.ts`, `pickups.ts` (all small).
- `run-sim.test.ts` unchanged and passes (the sim builds stages itself).
- `src/render/draw/light.ts`: a fork room with a fire (`stage.rest`) is lit like a Camp stage.
- Old-save tests: an exit to an Event stage resumes through it to a fork room with no second Event; an exit to a Camp resumes to the stair down.
- e2e not run.

## Gotchas for boss-reward-room
- To pay rewards in a fork room, set `g.owed` before the area is left, or call `pay(g, owed)` yourself from `enter`; `enter` pays only when `g.stage.kind === 'fork'` and `g.owed` is set.
- A fork with no roads: build via `buildFork` with `aheadOf` returning `[]` for that case. Boss exit is still `down` today.
- `Owed` needs a reward spot on the stage; a fork room without `stage.reward` pays offers only.
- `aheadOf` for an `inEvent` legacy node still exists for old saves; do not remove it.
