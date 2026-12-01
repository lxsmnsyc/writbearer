# Outcome: affixes-to-effects

## Done

- Removed the monster modifier rolls. `src/content/affixes.ts` and `src/gen/stage/affix-roll.ts` are deleted. `Pack.affixes`, `Wave.affixes` and `Phase.affixes` are gone. Spawn no longer calls `giveAffixes`, and `tick.ts` no longer updates a modifier run. `shoots` in `packs.ts` had no other user and is gone. `placeEliteLarge` no longer takes the rng.
- Alarms: a Horn-Bearer runs for a post as before. The Herald is dropped. The Horn of the Road still blinks from post to post, now by its named flag and not by the Teleport modifier.
- `src/content/miniboss-skills.ts` (new): one skill for each of the seven mini-bosses, in place of its fixed modifiers. `minibosses.ts` pushes it on the boss at spawn, and `MiniBoss.affixes` became `MiniBoss.skill`. The mini-boss keeps its base monster's skills.
  - Bell-Ringer: Toll wakes the nearest sleeping pack every 10 seconds.
  - First Keeper: Keeper's Vigil mends it, only while a Cantor lives.
  - Shield-Oath: Close Ranks gives armor to it and the monsters near it.
  - Bone Quartermaster: Volley, three arrows shown on the ground first.
  - Horn of the Road: Horn Blink lands beside the party.
  - Drowned Cantor: Cold Tide chills whoever it catches, shown first.
  - Last Herald: Rally Cry raises the attack of the monsters near it.
- Labels: `eliteLabel` in `src/render/draw/labels.ts` shows "Elite <name>" for an elite large monster, the title and skill for a mini-boss, then the area effects the unit holds.
- The elite large monster already had the elite boost and weighed large 5 + elite 5 for experience, so only the label was new.
- Saves: a stage saves its packs whole, so an old save may carry `affixes` on a pack. Spawn ignores it. A test loads such a stage.
- `link.ts` stays: Bound (an area effect) uses it.

## Stage snapshots that change

`test/gen/__snapshots__/stage-snapshot.test.ts.snap`: "plain fields and arenas", "every objective" and "mini-bosses, mutators, scale and biome" change, because the removed rolls drew from the layout stream and the stage objects lose `affixes`. The "boss hands" snapshot is renamed (it no longer holds the affix rolls) and its hash changes with it.

## Deviations

- `grep -rn "AFFIXES" src` still finds `AFFIXES` in `src/content/items.ts` and `src/gen/loot.ts`. That is the item affix table, which stays. No monster code reads it.
- `Multishot` of the area effect looses 2 shots (`MULTISHOT = 1`), where the old modifier looses 3. `ranged.test.ts` now expects 2.
- Not edited: doc 13 (see docs-sync). Added `.changeset/affixes-to-effects.md` (patch).
- The old `affixes.test.ts` and `affixes-late.test.ts` are deleted. The area effects have their own tests in `test/game/area-effects.test.ts`.
- Docs 13 still describes the elite affixes and the mini-boss modifiers. Left for the docs owner.

## Review fixes

- Tick-driven tests: all 7 mini-bosses cast their skill through `monsterSkill`, are held mid-cast, keep the skill's own cooldown and see it run down.
- Cold Tide's test checks the chill buildup. Volley's arrows overlap on purpose: a target inside two circles takes both hits, and a test pins it.
- Readability: Toll, Keeper's Vigil, Close Ranks and Rally Cry now show a ground ring first and take effect when it fills. Vigil, Close Ranks and Rally Cry leave a status mark over the units they touch (`src/render/draw/statuses.ts`).
- `eliteLabel` has a mini-boss case with area effects.
- Contracts `phases.md` and `area-spawn.md` are corrected (v2.1 notes added in each).
- Accepted: the Shield-Oath keeps Close Ranks (armor only), and the Drowned Cantor keeps only Cold Tide.

## For docs-sync

Doc 13 (`docs/design/13-bestiary.md`) lines still describing the elite affixes and the mini-bosses' fixed modifiers: 14, 16, 18-20, 23, 42, 44-46, 122, 136, 142, 223, 255. Not edited here.

## Checks

- `pnpm typecheck`, `rtk proxy pnpm lint`: clean.
- `pnpm vitest run test/sim/affixes-to-effects.test.ts`: 12 passed.
- Full `pnpm vitest run --testTimeout 120000`: 1245 passed, 2 skipped. `test/sim/run-sim.test.ts` timed out in the full run and passes alone (13 passed, 1 skipped).
- `pnpm test:e2e --workers 2`: 23 passed, 1 failed. `e2e/save.spec.ts` stops while the bearer walks east in the Guild House (x reaches 12.96, the spec waits for 20). It does not touch monsters or modifiers. I did not run it on the base branch, so I cannot say it failed before.
