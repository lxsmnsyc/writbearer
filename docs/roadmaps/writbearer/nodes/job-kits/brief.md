---
id: job-kits
title: Weapon tiers and the shared item pool as content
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
added: 2026-12-12
---

# Weapon tiers and the shared item pool as content

## Goal

Build the item content of `contracts/items-v2.md`: each job's weapon line of 3 steps (Base, Advanced, top), job-only, one signature shape, no effect; and the shared pool open to every job (9 components, 2 armor bases, 10 intermediates, 20 finished items in 5 roles) with exact recipes. Add the 9 new `Modifier` members the finished items use, `amplify` by `Category.Kind`, and the `giveWard` helper. Refine into briefs (maybe weapons, then the pool by role) once items-design is approved.
