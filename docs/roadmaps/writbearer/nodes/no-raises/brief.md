---
id: no-raises
title: "Remove raising party mercs, and the Cleric raise legendaries"
status: done
priority: must
type: refactor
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
verify: pnpm vitest run test/sim/no-raises.test.ts test/sim/town.test.ts test/sim/builds.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 185900
owns:
  - test/sim/no-raises.test.ts
  - docs/roadmaps/writbearer/nodes/no-raises/
shared:
  - src/game/town.ts
  - src/ui/town.tsx
  - src/content/items.ts
  - src/sim/mechanics/death.ts
  - src/sim/mechanics/heal.ts
  - src/sim/unit.ts
  - src/content/jobs/cleric/upgrades.ts
  - src/content/jobs/cleric/spells.ts
  - test/sim/town.test.ts
  - test/sim/builds.test.ts
reserves: []
provides: []
depends_on:
  - on: no-hiring
    kind: hard
    why: both edit src/game/town.ts and src/ui/town.tsx; the tavern goes first
---

# Remove raising party mercs, and the Cleric raise legendaries

## Goal

Remove every way to raise a fallen merc: the Temple's raise, the Resurrection item and the raise card, and Heal's raise path in the sim. Take the Cleric's `resurrection` and `MARTYR` legendaries out of the offers. `cleric-legendaries` designs and builds their replacements.

## Context

- Source: `GOAL.md`, third round (Raises go); doc 17 "Other places lives touch"; `reviews/three-phases-impact.md`, section "Temple, raises and the Cleric".
- `src/game/town.ts` (`raiseCost`) and `src/ui/town.tsx`: remove the raise service. The Temple keeps its other services.
- `src/content/items.ts`: remove the Resurrection item and the raise card. Check the item and card tables.
- `src/sim/mechanics/death.ts`, `src/sim/mechanics/heal.ts`, `src/sim/unit.ts`: remove the raise code paths. Keep one stand-up path (`Unit.revive`), which `merc-lives` uses. A fallen merc stands up by lives and the area clear only.
- Monster raisers (`be-corpse-raisers`, the Ossuary Priest's Bone Thralls) never raise a party merc's corpse. Add a test.
- `src/content/jobs/cleric/upgrades.ts`: `resurrection` (line 274, Heal raises a dead merc) and `MARTYR` (line 294, the dead allies rise). Remove both from Heal's legendary list so no offer holds them. Heal then holds one legendary, Wrath, until `cleric-legendaries`. Remove or retarget the common and elite lines that `requires` them (doc 16 lists Strong Rise for Martyr). Check `src/content/jobs/cleric/spells.ts` for raise-only mana and cooldown values.
- A save that holds either legendary loads without it. Say how in `outcome.md`.
- Doc 16 text for these legendaries is `cleric-legendaries`'.
- `test/sim/builds.test.ts`: any count of legendaries per job reads 10 for the Cleric until `cleric-legendaries` restores 12.

## Steps

- [ ] Remove the Temple raise, the item and the card.
- [ ] Remove the sim raise paths for party mercs.
- [ ] Remove the two Cleric legendaries and the lines that need them.
- [ ] Fix the tests that counted them.
- [ ] Add a changeset (`patch`).

## Acceptance

- [ ] The Temple offers no raise. No item or card in the tables raises a merc (`test/sim/no-raises.test.ts`).
- [ ] Heal on a fallen merc does nothing, and no monster raiser makes a Bone Thrall from a merc (test).
- [ ] The Cleric's offers never hold `resurrection`, `clMartyr` or a line that requires them, over 1000 seeds (test).
- [ ] A save holding either legendary loads (test).
- [ ] `pnpm vitest run test/sim/no-raises.test.ts test/sim/town.test.ts test/sim/builds.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Removals in the sim, the town and one job's upgrades. M.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- `Unit.revive` stays. It is the stand-up of `merc-lives`.
