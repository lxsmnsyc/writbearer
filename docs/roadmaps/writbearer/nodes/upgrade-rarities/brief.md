---
id: upgrade-rarities
title: Eight upgrade rarities in place of common and elite
status: done
priority: must
type: feature
milestone: hub-items
size: M
risk: medium
verify: pnpm vitest run test/sim/rarity.test.ts test/game/offers.test.ts
exclusive: []
owns:
  - src/sim/rarity.ts
  - test/sim/rarity.test.ts
  - docs/roadmaps/writbearer/nodes/upgrade-rarities/
shared:
  - src/sim/builds.ts
  - src/game/offers.ts
  - src/game/rating.ts
  - src/game/save.ts
  - src/ui/upgrade-offer.tsx
  - src/ui/spell-panel.tsx
  - test/support/run-sim.ts
  - test/game/offers.test.ts
  - test/sim/builds.test.ts
reserves: []
provides: [builds]
depends_on:
  - on: covenant-rename
    kind: hard
    why: the rarity named legendary collides with the old tier name until the rename lands, and both edit builds.ts and offers.ts
added: 2026-12-12
spent: 420000
---

# Eight upgrade rarities in place of common and elite

## Goal

Replace the common and elite tiers with 8 rarities, as `docs/design/16-builds.md` "Rarity tiers" says. Each card in an offer rolls its own rarity by weight; an Elite or Labyrinth offer shifts it up one; past rare a card holds more lines of the same spell.

## Context

- Source: `GOAL.md` "Eighth round"; `docs/design/16-builds.md` "Rarity tiers (2026-12-11)" (the table is the rule). Contract: `../../contracts/builds.md`, with `../../contracts/builds.change-request.md` (v6). Freeze v6 when done.
- Offers: `offerTier` in `src/sim/builds.ts` L329-357; `clearTier` in `src/game/offers.ts` L81 (the only place Elite changes offers); `rulesFor(rating)` in `src/game/rating.ts`.
- Run sim: `pickUpgrades` in `test/support/run-sim.ts` L374-385 and `offer(clearTier(...))` L1647.

## Steps

- [ ] `Rarity` type and `RARITY_SCALE` (×1, ×1.5, ×2, then 2 lines ×2, 2 lines ×3, 3 lines ×3, every line ×1.5, every line ×3) in `src/sim/rarity.ts`. Weights by rating, each rarity rarer than the one below, a higher rating moving them only slightly up. No floor.
- [ ] A card is one spell plus its rarity and its line ids (lines picked at random, none twice). Picking it applies each line at its scale. No number on one card past ×3 its common size.
- [ ] Elite and Labyrinth offers roll, then shift up one; primordial stays.
- [ ] Offer UI shows the rarity name and color, and every line on a wide card.
- [ ] Saves keep picked cards with their rarity; a save from before (common or elite tier) loads as common or rare.
- [ ] Run sim uses the new offers; `run-sim.test.ts` still passes.

## Acceptance

- [ ] `test/sim/rarity.test.ts`: weights rise toward the bottom at every rating; an epic card holds 2 different lines; ancient holds every line; elite shift moves rare to epic and leaves primordial; no number past ×3.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

New rule in one module plus the offer path and its UI. M, risk medium because offers feed every run.

## Notes for the worker

- Weights are first guesses; do not ask the maintainer to approve them.
- Covenant offers (run start and bosses) are not rarities. Leave them as they are.
- Bump `SAVE_VERSION` only if the save shape changes; prefer mapping old fields.
- Changeset: minor.
