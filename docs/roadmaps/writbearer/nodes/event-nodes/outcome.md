# Outcome: event-nodes

## Done

- `NodeKind` is `combat | elite | labyrinth | boss`. An Event is `MapNode.event` (`EventKind`: `event`, `camp`, `town`) on the area before it. `generateLayerMap` lost its `town` argument and its Camp, Town and Event draws; the shortcuts and the `seenAs` Ambush mask are gone.
- `src/gen/map-rolls/events.ts` (`rollEvents`, `placeEvents`): source columns 1 to 3, chance 25%, 30%, 25% by phase, kind by weight (story 1, Camp 2, Town 2; no Town in phase 3). In the last phase every area of column 4 leads into a Camp, not rolled. `rollEvents` runs after the encounter roll and before the rating's Elite, so a seed's Events are the same at every rating.
- Play: an area with an Event shows one exit (east), to the Event. The party enters the Event stage with the same stage index (no column, no level): `g.node.inEvent`, saved with the node. The Event shows the area's exits. In the tomb phase the Camp's exit is the stair down. Event stages lay out from their own stream (`area + 50`).
- Removed: `src/gen/stage/ambush.ts`, the `ambush` objective and its run code, `HOLDING`, bonus, icon and signpost entries, `test/game/ambush.test.ts`.
- Map panel: a small mark left of a room shows its Event kind.
- `rollLabyrinth` now ends by turning an Elite to a Fight area when a Labyrinth road joins it to an Elite. The extra Elite (`rating-elite.ts`) may use column 4 again.
- `run-sim.ts` meets the Event after each area, and the Camp before the tomb.
- Doc 17 and `src/gen/CLAUDE.md` updated. Changeset `.changeset/event-nodes.md` (`minor`).

## Saves and seeds

- `SAVE_VERSION` is 6. Version 5 and older are rejected, so a save with a `camp`, `event`, `town` or `ambush` area never loads. No other guard needed.
- Every saved seed's map changes: `generateLayerMap` draws differ (no Camp, Town, Event draws), so every roll after it moves. Boss rolls (own stream) keep their draws. The 10 hashes in `area-effects.test.ts` are re-pinned. The step 5 count in `encounter-roll.test.ts` is re-pinned (0 fires; room counts 1554, 1881, 1881).

## Deviations

- **Extra Elite not on every map.** Brief asked for 100%. Measured 201 of 300 phase maps at rating 3 (0.67, test threshold 0.6). The Labyrinth pairs give every area exits to two rooms, so one Elite already on a map leaves no clear Fight area on about a third of maps. Fixing it needs a rule change (the no Elite beside Elite rule or the Elite chance), which is a tuning or design call.
- **Labyrinth pair 100%.** Done: the test needs every path to meet a pair in every Labyrinth column.
- Signpost shows the Event's own kind (Camp, Town, Event) as before, not one generic symbol, and the world landmark (smoke, lights) stays.
- `separateElites` in `labyrinth.ts` is new: Labyrinth roads had been joining two Elites (hidden before by the Camp before the boss).
- Camp heal test: the existing `test/game/rating.test.ts` "Camps by rating" covers full heal and half at rating 7 (the Camp stage rests on `stage.rest`); no new test.
- `station.ts` `rest` lost its Ambush objective check.

## Checks

`pnpm typecheck`, `pnpm lint` (only max-depth warnings in the new test), the brief's verify command, full vitest (1362 passed, 2 skipped) and `pnpm test:e2e --workers 2` (24 passed, on port 5198 because 5199 was held by another process) pass. `e2e/map.spec.ts` no longer expects a Camp in area 4.

## Screenshots

In `/private/tmp/claude-501/-Users-alexis-Documents-GitHub-rpg-slop/39767f02-72ec-42b2-9bd5-8cb8c68bba0e/scratchpad/events/`: phase 1, 2 and 3 maps. The Event marks show left of rooms (the `?` for a story Event, the fire for a Camp). Phase 3's last column rooms each carry a Camp mark. The marks are small.
