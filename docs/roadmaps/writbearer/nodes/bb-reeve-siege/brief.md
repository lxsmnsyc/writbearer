---
id: bb-reeve-siege
title: The Drowned Reeve and the Siege Crew
status: todo
priority: should
type: feature
outline: true
milestone: bestiary
size: L
depends_on:
  - on: bp-roll
    kind: contract
    via: boss-def
  - on: bp-ground
    kind: contract
    via: boss-field
  - on: boss-pools
    kind: contract
    via: boss-def
---

# The Drowned Reeve and the Siege Crew

## Goal

Two bosses of different phases (doc 17 "Bosses"). The Drowned Reeve is a phase 1 boss: it raises water that joins at half health and calls Husks from it. The Siege Crew is a phase 2 boss: it mans a ballista guarded by archers. Each takes the stat row of its phase (doc 18 "Bosses").

## Context

- Source: `docs/design/13-bestiary.md#bosses`, `#order-to-build-in` (second bosses first).
- Each boss is a `BossDef` module (contract boss-def). Research notes for the split: see `bp-roll`'s brief and `contracts/boss-def.md`.
- Items: `../../COVERAGE.md`, entries with target `bb-reeve-siege`.

## Orchestrator changes (2026-11-30)

- Boss pools are by phase (doc 17), stats are fixed in doc 18's boss bands, and `spawn` takes no level (`reviews/boss-def-change-request-2-done.md`, phases-core and boss-stats).

## Orchestrator changes (2026-12-01)

- The Reeve is in phase 1's pool, the Siege Crew in phase 2's (`boss-pools`).
