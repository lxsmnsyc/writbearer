# Outcome: rating-rules

## Built

- `src/game/rating.ts`: `Rating`, `DEFAULT_RATING`, `rulesFor` (with `extraEffects` and `lives`), `parseRating`, `savedRating`, `setRating` / `ratingOf`, which keep each sim's rating in a WeakMap so code that has only a sim (the spawn step, traps, the director) can read it.
- `src/game/spawn-steps/rating.ts`: rating 0's 25% cut to health and damage. A monster with written stats goes through `scaleWritten`; a boss and the Creditor (no phase) take a `rating` percent bonus. `reveal` makes the Creditor through `spawnMonster`, so the step already cuts it and `tomb.ts` is unchanged.
- `src/content/area-effects.ts`: the 20 ids, names and texts, plus the two id lists (14 and 6).
- Run state: `GameState.rating` is a `Rating`, set in `reset` from the save (`savedRating`) or `GameOptions.rating`. `RunSave.rating?` is written only when not 1. `shareLink` adds `&rating=N` when not 1. `src/ui/app.tsx` reads `?rating=` with `parseRating`.
- Traps: every trap in `hazards.ts` and `rocks.ts` deals the rating's `trapShare` of max health, with no per-trap share (maintainer decision). At rating 1 arrows, blades, floors and rocks now deal 40%.
- Offers: `queueOffers` passes `offerCards`. Camps: `rest` restores `campHeal` of the missing health and mana (rounded up). Director: `scale` floors at `directorFloor`.
- Contract `rating.md` is v2, frozen. The change request is renamed to `reviews/rating-change-request-done.md`.
- `test/game/rating.test.ts`, 9 tests.

## Deviations

- Edited outside `owns` and `shared`: `src/game/rocks.ts` (trap field plates), `src/game/game/saving.ts` (writes the rating), `src/game/game/types.ts` (`GameOptions.rating`), `src/ui/app.tsx` (reads `?rating=`). Each is a few lines and needed for the brief's link and trap rules.
- `src/game/game/tomb.ts` is not edited: the spawn step covers the Creditor.
- The link writer is `shareLink`, not `runLink`.
- The link adds `&rating=` only for a rating other than 1.
- The disguised assassin is made outside the area steps, so rating 0 does not cut it. It never did take them.
- No rating is clamped to open ratings here (rating-ui does that).

## Stubs left

- `rulesFor(r).extraElite`, `fightEffects`, `extraEffects` and `bossEffect` have no reader yet (rating-gen, area-effects, creditor-retune). The Camp rule lives in `rest`; event-nodes keeps calling it.
- The Vault's ring has no code yet; it will scale through `Hazards` when it exists.

## Uncertain

- A Camp's half heal rounds up, so a merc one point short heals 1.

## Verification

- `pnpm typecheck`: passes.
- `pnpm lint`: passes.
- `pnpm vitest run test/game/rating.test.ts test/game/offers.test.ts`: passes.
- Full `pnpm vitest run --testTimeout 120000`: 113 files, 1168 passed, 1 skipped.
- e2e not run: the only UI change is reading a URL parameter.
