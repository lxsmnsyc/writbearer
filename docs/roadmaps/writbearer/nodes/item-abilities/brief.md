---
id: item-abilities
title: Item abilities and auras
status: todo
priority: must
type: feature
outline: true
milestone: hub-items
size: M
depends_on:
  - on: items-design
    kind: contract
    via: items-v2
  - on: item-slots
    kind: hard
    why: abilities and auras are read from the items in the 4 slots, and both edit src/sim/item.ts
added: 2026-12-13
---

# Item abilities and auras

## Goal

Build the item ability and aura mechanics of `contracts/items-v2.md` "Item abilities": instant effects with a cooldown, no mana or windup, checked beside `drinkFromBelt`; a per-ability Auto, Elites or Off toggle in the merc panel; the 3 AI rules (allies hurt, foes near, target pack); auras that give allies in range their modifiers, rechecked every 0.5 s. Refine once items-design is approved.
