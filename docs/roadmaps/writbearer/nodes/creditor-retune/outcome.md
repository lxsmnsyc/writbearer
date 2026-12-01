# Outcome: creditor-retune

## Done

- Stats: health 12300, attack 83 to 98, armor 60, accuracy 41, evasion 33 (`src/content/monsters/creditor.ts`).
- Souls: `soulShare(souls)` in `src/content/creditor.ts` is `60 x (1 - 0.96^souls)` in percent, replacing `SOUL_SHARE`. `reveal` applies it to health and attack.
- Every fall is one soul: verified in `listeners.ts` (merc-lives wrote it), and tested in the tomb.
- A merc with no life stays down in the tomb, no unit changes side (already true from merc-lives; now tested through `breakSeal`).
- Rating 7: `buildTomb(g)` in `src/game/game/areas.ts` builds the tomb and, when `bossEffect` is set, deals one boss-pool effect with `EffectDeck.deal(1, {}, true)` from its own stream (`TOMB_STREAM + 1`) into `stage.effects`. `breakSeal` gives it to the Creditor with `effectsOf(sim).give`. Both tomb entry points use `buildTomb`.
- Rating 0's 75% cut already applies through `spawnMonster`; tested for the Creditor from `reveal`.
- Doc 10 "In the game so far": the 6% line now names the curve.
- `.changeset/creditor-retune.md` (patch).
- `test/sim/creditor-retune.test.ts`: 7 tests. Old `creditor.test.ts` and `boss-stats.test.ts` follow the new numbers.

## Measured

Four level 29 mercs (Vanguard, Ranger, Cleric, Ranger, all shards spent), 6 seeds each: 0 souls 6/6, 20 souls 6/6, 40 souls 6/6 (final run of the test). No number tuned.

## Deviations

- The soul-curve test allows 0.5 points for 10, 20 and 40 souls: the curve gives 20.1, 33.5 and 48.3, and the doc rounds them. The exact formula is also checked.
- "Below 60% at 1000" is checked at 200; at 1000 the float rounds to 60, so that case is `<=`.
- The tomb has no stage hazards (spikes, vents), so `standUp` needs no game-layer check.

## Checks

- `pnpm typecheck`, `rtk proxy pnpm lint`: clean.
- `pnpm vitest run test/sim/creditor-retune.test.ts`: 7 passed.
- Full `pnpm vitest run --testTimeout 180000`: 133 files, 1429 passed, 2 skipped.
- `pnpm test:e2e e2e/finale.spec.ts --workers 1`: fails here, and fails the same way on `batch/writbearer` without this change (real-time browser run too slow on this machine: the seal does not break in 15 s, or the fight outlasts 120 s). Not caused by this node.
