---
id: ie-loot-fixes
title: Loot and set mismatches
status: dropped
priority: could
type: feature
outline: true
milestone: items-economy
size: M
depends_on:
  - on: hidden-units
    kind: behavior
    via: concealment
---

Dropped 2026-12-12: gear no longer drops; uniques are built (items-design); sets go to items-design.


# Loot and set mismatches

## Goal

Settle the reward choice (settled: one kind per road, Gold, Items or Lives, `road-rewards`), phase-suited starter gear (no merc is hired mid-run, `no-hiring`), the Iron Company and Pale Choir set bonuses, the missing unique effects (Widow's Lantern reveal, Rimecaller), equipment shown on the figure, and a Recipes section in the compendium.

## Context

- Source: `docs/design/06-items-inventory.md#loot-budget, #squad-sets, #unique-item-examples`
- Items: `../../COVERAGE.md`, entries with target `ie-loot-fixes`.
