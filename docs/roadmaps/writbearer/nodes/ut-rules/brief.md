---
id: ut-rules
title: Upgrade tiers: stacking lines, legendaries and pooled offers
status: done
priority: must
type: feature
outline: false
milestone: starting-jobs
target:
from:
size: L
spike: false
verify: pnpm vitest run test/sim/builds.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 247378
owns:
  - src/sim/builds.ts
  - test/sim/builds.test.ts
  - docs/roadmaps/writbearer/nodes/ut-rules/
shared:
  - src/sim/unit.ts
  - src/game/save.ts
  - src/game/game/saving.ts
  - src/content/jobs/warden/upgrades.ts
  - src/ui/spell-panel.tsx
reserves: []
provides: [builds]
depends_on: []
---
# Upgrade tiers: the rules

## Goal

Replace the one elite upgrade per spell with the three upgrade tiers of `GOAL.md` ("Upgrade tiers"): stacking commons and elites, up to 3 legendaries per spell, and pooled offers. Freeze `contracts/builds.md` version 3.

## Context

- Contract: `contracts/builds.md`, the "Version 3" section. Rules code: `src/sim/builds.ts`. `Unit.upgrades` is in `src/sim/unit.ts`.
- Design: `docs/design/16-builds.md#legendaries` (stacking, link, own numbers, damage rules).
- The spell panel shows a spell's upgrades: `src/ui/` (find the panel build-rules added with `grep -rn upgradeOf src/ui`).
- Saves: `src/game/save.ts`, `src/game/game/saving.ts`.

## Steps

- [ ] Add `tier`, a count-aware `describe` and `patch`, and `damage` to `Upgrade`.
- [ ] Make `unit.upgrades` a spell id to id list. `spellOf` folds every held line in order: commons and elites by count, then legendaries.
- [ ] `offerTier(unit, tier, rng, n)` with the pool and damage rules of the contract.
- [ ] Save round trip, and the old-save rule: drop an unresolved single upgrade id and give +1 shard.
- [ ] The spell panel lists held lines with their counts and legendaries.
- [ ] Mark the contract `status: frozen`, add the v3 line under Changes.

## Acceptance

- [ ] `test/sim/builds.test.ts` covers: a common stacks 5 times and the patch grows with count; a fourth legendary on a spell is refused; an offer for a merc holding a legendary always holds a card for that spell (1,000 seeds); a no-damage spell gets no `damage` line before its damage legendary; same seed, same offer; save round trip; old save refund.
- [ ] The current jobs' 84 elite upgrades still load as `tier: 'elite'` with count 1, so the game runs until the job nodes replace them.
- [ ] Fast check passes.

## Sizing

Rules, save shape, one panel change, and a test file rewrite. L.

## Notes for the worker

- Keep `applyUpgrade`, `cannotUpgrade` and `upgradeOf` working for the old offers until ut-offers replaces their callers. Mark them deprecated in a one-line comment.
- Do not write any job's lines here.
