---
id: job-kits
title: Weapon tiers and the item pool as content
status: todo
priority: must
type: feature
outline: true
milestone: hub-items
size: L
depends_on:
  - on: items-design
    kind: contract
    via: items-v2
  - on: recipes-shop
    kind: behavior
    via: items-v2
  - on: hidden-stats
    kind: hard
    why: the pairs and finished items are written with its Derived stats and modifiers
  - on: item-abilities
    kind: hard
    why: the 3 auras and 3 abilities need its types and runner
  - on: item-ability-scripts
    kind: hard
    why: each finished item holds one of its 12 ability values by id
added: 2026-12-12
---

# Weapon tiers and the item pool as content

## Goal

Build the item content of `contracts/items-v2.md`: each job's `JobWeapon` of 3 tiers in its own module (one signature shape, no effect; the Sellsword loses its buckler), and the pool open to every job: 12 components, 13 pairs, 15 finished items in 5 roles, with exact recipes, using the hidden stats from hidden-stats and the auras and abilities from item-abilities. Refine into briefs (maybe weapons, then the pool by role) once items-design is approved.
