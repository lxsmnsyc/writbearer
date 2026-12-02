---
id: bb-choir-regent
title: The Drowned Choir (the Faceless Regent is parked)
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
  - on: bp-link
    kind: hard
    why: the sisters are a link group
  - on: bp-ground
    kind: contract
    via: boss-field
  - on: gs-terrain-lantern
    kind: hard
    why: the shadow comes from the lantern
  - on: hidden-units
    kind: behavior
    via: concealment
  - on: boss-pools
    kind: contract
    via: boss-def
---

# The Drowned Choir (the Faceless Regent is parked)

## Goal

The Drowned Choir is a phase 1 boss (doc 17 "Bosses", moved from the old phase 3): three linked Cantor sisters on three islands who must fall together, on an island in the Drowned Fen's look, with phase 1's boss row. The Faceless Regent is parked: it is in no pool until a phase fits it, so build it last, or leave it. Its four images, only the real one casting a lantern shadow, stay designed.

## Context

- Source: `docs/design/13-bestiary.md#bosses`, `#order-to-build-in` (second bosses first).
- Each boss is a `BossDef` module (contract boss-def). Research notes for the split: see `bp-roll`'s brief and `contracts/boss-def.md`.
- Items: `../../COVERAGE.md`, entries with target `bb-choir-regent`.

## Orchestrator changes (2026-11-30)

- Boss pools are by phase (doc 17), stats are fixed in doc 18's boss bands, and `spawn` takes no level (`reviews/boss-def-change-request-2-done.md`, phases-core and boss-stats).

## Orchestrator changes (2026-12-01)

- The Choir is in phase 1's pool of 5 (`boss-pools`). The Regent has no phase and no row.
