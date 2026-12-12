---
id: card-percent
title: Cards scale by percent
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
added: 2026-12-12
---

# Cards scale by percent

## Goal

Card fits go: every card fits any item, and the job weapon has no sockets. Each card bonus follows the rule for its kind in `contracts/items-v2.md` "Cards", so a card is worth its socket for the whole run: base stats and resistance stay flat, health, mana, attack, armor, accuracy and evasion become a percent of the wearer's total, chances stay points, and buildup cards use the per-value buildup rules and the new buildup modifiers. Refine once items-design is approved.
