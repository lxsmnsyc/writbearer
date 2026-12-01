---
id: gs-node-kinds
title: Shrine, Treasure and hidden nodes
status: todo
priority: should
type: feature
outline: true
milestone: gauntlets-stages
size: L
depends_on:
  - on: event-nodes
    kind: hard
    why: node kinds are Event kinds or area kinds on the map that node reshapes
---

# Shrine, Treasure and hidden nodes

## Goal

New node kinds in the layer graph and map: Shrines (a buff, or a buff and a curse), Treasure, and hidden nodes revealed by a Cartographer. Shortcuts that skip layers are dropped: shortcuts leave the story run. Camp, Town, Event and Ambush are no longer areas. Camp, Town and Event are Event kinds that stand between columns (`event-nodes`), so decide at refinement whether a Shrine or Treasure is an Event kind or an area kind.

## Context

- Source: `docs/design/01-overview.md#stage-node-types, 11-stages.md#shortcuts`
- Items: `../../COVERAGE.md`, entries with target `gs-node-kinds`.

## Orchestrator changes (2026-12-01)

- The map has 5 columns a phase, and Events are links between columns (doc 17 "Events"). New kinds must fit that shape and the road-reward fork rule (`road-rewards`).
