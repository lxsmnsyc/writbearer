---
id: loot-gold-cards
title: Monsters drop gold and cards only; the Items reward becomes Cards
status: done
priority: must
type: feature
milestone: hub-items
size: M
risk: medium
verify: pnpm vitest run test/gen/loot.test.ts test/game/road-rewards.test.ts
exclusive: []
owns:
  - src/game/game/listeners.ts
  - src/game/game/pickups.ts
  - test/gen/loot.test.ts
  - docs/roadmaps/writbearer/nodes/loot-gold-cards/
shared:
  - src/gen/loot.ts
  - src/gen/graph.ts
  - src/game/game/rewards.ts
  - src/content/events.ts
  - src/render/draw/exits.ts
  - src/ui/map.tsx
  - test/support/run-sim.ts
  - test/game/road-rewards.test.ts
reserves: []
provides: []
depends_on: []
added: 2026-12-12
spent: 230000
---

# Monsters drop gold and cards only; the Items reward becomes Cards

## Goal

Monsters drop gold and cards, nothing else: no gear, uniques, set pieces or materials. The Items road reward becomes Cards: the area's card drops, guaranteed. Chests and Events stop giving gear.

## Context

- Source: `docs/design/06-items-inventory.md` "What drops"; `docs/design/17-phases.md#road-rewards`.
- Today: `UnitDies` listener in `src/game/game/listeners.ts` L61-96 (`rollDrops`, `rollCards`, `rollUnique`, `rollSetPiece`, `gather(materialsFrom)`); chests in `rewards.ts` `REWARDS` L62-87, `spoilsOf` L89, and `pickups.ts` `loot` L34; Events' `rollItem` in `src/content/events.ts` L128, L311-312, L340; `Reward` in `src/gen/graph.ts` L42-51.
- Potions: the stall sells them. Monsters stop dropping them too ("Nothing else").

## Acceptance

- [ ] A thousand monster deaths drop only gold and cards (test).
- [ ] `Reward` is `'gold'|'cards'|'lives'`; the Cards chest holds the area's cards; the map and signposts say Cards (test).
- [ ] An Event that gave gear gives gold or a card instead.
- [ ] A save from before with `reward: 'items'` loads as cards.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Cuts several drop paths; touches loot, rewards and Events. M.

## Notes for the worker

- Do not delete the item rolling code (`rollItem`, affixes): `strip-item-rolls` removes it. Only stop calling it from drops.
- Keep the `loot` stream draws in order for gold and cards where you can, and note in the outcome what moved.
- Changeset: minor.
