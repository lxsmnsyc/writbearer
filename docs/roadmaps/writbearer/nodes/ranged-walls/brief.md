---
id: ranged-walls
title: Ranged attacks and spells stop at walls
status: done
priority: must
type: fix
story:
early: false
outline: false
milestone: combat-core
target:
ship: auto
land: auto
size: M
risk: medium
spike: false
verify: pnpm vitest run test/sim/ranged-walls.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 200000
owns:
  - test/sim/ranged-walls.test.ts
  - docs/roadmaps/writbearer/nodes/ranged-walls/
shared:
  - src/sim/
  - src/content/monsters/aim.ts
reserves: []
provides: []
depends_on: []
---

# Ranged attacks and spells stop at walls

## Goal

A ranged basic attack or a targeted spell must not hit a unit behind a wall, for monsters and mercs alike. Found in the pairs-p3a review (2026-12-01): the Hollow Crossbowman's skill bolt now stops at walls, but its basic ranged attack, and every other ranged attacker's, still hits through them.

## Context

- `src/content/monsters/aim.ts` has `lineEndAtWall` and `seesAcross`, which read the nav grid. Reuse them or move them to `src/sim/` if the sim needs them.
- Find where a ranged unit picks a target and where its shot lands (`src/sim/unit/`, `src/sim/ai/`). A unit with no clear line moves to get one instead of firing.

## Steps

- [ ] A ranged attacker fires only with a clear line to its target, and moves to get one otherwise.
- [ ] Targeted spells of mercs follow the same rule. Area spells that land on a spot are unchanged.
- [ ] Tests for a monster archer and a merc archer behind a wall.

## Acceptance

- [ ] `pnpm vitest run test/sim/ranged-walls.test.ts`
- [ ] Full vitest passes; boss and balance tests may shift, and the outcome lists any that do.

## Notes for the worker

- Do not tune numbers. Report changes in boss or balance tests.
