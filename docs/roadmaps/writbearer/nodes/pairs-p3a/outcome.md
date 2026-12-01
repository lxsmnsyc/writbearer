# Outcome: pairs-p3a

## Done

- Four defs, one each in `src/content/monsters/p3a/`, listed in `src/content/monsters/defs/p3a.ts`. All are `phase: 2` with first-guess stats inside phase 3's band.
  - `bilgeRat` (small, threat 1, swarm kind): only attacks. Venom, fast.
  - `chainAcolyte` (small, threat 2): only attacks, reach 1.5 with its chain. Radiant.
  - `hollowHalberdier` (large, threat 8): skill `halberdSweep` shows a half circle 2.5 tiles deep for 0.9 seconds, hits all in it, then knocks them back 2.5 tiles through `knockback` (a wall or another body stops it). Cooldown 6 seconds.
  - `hollowCrossbowman` (small, threat 3, ranged): skill `crossbowBolt` shows a 9 tile line for 1 second and hits every merc on it. It aims at the bearer when the bearer is within 9 tiles, else at its target. Cooldown 6 seconds.
- Four looks in `src/render/looks/monsters/p3a/`: rat on `mite` with a long tail, acolyte on `penitent` with a chain, halberdier and crossbowman on `hollowSoldier` (halberd taller than the figure; crossbow).
- `test/sim/pairs-p3a.test.ts`: 14 tests. Each mechanic and its counter: the arc is shown first, a merc inside is hit and pushed, a merc that steps out is not, a wall stops the push, the sweep and the bolt hold their cooldown; the bolt hits two mercs on the line and spares one that steps off; the rat and acolyte have no skill and the acolyte's reach is 1.5 tiles; `pairOf` gives the three encounters their own pair.
- Changeset `.changeset/pairs-p3a.md` (minor).

## Stats of the existing monsters

phases-core-3 clamped the Drowned Bell and the Confessor onto the same numbers as the other phase 3 large monsters (hp 1350, attack 92, armor 70, accuracy 36, evasion 25). They now differ, inside the band:

- Drowned Bell: hp 1500, armor 78 (it never attacks).
- Confessor: hp 1600, attack 98, armor 74, accuracy 38, evasion 27.

The Flagellant, the Revenant Knight, the Gilded Effigy, the Whisperer and the Skulker are not in these encounters and stay as clamped.

## Files outside the owned paths

- `src/content/monsters/drowned.ts` and `src/content/monsters/church.ts`: the stats above.
- `.changeset/pairs-p3a.md`.

## Uncertain

- All numbers (ratios, depths, warn times, cooldowns, push distance) are untuned.
- The Hollow Soldier's walk is slow, so the Halberdier can only sweep when a merc is already inside 2.5 tiles. Mercs usually walk off during the 0.9 second warning, which is the intended counter, so the sweep may rarely land until fit-story tunes it.

## Checks

See the commit message of the branch tip for the results run before the commit; all listed checks passed.
