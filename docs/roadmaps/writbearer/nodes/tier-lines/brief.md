---
id: tier-lines
title: Draw the common and elite lines of the 28 spells
status: done
priority: must
type: docs
outline: false
milestone: starting-jobs
target:
from:
size: M
spike: false
verify: grep -c '^#### Lines' docs/design/16-builds.md | grep -qx 7
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 125637
owns:
  - docs/design/16-builds.md
  - docs/roadmaps/writbearer/nodes/tier-lines/
shared: []
reserves: []
provides: []
depends_on: []
---
# Common and elite lines for the 28 spells

## Goal

Draw each spell's common and elite lines in `docs/design/16-builds.md`, so the job nodes can build them. The maintainer does not review them before play (2026-11-30). They judge them in a run.

## Context

- Tiers: `GOAL.md`, "Upgrade tiers". A common is a small scaling line, such as more damage or a shorter cooldown. An elite is about twice a common.
- Legendaries and their rules: `docs/design/16-builds.md#legendaries`. Effects use the spell's own numbers, so lines must grow the numbers the legendaries read.
- Spells, mana costs, cooldowns and current rank gains: the job sections of doc 16 and `src/content/jobs/*/spells.ts`.
- Damage rule: a no-damage spell has its damage lines marked (damage). They are offered only after its damage legendary.

## Steps

- [ ] For each of the 28 spells: 3 to 5 commons and 2 to 3 elites. Each line names the number it grows and by how much per pick.
- [ ] Every spell has at least one line that grows a number each of its legendaries reads.
- [ ] One table per job, under each job's legendaries table, titled "Lines".
- [ ] Give a first-guess size for one common in each job as a share of the spell's rank-1 value, and keep elites at about twice that.

## Acceptance

- [ ] Doc 16 has a Lines table for all 7 jobs, 28 spells.
- [ ] No line changes what a spell does. A line is only a number.
- [ ] `python3 <plain-writing>/scripts/check_prose.py docs/design/16-builds.md` reports no errors.

## Sizing

Design across 28 spells. M.
