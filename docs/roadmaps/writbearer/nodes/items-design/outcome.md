# Outcome: items-design

## Verdict

Drafted. The Design and Interface sections of `contracts/items-v2.md` are written, status draft, for the maintainer's review. The "Item rework" section of `docs/design/06-items-inventory.md` now states the rules and links to the contract for the full content. No game code changed.

## What was drafted

- **Slots (recommended):** Weapon, Body, Head, 2 trinkets. Shields are part of the shield jobs' weapon item. Alternative: Weapon, Offhand (shields only), Body, 1 trinket.
- **Recipe rule:** each step is the item below + 1 component + a fee. Lines fork once at the Base kit. Sockets: weapon kit 4, other Base 3, Built 2, Advanced 1, Unique 0.
- **Prices:** components 100. Fees 100, 200, 300. A Unique is 900 over the free kit. Sell-back 50%, or 100% during the visit of purchase.
- **Gold estimate:** about 180, 1,200 and 2,500 at the three shop visits, from `rollGold` and the chest code, assuming about 18 kills an area. A typical run ends with 1 Unique.
- **Job kits:** 7 jobs, 2 lines each, each line one shape on the figure and ending in a named Unique (14).
- **Components:** 8, each also a Base trinket.
- **Armor:** 5 shared lines by weight (heavy, light, cloth body; heavy, light head), each ending in a Unique.
- **Trinkets:** 5 built, 3 Uniques.
- **Existing items:** 7 of 8 Uniques kept as recipe Uniques; Mire Treads goes. `BASES` fold into kits and armor bases.
- **Cards:** percent of the wearer's total. Flat N becomes N%, flat base stat N becomes 3N%. Chances stay in points. Buildup becomes a share of the target's threshold. Card fits shrink to Weapon, Armor, Trinket.
- **Interface:** `ItemTier`, new `EquipSlot` and `ItemType`, `Recipe`, `ItemDef`, `Item`, `SOCKETS`, `SELL_SHARE`, and a new `{ base, percent }` modifier.

## Open questions (in the contract, each with a recommendation)

1. Armor slots and shields: Body + Head with the shield in the weapon (recommended), or Body + Offhand.
2. Trinkets: 2 (recommended) or 1.
3. Lines per job: 2 now (recommended) or 3.
4. Sets: remove (recommended), turn into trinket Uniques, or park.
5. Sell-back: 50% with a same-visit refund (recommended), flat 50%, or flat 75%.
6. Card percent base: the wearer's total (recommended) or the item's own stats.
7. Buildup cards: share of the threshold (recommended) or flat.
8. Phase 3 gold has no shop after it: cut it and raise card drops (recommended), let the Camp's stall take it, or leave it.
9. Starting kit: weapon, body and head free (recommended), or weapon only.
10. Start gold: keep 180 (recommended) or raise to 200.

## For the orchestrator

- The kill count per area (18) is a guess. recipes-shop's run-sim rule should measure gold per visit; prices scale by one factor.
- Question 8 touches loot-gold-cards, which runs now. That node changes no gold amounts, so nothing conflicts yet.
- job-kits should check each effect against its spell's code; some name statuses loosely.
- 22 Uniques with code effects is the biggest cost in job-kits. Splitting it per job fits.

## Revision 2 (2026-12-13)

The maintainer answered the 10 questions. `contracts/items-v2.md` is now version 2, still draft.

