---
name: items-v2
version: 3
status: draft
audience: public
approved:
defined_by: items-design
---

# Contract: items-v2

## Purpose

The reworked items: slots, job weapon tiers, the shared item pool, recipes, sockets, prices and card rules. Used by item-slots, recipes-shop, job-kits and card-percent. Drafted by the items-design spike from `docs/design/06-items-inventory.md` "Item rework", revised from the maintainer's answers of 2026-12-13 (two rounds).

## Design

All numbers are first guesses for the run sim to tune. Every item has fixed stats. No copy of an item differs from another, except for the cards set in it.

### Roles come from builds

A merc's role comes from its upgrade path (`docs/design/16-builds.md`: rarity lines and Covenants). Items amplify that role. They never decide it.

| Item kind | Who can wear it | Role effect |
|---|---|---|
| Job weapon | Its job only | None. It grows only in tier. |
| Body, Head, trinkets | Every job | Finished items amplify one role. |

A Cleric that picks Heal and Ward lines builds Support items. A Cleric that picks Smite lines, Wrath and Hallowed Field builds Caster items. Both use the same weapon.

### Slots

| Slot | Holds |
|---|---|
| Weapon | The job's weapon. For a shield job the shield is part of the weapon item ("Sword and Tower Shield"). |
| Body | The body base or a finished Body item. |
| Head | The head base or a finished Head item. |
| Trinket 1 | A component, an intermediate or a finished trinket. |
| Trinket 2 | The same. |

- No offhand slot. Cloak and boots go.
- Two-handed is a figure rule and a damage rule only: about 25% more damage than a one-handed weapon, no block. It takes no slot.
- **No armor weight.** Heavy, light and cloth go, and no armor is limited by job. Any job can wear any Body or Head item, so armor restricts no role. A job limit on heavy armor would lock the Tank bodies to 3 jobs, which is the restriction this revision removes. A Body item's armor comes from its parts.

### Recipe rules

Items are built as in DotA 2.

- **Exact parts.** Every built item has exactly one recipe: a list of exact item ids plus a fee. An id may repeat. No item stands in for another.
- **Order is free.** Parts can be bought in any order and worn while saving. A component or intermediate is worn as a trinket; a body or head base in its slot.
- **Shared parts.** Each component feeds 2 or more intermediates, and each intermediate feeds 2 finished items of 1 or 2 roles.
- An item with a card in it cannot go into a recipe (doc 06).
- The shop lists the weapon line of each job in the party and the whole shared pool, from the run's start.

| Tier | What it is | Recipe | Sockets |
|---|---|---|---|
| Base | Components, the body and head bases, job weapon bases | Bought plain | Weapon base 4, others 3 |
| Built | Intermediates | 2 components + fee | 2 |
| Advanced | Finished role items; Advanced weapons | See below | 1 |
| Unique | Top weapons only | Advanced weapon + 2 components + fee | 0 |

No Unique has an effect. The top weapon tier keeps the name because it sits at the top of the socket scale.

### Prices

| What | Recipe | Gold |
|---|---|---|
| Component, body base, head base | Bought plain | 100 |
| Weapon base | Each merc starts with it; buying another costs 100 | 100 |
| Intermediate | 2 components + 100 fee | 300 |
| Finished trinket | 1 intermediate + 1 component + 200 fee | 600 |
| Finished Body or Head | base + 1 intermediate + 1 component + 100 fee | 600 |
| Advanced weapon | weapon base + 1 job part + 100 fee | 300 (200 over the base) |
| Top weapon (Unique tier) | Advanced weapon + 2 job parts + 200 fee | 700 (600 over the base) |

