---
id: gs-labyrinth
title: Labyrinth leftovers
status: todo
priority: should
type: feature
outline: true
milestone: gauntlets-stages
size: XL
depends_on:
  - on: labyrinth-area
    kind: hard
    why: the leftovers extend the area kind, its maze and its traps that node builds
---

# Labyrinth leftovers

## Goal

The leftovers of the Labyrinth area: flamethrowers, pressure plates, arrow launchers and gas vents; Rubble, Catacomb and Hedge maze kinds by phase; walls that block light with wall lanterns; director pacing of gap width. Shortcut levers are dropped: shortcuts leave the story run. The Labyrinth is a map area, not an objective, and `labyrinth-area` builds the area itself.

## Context

- Source: `docs/design/14-gauntlets.md#the-labyrinth, 15-director.md#the-labyrinth-reworked`
- Items: `../../COVERAGE.md`, entries with target `gs-labyrinth`.

## Orchestrator changes (2026-11-30)

- The maze kind once called Ruins is now Rubble, since doc 17 names a stage layout Ruins.

## Orchestrator changes (2026-12-01)

- The Labyrinth is a map area of its own (doc 17 "Labyrinth areas"). Trap damage follows the rating (`rating-rules`). The trap field is a separate system (`trap-field-gate`).
