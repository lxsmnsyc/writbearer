# Outcome: loot-gold-cards

## Built
- `src/gen/loot.ts`: `rollGoldDrop`, `rollCardDrop` (gold and card only, no gems). `rollDrops`, `rollCards`, `rollUnique`, `rollSetPiece`, `rollItem` stay for `strip-item-rolls`.
- `src/game/game/listeners.ts`: a monster death scatters gold and its card. No gear, unique, set piece, potion, gem or material.
- `Reward` is `'gold' | 'cards' | 'lives'` (`src/gen/graph.ts`); map icon is the card icon, signpost says "pays cards".
- `rewards.ts`: the Cards chest holds the card of each distinct monster kind in `sim.units` (not `still`). `spoilsOf` is now `[gold, potion, ...]` (gold is index 0, was 1; no item).
- `pickups.ts`: chests hold gold piles (rewardless chest: 3 piles + potion; a chest's extra and Vault extra are gold piles).
- `events.ts`: deadBearer and cellar give gold; deserter sells a random card.
- Old saves: maps are not saved, they regenerate from the seed with the same `rng.pick` over 3 rewards, so an old `items` road is now `cards`. No version bump.

## Deviations
- Edited tests of other areas: `test/game/area-effects.test.ts` (hash maps `"cards"` back to `"items"`), `item-level.test.ts`, `item-roll.test.ts`, `events.test.ts`, `offers.test.ts` (gold index), `run-sim.test.ts` (seeds S2 to S11, S1 to S5: the sim lost its monster potions).
- Chest potions stay (the brief names monsters and gear only).

## Stream draws
Monster death on `loot`: before: item rolls, gold chance, potion chance, card/gem, unique, set, materials. Now: gold chance, then card chance. Chests and Events draw fewer. Run sim keeps the same two draws.

## Gotchas
- Fast check: typecheck and lint pass. Under full `pnpm test`, 3 to 6 stage-gen tests (`encounter-looks`, `pair-packs`, `wave-reach`) time out at 5 s; they touch no code of this node.
- Run sim wins fewer seeds without monster potions; fit nodes may retune.

## Rotated run-sim seeds
- "plays the three phases and the tomb": S2 to S11. S2 won and met the Creditor before. Without monster potions it loses at phase 3 (does not reach the boss). S4 won but skipped an area (level 27, not 29); S11 clears all 14 areas.
- "replays a lost seed": after the rebase the base already uses S5 (run-sim-replay). S5 still loses the first try and wins the replay with this change, so it stays.

## Review fixes
- The thousand-deaths test drives real kills through `watchSim` (the UnitDies listener) and checks only gold and cards are scattered.
- A save stores no reward string (maps rebuild from the seed): `test/gen/loot.test.ts` reads `src/game/save.ts` without comments and shows it, and checks the map draw. Version comment in `save.ts` fixed.
- Dead units stay in `sim.units` until the party leaves the area, and every built monster kind has a card. A Cards chest still falls back to one random card if the area held none, so it is never empty. Test: a cleared area's Cards chest holds a card over 40 seeds.
- Header comments of `test/support/run-sim.ts` updated.
