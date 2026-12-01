# Outcome: pairs-p2b

## Done

- Seven defs, one each in `src/content/monsters/p2b/`, listed in `src/content/monsters/defs/p2b.ts`. Stats are first guesses inside phase 2's band (`phase: 1`).
  - `kilnBrute` (large, threat 8): skill `slagPot` aims at the bearer (`aimAt`), shows a 2 tile circle for 1.2 seconds, strikes whoever stays in it, then leaves a fire zone `slagFire` for 5 seconds. Reach 9, cooldown 9 seconds.
  - `emberHusk` (small, threat 2): its attack element is Fire, so its hits build Burn through the normal buildup path. The Burn marker already exists in `src/render/draw/statuses.ts`.
  - `beaconKeeper` (large, threat 8): skill `lightBeacon` lights one beacon when it wakes. Every 10 seconds while the beacon stands, up to 3 wakes per beacon (`WAKE_MOST`), the nearest sleeping monster and all sleepers within 6 tiles of it wake, with the bearer as their last seen spot.
  - `hollowRunner` (small, threat 3): move speed 3.0, 1.5 times the Hollow soldier's 2.0. Hunts the bearer. Only attacks.
  - `pyreMonk` (large, threat 8): skill `lightPyre`, every 6 seconds, lights the nearest unlit monster body within 6 tiles. A 2 tile circle shows 0.8 seconds, then a `pyreFire` zone burns for 5 seconds. The body is claimed when the warning starts, so it burns once and two monks never take the same body.
  - `gravedigger` (small, threat 2): only attacks.
  - `beacon` (small, threat 0): the keeper's beacon, its own kind. Drawn apart in `figures.ts` like a horn post. It has no pack weight and no experience, as the war banner.
- Fire zones share `src/content/monsters/p2b/fire.ts`. Each second a zone strikes the party members inside (ratio 45, Fire, builds Burn) and spares monsters. A unit takes at most one pulse a second from all fire zones together.
- Seven looks in `src/render/looks/monsters/p2b/`, registered in `p2b.ts`. Brute and Keeper on `hollowSoldier` (apron and slag pot; torch pole), Runner on `hollowSoldier` in cloth paper (short spear), Ember Husk on `husk` in ink paper (embers), Monk on `cantor` (hood, torch), Gravedigger on `penitent` (shovel).
- `test/sim/pairs-p2b.test.ts`: 19 tests. Each mechanic with its counter. The brute's circle shows first and stepping off avoids the hit. The fire burns inside and not outside, and ends after 5 seconds. The pot cooldown holds. The beacon wakes the near pack at 10 seconds and not the far one, and stops when it is broken or its keeper dies. The runner is 1.5 times faster and passes a nearer merc for the bearer. The monk lights each body once, only within 6 tiles, and never a fallen merc. `pairOf` for the three encounters.
- Changeset `.changeset/pairs-p2b.md` (minor).

## Not done

- No look for stepping off the Pyre Monk's fire beyond the zone ring. The zone colour is the Fire colour, with no mark at its middle.

## Uncertain

- All numbers (ratios, warn times, cooldowns, fire damage, wake interval, pack reach of 6) are untuned.
- The beacon falls with its keeper, as the war banner falls with its captain. The brief did not say so.
- "Nearest unaware pack" is the nearest sleeper plus every sleeper within 6 tiles of it. No pack id exists.

## Counters that do not exist in the game

- No cleanse or Burn removal exists for the party. `dispel` in `src/sim/afflict.ts` has no caller. The Ember Husk has no cleanse test, and its bestiary line no longer names one. Frost slows the husk through the normal Chill path, which is not tested here.

## Objectives

- Hunt and Horde count only marked monsters and placed wave members (`marked`, `came` in `src/game/objective.ts`). A summoned `beacon` or `warBanner` is neither, so no objective waits on them. Test: a Hunt is done with both standing. No code change was needed.

## Files outside the owned paths

- `src/content/monsters/defs/kinds.ts`: `beacon` joins PAIR_KINDS (46), as `warBanner` did.
- `src/render/draw/figures.ts`: `drawBeacon`.
- `src/render/draw/marks.ts`: `Element.Fire` gets the flame colour in `ZONE_COLOR`, so fire zones read as fire. Without it they draw in bone.
- `test/content/monster-defs.test.ts`: the kind count is 46.

## Checks

`pnpm typecheck`, `rtk proxy pnpm lint`, `pnpm vitest run test/sim/pairs-p2b.test.ts test/content/monster-defs.test.ts` and `pnpm vitest run --testTimeout 120000 test/content test/gen test/game test/sim/pairs-p2b.test.ts`: pass.
