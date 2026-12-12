---
id: ie-crafting
title: Recipes and Camp crafting
status: dropped
priority: should
type: feature
outline: true
milestone: items-economy
size: L
depends_on:
  - on: event-nodes
    kind: hard
    why: crafting stands at Camp Events and recipes at Town Events, which that node builds
---

Dropped 2026-12-12: the item rework replaces crafting with shop recipes (recipes-shop, job-kits).


# Recipes and Camp crafting

## Goal

Recipe drops and a Recipe Book, Town Events selling recipes, crafting at Camp Events, the designed materials, and the remaining recipe categories (bombs, identify scrolls, bags, fixed-base equipment, rerolls, card fusion). Resurrection items are dropped: nothing raises a merc (`no-raises`). Camps and Towns are Event kinds between columns (`event-nodes`). Materials no longer come from a road reward (doc 17 "Road rewards"), so check where they drop.

## Context

- Source: `docs/design/06-items-inventory.md#crafting`
- Items: `../../COVERAGE.md`, entries with target `ie-crafting`.

## Orchestrator changes (2026-12-01)

- Road rewards are Gold, Items and Lives. Cards and Materials still drop from monsters.
