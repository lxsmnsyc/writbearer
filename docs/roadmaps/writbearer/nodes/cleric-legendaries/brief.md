---
id: cleric-legendaries
title: "Cleric: two new Heal legendaries"
status: todo
priority: must
type: feature
story:
early: false
outline: false
milestone: starting-jobs
target:
ship: auto
land: auto
size: M
risk: low
spike: false
verify: pnpm vitest run test/sim/cleric-legendaries.test.ts test/sim/builds.test.ts
exclusive: []
fulfilled_by:
gate: true
added: 2026-12-01
spent:
owns:
  - src/content/jobs/cleric/upgrades.ts
  - test/sim/cleric-legendaries.test.ts
  - docs/roadmaps/writbearer/nodes/cleric-legendaries/
shared:
  - docs/design/16-builds.md
  - test/sim/builds.test.ts
reserves: []
provides: []
depends_on:
  - on: no-raises
    kind: hard
    why: both edit src/content/jobs/cleric/upgrades.ts; the old two leave first
  - on: doc16-sync
    kind: hard
    why: both edit docs/design/16-builds.md
---

# Cleric: two new Heal legendaries

## Goal

Design two new legendaries for the Cleric's Heal, in place of Resurrection and Martyr, then build them. The maintainer reviews legendaries, so this node is a gate. Write the design into `docs/design/16-builds.md` first, then build what it says.

## Context

- Source: `GOAL.md`, third round (the Cleric's legendaries need replacements, job design) and fourth round; `reviews/three-phases-impact.md`, the `cleric/upgrades.ts` row.
- Heal today holds Wrath (damage, link) and the two that `no-raises` removed. A spell holds up to 3 legendaries (`contracts/builds.md`).
- Rules every legendary follows are in doc 16 "Legendaries" (lines 24 to 30): it changes how the spell works, it is never only a number, it stacks with the other two, and no number-only legendary. Read the Cleric's section of doc 16 (the Heal row of the legendary table, around line 168) and the Cleric's other spells, so the two new ones do not repeat another spell's effect.
- No raising and no lives from a legendary: the game has no raise, and nothing gives lives except the Lives chest (`no-raises`, `road-rewards`).
- Common and elite lines that `requires` a removed legendary (Strong Rise) were retargeted or removed by `no-raises`. Point any that fit at the new legendaries, and write new lines only if the design asks.
- Ideas the designer may take or drop: Heal that leaves a Ward on the healed ally, Heal that spreads along the party, a Heal that grows with the missing health. They are not a decision.
- Cleric AI (`src/content/jobs/cleric/**`) must use the new legendaries sensibly without a rule change in the core AI.

## Steps

- [ ] Write the design: two legendaries, with name, effect, first-guess numbers and why each fits the Cleric, in doc 16.
- [ ] Build both in `src/content/jobs/cleric/upgrades.ts`, with one test each.
- [ ] Restore the Cleric's legendary count in `test/sim/builds.test.ts`.
- [ ] Add a changeset (`minor`).

## Acceptance

- [ ] Doc 16 lists the two legendaries with their text.
- [ ] Each legendary changes how Heal works, as its text says (`test/sim/cleric-legendaries.test.ts`, one test each).
- [ ] A Cleric can hold all 3 Heal legendaries at once, and every one is offered (1000 seeds, `test/sim/builds.test.ts`).
- [ ] No legendary raises a merc or gives lives (test).
- [ ] `pnpm vitest run test/sim/cleric-legendaries.test.ts test/sim/builds.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Design plus two small legendaries on an existing job. The gate holds dependents until the maintainer reads the result. M.

## Notes for the worker

- Gate: the maintainer reviews the two legendaries. Numbers inside them are first guesses that `fit-story` tunes. Do not ask for approval of a number, only of the effect.
- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
