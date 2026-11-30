# Outcome: ut-offers

## Built

- `src/game/offers.ts` (was `mastery.ts`): `UpgradeOffer { title, tier, merc, cards: string[] }`, `offersFor`, `queueOffers(g, tier, stream, save?)`, `clearTier`, `bossGives`, `takeCard`, `loadOffers`, `OFFER_STREAM`.
- Offers: Fight area clear gives commons, Elite area and Labyrinth give elites (`checkObjective`, before the chest), the boss of phases 1 and 2 gives legendaries (`checkBoss`, `src/game/game/fight.ts`, run from `tick.ts`), the Guild House exit gives legendaries (`joinArea`, `areas.ts`).
- Waystation offers removed (`station.ts`). `rollMastery` removed from `src/gen/graph.ts`; `mastery` stays in `Reward` and pays gold. No `mastery` over 200 seeds (tested).
- An Elite area pays its road reward twice (`times` in `rewards.ts`).
- `src/ui/upgrade-offer.tsx`: per merc, panel label by tier, legendaries in amber.
- `test/support/build.ts`: `tierLines` (two lines of each tier per spell).
- `docs/design/16-builds.md` updated. `docs/design/14-gauntlets.md` had no old offers to change.
- Old saved offers (cards as `{merc, upgrade}`) are dropped on load.

## Deviations

- The v2 helpers `applyUpgrade`, `cannotUpgrade`, `offerUpgrades`, `upgradeOf` stay in `src/sim/builds.ts` (orchestrator order: run-sim calls them). A follow-up node removes them.
- `test/gen/item-roll.test.ts`: fake `g` gains `stage: { kind: 'combat' }`.
- `e2e/waystation.spec.ts` edited (offers removed, asserts none). `e2e/save.spec.ts` edited: after the Guild exit click it takes the first card of each "Legendary upgrade" panel, and passes when none appears. Neither is run.
- Clear and boss offers do not save. A save resumes at the area entrance, and the replayed area draws the same offers from the same stream.
- `test/support/run-sim.ts` now picks through `offerTier`, `clearTier` and `bossGives` (common, elite, legendary at the start and for phase 1 and 2 bosses).
- `src/gen/CLAUDE.md`: names `rollMutators` as the last draw.
- Endless: boss legendaries only in phases 1 and 2, same as story (open question in GOAL).

## Stubs left

- None.

## Gotchas

- The run-start offer is queued at the Guild exit. The save at the first area's entrance holds it only if still open.
- Boss credit reuses `g.offeredAt` (stage index).

## Proposed learnings

- None.

## Verification

- `pnpm typecheck`, `pnpm test` (100 files pass) run; lint rerun after fixes.
- `pnpm test:e2e` not run.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium: UI and save shape not covered by e2e.
