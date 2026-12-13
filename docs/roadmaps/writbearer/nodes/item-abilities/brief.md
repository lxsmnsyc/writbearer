---
id: item-abilities
title: Item abilities: actives, passive procs and auras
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

# Item abilities: actives, passive procs and auras

## Goal

Build the 3 runners and 12 ability scripts of `contracts/items-v2.md` "Abilities", one ability per finished item. Actives: instant, cooldown only, checked beside `drinkFromBelt`, with a per-ability Auto, Elites or Off toggle and the 3 AI rules (allies hurt, foes near, target pack). Passive procs and triggers: one listener per ability name per merc, with chance, internal cooldown and condition (Bash, Cleave, Arc, Echo and the rest), plus the `hexed` status. Auras: data only, the same aura once per ally, rechecked every 0.5 s. Refine once items-design is approved.
