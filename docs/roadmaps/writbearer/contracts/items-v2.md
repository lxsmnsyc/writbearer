---
name: items-v2
version: 1
status: draft
audience: public
approved:
defined_by: items-design
---

# Contract: items-v2

## Purpose

The reworked items: slots, recipes, tiers, sockets, job kits, trinkets, Uniques and card scaling. Used by item-slots, recipes-shop, job-kits and card-percent. Drafted by the items-design spike from `docs/design/06-items-inventory.md` "Item rework".

## Design

All numbers are first guesses for the run sim to tune. Every item has fixed stats. No copy of an item differs from another, except for the cards set in it.

### Slots

Recommended: 5 slots.

| Slot | Holds |
|---|---|
| Weapon | The job's kit line. For a shield job the shield is part of the weapon item ("Sword and Tower Shield"). |
| Body | Body armor: heavy, light or cloth. |
| Head | A helm or a hood. |
| Trinket 1 | A component or a built trinket. |
| Trinket 2 | A component or a built trinket. |

- **Shields go in the weapon item.** The weapon is the job's signature shape, and for the Vanguard that shape is the shield. One item keeps one shape. There is no offhand slot.
- **Body and Head are the 2 armor slots.** Body gives armor and health. Head gives armor, resistance or a status rule. Cloak, boots and the offhand slot go.
- **2 trinkets,** because every component is also a trinket (see [Components](#components)). A player saving for a recipe wears its components in the meantime, as in DotA 2. With 1 trinket that loop has no room.
- **Alternative:** Weapon, Offhand (shields only), Body, 1 trinket. The shield is then its own item with its own line, and jobs without a shield leave the offhand empty. It keeps today's shield items but gives 3 jobs a dead slot.

### Tiers, sockets and recipes

| Tier | Recipe | Sockets |
|---|---|---|
| Base | Bought plain: a job kit, an armor base or a component. | Weapon kit 4, all others 3 |
| Built | A Base item + 1 component + fee. A built trinket is 2 components + fee. | 2 |
| Advanced | A Built item + 1 component + fee. | 1 |
| Unique | An Advanced item + 1 component + fee. A trinket Unique is a built trinket + 1 component + fee. | 0 |

- **One rule for every line:** each step takes the item below it, one component and a fee. The player reads a line as "add one thing".
- Lines fork once, at the Base item. After the fork each line is straight: one Built, one Advanced, one Unique.
- An item with a card in it cannot go into a recipe (doc 06).
- The shop lists every item of the party's jobs and every trinket from the run's start, Uniques included.

### Prices

| What | Gold |
|---|---|
| Any component | 100 |
| A job kit or an armor base, bought again | 100 |
| Fee: Built, or a built trinket | 100 |
| Fee: Advanced | 200 |
| Fee: Unique | 300 |

So each step up a line costs: Built 200, Advanced 300, Unique 400. A Unique costs 900 over the free starting kit.

- **Sell-back:** 50% of the item's full price (its parts and fees). An item sold during the same Guild House visit it was bought or built in returns 100%, so a misclick costs nothing. Cards in a sold item are lost.
- **Starting kit:** free. Each merc arrives with its Base weapon, body and head items (see [Armor](#armor)).

### Gold per phase

From today's economy (`rollGold` in `src/gen/loot.ts`: 4 to 12 times the purse level; `spoilsOf` and `layChest` in `src/game/game/rewards.ts`). Area index `i` runs 0 to 14, with item level `L = 2 + i`.

| Source | Gold per area |
|---|---|
| Monster drops: 20% chance, 8 × L on average, about 18 kills an area (a guess, to be measured) | about 29 × L |
| The chest: 8 × (L + 2), 4 times that for a Gold reward | 8 × (L + 2) |
| The pile beside the chest: 8 × (6 + i) | 8 × (6 + i) |

| Shop visit | Gold to spend | Notes |
|---|---|---|
| Before phase 1 | 180 | `START_GOLD`. One component. |
| Before phase 2 | about 1,200 | Phase 1 earns about 1,150, plus about 290 if 2 of 5 rewards are Gold. The run-sim-3 outcome measured about 1,185. Less about 150 for potions, since monsters stop dropping them. |
| Before phase 3 | about 2,500 | Phase 2 earns about 2,250, plus about 530 for 2 Gold rewards, less potions. |
| After phase 3 | about 4,000 | No shop follows. See open question 8. |

What the prices buy, as a check:

- Visit 2 (1,200): every merc's weapon to Built (800), 2 components worn as trinkets (200), potions.
- Visit 3 (2,500): one weapon from Built to Unique (700), the 3 other weapons to Advanced (900), 2 armor pieces to Built (400), potions.
- So a typical run ends with 1 Unique. A player who saves for one merc gets 2.

Prices sit on one scale: if the run sim measures more or less gold, scale every price and fee by the same factor.

### Components

Each component is a Base trinket: worn in a trinket slot it gives its stat, and it has 3 sockets. 100 gold each.

| Component | Stat |
|---|---|
| Iron Plate | +15 armor |
| Whetstone | +12% attack |
| Bloodstone | +80 max health |
| Feather Band | +6 AGI |
| Hawk Lens | +6 DEX |
| Ink Stone | +6 INT |
| Prayer Beads | +6 WIL |
| Warding Cloth | +15 resistance |

### Job kits

Each line ends in a Unique. Its figure shows one exaggerated shape, named in the line's heading. The Base item is the starting kit. "Dmg" is weapon damage, "matk" magic attack. Stats on a row are the item's total, not the step's.

**Vanguard.** Base: Sword and Tower Shield. Dmg 29-36, armor 20, block 35% (stops 60%).

Line A, the Wall. Shape: a shield as tall as the figure.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Iron Tower Shield | kit + Iron Plate | dmg 29-36, armor 35, block 40% | Intercept's cooldown is 2 s shorter. |
| Advanced | Bastion Shield | + Bloodstone | armor 45, block 45%, +80 health | Shield Wall lasts 2 s longer. |
| Unique | Gravewarden's Bulwark | + Warding Cloth | armor 55, block 50%, +80 health, +15 resistance | While the bearer stands within 3 tiles, hits on the bearer roll the wearer's block chance. |

Line B, the Ram. Shape: a shield with a ram's head on its face.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Spiked Shield | kit + Whetstone | dmg 33-41, armor 20, block 35% | A blocked melee hit returns 20% of the blocked damage to the attacker. |
| Advanced | Ram Shield | + Iron Plate | dmg 36-45, armor 35 | Crush deals 25% more damage. |
| Unique | The Breach Door | + Bloodstone | dmg 40-50, armor 35, +80 health | Each block cuts Crush's cooldown by 1 s. Crush knocks foes back 2 tiles. |

**Warden.** Base: Mace and Buckler. Dmg 34-42, armor 8, block 20% (stops 45%).

Line A, Reprisal. Shape: a maul head as big as the figure's chest.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Spiked Mace | kit + Whetstone | dmg 38-47 | Execute deals 20% more damage. |
| Advanced | Headsman's Maul | + Hawk Lens | dmg 42-52, +6 DEX | Pursue costs no mana when it chases a foe that struck the bearer. |
| Unique | Writ of Reprisal | + Bloodstone | dmg 46-57, +80 health | A foe that hits the bearer is marked for 5 s. The wearer deals 30% more damage to marked foes. |

Line B, the Escort. Shape: a kite shield with the bearer's seal.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Mace and Heater | kit + Iron Plate | armor 23, block 25% | Cover's ward is 20% larger. |
| Advanced | Mace and Escort Shield | + Bloodstone | armor 30, block 30%, +80 health | Interpose shares 10% more of each hit. |
| Unique | The Bearer's Shadow | + Warding Cloth | armor 35, block 35%, +80 health, +15 resistance | The wearer heals 25% of the damage it takes for the bearer, over 4 s. |

**Ranger.** Base: Hunting Bow, two-handed. Dmg 24-32.

Line A, the Long Bow. Shape: a bow as tall as the figure.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Yew Longbow | kit + Hawk Lens | dmg 27-38, +6 DEX | Reach +1 tile. |
| Advanced | War Longbow | + Whetstone | dmg 31-43 | Aimed Shot deals 25% more damage. |
| Unique | The Long Reckoning | + Feather Band | dmg 34-48, +6 AGI | Reach +2 tiles. Aimed Shot pierces every foe in its line. |

Line B, the Storm. Shape: a bow with a forked copper rod at each tip.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Copper-Strung Bow | kit + Ink Stone | dmg 24-32, +6 INT | Charged Arrow deals 15% more damage. |
| Advanced | Stormcaller Bow | + Prayer Beads | +6 WIL | Static builds up 25% faster. |
| Unique | The Bell-Tower Bow | + Whetstone | dmg 28-37 | Every 4th basic attack is a Charged Arrow at no mana cost. |

**Sellsword.** Base: Sword and Buckler. Dmg 29-36, armor 8, block 20%.

Line A, the Greatsword. Two-handed from Built: the buckler goes. Shape: a sword longer than the figure, over its shoulder.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Bastard Sword | kit + Whetstone | dmg 36-45, no block | Cleave's arc is 30° wider. |
| Advanced | Greatsword | + Bloodstone | dmg 40-50, +80 health | Cleave deals 25% more damage. |
| Unique | The Severance Clause | + Iron Plate | dmg 45-56, +15 armor | Cleave hits all around the wearer. Each foe it hits restores 2% of the wearer's max health. |

Line B, the Hook. Shape: a large hooked blade.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Hooked Sword and Buckler | kit + Feather Band | +6 AGI | Hamstring lasts 1 s longer. |
| Advanced | Billhook and Buckler | + Hawk Lens | +6 DEX | Pocket Sand's area is 1 tile wider. |
| Unique | The Fine Print | + Whetstone | dmg 33-41 | Foes hit by Hamstring or Pocket Sand in the last 5 s take 25% more damage from the wearer. Second Wind can trigger once more an area. |

**Duelist.** Base: Stiletto and Buckler. Dmg 19-25, armor 8, block 20%.

Line A, the Rapier. Shape: a rapier as long as the figure.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Rapier | kit + Hawk Lens | dmg 22-29, +6 DEX | Lunge reaches 1 tile further. |
| Advanced | Swept-Hilt Rapier | + Whetstone | dmg 25-33 | Riposte chance +10 points. |
| Unique | The Satisfaction | + Feather Band | dmg 25-33, +6 AGI | In a Duel the wearer takes 30% less damage from its foe, and its Ripostes against that foe always crit. |

Line B, Twin Blades. No buckler from Built. Shape: two long curved blades.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Paired Daggers | kit + Feather Band | dmg 19-25, +6 AGI, no block | Flurry strikes once more. |
| Advanced | Paired Kris | + Whetstone | dmg 22-28 | Shadowstep's cooldown is 2 s shorter. |
| Unique | Penitent's Lash | + Bloodstone | dmg 26-34, +80 health, +30% attack | Each blow it lands costs the wearer 2% of max health. Each kill restores 15%. |

**Arcanist.** Base: Ash Staff, two-handed. Dmg 12-21, matk 30.

Line A, Fire. Shape: a staff topped by a large flame.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Ember Staff | kit + Ink Stone | matk 36, +6 INT | Fire spells deal 15% more damage. |
| Advanced | Brazier Staff | + Prayer Beads | matk 42, +6 WIL | Fireball's radius is 0.5 tile larger. |
| Unique | The Pyre Writ | + Hawk Lens | matk 48, +6 DEX | A Burning foe that dies bursts for 20% of its max health as Fire damage to foes within 1.5 tiles. It never hurts friends. |

Line B, Frost. Shape: a staff topped by a large ice shard.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Rime Staff | kit + Ink Stone | matk 36, +6 INT | Frost spells deal 15% more damage. |
| Advanced | Glacier Staff | + Warding Cloth | matk 42, +15 resistance | Frost Nova adds 25% more buildup. |
| Unique | Rimecaller | + Prayer Beads | matk 48, +6 WIL | Frost spells add twice the buildup. Fire spells cannot be cast. |

**Cleric.** Base: Pilgrim Staff, two-handed. Dmg 10-16, matk 32.

Line A, the Censer. Shape: a censer on a long chain, trailing smoke.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Iron Censer | kit + Prayer Beads | matk 38, +6 WIL | Heals restore 10% more. |
| Advanced | Silver Censer | + Bloodstone | matk 44, +80 health | Sacred Ground lasts 2 s longer. |
| Unique | Saint's Reliquary | + Ink Stone | matk 50, +6 INT | Heals restore 30% more. Healing past full health becomes Ward, up to 15% of max health. |

Line B, the Sun. Shape: a staff topped by a large sun disc.

| Tier | Item | Recipe | Stats | Effect |
|---|---|---|---|---|
| Built | Sun Staff | kit + Ink Stone | matk 38, +6 INT | Smite deals 15% more damage. |
| Advanced | Sunburst Staff | + Warding Cloth | matk 44, +15 resistance | Smite deals 25% more damage to the Undead. |
| Unique | The Final Absolution | + Prayer Beads | matk 50, +6 WIL | Smite jumps to 2 more foes. A foe killed by Smite heals the party for 5% of their max health. |

### Armor

Armor is shared by weight, not by job. One line per base, no fork. Armor is not drawn on the figure.

| Base | Worn by | Starting kit of |
|---|---|---|
| Mail Hauberk (heavy body) | Vanguard, Warden, Sellsword | Vanguard, Warden |
| Leather Jerkin (light body) | anyone | Sellsword, Duelist, Ranger |
| Grey Vestments (cloth body) | Cleric, Arcanist | Cleric, Arcanist |
| Kettle Helm (heavy head) | Vanguard, Warden, Sellsword | Vanguard, Warden |
| Hood (light head) | anyone | the other five jobs |

| Base | Built | Advanced | Unique |
|---|---|---|---|
| Mail Hauberk: armor 50 | Plate Hauberk (+ Iron Plate): armor 65 | Knight's Plate (+ Bloodstone): armor 65, +80 health | The Last Contract (+ Warding Cloth): armor 65, +80 health, +15 resistance. When the bearer would die, the wearer takes the blow and falls instead. Once an area. |
| Leather Jerkin: armor 20 | Studded Jerkin (+ Iron Plate): armor 35 | Brigandine (+ Feather Band): armor 35, +6 AGI | Thornhide (+ Whetstone): armor 35, +6 AGI. Melee attackers take 25% of their blow back. |
| Grey Vestments: armor 13 | Warded Vestments (+ Warding Cloth): armor 13, +15 resistance | Choir Vestments (+ Prayer Beads): +6 WIL | Debtor's Shroud (+ Ink Stone): +6 INT. Spells cost 20% less mana. The wearer takes 10% more physical damage. |
| Kettle Helm: armor 12 | Barbute (+ Iron Plate): armor 27 | Great Helm (+ Warding Cloth): armor 27, +15 resistance | The Hollow Crown (+ Whetstone): +20% attack. Dread builds up twice as fast. |
| Hood: armor 5, +5 resistance | Mantled Hood (+ Warding Cloth): +20 resistance | Confessor's Cowl (+ Prayer Beads): +6 WIL | The Hollowed Mask (+ Bloodstone): +80 health. Dread never builds up on the wearer. The wearer deals 15% more damage to foes with Dread. |

### Trinkets

Built trinkets: 2 components + 100 fee, 300 in all. Trinket Uniques: a built trinket + 1 component + 300 fee, 700 in all. Trinkets have no Advanced tier. Anyone can wear them.

| Tier | Trinket | Recipe | Stats and effect |
|---|---|---|---|
| Built | Signet | Iron Plate + Bloodstone | +15 armor, +80 health |
| Built | Hunter's Charm | Hawk Lens + Feather Band | +6 DEX, +6 AGI, +3% crit |
| Built | Scholar's Locket | Ink Stone + Prayer Beads | +6 INT, +6 WIL, +15% mana regeneration |
| Built | Blade Ring | Whetstone + Feather Band | +12% attack, +6 AGI |
| Built | Lantern | Warding Cloth + Ink Stone | +15 resistance, +6 INT |
| Unique | Widow's Lantern | Lantern + Prayer Beads | +15 resistance, +6 WIL. Takes 15% less Occult damage. The bearer sees hidden foes within 5 tiles of the wearer. |
| Unique | Wayfarer's Token | Hunter's Charm + Feather Band | +12 AGI, +6 DEX. Cannot be rooted. +10% move speed. |
| Unique | The Collector's Ledger | Signet + Bloodstone | +160 health. +5% attack, armor and max health for each card in the wearer's other items. |

### Existing items

- **Uniques in `src/content/uniques.ts`:** 7 of 8 become recipe Uniques with fixed values, near the middle of their old ranges: The Last Contract, Thornhide, The Hollow Crown, Gravewarden's Bulwark (new effect), Penitent's Lash, Saint's Reliquary and Widow's Lantern. Mire Treads goes, since boots go: its root immunity moves to Wayfarer's Token. Rimecaller comes from doc 06's examples.
- **Bases in `BASES`:** the Arming Sword, Tower Shield, Flanged Mace, Buckler, Hunting Bow, Stiletto, Ash Staff and Pilgrim Staff fold into the kits above. The Hauberk, Jerkin, Vestments, Kettle Helm and Hood stay as armor bases. The Yew Longbow and Iron Censer become Built items. The Pilgrim Shroud, Road Boots, Iron Ring and Bone Amulet go.
- **Sets in `src/content/sets.ts`:** recommended to remove. See open question 4.

### Two-handed weapons

- No offhand slot exists, so two-handed is a figure rule and a damage rule only. It takes nothing from the player.
- Two-handed kits: the Ranger's bow, the Arcanist's and Cleric's staves, and the Sellsword's Greatsword line. They carry about 25% more damage than a one-handed kit and no block.
- The Duelist's paired blades are one item.

### Cards

- **Card fits shrink to 3:** Weapon, Armor (body or head) and Trinket. Today's Shield, Head and Body cards fit Armor. Accessory cards fit Trinket.
- **A card's number is a percent of the wearer's total for that stat,** as `{ stat, percent }` works today. A card is then worth as much at item level 16 as at 2.
- **Chances stay in points:** crit chance, block chance and Riposte chance are already percents and do not shrink over the run.
- **Buildup cards** add a share of the target's threshold, since thresholds grow with the target's VIT, DEX or WIL.

| Card | Today | Reworked |
|---|---|---|
| Mite (Trinket) | +3 AGI | +9% AGI |
| Revenant Knight (Armor) | +8 armor | +10% armor |
| Hollow Archer (Weapon) | +10 accuracy | +10% accuracy |
| Tithe-Taker (Trinket) | +10 evasion | +10% evasion |
| Cantor (Trinket) | +4 INT, +10% max mana | +12% INT, +10% max mana |
| Crawler (Weapon) | Attacks add 15 Poison buildup | Attacks add 8% of the target's Poison threshold |
| Penitent Slinger (Weapon) | +3% crit | unchanged: a chance |
| Garnet (any) | +2 STR | +6% STR |

Rule for the rest: a flat stat of N becomes N% (armor, evasion, resistance, accuracy), and a flat base stat of N becomes 3N% (STR, AGI, VIT, INT, DEX, WIL). Cards already in percent keep their number.

### Left out

- Per-copy rolls, quality, affixes, refine, item level and weight (strip-item-rolls).
- STR and DEX requirements. The `jobs` list already gates every kit and armor base.
- Cloak, boots, offhand and the second accessory slot as their own types.
- Taking a card out, the Card collector, card fusion, the Smith and durability.
- A third line per job. See open question 3.

### Open questions

1. **Armor slots and shields.** (a) Body and Head, with the shield inside the weapon item. (b) Body and an Offhand that holds shields only. Recommended: (a). It keeps one shape per figure and leaves no job a dead slot.
2. **Trinkets.** (a) 2 trinkets, 5 slots. (b) 1 trinket, 4 slots. Recommended: (a), because components are worn as trinkets while the player saves. With (b), cut component prices to 75 so the shop still moves.
3. **Lines per job.** (a) 2 lines, 14 job Uniques. (b) 3 lines, 21 job Uniques. Recommended: (a) now, and add a third line per job after play shows which roles are missing.
4. **Sets.** (a) Remove `src/content/sets.ts`, its bonuses and its compendium entries. (b) Turn each set's best piece into a trinket Unique. (c) Park sets for a later milestone. Recommended: (a). Sets reward wearing named pieces across mercs, and recipe lines already fill those slots.
5. **Sell-back.** (a) 50%, with 100% during the visit of purchase. (b) A flat 50%. (c) A flat 75%. Recommended: (a).
6. **Card percent base.** (a) Percent of the wearer's total stat. (b) Percent of the item's own stats, so a weapon card adds 15% of that weapon's damage. Recommended: (a). It matches today's `percent` modifier and works in trinkets, which have few stats of their own.
7. **Buildup cards.** (a) A share of the target's threshold. (b) Flat, as today. Recommended: (a).
8. **Gold earned in phase 3.** No shop follows it, and it is about half the run's gold. (a) Cut phase 3 gold to a third and raise its card drops. (b) Leave it, and let the consumables stall at the Camp take it. (c) Leave it unused. Recommended: (a). Gold has no use there, and cards still fit sockets before the Creditor.
9. **Starting kit.** (a) Weapon, body and head, free. (b) Weapon only; armor is bought. Recommended: (a). Visit 1 has 180 gold, which cannot buy armor for 4 mercs.
10. **Start gold.** (a) Keep 180, enough for 1 component. (b) Raise to 200, enough for one Built step. Recommended: (a). The first shop visit is for a trinket, and the phase 1 boss pays for the first Builts.

## Interface

```ts
/** The recipe step an item sits on. Lower tiers have more sockets. */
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
  // Components and built trinkets
  Trinket = 3,
  Gold = 4,
  Potion = 5,
  Card = 6,
}

/** What a card fits. Gems fit any. */
export type CardFit = 'weapon' | 'armor' | 'trinket' | 'any';

/** A recipe: the parts it takes and the fee on top. */
export interface Recipe {
  // Item ids. For a line step the first part is the item it grows from.
  parts: readonly string[];
  fee: number;
}

/** One item as the shop sells it. Every copy is the same. */
export interface ItemDef {
  id: string;
  name: string;
  type: ItemType;
  tier: ItemTier;
  // From SOCKETS, or 4 for a weapon kit
  sockets: number;
  // Gold for an item bought plain (components, kits, armor bases).
  // Built items have none: their price is their parts' prices plus the fee.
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
/** Whether an item can go into a recipe: false once it holds a card. */
export function canBuildFrom(item: Item): boolean;
```

Cards keep `Socketable`, with `fits: CardFit`. Their percent bonuses use the `Modifier` union with one new member:

```ts
export type Modifier =
  | { base: BaseStat; add: number }
  // New: a percent of the wearer's total base stat (Mite: +9% AGI)
  | { base: BaseStat; percent: number }
  | { stat: DerivedStat; add?: number; percent?: number }
  | { amplify: Category; key: number; percent: number }
  | { reduce: Category; key: number; percent: number }
  | { defense: Element; level: number }
  | { spell: string; rank: number };
```

- A card uses `percent` forms only. `{ stat, add }` stays for chance stats (`crit`, `blockChance`) and for items. A test checks every card against this rule.
- A buildup card's `setup` adds `share × threshold(target)` on each basic attack hit.

## Changes

- v1: initial.
