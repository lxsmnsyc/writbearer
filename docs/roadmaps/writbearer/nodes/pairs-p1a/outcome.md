# Outcome: pairs-p1a

## Done

- Four large monsters, one def each in `src/content/monsters/p1a/`, listed in `src/content/monsters/defs/p1a.ts`:
  - `gibbetKeeper`: skill `gibbetChop`, a 3 tile line shown for 1 second, then a hit on everything on it.
  - `rotwood`: skill `rotwoodRoots`, a 6 tile line toward the bearer shown for 1.2 seconds, rooting whoever it catches for 2 seconds. A struck Rotwood drops a Mite every 2 seconds, up to 4 alive (spawn step `rotwoodSteps`).
  - `drownedWailer`: Spectral at element level 3, so a neutral hit does 50%. No skill.
  - `chainWarden`: skill `wardenHook`, a 7 tile line toward the bearer shown for 1 second. It hits, drags the victim toward the middle of the Warden's pack (step by step, stopping at walls) and roots it for 1.5 seconds.
- Stats are first guesses inside phase 1's large band, threat 8, phase 0, size large. Each has a card, a bestiary entry and an existing icon.
- Four looks in `src/render/looks/monsters/p1a/`, registered in `p1a.ts`. Gibbet Keeper and Chain Warden draw on `hollowSoldier`, Rotwood and Drowned Wailer on `husk`.
- `test/sim/pairs-p1a.test.ts`: one test per ability or trait, plus `pairOf` for the four encounters.
- Changeset `.changeset/pairs-p1a.md` (minor).
- The captain call (Husks, Mites, Bloats, Hollow soldiers) comes from large-monsters and needed no code here.

## Not done

- No see-through drawing for the Drowned Wailer. A look can only choose a paper color and add shapes, so it is drawn pale (`teal`) with an open mouth.
- Rotwood has no tree figure to build on (no such base exists). It is a `husk` in `wood` paper with root legs and two branches.
- The Chain Warden does not use `grab.ts` or `kidnapper.ts`: `HELD` never ends without its captor releasing, and the bearer cannot be knocked back. It moves the victim itself and roots it.

## Uncertain

- All numbers (ratios, cooldowns, line widths, drop rate) are untuned.

## Files outside the owned paths

- `src/gen/encounters/index.ts`: `pairOf` used a local `isBuilt` that only read `MONSTERS`, so it never dropped a stand-in for a def. It now imports `isBuilt` from the roster.
- `test/content/monster-defs.test.ts`: the "unbuilt kind" test named `rotwood`. It now takes the first PairKind with no def.
- `test/gen/pair-packs.test.ts`: its `built` helper is now the roster's `isBuilt`.
- `test/gen/encounter-roll.test.ts`: the stand-in check for `blightedWood` passes `() => false`, since the Rotwood is built.
- `.changeset/pairs-p1a.md`.

## Checks

- `pnpm typecheck`: pass.
- `rtk proxy pnpm lint`: pass.
- `pnpm vitest run test/sim/pairs-p1a.test.ts test/content/monster-defs.test.ts`: 10 pass.
- `pnpm vitest run test/gen test/content`: pass after the test edits above.
- Full suite: 1164 pass. `test/sim/run-sim.test.ts` failed once under load and passes alone (14 pass).
