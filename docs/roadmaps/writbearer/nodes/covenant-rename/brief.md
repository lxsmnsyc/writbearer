---
id: covenant-rename
title: Rename the legendary upgrade tier to Covenant
status: done
priority: must
type: refactor
milestone: hub-items
size: M
risk: low
verify: pnpm typecheck && pnpm vitest run test/sim/builds.test.ts test/game/offers.test.ts
exclusive: []
owns:
  - src/content/jobs/*/upgrades.ts
  - src/ui/upgrade-offer.tsx
  - src/ui/spell-panel.tsx
  - test/content/jobs.test.ts
  - test/sim/*-upgrades.test.ts
  - docs/roadmaps/writbearer/nodes/covenant-rename/
shared:
  - src/sim/builds.ts
  - src/game/offers.ts
  - src/game/save.ts
  - src/game/game/fight.ts
  - src/game/game/areas.ts
  - test/support/run-sim.ts
  - test/sim/builds.test.ts
  - test/game/offers.test.ts
reserves: []
provides: []
depends_on: []
added: 2026-12-12
spent: 191000
---

# Rename the legendary upgrade tier to Covenant

## Goal

The spell-changing upgrade tier is called Covenant in the design (`GOAL.md`, eighth round). Rename `'legendary'` to `'covenant'` everywhere in code and UI, so the name "legendary" is free for the rarity that `upgrade-rarities` adds. Behavior does not change.

## Context

- Source: `GOAL.md` "Eighth round"; `docs/design/16-builds.md#covenants`.
- `Tier = 'common'|'elite'|'legendary'` in `src/sim/builds.ts` L21; `legendariesOf`, `findDamageLegendary`, `cannotPick` L255-283, `offerTier` L329-357.
- `BOSS_LEGENDARY_LAYERS`, `queueOffers('legendary', ...)` in `src/game/offers.ts`, `fight.ts` L184, `areas.ts` L150.
- Every `src/content/jobs/*/upgrades.ts` has `tier: 'legendary'` 12 to 15 times. UI label "Legendary upgrade" in `src/ui/upgrade-offer.tsx` L17-27, `spell-panel.tsx` L132.
- Saves store `offers?: UpgradeOffer[]` with a `tier` field (`src/game/save.ts` L113).

## Acceptance

- [ ] `grep -rn "legendar" src test` finds nothing but a save-load mapping of the old value.
- [ ] A save holding an offer with `tier: 'legendary'` loads as `'covenant'` (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Mechanical rename over about 15 files. M.

## Notes for the worker

- Rename identifiers too (`legendariesOf` to `covenantsOf`, `BOSS_LEGENDARY_LAYERS` to `BOSS_COVENANT_LAYERS`).
- Do not bump `SAVE_VERSION`: map the old string in `loadOffers` instead.
- Changeset: patch ("The spell-changing upgrades are now called Covenants").
