---
id: gs-director
title: Director leftovers
status: todo
priority: should
type: feature
outline: true
milestone: gauntlets-stages
size: L
depends_on: []
---

# Director leftovers

## Goal

Specials (single harassers on their own timers), thinning unseen wanderers during Relax, potions and chests at relief spots, the Pace signal, per-parameter bounds, and key points for Escort and Collapse.

## Context

- Source: `docs/design/15-director.md#what-it-populates, #key-points, #rules-it-keeps`
- Items: `../../COVERAGE.md`, entries with target `gs-director`.

## Orchestrator changes (2026-11-30)

- The strength signal now uses `typicalLevel` (area-xp), and the rating 8 floor is built by rating-rules.
