---
id: difficulty-design
title: Design monster pairs, the difficulty rating and experience per area
status: done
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
spent: 178417
owns:
  - docs/design/18-difficulty.md
  - docs/roadmaps/writbearer/nodes/difficulty-design/
shared:
  - docs/design/17-phases.md
  - docs/design/13-bestiary.md
  - docs/design/15-director.md
  - docs/design/01-overview.md
reserves: []
provides: []
depends_on: []
---

# Design monster pairs, the difficulty rating and experience per area

## Goal

Write `docs/design/18-difficulty.md` from the maintainer's decisions of 2026-11-30 (`GOAL.md`, under "Four phases and run length": monster pairs, difficulty rating, experience per area). The maintainer reviews it before four-phases and the sim follow-up are refined.

## Context

- Decisions in `GOAL.md`. Read them first; they are fixed.
- Doc 17 (`docs/design/17-phases.md`, approved): 4 phases, 5 area themes each, boss pools. Each theme names an enemy group today, not a pair.
- Monsters: `docs/design/13-bestiary.md`, `src/content/monsters/table.ts` (27 kinds with bosses). Packs per layer: `src/gen/stage/packs.ts:72`. Elite affixes: `src/content/affixes.ts`, `AFFIX_COUNT` in `packs.ts`.
- Experience today: per kill, `killXp` in `src/sim/progress.ts`, split in `src/game/game/listeners.ts:115`. Level curve `xpToNext`. `START_LEVEL` = 5 in `src/game/stage.ts`. Monster level = 2 + area index (`packs.ts:178`), and it feeds HP, accuracy, evasion and soft defense through `src/sim/stats.ts:165`.
- Director scaling from standing (0.75 to 1.25): `docs/design/15-director.md`. Existing roadmap nodes `gs-mutators` and `gs-phase-modifiers` may overlap with area effects; read their briefs and say how they relate.
- Aghanim's Labyrinth 2021 tiers (Liquipedia): Apprentice base; Magician 2 lives and 1 room effect per room; Sorcerer 10% less gold and 2 room effects; Grand Magus 3 room effects, 3 of 6 item slots locked until act bosses or keys, traps can one-shot; Apex Mage 4 room effects and bosses get one. Room effects are enemy buffs (+40% magic resistance, +35% damage, +40% move speed, armor, attack speed at low health), with captain-only and elite-only on-death effects. Elite rooms are random upgrades of challenge rooms with 1 extra room effect. In 2020, higher tiers shifted room depth (Sorcerer depth 3 plays as depth 5). Unlock: beat the tier below.
- fit-final's outcome (`nodes/fit-final/outcome.md`): the sim party wears down in phase 2, and the bearer dies in a third of losses. Both are sim faults to fix in a follow-up, not design inputs.

## Draft the maintainer accepted as a direction

Each rating keeps every change below it. Each step from 2 up adds a change every run meets; trap changes never stand alone.

| Rating | Adds |
|---|---|
| 0 (easy) | Enemies 25% less health and damage. Traps 25% of max HP. |
| 1 (default) | Base game, unlocked at the start. |
| 2 | 1 area effect on every fight area. |
| 3 | 1 more Elite area per phase. Traps 60% of max HP. |
| 4 | 2 area effects. |
| 5 | Offers show one card fewer. |
| 6 | 3 area effects. Elites roll one extra affix. |
| 7 | Bosses get 1 area effect. Camps heal half. Traps 100% of max HP. |
| 8 | 4 area effects. The director never eases a fight below 1. |

Ratings 0 and 1 start open. Beating rating N unlocks N+1.

## Steps

- [ ] Monster pairs: for each of doc 17's 20 area themes, one large monster (close to a mini-boss) and one small monster (summons, the usual spawns). Reuse doc 13's monsters where they fit; name new ones as new with one line each. Say how packs, elites and mini-bosses form from a pair, and what Elite areas and the Labyrinth field.
- [ ] Area effects: a list of 12 to 16 effects on all of an area's enemies, built from or beside the elite affixes, plus large-only effects. How many each rating rolls, the repeat rule, and how the player sees them before entering.
- [ ] The rating table, finished: keep the accepted draft's shape, fill the numbers, and say what each step changes for the player. Rewards by rating, if any.
- [ ] Experience per area: a fight area's level requirement split over its monsters, large monsters weighing more; whatever is left is granted on clearing the area, so a full clear and a bare clear both give exactly one level. Only fight areas give a level. State the merc level at each boss and at the tomb for 8 areas per phase, and the Creditor's level and balance from that.
- [ ] Monster strength: monster level no longer drives experience. Say what scales monsters by depth instead (a hidden scale by area index, or keep levels), and what the player sees.
- [ ] Update doc 17's theme table to point at the pairs, doc 13 for any new monster, doc 15 for the rating's director rule, and doc 01 for the rating.

## Acceptance

- [ ] Doc 18 covers every step and keeps every decision in `GOAL.md`.
- [ ] Every one of the 20 themes has a pair.
- [ ] `check_prose.py` reports no errors on doc 18.

## Sizing

One design doc and four doc edits. M.
