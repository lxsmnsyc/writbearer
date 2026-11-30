---
id: phase-themes
title: Design the four phases and their area themes
status: active
priority: must
type: docs
outline: false
milestone: gauntlets-stages
target:
from:
size: M
spike: false
verify:
exclusive: []
fulfilled_by:
gate: true
added: 2026-11-30
spent:
owns:
  - docs/design/17-phases.md
  - docs/roadmaps/writbearer/nodes/phase-themes/
shared:
  - docs/design/10-lore.md
  - docs/design/13-bestiary.md
  - docs/design/01-overview.md
reserves: []
provides: []
depends_on: []
---

# Design the four phases and their area themes

## Goal

Write `docs/design/17-phases.md`: the four phases of the story run and the area themes in each, as the maintainer decided (`GOAL.md`, "Four phases and run length"). The maintainer reviews it before four-phases is built.

## Context

- The phases: 1, the outskirts and the approach. 2, the exterior of the capital. 3, the interior of the capital. 4, the main setting, ending at the Creditor.
- Run length: 60 to 90 minutes. Areas per phase come from fit-final; design for 8 and say what changes at 10.
- The model: Aghanim's Labyrinth, where each room has a theme that decides its enemies, its look and its layout. Memory and `docs/design/16-builds.md#aghanims-labyrinth` hold how the Labyrinth does it; its room layouts are on Liquipedia (fetch through the MediaWiki API).
- Material: the four old layers in `docs/design/10-lore.md` (table under "Why the citizen keeps going deeper") and their monsters and bosses in `docs/design/13-bestiary.md`. Stage layouts in `docs/design/11-stages.md` and `src/gen/stage/`. Ground kinds in `src/gen/layers.ts`.
- Bosses: all 12 of doc 13 stay. Each goes to phase 1, 2 or 3, by fit. Phase 4 has only the Creditor.
- Lore that names phases: the regalia table in doc 10 (pieces in phases 2, 3 and 4), Waystations "at the top of each layer".

## Steps

- [ ] Each phase: its overarching theme in two or three sentences, where it sits in the descent, and its ground kinds.
- [ ] Area themes: 4 to 6 per phase. Each names its enemy group (factions and monster types from doc 13), its terrain look, its layout (which `src/gen/stage/` shapes it uses, or a new one), and the objectives it suits.
- [ ] How an area's theme is chosen: rolled per area from the phase's themes, with the rule against repeats.
- [ ] Boss placement: the 12 bosses split between phases 1 to 3, with one line each on why it fits. Say how many each phase rolls from.
- [ ] Phase 4: what leads to the Creditor's tomb.
- [ ] Update doc 10's phase table and regalia placement, doc 13's boss pools, and doc 01's run length (60 to 90 minutes) to point at doc 17.

## Acceptance

- [ ] Doc 17 covers every step above, and uses only monsters and bosses from doc 13 or names new ones as new.
- [ ] Every one of the 12 bosses has a phase.
- [ ] `check_prose.py` reports no errors on doc 17.

## Sizing

One design doc and two doc edits. M.
