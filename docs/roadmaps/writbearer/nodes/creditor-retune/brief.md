---
id: creditor-retune
title: "The Creditor at the level 29 numbers, with the soul curve"
status: done
priority: must
type: feature
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: M
risk: medium
spike: false
verify: pnpm vitest run test/sim/creditor-retune.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 101983
owns:
  - src/content/creditor.ts
  - src/content/monsters/creditor.ts
  - test/sim/creditor-retune.test.ts
  - docs/roadmaps/writbearer/nodes/creditor-retune/
shared:
  - src/game/game/tomb.ts
  - src/game/game/listeners.ts
reserves: []
provides: []
depends_on:
  - on: phases-core-3
    kind: hard
    why: needs the tomb at index 14; the frozen phases contract still says 4 phases
  - on: merc-lives
    kind: hard
    why: a fall in the tomb uses the stand-up rule that node writes, with the tomb branch
  - on: start-level-1
    kind: contract
    via: area-xp
  - on: rating-rules
    kind: contract
    via: rating
  - on: area-effects
    kind: behavior
    via: encounter
---

# The Creditor at the level 29 numbers, with the soul curve

## Goal

Set the Creditor to the stats for four level-29 mercs, scale it by souls with the new curve, and make every fall feed one soul. A merc with no life that falls in the tomb stays down for the rest of the fight, and the Creditor collects its soul. It never fights for the Creditor. Rating 7's boss area effect applies to the Creditor.

## Context

- Source: doc 18 "The Creditor" and "Souls"; `GOAL.md`, fourth round; `reviews/three-phases-impact.md`, the `tomb.ts` and `creditor.ts` rows.
- Stats: health 12300, attack 83 to 98, armor 60, accuracy 41, evasion 33 (`src/content/creditor.ts`, `src/content/monsters/creditor.ts`, `src/game/game/tomb.ts`).
- Souls: `SOUL_SHARE = 6` (a flat 6% a soul) becomes `60% x (1 - 0.96^souls)` on the Creditor's health and damage. 1 soul adds about 2.4%, 10 about 20%, 20 about 33%, 40 about 48%, and no run passes 60%. `reveal` reads `g.souls`.
- Every fall adds one soul. `merc-lives` writes the count in `src/game/game/listeners.ts`. This node reads it and tests it in the tomb.
- Down in the tomb: a merc with no life that falls stays down for the rest of the fight. It does not stand up at an area clear because the tomb ends the run. The Creditor's kit raised fallen mercs to its side. Remove that, so no unit changes side. Doc 10's servants are not built.
- Rating: rating 0's cut is applied in `reveal` (`rating-rules`). Rating 7's boss area effect applies to the Creditor. This node owns that: `reveal` runs the `effects` spawn step with the effect `area-effects` rolled for the tomb area. The map roll and the effect code are `area-effects`'.
- The inbox note about a Creditor-raised Ranger whose chain hits its own side is solved by the no-side-change rule.

## Steps

- [ ] New stats and the soul curve.
- [ ] Remove the side switch of fallen mercs.
- [ ] The tomb rule for a merc with no life.
- [ ] The rating 0 cut and the rating 7 effect in `reveal`.
- [ ] Add a changeset (`patch`).

## Acceptance

- [ ] The Creditor spawns with the stats above at rating 1 (`test/sim/creditor-retune.test.ts`).
- [ ] The soul share is 0 at 0 souls, within 0.1 point of 2.4% at 1, 20% at 10, 33% at 20, 48% at 40, and below 60% at 1000 (test).
- [ ] In a tomb fight, a merc with no life that falls stays down, `g.souls` rises by 1, and no unit changes side (test).
- [ ] At rating 7 the Creditor carries one effect from the boss pool; at rating 6 none (test).
- [ ] At rating 0 it has 75% health and deals 75% damage (test).
- [ ] `pnpm vitest run test/sim/creditor-retune.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

One boss's numbers and three small rules, each with a test. M.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- `fit-story` checks that a level-29 party beats the Creditor. If it does not, the Creditor's stats move, not the mercs' levels.
- merc-lives (2026-12-01): `reveal` raises no fallen merc and switches none to the monster side; the "lost with two raised" assertion in `test/sim/creditor.test.ts` is gone. Retune the tomb fight without raised mercs. Rating 7's boss effect on the Creditor: the tomb is not on a layer map, so deal it with `EffectDeck.deal(1, {}, true)` on the tomb stage.
- `standUp` avoids enemy zones and traps but not stage hazards (spikes, vents), which live in the game layer. Check the tomb has none, or route stand-up through a game-layer check.
