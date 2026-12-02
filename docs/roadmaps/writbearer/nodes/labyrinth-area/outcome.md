# Outcome: labyrinth-area

## Done

- `NodeKind` has `labyrinth`. `src/gen/map-rolls/labyrinth.ts` marks one area in each Labyrinth column (phase 1 columns 2 to 4, phase 2 columns 1 to 4, phase 3 columns 1 to 3). It is a `MAP_ROLLS` entry named `rollLabyrinth`.
- A Labyrinth keeps its rolled encounter (look) and road reward. It loses its objective, challenge and mutators, and rolls no area effects (`countFor` returns 0 for it).
- `Objective` no longer has `maze`. `RunKind = Objective | 'labyrinth'` is the type of `Stage.objective`, `ObjectiveRun`, `Bonus` and the HUD. The maze stage is built when `plan.kind === 'labyrinth'`.
- `graph.ts` no longer lays `ambush` (`layAmbushes` removed, `ambush` out of `OBJECTIVES`) and `effects.ts` and `rating-elite.ts` lost their `maze` and `ambush` special cases.
- `clearTier(stageKind)` gives the elite offer for `elite` and `labyrinth`. The level comes from the existing clear path (`topUp`, 2 levels).
- Bonus gold: `LabyrinthGold` in `src/game/bonus.ts`. +50% of the road gold for no merc down, +25% for no trap hit. "Road gold" is the loose gold laid beside the chest (`layChest`). The chest's own gold pile is unchanged. Hazards take a `struck` callback to report a trap hit on the party.
- Icon key `maze` is now `labyrinth`. Signpost and map show the Labyrinth. `?objective=labyrinth` turns every fight into a Labyrinth for playtests.
- Changeset `.changeset/labyrinth-area.md` (`minor`).

## Way-in rule (fix round)

The maintainer's answer: the two choices stand side by side, so a room may show one exit if it leads to both. Built as a pair:

- In each Labyrinth column a Labyrinth area stands in a row next to a fight area. Every area before the column (and the Waystation or Guild House) has an exit to both. A room with one exit on the plan gets a second. Taking the fight does not force the Labyrinth.
- The second road can lead to a room that is not beside it on the plan. `sidesToward` gives up to 3 roads of one room 3 different edges.
- With no two fights in neighbouring rows, a fight area is added beside the Labyrinth (a free cell within 3 steps, at most 3 rooms in the column, never the first column of phase 2 or 3), or an Event beside a fight turns. A Camp or a Town never turns, so a column of only those gets none until `event-nodes` removes them.
- `rollLabyrinth` is the first `MAP_ROLLS` entry, before the encounter roll. It adds roads, and the encounter roll must read every road into a room or a path could meet an encounter twice. The encounter roll gives a Labyrinth its encounter by steps 1 to 4 and skips the objective fit. This is not "after the encounter roll" as the brief and doc 17 first said; doc 17 and `src/gen/CLAUDE.md` now say so.
- Measured over 1000 seeds per phase (51,800 start-to-boss paths): 95.1% of paths meet a pair in every Labyrinth column of their phase, and 93.5% of maps have a pair in every such column. The rest are columns of only Camps, Towns or Events. In a column with a fight the pair always holds.
- The 20 re-roll rule is gone: the pair is drawn once, with no re-roll.
- `SAVE_VERSION` is 5. A version 4 save is rejected.
- TODO in `listeners.ts`: `merc-lives` must call `labyrinthGold.lost()` when a merc falls with a life too.
- TODO in `rating-gen.test.ts` next to the 0.7 threshold, naming `event-nodes`.

## Other deviations

- **Elite and Event.** A Labyrinth turns a plain Fight area; with none in the pair, an Elite; an Event only to pair with a fight beside it or when a fight is added.
- **Ambush stays as a type.** `ambush` remains in `Objective`, with `ambush.ts`, the objective's run code and `seenAs`, because `event-nodes` owns their removal. The map never lays one.
- `clearTier` lost its second argument. `test/support/run-sim.ts` follows (a Labyrinth node is skipped by kind).
- The added fight draws its objective, challenge and reward as a plain fight does, with no mutators.

## Draw order and saved seeds

`rollLabyrinth` draws first after `generateLayerMap`, from the `map` stream. The draws of `generateLayerMap` do not move relative to it. Saved seeds change as follows:

- **Every map:** `generateLayerMap` no longer draws for Ambush laying, and the objective pick no longer includes `maze` or `ambush`. Then the Labyrinth marks, the added fights and roads, and every later roll differ: encounters, the rating's extra Elite and area effects.
- The boss roll has its own stream and does not change.
- Saves of version 4 and older are rejected.

## Files outside the owned list

`src/game/game/{areas,fight,listeners,rewards,route,state,types}.ts`, `src/game/hazards.ts`, `src/gen/map-rolls/{effects,rating-elite}.ts`, `src/gen/stage/types.ts`, `src/gen/map-rolls/encounters.ts`, `src/game/save.ts`, `docs/design/17-phases.md`, `src/gen/CLAUDE.md`, `src/render/landmarks.ts`, `src/ui/app.tsx`, and tests `ambush`, `area-effects` (10 seed hashes), `hazards`, `mutators`, `rating`, `rating-gen`, `place`, `landmarks`, the stage snapshot (objectives list changed) and `run-sim.ts`.

## Checks

`pnpm typecheck`, `pnpm lint`, the brief's verify command and the full vitest run (1319 passed) pass. `pnpm test:e2e --workers 2`: 24 passed (`e2e/save.spec.ts` passes since the rebase onto the batch branch).
