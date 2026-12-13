# Outcome: strip-item-rolls

## Removed
- `Quality`, `Tier`, `AffixRoll`, `Affix`, `REFINE_*`, `MAX_REFINE`, `refinable` and the refine modifiers (`src/sim/item.ts`). `Item` lost `itemLevel`, `quality`, `affixes`, `refine`, `element`, `elementLevel`; `ItemBase` lost `weight` and `tier`.
- `AFFIXES`, `AFFIX_BY_ID`, `RARE_FIRST`, `RARE_SECOND`, `TIERS`, `TIER_BASES` and the Tempered/Masterwork bases (`src/content/items.ts`).
- `rollItem`, `rollDrops`, `rollCards`, `rollUnique`, `rollSetPiece`, `socketLimit`, `tierBase`, `freshUid`, drop and unique and set chances, `pickAffixes`, `rollElement` (`src/gen/loot.ts`). `makeUnique` and `makeSetPiece` stay, without item level.
- `src/sim/item-element.ts` (a Rare's element), the `CheckItemRoll` event (`src/sim/events/ie-item-roll.ts`), `test/sim/item-tiers.test.ts`.
- `Pack.weight`, `maxWeight`, `speed`, the "too heavy" refusal, `Unit.burden`, the weight bar in the pack panel, the Weight line and "item level" in tooltips, refine badge.
- Quality colors: `LABEL_COLOR` is now `labelColor(item)` (gold unique, green set piece, plain otherwise), `specialOf(item)` in `sim/item.ts`.

## Kept
- `Item.rolls` (the base's middle values), `bonuses`, `unique`, `uniqueValues`, `effect`, `piece`, `name` for uniques and set pieces. `uniques.ts` and `sets.ts` tables are untouched. `ItemBase.level` stays (potion kinds). `Item.sockets` is a plain field; nothing rolls it now.
- Tooltips show base stats, requirements, sockets, cards, and a unique's or set piece's lines.

## Save handling
- No `SAVE_VERSION` bump: the loader accepts only the current version, so a bump would drop old saves. Removed `ItemSave` fields (`itemLevel`, `quality`, `rolls`, `affixes`, `refine`, `element`, `elementLevel`) are optional and ignored on load. Old `bonuses` are ignored when the save has `quality` or `affixes`; a unique's or set piece's bonuses are rebuilt from its table. Sockets are capped at the base's `maxSockets` (a unique keeps its own). A tiered base id (`...Exceptional`, `...Elite`) loads as its Normal base. Cards are kept, up to the capped sockets.
- Test: `test/sim/save.test.ts` "loads an old item with quality, affixes, refine, tier and item level".

## Deviations
- SAVE_VERSION is not bumped, against the brief: GOAL.md says saved runs must still load, and the loader accepts only the current version.
- Edited outside owned paths: `src/sim/events.ts`, `src/sim/unit.ts`, `src/sim/unit/movement.ts`, `src/sim/unit/gear.ts`, `src/game/town.ts` (`sellValue`), `src/content/cards.ts`, `src/content/monsters/defs/card.ts` (weight), `src/render/draw/items.ts`, `src/render/renderer.ts`, and tests: `loot`, `area-xp` (drop-level test removed), `cards`, `sets`, `uniques` (drop-rate tests removed), `market`, `thieves`, `potions`, `item-bonuses`, `save`.
- `test/gen/item-roll.test.ts` rewritten to cover the rollless item. `test/sim/affixes-to-effects.test.ts` is about monsters and was not touched.
- No e2e spec changed.

## For item-slots and recipes-shop
- No gear is rolled anywhere: make items from a base with `plainItem(base)`. Set `sockets` and `cards` yourself.
- `sellValue` (`src/game/town.ts`) is now `8 * max(1, base.level)` for gear, 30 for a card, 8 per potion; tune it with the shop.
- `Pack` has 30 slots (`PACK_SLOTS`) and no weight. `ie-item-carry` must not rely on `burden`.
- `plainItem(base)` has one argument now (the item level is gone); `rollGold(rng, level, bounty)` and `rollPotion(rng, level)` keep a level for the purse.
