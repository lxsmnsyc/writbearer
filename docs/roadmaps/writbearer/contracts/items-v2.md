---
name: items-v2
version: 2
status: draft
audience: public
approved:
defined_by: items-design
---

# Contract: items-v2

## Purpose

The reworked items: slots, the recipe graph, tiers, sockets, job weapons, armor, trinkets, Uniques, prices and card rules. Used by item-slots, recipes-shop, job-kits and card-percent. Drafted by the items-design spike from `docs/design/06-items-inventory.md` "Item rework", revised from the maintainer's answers of 2026-12-13.

## Design

All numbers are first guesses for the run sim to tune. Every item has fixed stats. No copy of an item differs from another, except for the cards set in it.

### Slots

| Slot | Holds |
|---|---|
| Weapon | The job's weapon. For a shield job the shield is part of the weapon item ("Sword and Tower Shield"). |
| Body | Body armor: heavy, light or cloth. |
| Head | A helm or a hood. |
| Trinket 1 | A component, an intermediate or a trinket Unique. |
| Trinket 2 | The same. |

- No offhand slot. Cloak and boots go.
- Two-handed is a figure rule and a damage rule only: about 25% more damage than a one-handed weapon, no block. It takes no slot.

### The recipe graph

Items are built as in DotA 2: a recipe is a set of parts plus a fee, and the same part feeds many recipes. There are no fixed lines.

| Tier | What it is | Recipe | Sockets |
|---|---|---|---|
| Base | Components, job weapon bases, armor bases. | Bought plain. | Weapon base 4, others 3 |
| Built | Intermediates. Job-agnostic, worn as trinkets. | 2 components + fee | 2 |
| Advanced | Job weapons and armor. | 1 weapon or armor base + 1 intermediate + fee | 1 |
| Unique | Named finished items. | Weapon or armor: base + 2 intermediates + fee. Trinket: 2 intermediates + fee. | 0 |

