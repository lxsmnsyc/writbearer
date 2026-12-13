# Outcome: card-percent

## Built
- `src/sim/item.ts`: `Socketable.fits` gone; `canSocket(card, item)` is true when the card has a socket entry and the item has a free socket. No type check. `Socketable.setup` stays (no card uses it now).
- `src/content/cards.ts`: kind constants (`WEAPON`, `SHIELD`, ...), the `buildupOnHit` and `steadyNerve` listeners and their imports are gone. Crawler and Hollowed Saint use `{ buildupOnHit, share }`, Hollowed uses `{ buildupTaken: ['dread'], factor: 0.5 }`, one modifier each.
- Text of what a card fits is gone from `itemLines` (`src/gen/loot.ts`, `TYPE_NAME` removed) and the compendium entry (now "Fits any item with a free socket.").
- Tests: `test/sim/card-percent.test.ts` (fits over `CARDS` and three items, percent table, Crawler and Hollowed Saint, Hollowed factor); `cards.test.ts` socket test rewritten (a body card now fits a sword).
- `.changeset/card-percent.md` (minor).

## New values
| Card | Before | Now |
|---|---|---|
| Revenant Knight | +8 armor | +10% armor |
| Hollow Archer | +10 accuracy | +10% accuracy |
| Tithe-Taker | +10 evasion | +10% evasion |
| Skulker | +8 evasion | +8% evasion |
| Horn-Bearer | +15 evasion | +15% evasion |
| Gatekeeper | +40% armor, -15 evasion | +40% armor, -15% evasion |
| Crawler | 15 Poison buildup per hit | `buildupOnHit` poison, share 0.15 |
| Hollowed Saint | 25 Dread buildup per hit | `buildupOnHit` dread, share 0.25 (Occult -15% kept) |
| Hollowed | listener, Dread x0.5 | `buildupTaken` dread, factor 0.5 |
| Others (Mite, Horn Post, Confessor, Drowned Bell, Penitent Slinger, gems, cards already in percent) | | unchanged |

## Hollow Shieldbearer block card
Kept as `+8% block chance` (points). Block only counts on the Vanguard weapon now, so on any other merc the card does nothing. Orchestrator: keep, rework (for example to armor), or drop.

## Deviations
- Removed the `fits: [ItemType.X]` line (and the unused `ItemType` import) from 45 monster files under `src/content/monsters/p*/`, plus `test/content/monster-def-example.test.ts`, `src/game/compendium.ts`, `src/gen/loot.ts`. Needed because the field no longer exists; only that line changed.
- Items have no tier field in code yet (recipes-shop), so "one item of each tier" is tested with a hood, a hauberk and an arming sword, each given 1 socket.
- Royal Armorer card converted from +20 armor flat to +20% armor (coordinator request).
- Derived stats are whole numbers, so percent tests allow 1 of rounding.

## Gotchas
- `Socketable.setup` and `refreshCards` stay for other users of the hook.
- Save format unchanged; card ids unchanged.
- The weapon case of `canSocket` is unreachable: the job weapon is not an `Item`, so it never reaches the check.
- `Socketable.setup` is now unused by any card (kept for the hook).
- Audit of def cards (`DEF_CARDS`): the only flat value of a percent kind was Royal Armorer's armor, now +20%. All other flat values are base stats or resistance.
