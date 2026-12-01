# Outcome: pairs-p2a

## Done

- Seven defs (six monsters and the banner), one each in `src/content/monsters/p2a/`, listed in `src/content/monsters/defs/p2a.ts`. Stats are first guesses inside phase 2's band (`phase: 1`).
  - `riftVulture` (large, threat 8): flies (`dive`). Skill `vultureDive`: aloft, it marks a 1.3 tile circle under the party member with the least health within 14 tiles, shown 1.1 seconds. It then drops there, hits all inside and lands. Cooldown 8 seconds.
  - `siegeCaptain` (large, threat 8): skill `siegeBanner` plants one war banner when it wakes. Any monster within 5 tiles of a standing banner deals 20% more damage (once, however many banners). The banner falls when its captain dies.
  - `hollowPikeman` (small, threat 3): melee with reach 2.
  - `boneThrall` (small, threat 2): only attacks.
  - `blightMound` (large, threat 8): ranged (reach 6, Venom), move speed 0. Skill `moundBud` buds a Seam Grub every 4 seconds through `summon`, up to 6 alive.
  - `seamGrub` (small, threat 1, swarm kind): only attacks.
  - `warBanner` (small, threat 0): the captain's banner. Its own kind, so Horn-Bearers and a Silence's post count ignore it. Drawn apart in `figures.ts` like a horn post. It is not placed with an area, so it has no XP weight. Its state (which banner belongs to which captain) is fight-scoped, a WeakMap by sim, and is not saved mid-fight.
- Six looks in `src/render/looks/monsters/p2a/`, registered in `p2a.ts`. Vulture and Mound on `crawler` (wings; a heap over the legs), Captain and Pikeman on `hollowSoldier` (banner; pike), Bone Thrall on `husk` in `bone` paper, Grub on `mite`.
- `test/sim/pairs-p2a.test.ts`: 21 tests. Each mechanic and its counter: the dive circle aims at the weakest, a merc that steps off is not hit, the dive cools down 8 seconds; the banner bonus applies near and not far, not to mercs, ends when the banner breaks or the captain dies, one banner only; the pike reaches 2 tiles and not 2.8; the Priest raises Bone Thralls, at most 3, never takes a fallen merc; the Mound stays put, spits at 5.5 and not 8 tiles, buds on time, holds the cap of 6; `pairOf` for the four encounters.
- Changeset `.changeset/pairs-p2a.md` (minor).

## Not done

- The Rift Vulture is not a new `Hunt`. It dives by skill at the weakest, and otherwise hunts the nearest.

## Uncertain

- All numbers (ratios, ranges, warn times, cooldowns, bonus, grub cap) are untuned.
- The banner falls with its captain (it dies through the normal path, so `alive` is false), which the brief did not say.

## Files outside the owned paths

- `src/content/monsters/church-steps.ts` (shared): the Priest's raiser now makes a Bone Thrall through `summon`. `makeHusk` and its imports are gone.
- `test/sim/deep-church.test.ts`: the two Priest tests expect a Bone Thrall instead of a Husk.
- `src/content/monsters/defs/kinds.ts`: `warBanner` joins PAIR_KINDS (45). `src/render/draw/figures.ts`: `drawWarBanner`. `test/content/monster-defs.test.ts`: the kind count is 45.
- `.changeset/pairs-p2a.md`.

## Checks

- `pnpm typecheck`: pass.
- `rtk proxy pnpm lint`: pass.
- `pnpm vitest run test/sim/pairs-p2a.test.ts test/content/monster-defs.test.ts`: pass.
