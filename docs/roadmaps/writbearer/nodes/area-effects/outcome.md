# Outcome: area-effects

## Done

- `src/gen/map-rolls/effects.ts`: `rollAreaEffects` and `EffectDeck`. One deck of all 20 per phase map, shuffled from the map stream after the existing draws, dealt column by column and row by row. Counts: `fightEffects` for a Fight area, 1 more for an Elite area from rating 2, 1 for a boss field when `bossEffect` is set. Labyrinth, Event, Camp, Town and Ambush areas roll none. Ratings 0 and 1 return before any draw.
- Deck rules: a card an area already holds, a card that repeats a mutator and, for a boss, a card outside the boss pool are passed over and stay in the deck, dealt first to the next area they fit. When the deck holds none that fits, the area takes a repeat from a fresh shuffle and the deck stays as it is. The deck is refilled only when empty. A throw guards an area nothing can fit.
- `src/content/area-effects/pools.ts`: all 20, the boss pool, the mutator clashes (Blood moon and Enraged, Volatile and Death Burst, Quick and Frenzy).
- `src/content/area-effects/run.ts`: the behavior of all 20, from listeners on the sim (its Tick, damage, death, status duration and knockback events). Old affix code reused for Quick, Armored, Venomous, Multishot, Vampiric, Thorns, Mana Burn, Warded's ward (now Shielded), Bound and Teleport. New rules for Enraged, Unshaken, Mending, Enchanted, Death Burst, Martyr, Last Call.
- `src/game/spawn-steps/effects.ts`: gives a Monster-side unit its area's effects, placed or made. A large-only effect is left out for a small monster.
- `test/game/area-effects.test.ts`: 37 tests.

## Not done

- The Creditor's tomb effect: the tomb is not on a layer map. `creditor-retune` must put its effect id on the tomb stage's `effects` (draw it with `EffectDeck.deal(1, {}, true)`) so this step applies it.
- Rating 6's second Elite extra (`extraEffects`): left to `rating-gen`, as the brief says. This node adds 1 to an Elite area from rating 2 only.
- No UI (rating-ui), no rewards.

## Uncertain

- Enchanted's element is not rolled: it is `(stage.index + 2 * biome) % 3` of Fire, Frost, Storm, so it needs no saved state and the id list stays strings.
- Death Burst hurts each merc for 15% of the merc's max health (as the old Fire burst did), since the row says "15% of health" without a unit.
- Last Call, Martyr and Bound read the area's small monster and the large flag. A mini-boss or boss is never large, so large-only effects skip them.
- The rule "no repeat before all 20" holds except when a mutator clash leaves only unfit cards: that area takes a repeat, and the stranded cards are dealt next.
- Elite packs keep rolling the old affixes until `affixes-to-effects`.
- Mutator clash: no Frenzy mutator exists yet, so the Quick rule checks the id `'frenzy'`.

## Deviations

- Edited `src/game/captains.ts` (not in the brief): one call registering Last Call's caller with `setLastCallCaller`, because `content/area-effects/run.ts` cannot import captains without an import cycle (spawn.ts imports the spawn steps).
- Added `.changeset/area-effects.md` (minor).
- `MapRollContext` has no `endless` field in code, so none is read.

## Review fixes

- `give()` is idempotent. Last Call throws if no caller is registered (registration stays in `captains.ts`) and sets `called` after the call. Enraged scales the interval only on crossing half health. A unit that leaves without dying is dropped from `held` on the next tick (no event exists). Tests added for each, plus a fixed hash snapshot of 10 maps.

## Checks

- `pnpm typecheck`: clean.
- `rtk proxy pnpm lint`: clean.
- `pnpm vitest run test/game/area-effects.test.ts`: 37 passed.
- `pnpm vitest run --testTimeout 120000`: 115 files, 1190 passed, 1 skipped.
- `pnpm test:e2e`: not run, no UI touched.
