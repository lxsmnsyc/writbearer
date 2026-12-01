---
id: ie-npc-services
title: Toll gate and Cartographer
status: todo
priority: could
type: feature
outline: true
milestone: items-economy
size: M
depends_on:
  - on: gs-node-kinds
    kind: hard
    why: the Cartographer reveals hidden nodes
  - on: event-nodes
    kind: hard
    why: the NPCs stand in Events, which that node builds
---

# Toll gate and Cartographer

## Goal

The Toll gate and Cartographer NPCs. They appear as Events or inside Town Events (`event-nodes`). The Temple's Priest no longer raises a merc (`no-raises`), and the Town has no tavern (`no-hiring`).

## Context

- Source: `docs/design/07-citizen-npcs-enemies.md#npcs`
- Items: `../../COVERAGE.md`, entries with target `ie-npc-services`.

## Orchestrator changes (2026-12-01)

- Events are links between columns and never an area. The Cartographer reveals hidden nodes only if `gs-node-kinds` keeps them.
