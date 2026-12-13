---
id: hidden-stats
title: New item stats and hidden stats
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
added: 2026-12-13
---

# New item stats and hidden stats

## Goal

Add the stats `contracts/items-v2.md` "Hidden stats" marks as new: `Derived.attackSpeed` (divides the swing interval) and `hpRegen` as tier-1 stats, and the 6 hidden stats lifesteal, cooldown reduction, mana cost reduction, crit damage, health regen amp and thorns, each a `Derived` number. Add the 5 new `Modifier` members (heal dealt and taken, buildup on hit, dealt and taken, status time) and `amplify` by `Category.Kind`. Combine every source by the contract's "Stacking" table (crit chance as independent rolls, crit damage highest only, cooldown and mana cost cuts multiplicative). Refine once items-design is approved.
