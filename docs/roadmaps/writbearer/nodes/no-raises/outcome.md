# Outcome: no-raises

## Done

- Removed the Temple raise (`raiseCost`, `raise` in `src/game/town.ts`, `src/game/game/smith.ts`, `Game.raise`). The Temple had no other service, so the Temple tab is gone from `src/ui/town.tsx`. The Town keeps Smith, Bench and Market.
- Removed `clResurrection`, `clMartyr` and `clStrongRise` from `src/content/jobs/cleric/upgrades.ts`, with their raise code. Heal holds one legendary (Wrath). The Cleric holds 10 legendaries.
- Old saves: `loadSpells` keeps an upgrade id this version does not know, and `heldOn` and `legendariesOf` skip it. A save with `clResurrection` or `clMartyr` loads, the effect is absent, and the next save writes the id back. No shard is refunded.
- Added `test/sim/no-raises.test.ts`: no Temple raise, no raising item or card, Heal does nothing on a fallen merc, no monster raiser raises a merc, `Unit.revive` still works, no offer holds the removed ids over 1000 seeds, a save with either legendary loads.
- Removed the Temple raise test from `test/sim/town.test.ts`. Removed the Resurrection, Martyr and Strong Rise tests from `test/sim/cleric-upgrades.test.ts`. Changed the legendary counts there and in `test/content/jobs.test.ts` (Cleric 10, Heal 1).
- Added `.changeset/no-raises.md` (patch).

## Not done

- The Resurrection item and the raise card did not exist in `src/content/items.ts` or `cards.ts`, so nothing was removed there. The test checks the tables for any raise item.
- `src/sim/mechanics/death.ts`, `heal.ts` and `src/sim/unit.ts` needed no change. Heal already ignored the dead, and monster raisers already take only `Side.Monster` bodies. `Unit.revive` stays.
- `src/content/jobs/cleric/spells.ts` held no raise-only values.
- Removed the Pale Choir's 3-piece bonus (once an area, the first merc to die rises at 30%). It was the set's only bonus at 3 pieces, so the set now has only its 2-piece bonus. No replacement was invented. `merc-lives` should design one (a faster stand-up fits lives).
- Link groups (`src/sim/link.ts`) kept. Only the monster affix `linked` makes groups, with `window: Infinity`, so their rise never fires and never touches a party merc. Nothing was removed. The affix goes with the affix removal node.
- Left for their nodes: the Respite revive (`road-rewards`) and the Creditor's revive (`creditor-retune`).
- Docs 05, 06, 10, 17 still mention raising. They are for `docs-sync` and `cleric-legendaries`.

## Files outside the brief's paths

- `src/game/game.ts`, `src/game/game/smith.ts`: the `raise` wrapper.
- `src/ui/map.tsx`: help text listed a temple.
- `test/support/run-sim.ts`, `test/sim/run-sim.test.ts`: `visitTown` raised the dead.
- `test/sim/cleric-upgrades.test.ts`, `test/sim/item-bonuses.test.ts`, `test/content/jobs.test.ts`: counts and `clMartyr` uses.
- `.changeset/no-raises.md`.
- Review round: `src/content/sets.ts`, `test/sim/sets.test.ts`, `src/render/draw/exits.ts`, `src/gen/stage/types.ts`, `src/content/jobs/cleric/index.ts` (blurb), `src/ui/icons.ts` (unused `temple`), `src/sim/mechanics/heal.ts` (comment).

## Uncertain

- Whether the Temple should stay as an empty tab or return with a later service. Removed for now.

## Checks

- `pnpm typecheck`: pass.
- `rtk proxy pnpm lint`: pass.
- `pnpm vitest run test/sim/no-raises.test.ts test/sim/town.test.ts test/sim/builds.test.ts`: pass.
- `pnpm vitest run --testTimeout 120000`: 116 files, 1162 passed, 1 skipped.
- `pnpm test:e2e --workers 2`: 23 passed.
