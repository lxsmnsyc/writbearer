# Outcome: pairs-p1b

## Done

- Five monsters, one def each in `src/content/monsters/p1b/`, listed in `src/content/monsters/defs/p1b.ts`. Stats are first guesses inside phase 1's band, phase 0.
  - `graveGorger` (large, threat 8): skill `graveGorge`, every 8 seconds it eats the nearest raisable monster body within 3 tiles (never a fallen merc), lays it to rest and heals 15% of its health.
  - `carrionMoth` (small, threat 2): flies (`dive`), hunts the bearer. Each landed basic attack gives the victim the status `dimmed` for 3 seconds, a 40% light cut through `src/sim/light.ts`. It does not stack.
  - `titheBailiff` (large, threat 8): skill `bailiffMark`, every 10 seconds it marks the nearest unmarked merc within 10 tiles (never the bearer). The status `tithed` cuts that merc's damage by 30% until it hits the Bailiff. That hit lands in full. Marks end when the Bailiff dies. A gold ledger mark is drawn over a marked merc (`src/render/draw/statuses.ts`).
  - `drownedMiller` (large, threat 8): Spectral. Skill `millerStone`, a 6 tile line shown for 1.2 seconds, a hit on everything on it, then a 3 tile knockback from the Miller (`src/sim/knockback.ts`).
  - `weirLeech` (small, threat 2): each landed basic attack gives the victim the status `leeched`, 20% slower for 2 seconds. It does not stack.
- Five looks in `src/render/looks/monsters/p1b/`, registered in `p1b.ts`. Gorger, Moth and Leech on `crawler` (belly and tusks, wings, a flat long body over the legs). Bailiff on `penitent` (ledger and cudgel). Miller on `husk` in `teal` paper (a millstone on the back).
- `src/content/monsters/p1b/hit.ts`: one listener per sim and kind for "a basic attack landed on the party", used by the Moth and the Leech.
- `test/sim/pairs-p1b.test.ts`: 20 tests. Each mechanic and its counter: out-of-reach and cooldown for the Gorger, no dim or slow from a non-basic blow and no stacking, a Bailiff mark that ends on a hit and holds one per 10 seconds, a Miller line a merc can step off, a wall that stops the knockback, a cooldown that holds, and `pairOf` for the three encounters.
- Changeset `.changeset/pairs-p1b.md` (minor).

## Not done

- The Carrion Moth's "drawn to the lantern" is its `Hunt.Bearer`. Sim.lantern does not exist yet, so the dim goes through `src/sim/light.ts`.
- The Miller rolls at the merc it fights, not the bearer, because the bearer cannot be knocked back.
- No new icons: the defs reuse `crawler`, `mite`, `confessor` and `husk`.

## Uncertain

- All numbers (ratios, cooldowns, light cut, slow, mark reach) are untuned.
- The Gorger walks on toward its target after eating, so it eats what it passes.

## Files outside the owned paths

- `src/content/monsters/aim.ts`: moved from `p1a/aim.ts` so p1a and p1b share it. `src/render/draw/statuses.ts`: the marker.
- `src/content/monsters/summon.ts` (new, throws if called before spawn.ts loads) and `src/content/spawn.ts` (a `setSpawner(spawnMonster)` call at the end). A monster that summons or drops another now calls `summon(...)`, which runs `spawnMonster`.
- `src/content/monsters/p1a/rotwood.ts`: it used a dynamic import of `spawn.ts` at load time. That import raced the defs' own load: once p1b added modules after p1a's, `cards.ts` read `MONSTER_DEFS` as undefined and `test/content/jobs.test.ts` and `test/gen/balance.test.ts` failed at import. Rotwood now calls `summon`. Its tests pass unchanged.
- `.changeset/pairs-p1b.md`.

## Checks

- `pnpm typecheck`: pass.
- `rtk proxy pnpm lint`: pass.
- `pnpm vitest run test/sim/pairs-p1b.test.ts test/content/monster-defs.test.ts`: 24 pass.
- `pnpm vitest run --testTimeout 120000 test/content test/gen test/sim/pairs-p1b.test.ts test/sim/pairs-p1a.test.ts`: 169 pass.
