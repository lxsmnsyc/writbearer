---
id: bb-bridge-lantern
title: The Bridge-Warden and the Lantern-Eater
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
  - on: gs-terrain-lantern
    kind: hard
    why: puts out the sim light
  - on: be-flyers
    kind: hard
    why: the moth is a flyer
  - on: boss-pools
    kind: contract
    via: boss-def
---

# The Bridge-Warden and the Lantern-Eater

## Goal

Two bosses of different phases (doc 17 "Bosses"). The Bridge-Warden is a phase 2 boss: he fights on a bridge whose sections fall from the west. The Lantern-Eater is a phase 1 boss: a great moth that puts the light out and dives. Each takes the stat row of its phase (doc 18 "Bosses").

## Context

- Source: `docs/design/13-bestiary.md#bosses`, `#order-to-build-in` (second bosses first).
- Each boss is a `BossDef` module (contract boss-def). Research notes for the split: see `bp-roll`'s brief and `contracts/boss-def.md`.
- Items: `../../COVERAGE.md`, entries with target `bb-bridge-lantern`.

## Orchestrator changes (2026-11-30)

- Boss pools are by phase (doc 17), stats are fixed in doc 18's boss bands, and `spawn` takes no level (`reviews/boss-def-change-request-2-done.md`, phases-core and boss-stats).

## Orchestrator changes (2026-12-01)

- The Lantern-Eater is phase 1, the Bridge-Warden phase 2 (`boss-pools`). Phase 1 now holds the lantern boss, so check that the lantern teaching reads as the first phase's boss.