- **Composition rule.** A held item stands in for its own parts, and the fee paid in it counts toward the target's fee. So an item builds into every recipe whose parts include all of its parts. Example: Bastion Shield (base + Signet) builds into Gravewarden's Bulwark (base + Signet + War Band) and into The Standing Order (base + Signet + Pilgrim's Knot).
- **Order is free.** A player can hold War Band as a trinket first and add the base later. Every path to an item costs the same.
- **Shared parts.** Each component feeds 2 intermediates. Each intermediate feeds 8 to 13 finished items across jobs, armor and trinkets.
- **Job identity.** Weapon bases, Advanced weapons and weapon Uniques are job-only (`jobs` set). Components, intermediates, armor and trinkets are job-agnostic, except heavy armor. Every weapon of a job keeps the job's one signature shape (GOAL.md minimalist rule): a built weapon changes the shape's size and one detail, and never adds a second shape.
- **Per job:** 1 weapon base, 2 Advanced weapons, 3 weapon Uniques. Advanced X and Y each take one intermediate. Unique 1 takes both (X + Y), Unique 2 takes X + Z, Unique 3 takes Y + W. So each Advanced weapon builds into 2 Uniques.
- An item with a card in it cannot go into a recipe (doc 06).
- The shop lists every item of the party's jobs and every job-agnostic item from the run's start, Uniques included.

### Prices

| What | Gold |
|---|---|
| Component | 100 |
| Weapon base or armor base | 100 |
| Intermediate | 2 components + 100 fee = 300 |
| Advanced (weapon or armor) | base + intermediate + 200 fee = 600 |
| Weapon or armor Unique | base + 2 intermediates + 500 fee = 1,200. From an Advanced: + intermediate + 300. |
| Trinket Unique | 2 intermediates + 300 fee = 900 |

- **Sell-back:** 50% of the item's full price. An item sold in the same Guild House visit it was bought or built in returns 100%. Cards in a sold item are lost.
- **Start kit:** each merc starts with its job's weapon base and nothing else. See [Decisions](#decisions), Q9.
- **Start gold:** `START_GOLD` is a parameter, set by measurement in recipes-shop. See [Gauging start gold](#gauging-start-gold).

### Gold per phase

From today's economy (`rollGold` in `src/gen/loot.ts`: 4 to 12 times the purse level; `spoilsOf` and `layChest` in `src/game/game/rewards.ts`). Phase 3 drops no gold (Q8).

| Shop visit | Gold to spend | Source |
|---|---|---|
| Before phase 1 | `START_GOLD` (S) | Gauged. |
| Before phase 2 | S + about 1,000 | run-sim-3 measured about 1,185 at phase 1's end with S = 180. |
| Before phase 3 | leftover + about 2,300 | Estimate: phase 2 earns about 2,250, plus about 530 for 2 Gold rewards, less potions. |
| After phase 3 | none | Phase 3 drops cards and gives levels only. |

The run spends about S + 3,300 for a party of 4. As a check, that buys body and head bases for all 4 mercs (800), 1 weapon Unique (1,200), 1 other Advanced weapon (600) and a few components worn as trinkets. A typical run ends with 1 Unique. Prices sit on one scale: if recipes-shop measures more or less gold, scale every price and fee by the same factor.

### Components

Each component is a Base trinket (3 sockets, 100 gold).

| Component | Stat | Builds into |
|---|---|---|
| Iron Plate | +15 armor | Signet, War Band |
| Whetstone | +12% attack | War Band, Blade Ring |
| Bloodstone | +80 max health | Signet, Pilgrim's Knot |
| Feather Band | +6 AGI | Blade Ring, Hunter's Charm |
| Hawk Lens | +6 DEX | Hunter's Charm, Seer's Lens |
| Ink Stone | +6 INT | Scholar's Locket, Lantern |
| Prayer Beads | +6 WIL | Scholar's Locket, Pilgrim's Knot |
| Warding Cloth | +15 resistance | Lantern, Seer's Lens |

### Intermediates

Built tier, 2 sockets, 300 gold, worn as trinkets. Stats are the sum of the two components.

| Intermediate | Recipe | Stats | Builds into |
|---|---|---|---|
| Signet | Iron Plate + Bloodstone | +15 armor, +80 health | Bastion Shield, Gravewarden's Bulwark, The Standing Order, The Bearer's Shadow, Penitent's Lash, Saint's Reliquary, Plate Hauberk, The Last Contract, The Collector's Ledger |
| War Band | Whetstone + Iron Plate | +12% attack, +15 armor | Spiked Shield, Gravewarden's Bulwark, The Breach Door, Headsman's Maul, The Escort's Due, Writ of Reprisal, The Severance Clause, Studded Jerkin, Thornhide, Barbute, The Hollow Crown |
| Blade Ring | Whetstone + Feather Band | +12% attack, +6 AGI | The Breach Door, The Long Reckoning, Bastard Sword, The Fine Print, The Severance Clause, Swept-Hilt Rapier, The Satisfaction, Penitent's Lash, Wayfarer's Token |
| Hunter's Charm | Hawk Lens + Feather Band | +6 DEX, +6 AGI | Writ of Reprisal, Yew Longbow, The Bell-Tower Bow, The Long Reckoning, Hooked Sword, The Fine Print, The Escape Clause, Rapier, The Satisfaction, The Second's Blade, Brigandine, Thornhide, Wayfarer's Token |
| Seer's Lens | Hawk Lens + Warding Cloth | +6 DEX, +15 resistance | The Escape Clause, The Second's Blade, The Pyre Writ, Great Helm, The Hollow Crown, Mantled Hood, The Hollowed Mask, Widow's Lantern |
| Scholar's Locket | Ink Stone + Prayer Beads | +6 INT, +6 WIL | The Stormcaller Bow, Ember Staff, The Concordance, The Pyre Writ, Sun Censer, The Final Absolution, The Last Rites, Choir Vestments, Debtor's Shroud |
| Lantern | Ink Stone + Warding Cloth | +6 INT, +15 resistance | Copper-Strung Bow, The Bell-Tower Bow, The Stormcaller Bow, Rime Staff, The Concordance, Rimecaller, The Last Rites, Warded Hauberk, The Last Contract, Warded Vestments, Debtor's Shroud, Widow's Lantern |
| Pilgrim's Knot | Prayer Beads + Bloodstone | +6 WIL, +80 health | The Standing Order, Escort Mace, The Escort's Due, The Bearer's Shadow, Rimecaller, Iron Censer, The Final Absolution, Saint's Reliquary, Confessor's Cowl, The Hollowed Mask, The Collector's Ledger |

### Job weapons

"Dmg" is weapon damage, "matk" magic attack. Stats are the item's total. An Advanced item's intermediate stats are included in its row; a Unique's include both intermediates. Spell names follow v1; job-kits checks each effect against the spell's code.

**Vanguard.** Shape: a tower shield. Base: Sword and Tower Shield. Dmg 29-36, armor 20, block 35% (stops 60%).

| Item | Tier | Recipe | Builds into | Stats | Effect |
|---|---|---|---|---|---|
| Bastion Shield | Advanced | base + Signet | Gravewarden's Bulwark, The Standing Order | armor 40, block 45%, +80 health | Shield Wall lasts 2 s longer. |
| Spiked Shield | Advanced | base + War Band | Gravewarden's Bulwark, The Breach Door | dmg 33-41, armor 35, block 40% | A blocked melee hit returns 20% of the blocked damage. |
| Gravewarden's Bulwark | Unique | base + Signet + War Band | | dmg 33-41, armor 55, block 50%, +80 health | While the bearer stands within 3 tiles, hits on the bearer roll the wearer's block chance. |
| The Standing Order | Unique | base + Signet + Pilgrim's Knot | | armor 45, block 45%, +160 health, +6 WIL | Intercept's cooldown is 3 s shorter. Intercept heals the bearer for 5% of the wearer's max health. |
| The Breach Door | Unique | base + War Band + Blade Ring | | dmg 40-50, armor 35, +6 AGI | Each block cuts Crush's cooldown by 1 s. Crush knocks foes back 2 tiles. |

**Warden.** Shape: a maul head as big as the figure's chest. Base: Mace and Buckler. Dmg 34-42, armor 8, block 20% (stops 45%).

| Item | Tier | Recipe | Builds into | Stats | Effect |
|---|---|---|---|---|---|
| Headsman's Maul | Advanced | base + War Band | The Escort's Due, Writ of Reprisal | dmg 40-50, armor 23 | Execute deals 20% more damage. |
| Escort Mace | Advanced | base + Pilgrim's Knot | The Escort's Due, The Bearer's Shadow | dmg 34-42, +80 health, +6 WIL | Cover's ward is 20% larger. |
| The Escort's Due | Unique | base + War Band + Pilgrim's Knot | | dmg 42-52, armor 23, +80 health, +6 WIL | Interpose shares 10% more of each hit. While Interpose holds, the wearer deals 25% more damage. |
| Writ of Reprisal | Unique | base + War Band + Hunter's Charm | | dmg 46-57, +6 DEX, +6 AGI | A foe that hits the bearer is marked for 5 s. The wearer deals 30% more damage to marked foes. |
| The Bearer's Shadow | Unique | base + Pilgrim's Knot + Signet | | armor 23, block 20%, +160 health, +6 WIL | The wearer heals 25% of the damage it takes for the bearer, over 4 s. |

**Ranger.** Shape: a bow as tall as the figure. Base: Hunting Bow, two-handed. Dmg 24-32.

| Item | Tier | Recipe | Builds into | Stats | Effect |
|---|---|---|---|---|---|
| Yew Longbow | Advanced | base + Hunter's Charm | The Bell-Tower Bow, The Long Reckoning | dmg 28-38, +6 DEX, +6 AGI | Reach +1 tile. |
| Copper-Strung Bow | Advanced | base + Lantern | The Bell-Tower Bow, The Stormcaller Bow | dmg 24-32, +6 INT, +15 resistance | Static builds up 25% faster. |
| The Bell-Tower Bow | Unique | base + Hunter's Charm + Lantern | | dmg 30-40, +6 DEX, +6 AGI, +6 INT | Every 4th basic attack is a Charged Arrow at no mana cost. |
| The Long Reckoning | Unique | base + Hunter's Charm + Blade Ring | | dmg 34-48, +6 DEX, +12 AGI | Reach +2 tiles. Aimed Shot pierces every foe in its line. |
| The Stormcaller Bow | Unique | base + Lantern + Scholar's Locket | | dmg 28-37, +12 INT, +6 WIL | Static builds up twice as fast. Charged Arrow deals 25% more damage. |

**Sellsword.** Shape: a sword longer than the figure. Base: Sword and Buckler. Dmg 29-36, armor 8, block 20%.

| Item | Tier | Recipe | Builds into | Stats | Effect |
|---|---|---|---|---|---|
| Bastard Sword | Advanced | base + Blade Ring | The Fine Print, The Severance Clause | two-handed, dmg 36-45, +6 AGI | Cleave's arc is 30° wider. |
| Hooked Sword | Advanced | base + Hunter's Charm | The Fine Print, The Escape Clause | dmg 31-39, armor 8, block 20%, +6 DEX, +6 AGI | Hamstring lasts 1 s longer. |
| The Fine Print | Unique | base + Blade Ring + Hunter's Charm | | dmg 38-47, armor 8, block 20%, +6 DEX, +12 AGI | Foes hit by Hamstring or Pocket Sand in the last 5 s take 25% more damage from the wearer. |
| The Severance Clause | Unique | base + Blade Ring + War Band | | two-handed, dmg 45-56, +15 armor, +6 AGI | Cleave hits all around the wearer. Each foe it hits restores 2% of the wearer's max health. |
| The Escape Clause | Unique | base + Hunter's Charm + Seer's Lens | | dmg 33-41, armor 8, block 20%, +12 DEX, +15 resistance | Pocket Sand's area is 1 tile wider. Second Wind can trigger once more an area. |

**Duelist.** Shape: a rapier as long as the figure. Base: Stiletto and Buckler. Dmg 19-25, armor 8, block 20%.

| Item | Tier | Recipe | Builds into | Stats | Effect |
|---|---|---|---|---|---|
| Rapier | Advanced | base + Hunter's Charm | The Satisfaction, The Second's Blade | dmg 22-29, +6 DEX, +6 AGI | Lunge reaches 1 tile further. |
| Swept-Hilt Rapier | Advanced | base + Blade Ring | The Satisfaction, Penitent's Lash | dmg 24-31, +6 AGI | Flurry strikes once more. |
| The Satisfaction | Unique | base + Hunter's Charm + Blade Ring | | dmg 27-35, +6 DEX, +12 AGI | In a Duel the wearer takes 30% less damage from its foe, and its Ripostes against that foe always crit. |
| The Second's Blade | Unique | base + Hunter's Charm + Seer's Lens | | dmg 25-33, +12 DEX, +15 resistance | Riposte chance +10 points. Shadowstep's cooldown is 2 s shorter. |
| Penitent's Lash | Unique | base + Blade Ring + Signet | | dmg 26-34, +80 health, +15 armor, +30% attack | Each blow it lands costs the wearer 2% of max health. Each kill restores 15%. |

**Arcanist.** Shape: a staff topped by a large orb; the orb burns for Fire items and is ice for Frost items. Base: Ash Staff, two-handed. Dmg 12-21, matk 30.

| Item | Tier | Recipe | Builds into | Stats | Effect |
|---|---|---|---|---|---|
| Ember Staff | Advanced | base + Scholar's Locket | The Concordance, The Pyre Writ | matk 36, +6 INT, +6 WIL | Fire spells deal 15% more damage. |
| Rime Staff | Advanced | base + Lantern | The Concordance, Rimecaller | matk 36, +6 INT, +15 resistance | Frost spells deal 15% more damage. |
| The Concordance | Unique | base + Scholar's Locket + Lantern | | matk 44, +12 INT, +6 WIL, +15 resistance | Fire and Frost spells deal 20% more damage to a foe hit by the other element in the last 4 s. |
| The Pyre Writ | Unique | base + Scholar's Locket + Seer's Lens | | matk 48, +6 INT, +6 WIL, +6 DEX | A Burning foe that dies bursts for 20% of its max health as Fire damage to foes within 1.5 tiles. It never hurts friends. |
| Rimecaller | Unique | base + Lantern + Pilgrim's Knot | | matk 48, +6 INT, +6 WIL, +80 health | Frost spells add twice the buildup. Fire spells cannot be cast. |

**Cleric.** Shape: a censer on a long staff, trailing smoke. Base: Pilgrim Staff, two-handed. Dmg 10-16, matk 32.

| Item | Tier | Recipe | Builds into | Stats | Effect |
|---|---|---|---|---|---|
| Iron Censer | Advanced | base + Pilgrim's Knot | The Final Absolution, Saint's Reliquary | matk 38, +6 WIL, +80 health | Heals restore 10% more. |
| Sun Censer | Advanced | base + Scholar's Locket | The Final Absolution, The Last Rites | matk 38, +6 INT, +6 WIL | Smite deals 15% more damage. |
| The Final Absolution | Unique | base + Pilgrim's Knot + Scholar's Locket | | matk 48, +6 INT, +12 WIL, +80 health | Smite jumps to 2 more foes. A foe killed by Smite heals the party for 5% of their max health. |
| Saint's Reliquary | Unique | base + Pilgrim's Knot + Signet | | matk 48, +6 WIL, +160 health, +15 armor | Heals restore 30% more. Healing past full health becomes Ward, up to 15% of max health. |
| The Last Rites | Unique | base + Scholar's Locket + Lantern | | matk 50, +12 INT, +6 WIL, +15 resistance | Smite deals 25% more damage to the Undead. Sacred Ground lasts 2 s longer. |

### Armor

Armor is shared by weight, not by job, and is not drawn on the figure. Each base has 2 Advanced items and 1 Unique, in the same shape as a job's weapons.

| Base (100) | Worn by | Stats |
|---|---|---|
| Mail Hauberk (heavy body) | Vanguard, Warden, Sellsword | armor 50 |
| Leather Jerkin (light body) | anyone | armor 20 |
| Grey Vestments (cloth body) | anyone | armor 13 |
| Kettle Helm (heavy head) | Vanguard, Warden, Sellsword | armor 12 |
| Hood (light head) | anyone | armor 5, +5 resistance |

| Item | Tier | Recipe | Builds into | Stats and effect |
|---|---|---|---|---|
| Plate Hauberk | Advanced | Mail Hauberk + Signet | The Last Contract | armor 65, +80 health |
| Warded Hauberk | Advanced | Mail Hauberk + Lantern | The Last Contract | armor 50, +15 resistance, +6 INT |
| The Last Contract | Unique | Mail Hauberk + Signet + Lantern | | armor 65, +80 health, +15 resistance. When the bearer would die, the wearer takes the blow and falls instead. Once an area. |
| Studded Jerkin | Advanced | Leather Jerkin + War Band | Thornhide | armor 35, +12% attack |
| Brigandine | Advanced | Leather Jerkin + Hunter's Charm | Thornhide | armor 20, +6 DEX, +6 AGI |
| Thornhide | Unique | Leather Jerkin + War Band + Hunter's Charm | | armor 35, +12% attack, +6 DEX, +6 AGI. Melee attackers take 25% of their blow back. |
| Choir Vestments | Advanced | Grey Vestments + Scholar's Locket | Debtor's Shroud | armor 13, +6 INT, +6 WIL |
| Warded Vestments | Advanced | Grey Vestments + Lantern | Debtor's Shroud | armor 13, +6 INT, +15 resistance |
| Debtor's Shroud | Unique | Grey Vestments + Scholar's Locket + Lantern | | armor 13, +12 INT, +6 WIL, +15 resistance. Spells cost 20% less mana. The wearer takes 10% more physical damage. |
| Barbute | Advanced | Kettle Helm + War Band | The Hollow Crown | armor 27, +12% attack |
| Great Helm | Advanced | Kettle Helm + Seer's Lens | The Hollow Crown | armor 12, +15 resistance, +6 DEX |
| The Hollow Crown | Unique | Kettle Helm + War Band + Seer's Lens | | armor 27, +15 resistance, +20% attack. Dread builds up twice as fast. |
| Confessor's Cowl | Advanced | Hood + Pilgrim's Knot | The Hollowed Mask | armor 5, +5 resistance, +6 WIL, +80 health |
| Mantled Hood | Advanced | Hood + Seer's Lens | The Hollowed Mask | armor 5, +20 resistance, +6 DEX |
| The Hollowed Mask | Unique | Hood + Pilgrim's Knot + Seer's Lens | | +80 health, +20 resistance. Dread never builds up on the wearer. The wearer deals 15% more damage to foes with Dread. |

### Trinket Uniques

2 intermediates + 300 fee, 900 in all. Anyone can wear them.

| Unique | Recipe | Stats and effect |
|---|---|---|
| Widow's Lantern | Lantern + Seer's Lens | +6 INT, +6 DEX, +30 resistance. Takes 15% less Occult damage. The bearer sees hidden foes within 5 tiles of the wearer. |
| Wayfarer's Token | Hunter's Charm + Blade Ring | +6 DEX, +12 AGI, +12% attack. Cannot be rooted. +10% move speed. |
| The Collector's Ledger | Signet + Pilgrim's Knot | +160 health, +6 WIL. +5% attack, armor and max health for each card in the wearer's other items. |

### Existing items

- **Uniques in `src/content/uniques.ts`:** 7 of 8 become recipe Uniques with fixed values: The Last Contract, Thornhide, The Hollow Crown, Gravewarden's Bulwark (new effect), Penitent's Lash, Saint's Reliquary and Widow's Lantern. Mire Treads goes with boots; its root immunity moves to Wayfarer's Token.
- **Bases in `BASES`:** the Arming Sword, Tower Shield, Flanged Mace, Buckler, Hunting Bow, Stiletto, Ash Staff and Pilgrim Staff fold into the 7 weapon bases. The Hauberk, Jerkin, Vestments, Kettle Helm and Hood stay as armor bases. The Yew Longbow and Iron Censer become Advanced weapons. The Pilgrim Shroud, Road Boots, Iron Ring and Bone Amulet go.
- **Sets in `src/content/sets.ts`:** removed (Q4).

### Cards

Card fits shrink to 3: Weapon, Armor (body or head) and Trinket. Today's Shield, Head and Body cards fit Armor; Accessory cards fit Trinket. Each bonus kind has its own rule.

Prior art:

- **Ragnarok Online.** Damage cards are a percent of damage, keyed by race, size, element or boss: Hydra +20% vs Demi-Human, Abysmal Knight +25% vs Boss, Raydric 20% less Neutral damage. Same category adds, different categories multiply (rAthena cardfix, already in `Category`). Base stat cards are flat (Apocalipse VIT +2). Max HP is flat on some cards (Pupa +700) and percent on others (Alchemist set +7% Max HP). Status cards are a flat chance (Savage Babe 5% Stun).
- **Diablo 2.** Runes and charms give attributes, attack rating and min/max damage flat (El +50 attack rating, Sol +9 minimum damage), resistances as flat points (Um +15 all resistances), speeds and chances as percents (Shael +20% attack speed, Ber 20% crushing blow), and damage reduction both ways (Sol 7 flat, Ber 8%). On-weapon enhanced damage is a percent of the weapon's base damage. Off-weapon enhanced damage is summed from all sources and applied to the total. Deadly strike and critical strike combine as independent chances.
- Sources: [iRO Card Reference](https://irowiki.org/wiki/Card_Reference), [kRO renewal card guide](https://renewal.playragnarok.com/gameguide/Cards.aspx?c=armor), [StrategyWiki RO cards](https://strategywiki.org/wiki/Ragnarok_Online/Cards), [Maxroll D2 runes](https://maxroll.gg/d2/items/runes), [Maxroll D2 damage calculation](https://maxroll.gg/d2/resources/damage-calculation).

| Bonus kind | Rule | Stacking | Why |
|---|---|---|---|
| Base stats (STR, AGI, VIT, INT, DEX, WIL) | Flat points | Add | Base stats already feed percent formulas (1 VIT = 1% max health, 1 point = 3% of a status threshold), so a flat point keeps its share all run. RO and D2 both give attributes flat. |
| Max health, max mana | Percent of the wearer's total | Add, then applied once | Totals grow with level; a flat number fades. RO's percent HP cards. Today's `{ stat, percent }`. |
| Attack, magic attack | Percent of the wearer's total | Add | D2's off-weapon enhanced damage. Not a percent of the item's own damage: a carded item can no longer be built, so a percent of its own stat would freeze at its tier. |
| Armor | Percent of the wearer's total | Add | Armor comes from gear tier and rises over the run. Today's Hollow Soldier card already works this way. |
| Resistance | Flat points | Add | Most wearers have little or none, so a percent of it is worth nothing. Its curve does not change with level. D2's resistance runes are flat points. |
| Accuracy, evasion | Percent of the wearer's total | Add | Both are level + a base stat and grow every level; a flat number fades. |
| Chances (crit, block chance, Riposte) | Points | Same stat adds. Two chances for the same outcome roll apart: 1 - (1 - a)(1 - b). | Already a percent of an outcome. RO's flat chance cards, D2's chance stacking. |
| Damage vs race, element or rank | Percent of the hit's damage | Same category adds, different categories multiply | RO cardfix, as `amplify` and `reduce` work today. |
| Speeds (mana regeneration, cooldowns, move speed) | Percent of the wearer's value | Add | D2's speed bonuses are percents. |
| Spell ranks | Flat ranks | Add, up to `MAX_RANK` | D2's +skills are flat. |
| Defense element | Level | Highest wins, as today | Unchanged. |

Buildup and status cards (Q7), per value:

| Value | Rule | Stacking |
|---|---|---|
| Buildup a hit adds (Crawler) | Percent of the target's threshold for that status | Add: all sources fill the same bar. |
| Rate the wearer's attacks build up (Static builds up 25% faster) | Percent of each hit's buildup | Add with the wearer's other bonuses to that status, then multiply with the target's taken rate. |
| Rate the wearer takes buildup (Hollowed: Dread at half) | A factor on incoming buildup | Multiply: two halves make a quarter, so only an immunity reaches 0. As `ValuePriority.Multiplicative` on `CheckBuildup` today. |
| The wearer's own threshold | Percent of the threshold | Add |
| Status duration | Flat seconds | Add |
| Damage over time of a status (Burning, Poison) | Percent of that status's damage | Add with other bonuses to the same status, multiply with `amplify` categories. |
| Immunity | Absolute | Wins over every factor. |

| Card | Today | Reworked |
|---|---|---|
| Mite (Trinket) | +3 AGI | unchanged: flat base stat |
| Revenant Knight (Armor) | +8 armor | +10% armor |
| Hollow Archer (Weapon) | +10 accuracy | +10% accuracy |
| Tithe-Taker, Skulker, Horn-Bearer | +10, +8, +15 evasion | +10%, +8%, +15% evasion |
| Gatekeeper (Armor) | +40% armor, -15 evasion | +40% armor, -15% evasion |
| Horn Post, Confessor, Drowned Bell | +10 resistance | unchanged: flat resistance |
| Crawler (Weapon) | Attacks add 15 Poison buildup | Attacks add 15% of the target's Poison threshold |
| Hollowed Saint (Weapon) | Attacks add 25 Dread buildup | Attacks add 25% of the target's Dread threshold |
| Hollowed (Armor) | Dread builds up at half the rate | unchanged: a factor |
| Penitent Slinger (Weapon) | +3% crit | unchanged: a chance |
| Gems (any) | +2 STR, DEX, VIT or INT | unchanged: flat base stat |

### Gauging start gold

`START_GOLD` is not picked by feel. recipes-shop sets it with the run sim, after its buy rule lands.

| Step | Value |
|---|---|
| Tool | `simulateRun` in `test/support/run-sim.ts`, with recipes-shop's buy rule: each merc aims at the first Unique in its job's table; buy a body base first, then the cheapest missing part toward the aim, merc by merc. |
| Seeds | 48, first try only (`replay: false`), rating 1, the parties `run-sim.test.ts` uses. |
| Candidates | 100, 200, 300, 400, 500, 600. |
| Baseline | v1's start: weapon, body and head free, `START_GOLD` 180. |
| Measure | Per candidate: phase 1 boss beaten on the first try (share of seeds), mean mercs lost in phase 1, and the share of seeds whose gold at visit 2 (`goldIn`) is 600 or more after visit 1's buys. |
| Target | The smallest candidate where the phase 1 beat share is within 5 points of the baseline and at least 75% of seeds have 600 at visit 2. |
| If none passes | Add 800 and 1,000. If still none, report to the orchestrator. |

### Left out

- Per-copy rolls, quality, affixes, refine, item level and weight (strip-item-rolls).
- STR and DEX requirements. The `jobs` list gates weapons and heavy armor.
- Cloak, boots, offhand and the second accessory slot as their own types.
- Taking a card out, the Card collector, card fusion, the Smith and durability.
- Sets.
- Gold and items in phase 3.

### Decisions

Maintainer, 2026-12-13, unless marked.

| Q | Answer | What changed |
|---|---|---|
| 1. Armor slots | Body + Head, shield inside the weapon. | Kept. |
| 2. Trinkets | 2 trinkets, 5 slots. | Kept. |
| 3. Lines per job | Rejected. "Dota 2 has no fixed lines, the recipes depend on their composition." | Lines replaced by the recipe graph: 8 components, 8 shared intermediates, a composition rule, 2 Advanced and 3 Uniques per job (21 job Uniques). Weapons stay job-only and keep one shape per job. Armor and trinkets use the same intermediates. |
| 4. Sets | Remove. | Kept. |
| 5. Sell-back | 50%, 100% in the visit of purchase. | Kept. |
| 6. Card percent base | "It depends. Review Ragnarok and Diablo 2." | One rule per bonus kind, from RO and D2 (Cards table). Base stats and resistance stay flat; health, mana, attack, armor, accuracy and evasion are a percent of the wearer's total; chances stay points. The `{ base, percent }` modifier is dropped. |
| 7. Buildup cards | "Depends on the value it describes, maybe additive, maybe multiplicative." | One rule per value (buildup table): added buildup is a share of the target's threshold and adds; the taken rate multiplies. |
| 8. Phase 3 gold | Orchestrator: phase 3 drops no gold and no items, only cards and levels. The Creditor stays the final boss; hub-run unchanged. | Gold curve now ends at visit 3. Phase 3's Gold road reward and Labyrinth bonus gold do not roll. |
| 9. Start kit | "The player decides what to buy based on the recipe they aim for." | Each merc starts with its weapon base only. A merc without a weapon has no basic attack damage (`deriveStats` adds weapon damage to attack), no job shape on the figure, and every job weapon recipe starts from the base, so it is never a wasted gift. Armor and trinkets are bought. |
| 10. Start gold | "This needs gauging not guessing." | `START_GOLD` is a parameter set by the measurement in [Gauging start gold](#gauging-start-gold), run in recipes-shop. |

### Open questions

1. **Uniques per job.** (a) 3 per job, 21 in all, so each Advanced weapon builds into 2 Uniques. (b) 2 per job, 14 in all: drop Unique 3, so Advanced Y builds into one. Recommended: (a). With (b) half the Advanced weapons have only one way on, which is a line again.
2. **Composition rule.** (a) A held item stands in for its parts, so both Advanced weapons build into Unique 1. (b) Exact parts only, as DotA 2: each Unique names one Advanced item as a part. Recommended: (a). With (b) each Unique has one parent and the graph becomes a tree per job.
3. **Base stat cards.** (a) Flat points, as RO and D2. (b) A percent of the wearer's base stat (Mite +9% AGI). Recommended: (a). Base stats already scale derived stats by percent, so (b) compounds.
4. **One shape per job.** v1 gave the Warden, Duelist and Arcanist two shapes. (a) One shape each: the Warden's maul, the Duelist's rapier, the Arcanist's orb staff colored by element. (b) Keep two shapes for those three. Recommended: (a), per the minimalist rule.
5. **Phase 3 road rewards.** The Gold reward no longer rolls there. (a) Phase 3 roads offer Cards or Lives only. (b) Replace Gold with a doubled Cards chest. Recommended: (a). It needs no new reward.

## Interface

```ts
/** The tier an item sits on. Lower tiers have more sockets. */
export const enum ItemTier {
  Base = 0,
  Built = 1,
  Advanced = 2,
  Unique = 3,
}

/** Where an item is worn. Replaces the 8 slots. */
export const enum EquipSlot {
  Weapon = 0,
  Body = 1,
  Head = 2,
  Trinket1 = 3,
  Trinket2 = 4,
}

/** The kinds of item. Shield, Cloak, Boots and Accessory go. */
export const enum ItemType {
  Weapon = 0,
  Body = 1,
  Head = 2,
  // Components, intermediates and trinket Uniques
  Trinket = 3,
  Gold = 4,
  Potion = 5,
  Card = 6,
}

/** What a card fits. Gems fit any. */
export type CardFit = 'weapon' | 'armor' | 'trinket' | 'any';

/**
 * A recipe: its direct parts and the whole fee. Parts are Base or Built
 * item ids, never Advanced or Unique. A held item whose parts are all among
 * these stands in for them, and the fee paid in it counts toward `fee`.
 */
export interface Recipe {
  parts: readonly string[];
  fee: number;
}

/** One item as the shop sells it. Every copy is the same. */
export interface ItemDef {
  id: string;
  name: string;
  type: ItemType;
  tier: ItemTier;
  // From SOCKETS, or 4 for a weapon base
  sockets: number;
  // Gold for a Base item. Built and higher have none: see priceOf.
  price?: number;
  recipe?: Recipe;
  // Job names that can wear it. Absent means anyone.
  jobs?: readonly string[];
  // Figure only: a two-handed weapon draws no shield
  hands?: 1 | 2;
  // Fixed stats
  damage?: { min: number; max: number };
  matk?: number;
  armor?: number;
  block?: { chance: number; amount: number };
  modifiers?: readonly Modifier[];
  // An effect beyond stats while worn, as Socketable.setup
  effect?: { describe: string; setup: (unit: Unit) => Lifecycle };
  // Uniques only
  lore?: string;
}

export const SOCKETS: Record<ItemTier, number> = { 0: 3, 1: 2, 2: 1, 3: 0 };
/** Share of the full price an item sells for, after the visit it was bought in. */
export const SELL_SHARE = 0.5;
/** Gold at the run's start. Set by the run-sim measurement in recipes-shop. */
export const START_GOLD: number;

/** One copy in the pack or worn. */
export interface Item {
  uid: number;
  def: ItemDef;
  // Card and gem ids, in socket order. Never removed.
  cards: string[];
  // The Guild House visit it was bought or built in, for the full refund
  visit: number;
}

/** The full price: plain price, or parts plus fee, all the way down. */
export function priceOf(def: ItemDef): number;
/** Every item this one builds into, by the composition rule. Derived, not written. */
export function buildsInto(def: ItemDef): readonly ItemDef[];
/** Gold still owed to build `target` from the held items, or null if a part is missing from the shop. */
export function costToBuild(target: ItemDef, held: readonly Item[]): number | null;
/** Whether an item can go into a recipe: false once it holds a card. */
export function canBuildFrom(item: Item): boolean;
```

Cards keep `Socketable`, with `fits: CardFit`. The `Modifier` union gains three buildup members and no `{ base, percent }`:

```ts
export type Modifier =
  // Flat base stat (cards and items)
  | { base: BaseStat; add: number }
  // Cards: `percent` for totals, `add` for resistance and chances only
  | { stat: DerivedStat; add?: number; percent?: number }
  | { amplify: Category; key: number; percent: number }
  | { reduce: Category; key: number; percent: number }
  | { defense: Element; level: number }
  | { spell: string; rank: number }
  // New: each basic attack hit adds `share` × the target's threshold of this status (Crawler: 0.15)
  | { buildupOnHit: string; share: number }
  // New: the wearer's buildup of this status is `percent` higher; sources add
  | { buildupDealt: string; percent: number }
  // New: incoming buildup of this status is multiplied by `factor`; sources multiply
  | { buildupTaken: string; factor: number };
```

- Status keys are `StatusDef` ids.
- A test checks every card against the Cards table: `{ stat, add }` only for `resistance`, `crit`, `blockChance` and Riposte chance; every other derived stat by `percent`.

## Changes

- v1: initial.
- v2: maintainer answers of 2026-12-13. Recipe graph with shared intermediates and a composition rule replaces fixed lines; start kit is the weapon base only; phase 3 drops no gold; per-kind card and buildup rules; start gold gauged by the run sim.
