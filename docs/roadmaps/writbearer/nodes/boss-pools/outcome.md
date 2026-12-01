# Outcome: boss-pools

## Done

- `POOLS` is 2 pools of 5. Order, which decides old seeds' rolls:
  - Phase 1: `broodMother`, `drownedReeve`, `lanternEater`, `abbess`, `drownedChoir`.
  - Phase 2: `gatekeeper`, `siegeCrew`, `bridgeWarden`, `ossuaryBishop`, `usurper`.
- Built bosses: Brood Mother and Abbess (phase 1), `Gatekeeper` (phase 2). Unbuilt ids fall back to the first built boss of their pool, so the Drowned Choir rolls as the Brood Mother and the Usurper as the `Gatekeeper`. `e2e/map.spec.ts` does not name the boss, so it needed no edit.
- The Hollowed Saint keeps its def and is in `BOSSES` (the compendium, the view and the map name read it) but in no pool. Its `phase` is 1 only to satisfy the type, and its template keeps the old numbers. The Faceless Regent was never built.
- `BossDef.phase` is `0 | 1`.
- Stats: templates in `src/content/bosses/templates.ts` use the doc 18 rows (phase 1: accuracy 19, evasion 11; phase 2: accuracy 29, evasion 21). The `Gatekeeper` is rewritten: health 6000, attack 70 to 85, armor 95. Brood Mother and Abbess already fit phase 1 health, attack and armor.
- Contract `boss-def` is v4, frozen. The change request moved to `reviews/boss-def-change-request-2-done.md` (`-done.md` already existed).
- Tests: `boss-pool`, `boss-stats`, `boss-roll`, `bosses` updated. The Saint's tests spawn her by id.
- Changeset `.changeset/boss-pools.md` (`patch`).

## Abbess check

The no-Cleric and three-merc boss tests had a narrow margin. With the new rows, a probe over 6 seeds gave the Abbess 6 of 6 for vanguard, ranger and cleric, and 6 of 6 for warden, duelist and arcanist at +4 levels. The party levels in the test are now 9 and 19.

## Left

- `test/sim/bosses.test.ts` "not by two" check: the two-merc party beat the Brood Mother 6 of 6 at level 9, but that boss is not in the check. The `Gatekeeper` is beaten by 0 of 6, the Abbess by 1 of 6. Fit nodes tune these.
- The bb nodes need no brief edit for the pools, but each still reads the old change request path in its brief.
