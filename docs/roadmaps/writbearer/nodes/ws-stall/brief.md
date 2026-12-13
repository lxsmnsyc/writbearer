---
id: ws-stall
title: Guild House consumables stall
status: todo
priority: should
type: feature
outline: false
milestone: items-economy
target:
from:
size: M
spike: false
verify: pnpm vitest run test/game/stall.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent:
owns:
  - src/game/game/stall.ts
  - test/game/stall.test.ts
  - docs/roadmaps/writbearer/nodes/ws-stall/
shared:
  - src/game/game/station.ts
  - src/ui/station.tsx
  - src/game/game/saving.ts
  - src/game/save.ts
reserves: []
provides: []
depends_on:
  - on: guild-hub
    kind: hard
    why: removes the Waystation and puts the vault and stall in the Guild House, which this node edits next
  - on: strip-crafting
    kind: hard
    why: leaves the Guild stall as a market only; this node grows it
---
# Guild House consumables stall

Retargeted 2026-12-12: the Waystation is removed (seventh round). The stall stands in the Guild House and its stock rolls per visit. Read "Waystation" below as the Guild House.

## Goal

The Waystation becomes the run's Rest room (`GOAL.md`, "Upgrade tiers", Waystation). It keeps the paymaster and the party vault, and gains a stall that sells consumables for gold.

## Context

- Waystation: `src/game/game/station.ts`, `src/ui/station.tsx`.
- Consumables: the items with `potion` in `src/content/items.ts` (health 0.35, mana 0.4, health 0.6).
- Gold and the pack: `g.pack` and the party's gold in `src/game/game/state.ts`.

## Steps

- [ ] A stall of 4 to 6 consumables, rolled per Waystation from the run stream, with prices in gold.
- [ ] Buying moves the item into the pack. A full pack refuses with a message.
- [ ] The stall's stock survives save and load.

## Acceptance

- [ ] `test/game/stall.test.ts`: the stall is the same for a seed; buying takes the gold and adds the item; no gold or a full pack refuses.
- [ ] Fast check passes.

## Sizing

One new service on an existing screen. M.

## Notes for the worker

- An item seller is a maybe in `GOAL.md`. Do not build it here.
- Do not edit `src/content/items.ts`. Read prices from a table in `src/game/game/stall.ts`.
