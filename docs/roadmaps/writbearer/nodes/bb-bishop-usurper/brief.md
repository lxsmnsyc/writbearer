---
id: bb-bishop-usurper
title: The Ossuary Bishop and the Usurper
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
  - on: bp-possess
    kind: hard
    why: the Usurper is built on control, copy and theft
  - on: be-corpse-raisers
    kind: hard
    why: the Bishop raises corpses (`raise()` with a kind and level)
  - on: boss-pools
    kind: contract
    via: boss-def
---

# The Ossuary Bishop and the Usurper

## Goal

Two phase 2 bosses (doc 17 "Bosses"). The Ossuary Bishop raises monster corpses as Husks, then Revenants, and never raises a party merc (`no-raises`). The Usurper moved from the old phase 3 to phase 2: it copies the strongest merc's last skill, steals buffs and takes a merc for 6 s at half health. Both take phase 2's boss row (doc 18 "Bosses").

## Context

- Source: `docs/design/13-bestiary.md#bosses`, `#order-to-build-in` (second bosses first).
- Each boss is a `BossDef` module (contract boss-def). Research notes for the split: see `bp-roll`'s brief and `contracts/boss-def.md`.
- Items: `../../COVERAGE.md`, entries with target `bb-bishop-usurper`.
- From bp-possess (2026-11-05): `control`, `freeControlled`, `copySkill`/`lastReleased` and `stealBuff` in `src/sim/control.ts` and `src/sim/copy.ts`. Control ends on stage change and save. The Cleric AI never aims Ward or Cleanse at a controlled merc (it counts as a foe), so only a direct cast frees one; widen that here if the Usurper needs it. Play Dead on a controlled merc has no test.
- From bp-roll: the map e2e names the layer-1 pool's first built boss; a boss that changes it updates `e2e/map.spec.ts`.

## Orchestrator changes (2026-11-30)

- Boss pools are by phase (doc 17), stats are fixed in doc 18's boss bands, and `spawn` takes no level (`reviews/boss-def-change-request-2-done.md`, phases-core and boss-stats).

## Orchestrator changes (2026-12-01)

- Both bosses are in phase 2's pool of 5 (`boss-pools`). The Usurper's stats are rewritten inside phase 2's row.
- A taken merc is a merc with lives: control ends on stage change and save as before, and a merc with no life that falls stays down until the area clears.