- Every finished role item costs 600, so roles compete on effect, not price.
- **Sell-back:** 50% of the item's full price. An item sold in the same Guild House visit it was bought or built in returns 100%. Cards in a sold item are lost.
- **Start kit:** each merc starts with its job's weapon base and nothing else.
- **Start gold:** `START_GOLD` is a parameter, set by measurement in recipes-shop. See [Gauging start gold](#gauging-start-gold).

### Gold per phase

From today's economy (`rollGold` in `src/gen/loot.ts`: 4 to 12 times the purse level; `spoilsOf` and `layChest` in `src/game/game/rewards.ts`). Phase 3 drops no gold.

| Shop visit | Gold to spend | Source |
|---|---|---|
| Before phase 1 | `START_GOLD` (S) | Gauged. |
| Before phase 2 | S + about 1,000 | run-sim-3 measured about 1,185 at phase 1's end with S = 180. |
| Before phase 3 | leftover + about 2,300 | Estimate: phase 2 earns about 2,250, plus about 530 for 2 Gold rewards, less potions. |
| After phase 3 | none | Phase 3 drops cards and gives levels only. |

The run spends about S + 3,300 for a party of 4, about 825 + S/4 a merc. As a check, that buys each merc an Advanced weapon (800 for 4) and one finished item (2,400 for 4), with a few components left for trinkets. One or two mercs reach a top weapon instead of a second item. Prices sit on one scale: if recipes-shop measures more or less gold, scale every price and fee by the same factor.

### Job weapons

Each job has one weapon line of 3 steps, one per shop visit: the base before phase 1, Advanced before phase 2, the top before phase 3. Each step is stronger and has no effect. A step keeps the job's one signature shape (GOAL.md minimalist rule) and only makes it larger; it never adds a second shape.

- **Job part:** Whetstone for the Vanguard, Warden, Ranger, Sellsword and Duelist; Ink Stone for the Arcanist and Cleric. The parts' own stats are not added: a step's stats are the row below.
- Advanced: about +25% damage or magic attack over the base. Top: about +60%. Shield weapons also gain 5 armor and 5 points of block chance a step.
- "Dmg" is weapon damage, "matk" magic attack.

| Job | Shape | Base (free) | Advanced (base + 1 part + 100) | Top (Advanced + 2 parts + 200) |
|---|---|---|---|---|
| Vanguard | Tower shield | Sword and Tower Shield: dmg 29-36, armor 20, block 35% (stops 60%) | Steel Sword and Tower Shield: dmg 36-45, armor 25, block 40% | Knight's Sword and Tower Shield: dmg 46-58, armor 30, block 45% |
| Warden | Maul head as big as the chest | Maul, two-handed: dmg 36-45 | Iron Maul: dmg 45-56 | Great Maul: dmg 58-72 |
| Ranger | Bow as tall as the figure | Hunting Bow, two-handed: dmg 24-32 | Longbow: dmg 30-40 | Warbow: dmg 38-51 |
| Sellsword | Sword longer than the figure | Sword and Buckler: dmg 29-36, armor 8, block 20% | Steel Sword and Buckler: dmg 36-45, armor 13, block 25% | Greatsword and Buckler: dmg 46-58, armor 18, block 30% |
| Duelist | Rapier as long as the figure | Rapier: dmg 19-25 | Fine Rapier: dmg 24-31 | Master's Rapier: dmg 30-40 |
| Arcanist | Staff topped by a large orb | Orb Staff, two-handed: dmg 12-21, matk 30 | Crystal Orb Staff: matk 38 | Great Orb Staff: matk 48 |
| Cleric | Censer on a long staff, trailing smoke | Censer Staff, two-handed: dmg 10-16, matk 32 | Silver Censer Staff: matk 40 | Gilded Censer Staff: matk 51 |

- The Warden and Duelist lose v1's buckler, so each keeps one shape. The Warden's maul becomes two-handed and gains the 25% two-handed damage in place of block.
- Damage on staff rows above Base stays at the base's dmg; only matk grows.

### Components

Base tier, 3 sockets, 100 gold, worn as trinkets.

| Component | Stat | Builds into |
|---|---|---|
| Iron Plate | +15 armor | Signet, War Band, Warded Mantle; Bulwark Plate, Jailer's Helm |
| Whetstone | +12% attack | War Band, Blade Ring; Brigand's Coat, Brawler's Ring; physical job weapons |
| Bloodstone | +80 max health | Signet, Pilgrim's Knot; Oath Ring, Unbroken Charm |
| Feather Band | +6 AGI | Blade Ring, Hunter's Charm; Skirmisher's Jerkin |
| Hawk Lens | +6 DEX | Hunter's Charm, Seer's Lens; Marksman's Lens, Binder's Cowl, Iron Hook, Blight Vial |
| Ink Stone | +6 INT | Scholar's Locket, Lantern; Scholar's Circlet, Vigil Lamp, Focus Stone, Piercing Prism; Arcanist and Cleric weapons |
| Prayer Beads | +6 WIL | Scholar's Locket, Pilgrim's Knot, Chapel Bell; Choir Vestments |
| Sage's Pearl | +20% mana regeneration | Lantern, Chapel Bell; Pilgrim's Token, Sage's Hood |
| Warding Cloth | +15 resistance | Seer's Lens, Warded Mantle; Warded Hauberk, Aegis Robe |

| Base | Slot | Stats | Builds into |
|---|---|---|---|
| Leather Jerkin | Body | armor 20 | every finished Body item |
| Hood | Head | armor 5, +5 resistance | every finished Head item |

### Intermediates

Built tier, 2 sockets, 300 gold, worn as trinkets. Stats are the sum of the two components. No effect.

| Intermediate | Recipe | Stats | Builds into |
|---|---|---|---|
| Signet | Iron Plate + Bloodstone + 100 | +15 armor, +80 health | Bulwark Plate, Oath Ring (Tank) |
| Warded Mantle | Iron Plate + Warding Cloth + 100 | +15 armor, +15 resistance | Warded Hauberk, Unbroken Charm (Tank) |
| Pilgrim's Knot | Prayer Beads + Bloodstone + 100 | +6 WIL, +80 health | Choir Vestments, Pilgrim's Token (Support) |
| Chapel Bell | Prayer Beads + Sage's Pearl + 100 | +6 WIL, +20% mana regeneration | Aegis Robe, Vigil Lamp (Support) |
| War Band | Whetstone + Iron Plate + 100 | +12% attack, +15 armor | Brigand's Coat, Brawler's Ring (Damage) |
| Blade Ring | Whetstone + Feather Band + 100 | +12% attack, +6 AGI | Skirmisher's Jerkin (Damage), Iron Hook (Control) |
| Hunter's Charm | Hawk Lens + Feather Band + 100 | +6 DEX, +6 AGI | Marksman's Lens (Damage), Jailer's Helm (Control) |
| Lantern | Ink Stone + Sage's Pearl + 100 | +6 INT, +20% mana regeneration | Sage's Hood, Focus Stone (Caster) |
| Scholar's Locket | Ink Stone + Prayer Beads + 100 | +6 INT, +6 WIL | Scholar's Circlet (Caster), Blight Vial (Control) |
| Seer's Lens | Hawk Lens + Warding Cloth + 100 | +6 DEX, +15 resistance | Piercing Prism (Caster), Binder's Cowl (Control) |

### Finished items by role

Advanced tier, 1 socket, 600 gold. Stats are the sum of the parts. Each has one effect, written as modifiers (see [Interface](#interface)).

Each role uses 2 slot kinds and has 2 items in each:

| Role | Body | Head | Trinket | Amplifies |
|---|---|---|---|---|
| Tank | 2 | | 2 | Damage taken (`reduce` by `Category.Kind`), heals received, status buildup taken |
| Support | 2 | | 2 | Heals (`UnitHeal` at `HealPriority.Amplify`), Wards (`unit.ward`), spells with `mends` |
| Damage | 2 | | 2 | Physical hits (`amplify` by `Category.Rank` and `Category.AttackRange`), crit |
| Caster | | 2 | 2 | Magical hits (`amplify` by `Category.Kind`), mana cost, cooldowns, resistance |
| Control | | 2 | 2 | Control statuses and afflictions: buildup, duration, damage to afflicted foes |

**Control statuses** (`CONTROL_STATUSES`): `stun`, `rooted`, `freeze`, `chill`, `petrify`, `blind`, `slowed`. **Afflictions:** `burn`, `poison`, `bleed`. All are `StatusDef` ids in `src/sim/statuses.ts`.

| Item | Role | Slot | Recipe | Stats | Effect | Fits, for example |
|---|---|---|---|---|---|---|
| Bulwark Plate | Tank | Body | Leather Jerkin + Signet + Iron Plate + 100 | armor 50, +80 health | Takes 10% less physical damage. | Shield Wall, Intercept, Cover |
| Warded Hauberk | Tank | Body | Leather Jerkin + Warded Mantle + Warding Cloth + 100 | armor 35, +30 resistance | Takes 15% less magical damage. | Challenge, Body Double |
| Oath Ring | Tank | Trinket | Signet + Bloodstone + 200 | +15 armor, +160 health | Heals on the wearer restore 20% more. | any tank with a healer |
| Unbroken Charm | Tank | Trinket | Warded Mantle + Bloodstone + 200 | +15 armor, +15 resistance, +80 health | Control statuses build up on the wearer at 0.7 times the rate. | front-line mercs |
| Choir Vestments | Support | Body | Leather Jerkin + Pilgrim's Knot + Prayer Beads + 100 | armor 20, +12 WIL, +80 health | Heals the wearer casts restore 15% more. | Heal, Chain Mend, Sacred Ground |
| Aegis Robe | Support | Body | Leather Jerkin + Chapel Bell + Warding Cloth + 100 | armor 20, +6 WIL, +20% mana regeneration, +15 resistance | Wards the wearer gives hold 20% more. | Ward, Host Ward, Bulwark of Faith |
| Pilgrim's Token | Support | Trinket | Pilgrim's Knot + Sage's Pearl + 200 | +6 WIL, +80 health, +20% mana regeneration | Healing past full health becomes Ward, up to 10% of the target's max health. | Heal, Triage, Sacred Ground |
| Vigil Lamp | Support | Trinket | Chapel Bell + Ink Stone + 200 | +6 WIL, +6 INT, +20% mana regeneration | Spells with `mends` have 15% shorter cooldowns. | Heal, Mending Ward |
| Brigand's Coat | Damage | Body | Leather Jerkin + War Band + Whetstone + 100 | armor 35, +24% attack | +15% damage to elites and bosses. | Execute, Aimed Shot, Duel |
| Skirmisher's Jerkin | Damage | Body | Leather Jerkin + Blade Ring + Feather Band + 100 | armor 20, +12% attack, +12 AGI | +5 crit points. | Flurry, Lunge, Untouchable |
| Brawler's Ring | Damage | Trinket | War Band + Whetstone + 200 | +24% attack, +15 armor | +15% melee damage. | Cleave, Crush, Pursue |
| Marksman's Lens | Damage | Trinket | Hunter's Charm + Hawk Lens + 200 | +12 DEX, +6 AGI | +15% ranged damage. | Aimed Shot, Charged Arrow |
| Scholar's Circlet | Caster | Head | Hood + Scholar's Locket + Ink Stone + 100 | armor 5, +5 resistance, +12 INT, +6 WIL | +12% magical damage. | Smite, Fireball, Wrath |
| Sage's Hood | Caster | Head | Hood + Lantern + Sage's Pearl + 100 | armor 5, +5 resistance, +6 INT, +40% mana regeneration | Spells cost 15% less mana. | casters that run dry |
| Focus Stone | Caster | Trinket | Lantern + Ink Stone + 200 | +12 INT, +20% mana regeneration | Spell cooldowns 10% shorter. | Frost Shard, Smite, Lightning Rod |
| Piercing Prism | Caster | Trinket | Seer's Lens + Ink Stone + 200 | +6 INT, +6 DEX, +15 resistance | Magical hits ignore 20% of the target's resistance. | Fireball, Hallowed Field |
| Binder's Cowl | Control | Head | Hood + Seer's Lens + Hawk Lens + 100 | armor 5, +20 resistance, +12 DEX | Control statuses from the wearer build up 25% faster. | Frost Nova, Pocket Sand, Crush |
| Jailer's Helm | Control | Head | Hood + Hunter's Charm + Iron Plate + 100 | armor 20, +5 resistance, +6 DEX, +6 AGI | Control statuses from the wearer last 1 s longer. | Snare, Tripwire, Hamstring |
| Iron Hook | Control | Trinket | Blade Ring + Hawk Lens + 200 | +12% attack, +6 AGI, +6 DEX | +15% damage to foes under a control status. | Thermal Shock, Tremor |
| Blight Vial | Control | Trinket | Scholar's Locket + Hawk Lens + 200 | +6 INT, +6 WIL, +6 DEX | Burn, Poison and Bleed from the wearer build up 20% faster and deal 20% more damage. | Firebolt, Hemorrhage, Grit |

- **Total: 20 finished items**, 6 Body, 4 Head, 10 trinkets. That is the least that gives each role 2 choices in each slot kind it uses. Each role skips one armor slot, and that slot is filled from another role, so a merc can mix: a Warden in Bulwark Plate (Tank) and Jailer's Helm (Control). With all 3 slot kinds per role the pool would be 30.
- **Summons** are not a role or a category: the mercs' summons (Standard's banner, Shadow's copy, Turncoat) are one Covenant each, with no shared code path to amplify.
- The pool totals 41 items: 9 components, 2 armor bases, 10 intermediates, 20 finished items. Plus 21 weapon steps (7 jobs x 3).

### Worked example: one Cleric, two builds

Assumptions: the party splits gold evenly, so the Cleric's share is about S/4, 250 and 575 at the three visits; S = 400 here for the example only. Unspent gold carries over.

**Support Cleric** (Heal and Ward lines, Chain Mend, Host Ward):

| Visit | Gold | Buys | Worn after |
|---|---|---|---|
| Before phase 1 | 100 | Prayer Beads (100) | Censer Staff; Prayer Beads |
| Before phase 2 | 250 | Bloodstone (100), Pilgrim's Knot fee (100) | Censer Staff; Pilgrim's Knot. 50 left |
| Before phase 3 | 575 + 50 | Leather Jerkin (100), Prayer Beads (100), Choir Vestments fee (100); Ink Stone (100), Advanced fee (100); Sage's Pearl (100) | Silver Censer Staff; Choir Vestments; Sage's Pearl. 25 left |

**Offensive Cleric** (Smite lines, Wrath, Judgement, Hallowed Field):

| Visit | Gold | Buys | Worn after |
|---|---|---|---|
| Before phase 1 | 100 | Ink Stone (100) | Censer Staff; Ink Stone |
| Before phase 2 | 250 | Prayer Beads (100), Scholar's Locket fee (100) | Censer Staff; Scholar's Locket. 50 left |
| Before phase 3 | 575 + 50 | Hood (100), Ink Stone (100), Scholar's Circlet fee (100); Ink Stone (100), Advanced fee (100); Hawk Lens (100) | Silver Censer Staff; Scholar's Circlet; Hawk Lens. 25 left |

Same job, same weapon line. The support ends with +15% heals; the offensive one with +12% magical damage on Smite, Wrath and Hallowed Field.

### Existing items

- **Uniques in `src/content/uniques.ts`:** removed. Their effects were tied to one job or one old shape. See Q2.
- **Bases in `BASES`:** the Arming Sword, Tower Shield, Flanged Mace, Buckler, Hunting Bow, Stiletto, Ash Staff and Pilgrim Staff fold into the 7 weapon bases. The Jerkin and Hood stay as the body and head bases. The Hauberk, Vestments, Kettle Helm, Yew Longbow, Iron Censer, Pilgrim Shroud, Road Boots, Iron Ring and Bone Amulet go.
- **Sets in `src/content/sets.ts`:** removed.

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
| Tool | `simulateRun` in `test/support/run-sim.ts`, with recipes-shop's buy rule: each merc aims at one finished item by its job (Vanguard and Warden: Bulwark Plate; Ranger: Marksman's Lens; Sellsword and Duelist: Brawler's Ring; Arcanist: Scholar's Circlet; Cleric: Choir Vestments), then the Advanced weapon. Buy the cheapest missing part toward the aim, merc by merc. |
| Seeds | 48, first try only (`replay: false`), rating 1, the parties `run-sim.test.ts` uses. |
| Candidates | 100, 200, 300, 400, 500, 600. |
| Baseline | v1's start: weapon, body and head free, `START_GOLD` 180. |
| Measure | Per candidate: phase 1 boss beaten on the first try (share of seeds), mean mercs lost in phase 1, and the share of seeds whose gold at visit 2 (`goldIn`) is 600 or more after visit 1's buys. |
| Target | The smallest candidate where the phase 1 beat share is within 5 points of the baseline and at least 75% of seeds have 600 at visit 2. |
| If none passes | Add 800 and 1,000. If still none, report to the orchestrator. |

### Left out

- Per-copy rolls, quality, affixes, refine, item level and weight (strip-item-rolls).
- STR and DEX requirements, and armor weight. The `jobs` field gates weapons only.
- Named Uniques with effects, per-job weapon effects, and the v2 per-job weapon trees.
- The v2 composition rule: no item stands in for its parts.
- Cloak, boots, offhand and the second accessory slot as their own types.
- A Summon role or category.
- Taking a card out, the Card collector, card fusion, the Smith and durability.
- Sets.
- Gold and items in phase 3.

### Decisions

Maintainer, 2026-12-13, unless marked. Round 1 answered v1's questions; round 2 answered v2's.

| Q | Answer | What changed |
|---|---|---|
| 1. Armor slots | Body + Head, shield inside the weapon. | Kept. |
| 2. Trinkets | 2 trinkets, 5 slots. | Kept. |
| 3. Lines per job | Rejected: "Dota 2 has no fixed lines." | v2 per-job weapon trees, then rejected in round 2 (R2). |
| 4. Sets | Remove. | Kept. |
| 5. Sell-back | 50%, 100% in the visit of purchase. | Kept. |
| 6. Card percent base | "It depends. Review Ragnarok and Diablo 2." | One rule per bonus kind (Cards table). Kept in round 2. |
| 7. Buildup cards | "Depends on the value it describes." | One rule per value (buildup table). Kept in round 2. |
| 8. Phase 3 gold | Orchestrator: phase 3 drops no gold and no items. | Kept in round 2. |
| 9. Start kit | Weapon base only. | Kept in round 2. |
| 10. Start gold | "This needs gauging not guessing." | `START_GOLD` set by [Gauging start gold](#gauging-start-gold). Kept in round 2; the buy rule now aims at finished items. |
| R1. Exact parts (v2 Q2) | Exact parts, as DotA 2. | Every item has one recipe of exact ids plus a fee. The composition rule goes. |
| R2. Per-job weapon trees | Rejected: they fix what each merc can build. A merc's role comes from its builds; items amplify it. | Body, Head and trinkets are one shared pool for every job, grouped by role: Tank, Support, Damage, Caster, Control. Finished items amplify the categories builds already use. |
| R3. Job weapon | Job-only, one shape, grows only in tier, no role effect. Weapon + exact parts + fee. | 3 steps (Base, Advanced, top), one per shop visit. Parts: Whetstone or Ink Stone. No named weapon Uniques. |
| R4. One shape per job (v2 Q4) | Warden maul, Duelist rapier, Arcanist orb staff. | The Warden and Duelist lose the buckler. The orb no longer changes with element items. |
| R5. Base stat cards (v2 Q3) | Card and buildup rules from v2 kept. | Flat points. |
| R6. Counts | Lean: at least 2 choices per role per slot kind it uses. | 20 finished items, 2 slot kinds per role. |
| R7. Armor weight | Items-design, under R2. | Dropped. Any job wears any armor, so armor restricts no role. |

### Open questions

1. **Slot kinds per role.** (a) Each role uses 2 slot kinds: 20 finished items. (b) Each role uses Body, Head and Trinket: 30. Recommended: (a). It meets the 2-choice floor at the least content cost, and a merc mixes roles across its armor slots.
2. **Old Uniques.** (a) Remove `src/content/uniques.ts`. (b) Bring the 8 back as finished role items with their effects (The Last Contract as a Tank Body, Saint's Reliquary as a Support trinket). Recommended: (a). The pool already has 2 choices per slot and role; (b) adds 8 effects to build and test.
3. **Weapon step parts.** (a) Whetstone or Ink Stone, shared components. (b) A weapon-only material (Smith's Ingot, 100) that is not worn. Recommended: (a). No new item, and a spare Whetstone stays useful as a trinket.
4. **Phase 3 road rewards (v2 Q5).** The Gold reward no longer rolls there. (a) Phase 3 roads offer Cards or Lives only. (b) Replace Gold with a doubled Cards chest. Recommended: (a). It needs no new reward.

## Interface

```ts
/** The tier an item sits on. Lower tiers have more sockets. */
export const enum ItemTier {
  Base = 0,
  // Intermediates
  Built = 1,
  // Finished role items and Advanced weapons
  Advanced = 2,
  // Top weapons only. No effect.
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
  // Components, intermediates and finished trinkets
  Trinket = 3,
  Gold = 4,
  Potion = 5,
  Card = 6,
}

/** The role a finished item amplifies. Weapons, bases, components and intermediates have none. */
export type ItemRole = 'tank' | 'support' | 'damage' | 'caster' | 'control';

/** Status ids that count as control for items. */
export const CONTROL_STATUSES: readonly string[]; // stun, rooted, freeze, chill, petrify, blind, slowed

/** What a card fits. Gems fit any. */
export type CardFit = 'weapon' | 'armor' | 'trinket' | 'any';

/** A recipe: exact part ids, repeats allowed, and the fee. Nothing stands in for a part. */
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
  // Weapons only: the one job that can wear it. Absent means anyone.
  job?: string;
  // Finished role items only; groups the shop
  role?: ItemRole;
  // Figure only: a two-handed weapon draws no shield
  hands?: 1 | 2;
  // Fixed stats
  damage?: { min: number; max: number };
  matk?: number;
  armor?: number;
  block?: { chance: number; amount: number };
  // Stats and the finished item's effect
  modifiers?: readonly Modifier[];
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
/** Every item whose recipe lists this one. Derived, not written. */
export function buildsInto(def: ItemDef): readonly ItemDef[];
/** Gold still owed to build `target`: the fee plus the full price of each part not held. Null if a part is missing from the shop. */
export function costToBuild(target: ItemDef, held: readonly Item[]): number | null;
/** Whether an item can go into a recipe: false once it holds a card. */
export function canBuildFrom(item: Item): boolean;
```

Cards keep `Socketable`, with `fits: CardFit`. The `Modifier` union gains the 3 v2 buildup members and 9 item members:

```ts
export type Modifier =
  // Flat base stat (cards and items)
  | { base: BaseStat; add: number }
  // Cards: `percent` for totals, `add` for resistance and chances only
  | { stat: DerivedStat; add?: number; percent?: number }
  // Kind is now allowed for amplify too (Scholar's Circlet)
  | { amplify: Category; key: number; percent: number }
  | { reduce: Category; key: number; percent: number }
  | { defense: Element; level: number }
  | { spell: string; rank: number }
  // v2: each basic attack hit adds `share` × the target's threshold of this status (Crawler: 0.15)
  | { buildupOnHit: string; share: number }
  // v2: the wearer's buildup of this status is `percent` higher; sources add
  | { buildupDealt: string; percent: number }
  // v2: incoming buildup of this status is multiplied by `factor`; sources multiply
  | { buildupTaken: string; factor: number }
  // New: heals the wearer casts ('dealt') or receives ('taken') are `percent` larger, at HealPriority.Amplify
  | { heal: 'dealt' | 'taken'; percent: number }
  // New: Ward the wearer gives is `percent` larger
  | { wardGiven: number }
  // New: healing past full health becomes Ward, up to `share` × the target's max health
  | { overhealWard: number }
  // New: spells cost `percent` less mana
  | { manaCost: number }
  // New: spell cooldowns `percent` shorter; `mends` limits it to spells with `mends`
  | { cooldown: number; mends?: boolean }
  // New: this status, when the wearer applies it, lasts `add` seconds longer
  | { statusTime: string; add: number }
  // New: the wearer's hits deal `percent` more to a foe holding any of these statuses
  | { vsStatus: readonly string[]; percent: number }
  // New: the wearer's magical hits ignore `percent` of the target's resistance
  | { pierce: 'resistance'; percent: number }
  // New: damage over time of this status from the wearer is `percent` higher
  | { statusDamage: string; percent: number };
```

- Status keys are `StatusDef` ids.
- `amplify` with `Category.Kind` needs one row in the amplify step of `src/sim/mechanics/damage.ts`: `[Category.Kind, event.kind]`.
- Ward today is written straight to `unit.ward`. `wardGiven` and `overhealWard` need one helper that every Ward source calls: `giveWard(source, target, value)`.
- A test checks every card against the Cards table: `{ stat, add }` only for `resistance`, `crit`, `blockChance` and Riposte chance; every other derived stat by `percent`.
- A test checks every built item: its recipe's parts exist, its stats equal the sum of its parts (weapons excepted), and every finished item has a `role`.

## Changes

- v1: initial.
- v2: maintainer answers of 2026-12-13. Recipe graph with shared intermediates and a composition rule replaces fixed lines; start kit is the weapon base only; phase 3 drops no gold; per-kind card and buildup rules; start gold gauged by the run sim.
- v3: shared role-grouped item pool, job weapons grow in tier, exact parts (2026-12-13)
