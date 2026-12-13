---
id: ie-identify-curse
title: Identification and cursed items
status: dropped
priority: should
type: feature
outline: true
milestone: items-economy
size: L
depends_on:
  - on: ie-item-roll
    kind: hard
    why: adds fields to Item and ItemSave after the last item-model node changes them
---

Dropped 2026-12-12: no rolled or cursed items in the item rework.


# Identification and cursed items

## Goal

Unidentified Rare, Unique, Set and Cursed items, identify scrolls, the Appraiser, cursed items and their removal at the Temple. The Temple keeps this service when it stops raising mercs (`no-raises`). It is a Town Event service (`event-nodes`).

## Context

- Source: `docs/design/06-items-inventory.md#identification, #cursed-items`
- Items: `../../COVERAGE.md`, entries with target `ie-identify-curse`.

## Maintainer decision (2026-12-02)

The Temple is gone. The blacksmith in town removes a curse, for gold (`GOAL.md`, fifth round).
