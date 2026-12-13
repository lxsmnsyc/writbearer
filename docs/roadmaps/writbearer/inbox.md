# Inbox

Design items with no node yet, from `COVERAGE.md`. Decide at a checkpoint whether each becomes a node or is dropped.

- Aegis "the citizen always has a Ward refilled outside combat" (09#Cleric): built as a 3 s refill out of a fight. Decide whether that matches the design or needs a node.
- "Surface Temple = the Church" (10#World / structure): an open lore choice. Needs a design decision, not code.
- Ranged monsters shoot from 6 tiles and step back (13#Elite affixes): survey says built. Confirm, then mark built in COVERAGE.md.
- Overpay at the Waystation (paying a merc more than its wage): not designed. Hazard Pay, Paid in Full and Haggler return as Sellsword upgrades if it is built (doc 16).
- Arcanist elements: if Elemental Sense proves hard to build or balance, split Fire and Frost into separate jobs, or rework the elemental damage calculation (maintainer, 2026-10-27).
- A Ranger raised to the monster side by the Creditor still chains Charged Arrow among its own side. Guarding it makes `creditor.test` too easy (3 wins of 6, limit 1). Fix together with a Creditor retune.
- Cleric parties with the Sellsword or the Duelist win the layer-1 boss only 5 and 7 of 24 seeds (roster-balance); `bosses.test` sums the layers, so it does not catch this. Tune in a later balance pass.
- `e2e/orders.spec.ts` and the first `e2e/recruit.spec.ts` test failed once in a 4.4-minute full e2e run and passed alone and on rerun (roster-balance). Watch for flakes.
- A `GameState` test harness (stubbed canvas) that calls `moveOn`, so hooks on area change (`restoreAll` from be-strippers) can be tested through the real path.
- No game monster raises corpses yet: be-corpse-raisers left no `Template` flag or `SPAWN_STEPS` entry. The first raiser monster (the Summoner of doc 07, or the Ossuary Priest in be-monsters-deep) calls `markRaiser` from its own spawn step.
- `pnpm test` failed once in 734 during the PR #26 review and passed on reruns; the failing test was not captured. Suspect `test/sim/concealment.test.ts` (5 s timeout, load-sensitive).
- Revenant Knight bestiary text (`src/content/bestiary.ts`, `revenantKnight.how`) says Neutral blows "lose a third"; against Spectral 2 they lose 30%. Reword with the next bestiary pass.
- Item requirements in red show only in the inventory: shop and vault tooltips do not pass `unit` to `ItemCard`. `ItemCard` also finds the requirement line by its text (`startsWith('Requires ')`); return it as a field from `itemLines` when ie-item-bonuses or ie-cards touch the tooltip.
- Major Arcana (phase omens, reversal chosen by the player, replacing shrines) and the Event redesign (no monsters, most choices on one merc): drafted in `docs/design/19-omens-and-events.md`, not settled (sixth round). No node until the maintainer settles them.
- "Cards are debt notes" (sixth round) is lore. It may reach card names and tooltips; decide with card-percent or ie-cards.
- The 146 `tier: 'common'` and `'elite'` tags in `src/content/jobs/*/upgrades.ts` stay after upgrade-rarities (builds v6 says `Tier` loses them). Offers read only common lines plus `ELITE_ONLY` in `src/sim/rarity.ts`. A cleanup node removes the tags and `ELITE_ONLY` together.
- Run-sim win rate is about 4% at rating 1 (2 of 48 first tries, Vanguard, Ranger, Cleric), the same on main 2ac6e1e before hub-items. Pinned three-phase seeds (S30, S34) break whenever random draws move. Decide with the maintainer: tune the sim's picks, or the game's numbers (cc-tuning).
- Chests still hold a potion beside their gold (loot-gold-cards kept it; the design names only monster drops). Maintainer to confirm.
- boss-reward-room: the portal and resolution screen had no manual browser check (no Chromium). Check it in the browser before the cut. Nits left: clamp the saved `keys` to 0..2 on load, derive `KEY_LINE` (src/ui/resolution.tsx) from `KEY_NAME`.
- Doc pass after hub-items: docs/design/11-stages.md:25 still lists the Waystation as a place kind; docs 06 and 17 still say "Gold, Items or Lives" and "legendary" in places. Internal names left: the `waystation` icon (src/ui/station.tsx, src/ui/map.tsx) and test/sim/waystation.test.ts, which now tests the Guild House.
- guild-hub: the rest between phases sets only health and mana (as the contract says); statuses and cooldowns carry over. Maintainer to confirm.
- card-percent: the Hollow Shieldbearer card gives +8% block chance, but block only exists on the Vanguard weapon now, so it does nothing on other mercs. Maintainer to choose: keep, rework into a general defense bonus, or drop.
- Tuning: Maim's slow lasts the existing 1.2 s SLOWED duration (item-ability-scripts); likely too short.
