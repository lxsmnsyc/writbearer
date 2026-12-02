# Outcome: pairs-p4b

## Done

- Six defs, one each in `src/content/monsters/p4b/`, listed in `src/content/monsters/defs/p4b.ts`. All are `phase: 2` with first-guess stats inside phase 3's band. The large ones have distinct hp (1900, 1950, 2200). The monsters of `pairs-p4a` were built at the same time, so a collision with their stats is possible.
  - `kennelBeast` (large, threat 8): skill `kennelLeap`. It leaps at the bearer from 2 to 6 tiles (needs a clear line). A 1.5 tile circle shows for 1 second, whoever stays in it is hit, then the beast lands on the mark. If the mark became blocked, it lands on the nearest free ground (`nav.walkable`, `nav.free`).
  - `hollowedHound` (small, threat 2): move speed 3.4, only attacks.
  - `royalArmorer` (large, threat 8): skill `armorerTemper`, every 8 seconds, gives the nearest other monster in 10 tiles the `tempered` status (20 armor a stack, 3 stacks, so 60 a monster; marker: plates over the head, one per stack). A monster that is full is skipped, so the gift goes to the next nearest. The status ends when the Armorer dies (`endsWithSource`).
  - `hollowSquire` (small, threat 2): only attacks.
  - `reliquaryBearer` (large, threat 8): a spawn step adds two listeners per sim. Each tick the Bearer gives the `relicHeld` status to every other written monster within 6 tiles (not itself, bosses or the Creditor: they have no `phase`). A `UnitDamage` listener (Pre) caps damage to a held monster at `hp - 1`, damage over time included. The status ends with the Bearer or when the monster leaves 6 tiles. Marker: a gold cross over the head (`src/render/draw/statuses.ts`). I chose the status over an aura ring because it also tells which monsters are held.
  - `chorister` (small, threat 2): skill `choristerHymn`, every 3 seconds, heals the nearest other hurt monster within 8 tiles by 3% of its max health.
- Six looks in `src/render/looks/monsters/p4b/`: Kennel Beast and Hound on `crawler` with a collar (beast drawn large), Armorer on `hollowSoldier` (anvil and hammer on the back), Squire on `hollowSoldier` drawn small (blades), Bearer on `cantor` (box on the back), Chorister on `penitent` (candle).
- `test/sim/pairs-p4b.test.ts`: 16 tests. Each mechanic with its counter: the leap circle shows first, hits who stays, spares a bearer who stepped out, lands on walkable ground, and holds its range; the armor stacks to 60 and ends with the Armorer; the floor holds near the Bearer, and fails beyond 6 tiles, after the Bearer dies, or after the monster is pulled away; the hymn heals 3% and skips full health; `pairOf` gives the three encounters their own pair.
- Changeset `.changeset/pairs-p4b.md` (minor).

## Counters that do not exist in the game

- No dispel or strip for `tempered` is tested: Sunder lowers armor but nothing removes the status. Killing the Armorer is the counter.
- Pulling monsters out of 6 tiles or killing the Bearer is the counter to the floor.

## Uncertain

- All numbers are untuned.
- The leap moves the beast only when the warning ends. It stays where it was during the warning, so a merc can still hit it then.
- The Armorer's status is one per unit with one source: when two Armorers gift the same monster, the status ends with the latest giver.
- Several Choristers may heal one patient, with no cap.
- The floor holds monsters at 1 health while the Bearer lives, so the Bearer must die first. The Bearer itself is not held.

## Files outside the owned paths

- `.changeset/pairs-p4b.md`.
- `src/render/draw/statuses.ts`: the markers for `relicHeld` and `tempered`.

## Checks

`pnpm typecheck`, `rtk proxy pnpm lint`, `pnpm vitest run test/sim/pairs-p4b.test.ts test/content/monster-defs.test.ts` and `pnpm vitest run --testTimeout 120000 test/content test/gen test/game test/sim/pairs-p4b.test.ts` (46 files, 346 tests): pass.
