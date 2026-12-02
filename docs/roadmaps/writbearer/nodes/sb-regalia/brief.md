---
id: sb-regalia
title: The Old King's regalia
status: todo
priority: should
type: feature
outline: true
milestone: story-bearer
size: L
depends_on:
  - on: be-thieves
    kind: hard
    why: thieves that take a regalia piece (`pickLoot` is overridable)
---

# The Old King's regalia

## Goal

Signet, Scepter and Crown as heavy pack items: the Signet in phase 2, the Scepter and the Crown in phase 3 (doc 17 "Regalia"), the Old King's ghost ally in the final fight, compendium entries, thieves taking a piece, and Lore rewards on the road.

## Context

- Source: `docs/design/10-lore.md#the-old-king, 14-gauntlets.md#rewards-shown-on-the-road`
- Items: `../../COVERAGE.md`, entries with target `sb-regalia`.

## Orchestrator changes (2026-11-30)

- Each regalia piece is tied to an encounter (doc 17, "Regalia").
