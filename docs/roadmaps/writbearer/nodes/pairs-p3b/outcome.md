# Outcome: pairs-p3b

## Done

- Six defs, one each in `src/content/monsters/p3b/`, listed in `src/content/monsters/defs/p3b.ts`. Stats are first guesses inside phase 3's band (`phase: 2`). The three large monsters have distinct stats (hp 1700, 1800, 2100), apart from the clamped existing ones on the band corner.
  - `drownedDiver` (large, threat 8): skill `diverDive`, every 12 seconds. It sinks (hidden, with a `submerged` status that disables it), shows a 1.6 tile ring under the nearest merc for 2 seconds, then rises there, hits whoever stays in the ring and knocks it down (Stun 1.5 seconds). A merc that stepped out takes nothing.
  - `cisternEel` (small, threat 2): attack element Storm, so its bites build Shock through normal buildup.
  - `inquisitor` (large, threat 8): skill `inquisitorBrand`, every 10 seconds, brands the nearest unbranded merc (never the bearer). The `branded` status lasts 6 seconds, adds 30% to damage from the other side, and ends when the Inquisitor dies. Marker: a red brand over the head in `src/render/draw/statuses.ts`.
  - `scribe` (small, threat 2): ranged, reach 5. A landed hit gives Blind for 1 second (through `onBiteLanded`).
  - `hollowedButcher` (large, threat 8): skill `butcherCleaver`, every 8 seconds, shows a 5 tile line toward the bearer for 1 second, then hits whoever is on it and gives Bleed (4 seconds, 2% max health a second).
  - `hollowedUrchin` (small, threat 2): move speed 3.2, hunts the bearer, only attacks.
- Six looks in `src/render/looks/monsters/p3b/`: Diver on `husk` (brass helm), Eel on `crawler` (long pale body), Inquisitor on `cantor` (tall hat, brand iron), Scribe on `penitent` (quill, ink pot), Butcher on `hollowSoldier` (apron, cleaver), Urchin on `hollowSoldier` drawn small in cloth paper.
- `test/sim/pairs-p3b.test.ts`: 15 tests. Each mechanic with its counter where the game has one: the diver's ring shows first and stepping out avoids the hit; the cleaver line shows first and stepping off avoids it; the brand adds damage, ends after 6 seconds and with its source; blind lasts 1 second; shock builds; the urchin is faster than a Hollow soldier; `pairOf` for the three encounters.
- Changeset `.changeset/pairs-p3b.md` (minor).

## Counters that do not exist in the game

- No cleanse for Blind, Bleed or Shock is tested: `dispel` has no caller. The Scribe's Blind is applied directly, so DEX does not resist it. The eel's Shock is buildup, so DEX does resist it.

## Uncertain

- All numbers are untuned.
- The Diver can be revealed early by area damage (the concealment rule), but still rises at the ring.
- The brand test checks a gain between 10% and 45%, since armor takes a flat share after the brand (measured about 16% against a hard-hitting source).
- The Diver teleports to the ring spot without a path check, so it can rise on a tile it could not walk to.

## Files outside the owned paths

- `src/render/draw/statuses.ts`: the brand marker and color.
- `.changeset/pairs-p3b.md`.

## Checks

`pnpm typecheck`, `rtk proxy pnpm lint`, `pnpm vitest run test/sim/pairs-p3b.test.ts test/content/monster-defs.test.ts` and `pnpm vitest run --testTimeout 120000 test/content test/gen test/game test/sim/pairs-p3b.test.ts`: pass.
