---
id: docs-sync
title: "Bring design docs 01 to 15 in line with the three phases"
status: done
priority: should
type: docs
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: M
risk: low
spike: false
verify: 
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 240799
owns:
  - docs/design/01-overview.md
  - docs/design/02-tech-stack.md
  - docs/design/03-combat-engine.md
  - docs/design/04-elements.md
  - docs/design/05-mercenaries.md
  - docs/design/06-items-inventory.md
  - docs/design/07-citizen-npcs-enemies.md
  - docs/design/08-open-questions.md
  - docs/design/10-lore.md
  - docs/design/11-stages.md
  - docs/design/12-new-jobs.md
  - docs/design/13-bestiary.md
  - docs/design/14-gauntlets.md
  - docs/design/15-director.md
  - docs/roadmaps/writbearer/nodes/docs-sync/
shared: []
reserves: []
provides: []
depends_on: []
---

# Bring design docs 01 to 15 in line with the three phases

## Goal

Update the older design docs to the settled rules of docs 17 and 18: three phases, lives, area effects, the level scale, souls, no raises, no hiring and no endless. Docs 17 and 18 stay as they are.

## Context

- Source: `GOAL.md`, "Three phases, act 3 style" with its third and fourth rounds; docs 17 and 18; `reviews/three-phases-impact.md`.
- Doc 01: the run (3 phases, 45 to 60 minutes, 5 areas a phase), no endless, the rating, "Mercs die permanently" replaced by lives, node types (Camp, Town and Event are Event kinds, no Ambush).
- Doc 05: no recruiting after the Guild House (6 recruits, the player picks the party), no bench by hiring, "death and resurrection" replaced by lives, no injuries from resurrection. Wages stay.
- Doc 06: no resurrection items or raise cards, road rewards (Gold, Items, Lives), no Cards or Materials road reward.
- Doc 07: the Priest's Temple does not raise. Utility items lose the resurrection item.
- Doc 10 (lines 114, 126 to 135, 167 to 171): souls count falls, no "resurrect" choices, the Creditor never raises a merc.
- Docs 11, 13, 14 and 15: read old layers as phases (doc 17 "Reading the older docs"), the Labyrinth as an area, shortcuts removed from the story run, affixes replaced by area effects, mini-bosses with skills, the director's strength signal without monster levels.
- Do not edit docs 09 and 16. `doc16-sync` and `cleric-legendaries` own them.
- Doc 08 lists open questions. Mark the ones this plan settles.

## Steps

- [ ] Go through each doc with `grep` for: four phases, 8 areas, affix, Ambush, endless, resurrect, raise, tavern, hire, permanent, Respite, Camp, Town, level 5.
- [ ] Edit the lines to the new rules. Keep each doc's shape.
- [ ] Add a short "Superseded" line where a section's history is worth keeping.

## Acceptance

- [ ] `grep -rniE "endless|affix|ambush|resurrect|tavern" docs/design/0[1-8]*.md docs/design/1[0-5]*.md` finds only lines that say the thing is gone, or another use of the word (item affixes).
- [ ] Doc 01 states 3 phases, 45 to 60 minutes and lives.
- [ ] `pnpm lint` passes (no code change).

## Sizing

Docs only, 14 files, values listed here. M.

## Notes for the worker

- Docs only. No changeset.
- Plain style: short sentences, no em-dashes, exact paths.
- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- Doc 13 still describes monster affixes, which affixes-to-effects removed. Stale lines are listed in `nodes/affixes-to-effects/outcome.md` under "for docs-sync". Mini-bosses now carry one skill each (`src/content/miniboss-skills.ts`).
