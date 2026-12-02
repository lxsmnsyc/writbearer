# Outcome: fifth-round

## Verdict

All six fifth-round rules hold on `feat/fifth-round`. Four needed code: no desertion, no Silence, restless dead from monster bodies only, and item level from the fight area. Two already held and got a test or a doc change only: unhired recruits leave, and no Lore road reward.

## Rules

| Rule | Code or test only | Test that fails on `batch/writbearer` |
|---|---|---|
| 1. No desertion | Code | `test/sim/waystation.test.ts` "never cost the party a merc", and `e2e/waystation.spec.ts` (the wage note) |
| 2. Unhired recruits leave | Test only | None can fail: the rule already held. `e2e/save.spec.ts` checks the recruits are gone after the Guild House and after a reload |
| 3. No Silence | Code | `test/game/alarms.test.ts` "the Silence" (2 tests) |
| 4. Restless dead from monster bodies | Code | `test/game/mutators.test.ts` "nothing rises from a merc’s or a refugee’s body" |
| 5. Item level from the area | Code | `test/game/item-level.test.ts` (chest items), `test/sim/area-xp.test.ts` (3 tests on drops) |
| 6. No Lore road reward | Docs only | None can fail: no Lore reward exists in code. The existing test "road rewards are Gold, Items or Lives" in `test/game/road-rewards.test.ts` covers it |

I ran the new tests against `batch/writbearer`'s `src/` (`git checkout batch/writbearer -- src`): 8 of them fail there, and all pass here.

### 1. No desertion

- `desert()` is gone from `src/game/wages.ts`, and `leave()` in `src/game/game/areas.ts` no longer calls it.
- The weakening is the effect the morale code already had: Broken morale keeps 50% of Discipline in a fight (`FACTOR` in `src/sim/morale.ts`), so the merc follows fewer target priorities. No new mechanic.
- The Waystation's wage note (`src/ui/station.tsx`) now says a merc whose morale breaks "follows fewer orders". The HUD comment in `src/render/draw/hud.ts` no longer names desertion.
- The `deserter` Event in `src/content/events.ts` stays. It is a sellsword of another escort, not a merc of the party, and it hires on with no one.

### 2. Unhired recruits leave

- Held already. `beginArea` sets `g.wanderers` from the stage's recruits, which only the Guild House has, and `g.starting` is rolled only at the Guild House.

### 3. No Silence

- Removed from `Objective`, `OBJECTIVES`, `OBJECTIVE_NAME`, `CHALLENGES`, `objectivesFor` (`src/gen/graph.ts`), the encounter fit (`src/gen/map-rolls/encounters.ts`), horn placing (`src/gen/stage/objectives.ts`), `ObjectiveRun` (`src/game/objective.ts`), `SWIFT_TIME` and `Bonus` (`src/game/bonus.ts`), the signpost text, the icon, and the sim's objective goal.
- The Silent challenge went with it, since only the Silence rolled it. `Bonus.blown()` is gone, and `soundAlarms` no longer calls it.
- Horn posts and Horn-Bearers stay for the Alarmed mutator and the Horn of the Road.
- The Rift Road's maps change, so `SAVE_VERSION` is 8. Two old tests that pinned version 7 now check at least 7.
- The stage snapshot lost the 3 Silence cases. The `lastHerald` case now pairs with a Hunt, since it picks its objective from `OBJECTIVES` by index.

### 4. Restless dead

- `src/game/mutators.ts` now raises only `Side.Monster` bodies. Merc bodies already never rose. A refugee's body (`Side.Ward`) rose before this change.

### 5. Item level

- `lootLevel(g)` in `src/game/game/listeners.ts` is now `itemLevel(g.stageIndex)` for every item, a boss's and a mini-boss's too.
- A chest's items (`src/game/game/pickups.ts`) take the same level, not 2 above it.
- Event equipment (`src/content/events.ts`) rolls at `scene.level`, the area's item level, not 1 or 2 above it. The Dead Bearer's gold keeps its `+ 2`. Test: "Event equipment" in `test/sim/events.test.ts`.
- A later area of a phase already had a higher item level than its first, since `itemLevel` is 2 plus the area's index.

### 6. No Lore road reward

- Road rewards were already Gold, Items and Lives (`REWARDS` in `src/gen/graph.ts`). No Lore story text existed to move into an Event. Doc 14 no longer keeps a Lore reward open.

## Choices I made

- **Item level scale:** the "fight area's level" is `itemLevel(index)`, 2 plus the area's index, as before. I did not switch items to the party's level scale (`typicalLevel`, 1 to 29), because affix and base gates are tuned to the current scale.
- **Gold and potions:** they keep their old levels. A boss's gold and potions roll a level above the area, and a chest's 2 above. `rollDrops` and `spoilsOf` take a separate `purseLevel` or `purse` for them. This keeps the gold economy and the run sim's gold unchanged. Only equipment levels moved.
- **Changeset level:** `minor`, as the brief asks, though every entry changes existing behavior.

## Docs changed

- Doc 17: the Silence note under objectives, no bench at the Camp, no bench and no desertion under "No hiring", and a fifth-round line under "Settled".
- Doc 18: the item level rule under "In the code" of monster strength.
- Doc 05: no bench, unhired recruits leave, no desertion, and what Broken morale does.
- Doc 14: no Lore reward, no Silence or Silent, restless dead from monster bodies only.
- Docs 01, 06 and 08: desertion, bench and item level open questions closed.

## Run sim seed

- `test/sim/run-sim.test.ts` "replays a lost seed and reports the choice that won it" moved from S5 to S1.
- After the rebase onto the Cleric legendaries (`336d7b3`), S5 loses its first try and no replay wins it. S5 still passes on `batch/writbearer`.
- S1 loses its first try and wins by "always take the Labyrinth".

## Not done

- I did not rerun `pnpm sim:run` for the fit numbers. `fit-parties` measured its 16 seeds on maps that could roll a Silence (its S12 loss was in one). The Rift Road's maps differ now, so those seed results may move.

## Checks

- `pnpm typecheck`: pass.
- `rtk proxy pnpm lint`: pass, 0 findings.
- `pnpm vitest run --testTimeout 180000`: 135 files, 1449 passed, 1 skipped, after the rebase and fix round 1.
- `pnpm exec playwright test` on port 5311 with a temporary config: 24 of 24 passed, before the rebase.
