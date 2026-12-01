# Outcome: pairs-p4a

## Done

- Six defs in `src/content/monsters/p4a/`, listed in `defs/p4a.ts`. All are `phase: 2` with first-guess stats inside phase 3's band.
  - `hollowedNoble` (large, threat 8): each `hollowedCourtier` that dies within 6 tiles of a living Noble adds 10% to its damage for the rest of the area (`UnitDies` count, `UnitDamage` Pre multiplier). The Hollowed do not count. A dead Noble gains nothing. The count is a `courted` status on the Noble (stacks, no end), drawn as gold pips over its head.
  - `hollowedCourtier` (small, threat 2), `royalGuardsman` (small, threat 3, soldier kind), `sealZealot` (small, threat 2, `Hunt.Assassin`, so it runs at the bearer and does not stop for a blocker): only attack.
  - `censerBearer` (large, threat 8): a 3 tile `setZone` (kind `censerSmoke`) follows the bearer each tick and ends when it dies. A `CheckTarget` listener refuses a ranged merc outside the smoke picking a monster inside it. The ring is drawn by the existing zone drawing.
  - `cryptShade` (small, threat 2): Spectral at element level 2, so a neutral hit does 70% (the table's nearest to a third; the Revenant Knight uses the same).
- Six looks in `src/render/looks/monsters/p4a/`: Noble and Courtier on `hollowed` (collar and coat, ruff), Guardsman on `hollowSoldier` (plume), Bearer and Zealot on `penitent` (censer chain, seal cord), Shade on `husk` in `cloth` paper.
- `test/sim/pairs-p4a.test.ts`: 16 tests, one per mechanic with its counter, and `pairOf` for the four encounters.
- Changeset `.changeset/pairs-p4a.md` (minor).

## Stats of the existing monsters

Distinct first guesses inside the band, in `src/content/monsters/old-king.ts`:

- Revenant Knight: hp 1650, attack 98 to 106, armor 92, accuracy 38, evasion 27.
- Gilded Effigy: hp 2000, attack 104 to 112, armor 98, accuracy 37, evasion 25.

The Skulker is not in these encounters and stays as clamped.

## Files outside the owned paths

- `src/content/monsters/old-king.ts` (the stats above).
- `.changeset/pairs-p4a.md`.

## Counters and gaps

- Noble: kill it first, or fight the Courtiers away from it (both tested).
- Censer-Bearer: melee mercs may target into the smoke and walk in; a ranged merc inside the smoke may shoot (both tested). Area damage is not filtered by `CheckTarget`, so it still lands. Melee mercs' targeted spells from outside are also allowed, since the listener keys on the merc's job range.
- Seal Zealot: tested with a fixed 120 ticks: it reaches a bearer 6 tiles away past a nearer merc beside its path. A merc standing exactly on its line blocks it (bodies are solid and travel does not path around), so the test puts the merc beside the line. Guard stance and Intercept are not tested.

## Uncertain

- All numbers are untuned. The Shade's 70% is 30%, not a third.
- The smoke has its own `censerSmoke` entry in `ZONE_LOOKS` (a grey haze). `src/render/zones.ts` and `src/render/draw/statuses.ts` are outside the owned paths; each got one entry.
- A ranged merc idles when every enemy is inside the smoke. Left to the `ranged-walls` node; `merc.ts` is untouched.
