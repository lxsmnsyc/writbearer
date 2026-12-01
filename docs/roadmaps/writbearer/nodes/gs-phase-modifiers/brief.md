---
id: gs-phase-modifiers
title: Phase modifiers
status: todo
priority: should
type: feature
outline: true
milestone: gauntlets-stages
size: L
depends_on:
  - on: gs-terrain-lantern
    kind: hard
    why: night lowers the sim light level that node adds
  - on: gs-terrain-deep
    kind: hard
    why: rain raises water, built on that node's deep water
---

# Phase modifiers

## Goal

Night, rain, plague, war zone and faction control as modifiers on a whole phase. Endless mode is dropped (`no-endless`), so nothing raises them over time. A run has 3 phases, so each modifier is set per phase.

## Context

- Source: `docs/design/01-overview.md#phases` (`#endless-mode` is dropped)
- Items: `../../COVERAGE.md`, entries with target `gs-phase-modifiers`.
- Weather: `cc-el-weather` (could) adds `setWeather`; when refining, decide whether phase modifiers call it (a dependency would promote it to should).