- Kept: Body + Head with the shield in the weapon, 2 trinkets, sets removed, sell-back 50% (100% in the visit of purchase).
- Lines replaced by a DotA 2 recipe graph: 8 components, 8 shared intermediates, a composition rule (a held item stands in for its parts). Per job: a weapon base, 2 Advanced weapons, 3 weapon Uniques (21). Armor: 5 bases, 10 Advanced, 5 Uniques. 3 trinket Uniques.
- Cards: one rule per bonus kind, from Ragnarok Online and Diablo 2. Buildup: one rule per value. The `{ base, percent }` modifier is dropped; 3 buildup modifiers are added.
- Phase 3 drops no gold and no items (orchestrator's call). The gold curve ends at visit 3.
- Start kit: the weapon base only. `START_GOLD` is set by a 48-seed run-sim measurement in recipes-shop.
- 5 new open questions in the contract, each with a recommendation.

## Revision 3 (2026-12-13)

The maintainer rejected the v2 per-job weapon trees: they fix what each merc can build. `contracts/items-v2.md` is now version 3, still draft.

- Exact parts, as DotA 2: one recipe of exact ids plus a fee per item. The composition rule goes.
- Job weapons: job-only, one shape, 3 steps (Base, Advanced, top), one per shop visit. Each step adds about 25% then 60% damage or magic attack, no effect. Parts: Whetstone or Ink Stone. The Warden and Duelist lose the buckler.
- Body, Head and trinkets: one shared pool for every job. 9 components, 2 armor bases (Leather Jerkin, Hood), 10 intermediates, 20 finished items in 5 roles (Tank, Support, Damage, Caster, Control). Each role uses 2 slot kinds with 2 items in each. Every finished item costs 600.
- Finished items amplify categories the builds already use: `Category.Kind`, `Category.Rank`, `Category.AttackRange`, heals at `HealPriority.Amplify`, `unit.ward`, `Skill.mends`, status ids. 9 new `Modifier` members; `amplify` accepts `Category.Kind`; Ward needs a `giveWard` helper.
- Armor weight dropped: any job wears any armor, so armor restricts no role.
- `src/content/uniques.ts` removed (open question 2).
- Worked example: the same Cleric as Support (Choir Vestments, +15% heals) and as Caster (Scholar's Circlet, +12% magical damage), each with a Silver Censer Staff.
- 4 open questions: slot kinds per role, old Uniques, weapon step parts, phase 3 road rewards.

For the orchestrator: job-kits now builds the weapon tiers and the shared pool, including the 9 new modifiers. The run-sim buy rule in "Gauging start gold" aims at one finished item per job.

## Revision 4 (2026-12-13)

The maintainer set the item structure. `contracts/items-v2.md` is now version 4, still draft.

- 4 generic item slots per merc; any item goes anywhere. Slot kinds, armor bases and weight classes go.
- Job weapon: not an item, no slot. Part of the merc, upgraded at the Guild House for gold only: tier 2 for 200, tier 3 for 400 more. No parts, no effect. Block stays on the Vanguard only; the Sellsword loses its buckler and goes two-handed.
- Tier 1: 12 components, one per stat aspect, 100 each. New stats: attack speed (divides `Kit.interval`) and health regeneration.
- Tier 2: 13 pairs, 300 each, both aspects plus one light hidden stat; 3 per role.
- Tier 3: 15 finished items, 600 each, 3 per role: 9 passives, 3 auras, 3 abilities.
- 6 new hidden stats as `Derived` numbers: lifesteal, cooldown reduction, mana cost reduction, crit damage, health regen amp, thorns. 5 new `Modifier` members for existing hooks (heal dealt and taken, buildup on hit, dealt and taken, status time); `amplify` accepts `Category.Kind`.
- Item abilities: instant, cooldown only, checked beside `drinkFromBelt`. The player sets Auto, Elites or Off per ability; the AI uses one of 3 rules (allies hurt, foes near, target pack).
- Cards fit any item; the weapon has no sockets. Old gear in a save becomes 50 gold an item, its cards go to the pack.
- Worked example: Support Cleric ends with Hymnal (heals +25%), offensive Cleric with Sorcerer's Crown (magical damage +15%), both on weapon tier 2.
- 4 open questions: manual ability fire, aura stacking, duplicate items, health regen base.

For the orchestrator: two new outline nodes, `hidden-stats` (the 6 stats, attack speed, the 5 modifiers) and `item-abilities` (abilities and auras). job-kits now depends on both. item-slots, recipes-shop and card-percent goals follow the 4 generic slots.

## Revision 5 (2026-12-13)

The maintainer answered v4's questions and asked for abilities on every finished item. `contracts/items-v2.md` is now version 5, still draft.

- Every finished item has stats, a hidden stat (a number) and one named ability: 3 actives (Toll, Stand Fast, Snare), 9 passive procs or triggers (Echo, Cleave, Bash, Counter Spikes, Last Oath, Arc, Rewind, Maim, Hex Mark), 3 auras (Lantern Light, War Cadence, Wellspring). Each passive has a trigger, a chance and an internal cooldown or condition.
- Code: 3 runners (active, proc, aura) and 12 ability scripts; auras are data. One new status, `hexed`.
- Actives: toggle only (Auto, Elites, Off) and the AI rule. The same aura counts once per ally. Health regen base 0.
- New Stacking table, per stat, after DotA 2: additive for most; crit chance as independent rolls; crit damage and block highest only; cooldown and mana cost cuts and buildup taken multiplicative; named passives once per merc per name. Card chance stacking now follows it.
- Decisions D18 to D23 added, phase 3 rewards Cards or Lives only among them.
- 3 open questions: old gear as 50 gold (a), Sellsword two-handed with no buckler (a), evasion additive as a rating (a).

For the orchestrator: item-abilities now covers passive procs as well as actives and auras.
