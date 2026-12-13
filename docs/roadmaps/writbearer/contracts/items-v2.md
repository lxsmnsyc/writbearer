---
name: items-v2
version: 5
status: draft
audience: public
approved:
defined_by: items-design
---

# Contract: items-v2

## Purpose

The reworked items: 4 generic slots, the job weapon outside the slots, three item tiers built as in DotA 2 (components, pairs, finished items), hidden stats, item abilities, sockets, prices and card rules. Used by item-slots, hidden-stats, item-abilities, recipes-shop, job-kits and card-percent. Drafted by the items-design spike from `docs/design/06-items-inventory.md` "Item rework", revised from the maintainer's answers of 2026-12-13 (four rounds).

## Design

All numbers are first guesses for the run sim to tune. Every item has fixed stats. No copy of an item differs from another, except for the cards set in it.

### Roles come from builds

A merc's role comes from its upgrade path (`docs/design/16-builds.md`: rarity lines and Covenants). Items amplify that role. They never decide it. Every item is open to every job.

A Cleric that picks Heal lines builds Support items. A Cleric that picks Smite lines, Wrath and Hallowed Field builds Caster items. Both have the same weapon.

### Slots

| What | Rule |
|---|---|
| Item slots | 4 per merc, all the same. Any item goes in any slot. |
| What a slot holds | A component, a pair or a finished item. Parts are worn while saving for a recipe, as in DotA 2. |
| Job weapon | Not an item. Takes no slot. See [Job weapons](#job-weapons). |
| Gone | Slot kinds (Weapon, Body, Head, Trinket), armor bases, weight classes, offhand, cloak, boots. |

Armor and resistance come from items like any other stat. No job limit on any item.

### Job weapons

The weapon is part of the merc: its one signature shape (GOAL.md minimalist rule) and its basic attack. It is never bought, sold, dropped or socketed.

- **Upgrade:** at the Guild House, for gold only. No parts, no recipe. 3 tiers. One tier step per visit at most is the expected pace, not a rule.
- **No role effect.** A tier adds damage or magic attack, and armor and block for the Vanguard. A tier only makes the shape larger.
- **Block** stays on the Vanguard's weapon only. The Sellsword loses its buckler and its sword becomes two-handed, so it keeps one shape; no Sellsword spell reads block (Q2).
- **Two-handed** is a figure rule and a damage rule: about 25% more damage than a one-handed weapon, no block.
- **Cost:** tier 2 is 200 gold, tier 3 is 400 more (600 over tier 1). Not refunded.

| Job | Shape | Tier 1 (start) | Tier 2 (200) | Tier 3 (+400) |
|---|---|---|---|---|
| Vanguard | Tower shield | Sword and Tower Shield: dmg 29-36, armor 20, block 35% (stops 60%) | dmg 36-45, armor 25, block 40% | dmg 46-58, armor 30, block 45% |
| Warden | Maul head as big as the chest, two-handed | Maul: dmg 36-45 | Iron Maul: dmg 45-56 | Great Maul: dmg 58-72 |
| Sellsword | Sword longer than the figure, two-handed | Greatsword: dmg 34-42 | Steel Greatsword: dmg 42-53 | Knight's Greatsword: dmg 54-68 |
| Ranger | Bow as tall as the figure, two-handed | Hunting Bow: dmg 24-32 | Longbow: dmg 30-40 | Warbow: dmg 38-51 |
| Duelist | Rapier as long as the figure | Rapier: dmg 19-25 | Fine Rapier: dmg 24-31 | Master's Rapier: dmg 30-40 |
| Arcanist | Staff topped by a large orb, two-handed | Orb Staff: dmg 12-21, matk 30 | Crystal Orb Staff: matk 38 | Great Orb Staff: matk 48 |
| Cleric | Censer on a long staff, trailing smoke, two-handed | Censer Staff: dmg 10-16, matk 32 | Silver Censer Staff: matk 40 | Gilded Censer Staff: matk 51 |

Tier 2 is about +25% over tier 1, tier 3 about +60%. Staff damage stays at tier 1; only matk grows.

### Item tiers and recipes

| Tier | What | Recipe | Carries | Sockets | Gold |
|---|---|---|---|---|---|
| 1 Component | One stat aspect | Bought plain | 1 stat | 3 | 100 |
| 2 Pair | Two components | 2 exact components + 100 fee | Both stats + 1 light hidden stat | 2 | 300 |
| 3 Finished | A pair and a component | 1 exact pair + 1 exact component + 200 fee | All 3 stats + a hidden stat + 1 ability (active, passive proc or trigger, or aura) | 1 | 600 |

- **Exact parts, as DotA 2.** Each built item has one recipe of exact listed item ids plus a fee. No item stands in for another.
- **Order is free.** Parts are bought in any order and worn while saving.
- **A tier-3 item's hidden stat replaces its pair's light one.** Its stats are the sum of its parts. Its ability is new.
- **An item with a card in it cannot go into a recipe** (doc 06).
- **Flat price per tier,** so roles compete on effect, not price.
- The shop lists the whole pool from the run's start, grouped by role, and each party merc's next weapon tier.

### Tier 1: components

One component per stat aspect, no duplicates. 12 components. Block stays on the Vanguard weapon and has no component.

**Attack speed in code today:** each job's `Kit.interval` (0.8 to 1.2 s, `src/content/jobs/*/index.ts`) is fixed; `startAttack` in `src/sim/unit/casting.ts` sets `unit.cooldown = kit.interval`. AGI feeds evasion only (`deriveStats`). The new stat `Derived.attackSpeed` (percent, base 0) divides the interval: `interval / (1 + attackSpeed / 100)`, with `hitAt` scaled by the same factor so the blow stays in step with the swing. Capped at +100%.

**Health regeneration in code today:** none; only mana regenerates (`Sim.tick`). The new stat `Derived.hpRegen` (health per second, base 0) is added in the same loop as mana, at the same rate rule (faster out of a fight). It is not a `UnitHeal` event, so heal amps do not touch it; `hpRegenAmp` does.

| Component | Stat | Builds into (pairs; finished) |
|---|---|---|
| Whetstone | +10 attack (`atkMin` and `atkMax`) | Blade Ring, Killer's Edge; Reaver's Fang |
| Quick Gloves | +15% attack speed (new `attackSpeed`) | Blade Ring, Snare Cord; War Horn |
| Ink Stone | +10 magic attack (`matkMin` and `matkMax`) | Focus Stone, Scholar's Locket, Seer's Lens; Sorcerer's Crown, Hexing Lens |
| Bloodstone | +80 max health | Vital Charm, Spiked Plate; Sanctuary Bell, Oath Ring |
| Mending Moss | +2 health per second (new `hpRegen`) | Vital Charm, Chapel Bell; Hymnal |
| Mana Crystal | +40 max mana | Prayer Locket, Focus Stone; Hourglass |
| Sage's Pearl | +0.4 mana per second | Prayer Locket, Chapel Bell, Scholar's Locket; Pilgrim's Lantern, Mana Font |
| Iron Plate | +15 armor | Ward Mantle, Spiked Plate; Briar Plate, Bastion Shield |
| Warding Cloth | +15 resistance | Ward Mantle, Shadow Veil |
| Hawk Lens | +10 accuracy | Marksman's Lens, Seer's Lens, Snare Cord; Binder's Chain, Binding Bolas |
| Feather Band | +10 evasion | Shadow Veil |
| Lucky Coin | +5 crit points | Killer's Edge, Marksman's Lens; Executioner's Edge |

Scale check: a level 5 Cleric has about 300 health, 110 mana, 0.6 mana per second, 60 magic attack; a level 5 Vanguard about 70 attack. Each component is worth about 10-20% of one stat.

### Tier 2: pairs

13 pairs, 300 gold each (2 components + 100). Each role has 3 pairs to build from. Not every pair of components is an item: 66 pairs exist, 13 serve the roles.

| Pair | Recipe | Aspects | Light hidden stat | Roles | Builds into |
|---|---|---|---|---|---|
| Vital Charm | Bloodstone + Mending Moss + 100 | +80 health, +2 health/s | Heals received +10% | Support, Tank | Pilgrim's Lantern, Oath Ring |
| Chapel Bell | Mending Moss + Sage's Pearl + 100 | +2 health/s, +0.4 mana/s | Heals the wearer casts +10% | Support | Hymnal |
| Prayer Locket | Mana Crystal + Sage's Pearl + 100 | +40 mana, +0.4 mana/s | Spells cost 5% less mana | Support, Caster | Sanctuary Bell, Mana Font |
| Spiked Plate | Iron Plate + Bloodstone + 100 | +15 armor, +80 health | Thorns 5% | Tank | Briar Plate |
| Ward Mantle | Iron Plate + Warding Cloth + 100 | +15 armor, +15 resistance | Control statuses build up on the wearer at 0.9 times the rate | Tank | Bastion Shield |
| Shadow Veil | Feather Band + Warding Cloth + 100 | +10 evasion, +15 resistance | Takes 5% less magical damage | Tank, Control | Binding Bolas |
| Blade Ring | Whetstone + Quick Gloves + 100 | +10 attack, +15% attack speed | Lifesteal 5% | Damage | Reaver's Fang |
| Killer's Edge | Whetstone + Lucky Coin + 100 | +10 attack, +5 crit | Crit damage +15% | Damage | Executioner's Edge |
| Marksman's Lens | Hawk Lens + Lucky Coin + 100 | +10 accuracy, +5 crit | Ranged damage +8% | Damage | War Horn |
| Focus Stone | Ink Stone + Mana Crystal + 100 | +10 matk, +40 mana | Cooldowns 5% shorter | Caster | Hourglass |
| Scholar's Locket | Ink Stone + Sage's Pearl + 100 | +10 matk, +0.4 mana/s | Magical damage +5% | Caster | Sorcerer's Crown |
| Seer's Lens | Hawk Lens + Ink Stone + 100 | +10 accuracy, +10 matk | Control statuses from the wearer build up 10% faster | Control, Caster | Hexing Lens |
| Snare Cord | Hawk Lens + Quick Gloves + 100 | +10 accuracy, +15% attack speed | Control statuses from the wearer last 0.5 s longer | Control, Damage | Binder's Chain |

| Role | Pairs |
|---|---|
| Support | Vital Charm, Chapel Bell, Prayer Locket |
| Damage | Blade Ring, Killer's Edge, Marksman's Lens |
| Tank | Spiked Plate, Ward Mantle, Shadow Veil |
| Caster | Focus Stone, Scholar's Locket, Prayer Locket |
| Control | Seer's Lens, Snare Cord, Shadow Veil |

**Control statuses** (`CONTROL_STATUSES`): `stun`, `rooted`, `freeze`, `chill`, `petrify`, `blind`, `slowed` (`StatusDef` ids in `src/sim/statuses.ts`).

### Tier 3: finished items

15 finished items, 600 gold each (1 pair + 1 component + 200), 3 per role. Each has three layers:

| Layer | What | Example |
|---|---|---|
| Stats | The sum of its parts' stats. | Reaver's Fang: +20 attack, +15% attack speed |
| Hidden stat | A number on `Derived` or a `Modifier`, stronger than the pair's, which it replaces. Optional. | Lifesteal 15% |
| Ability | One named ability, as in DotA 2: an active, a passive proc or trigger, or an aura (a passive ability). | Cleave |

A hidden stat is a number and stacks by the [stacking rules](#stacking). An ability has a name, its own rules (chance, cooldown or internal cooldown, condition) and counts once per merc per name.

| Role | Item | Recipe | Stats | Hidden stat |
|---|---|---|---|---|
| Support | Hymnal | Chapel Bell + Mending Moss + 200 | +4 health/s, +0.4 mana/s | Heals the wearer casts +25% |
| Support | Pilgrim's Lantern | Vital Charm + Sage's Pearl + 200 | +80 health, +2 health/s, +0.4 mana/s | Heals received +10% |
| Support | Sanctuary Bell | Prayer Locket + Bloodstone + 200 | +40 mana, +0.4 mana/s, +80 health | Spells cost 5% less mana |
| Damage | Reaver's Fang | Blade Ring + Whetstone + 200 | +20 attack, +15% attack speed | Lifesteal 15% |
| Damage | Executioner's Edge | Killer's Edge + Lucky Coin + 200 | +10 attack, +10 crit | Crit damage +40% (x1.8 in place of x1.4) |
| Damage | War Horn | Marksman's Lens + Quick Gloves + 200 | +10 accuracy, +5 crit, +15% attack speed | Ranged damage +8% |
| Tank | Briar Plate | Spiked Plate + Iron Plate + 200 | +30 armor, +80 health | Thorns 25% |
| Tank | Oath Ring | Vital Charm + Bloodstone + 200 | +160 health, +2 health/s | Health regeneration +200% |
| Tank | Bastion Shield | Ward Mantle + Iron Plate + 200 | +30 armor, +15 resistance | Control statuses build up on the wearer at 0.8 times the rate |
| Caster | Sorcerer's Crown | Scholar's Locket + Ink Stone + 200 | +20 matk, +0.4 mana/s | Magical damage +15% (spell amp) |
| Caster | Hourglass | Focus Stone + Mana Crystal + 200 | +10 matk, +80 mana | Cooldowns 20% shorter |
| Caster | Mana Font | Prayer Locket + Sage's Pearl + 200 | +40 mana, +0.8 mana/s | none |
| Control | Binder's Chain | Snare Cord + Hawk Lens + 200 | +20 accuracy, +15% attack speed | Control statuses from the wearer last 1.5 s longer |
| Control | Hexing Lens | Seer's Lens + Ink Stone + 200 | +10 accuracy, +20 matk | Control statuses from the wearer build up 30% faster |
| Control | Binding Bolas | Shadow Veil + Hawk Lens + 200 | +10 evasion, +15 resistance, +10 accuracy | Takes 5% less magical damage |

#### Abilities

"ICD" is an internal cooldown: after the ability fires, it cannot fire again for that long. A buildup "fill" adds that share of the target's threshold for the status, so immunities and status resistance still apply.

| Item | Ability | Kind | Trigger and condition | Chance | Cooldown | Effect |
|---|---|---|---|---|---|---|
| Hymnal | Echo | Passive trigger | The wearer's heal spell (`mends`) lands | Always | ICD 4 s | The most hurt other ally within 4 tiles is healed for 30% of that heal. |
| Pilgrim's Lantern | Lantern Light | Aura | Allies within 4 tiles | Always | none | +3 health per second. |
| Sanctuary Bell | Toll | Active | Rule: allies hurt (radius 4) | n/a | 30 s | Heals every ally within 4 tiles for 15% of its max health. |
| Reaver's Fang | Cleave | Passive proc | The wearer's melee basic attack hits | Always | none | Foes within 1.5 tiles of the target take 30% of the hit as physical damage. No effect on ranged attacks. |
| Executioner's Edge | Bash | Passive proc | The wearer's basic attack hits | 15% | ICD 2 s | Fills 100% of the target's `stun` bar. |
| War Horn | War Cadence | Aura | Allies within 5 tiles | Always | none | +15% attack speed. |
| Briar Plate | Counter Spikes | Passive trigger | A basic attack hits the wearer | 20% | ICD 1 s | Foes within 2 tiles take 40 + 50% of the wearer's armor as physical damage. |
| Oath Ring | Last Oath | Passive trigger | The wearer's health falls below 30% | Always | 60 s | Heals the wearer for 25% of its max health. |
| Bastion Shield | Stand Fast | Active | Rule: foes near (radius 3) | n/a | 30 s | Taunts foes within 3 tiles onto the wearer for 3 s; the wearer takes 25% less damage for 5 s. |
| Sorcerer's Crown | Arc | Passive proc | The wearer's spell deals damage | 25% | ICD 2 s | Lightning jumps to 2 other foes within 4 tiles of the target for 30% of the hit as magical damage. |
| Hourglass | Rewind | Passive trigger | The wearer starts a spell's windup | 15% | ICD 8 s | That spell's cooldown resets to 0. |
| Mana Font | Wellspring | Aura | Allies within 5 tiles | Always | none | Spells cost 15% less mana. |
| Binder's Chain | Maim | Passive proc | The wearer's basic attack hits | 25% | none | Fills 50% of the target's `slowed` bar. |
| Hexing Lens | Hex Mark | Passive trigger | A control status from the wearer starts on a foe | Always | ICD 4 s per target | The foe takes 15% more damage from every source for 4 s (new status `hexed`). |
| Binding Bolas | Snare | Active | Rule: target pack (radius 2.5) | n/a | 25 s | Fills 100% of the `rooted` bar of the wearer's target and every foe within 2.5 tiles of it. |

| Role | Active | Passive proc or trigger | Aura |
|---|---|---|---|
| Support | Toll | Echo | Lantern Light |
| Damage | | Cleave, Bash | War Cadence |
| Tank | Stand Fast | Counter Spikes, Last Oath | |
| Caster | | Arc, Rewind | Wellspring |
| Control | Snare | Maim, Hex Mark | |

Counts, and why:

| Tier | Count | Why |
|---|---|---|
| 1 | 12 | One per stat aspect, as decided. |
| 2 | 13 | 3 per role; every component feeds at least one pair. |
| 3 | 15 | 3 per role, the floor the maintainer set. Each pair feeds one finished item (Vital Charm and Prayer Locket feed two). |
| Abilities | 3 active, 9 passive procs or triggers, 3 auras | One ability per finished item. |

**Effect code.** 3 shared runners plus 12 ability scripts:

| Code | Count | Covers |
|---|---|---|
| Aura runner | 1 runner | Lantern Light, War Cadence, Wellspring are data only (radius + modifiers). |
| Active runner | 1 runner | Mode toggle, the 3 rules, cooldowns. |
| Proc runner | 1 runner | Trigger listener, chance roll on the sim's stream, ICD, once per name per merc. |
| Active scripts | 3 | Toll (heal in radius), Stand Fast (taunt + damage cut status), Snare (rooted fill in radius). |
| Passive scripts | 9 | Echo, Cleave, Bash, Counter Spikes, Last Oath, Arc, Rewind, Maim, Hex Mark. |

| Trigger | Hook today |
|---|---|
| Basic attack hits (Cleave, Bash, Maim) | `UnitDamage` at `DamagePriority.Post`, basic attack, not `Reflected` |
| Basic attack hits the wearer (Counter Spikes) | same, target is the wearer |
| Spell deals damage (Arc) | `UnitDamage` Post from a spell release |
| Heal lands (Echo) | `UnitHeal` at `HealPriority.Post` |
| Health falls below 30% (Last Oath) | `UnitDamage` Post, health before and after |
| Windup starts (Rewind) | `UnitSkillWindup` after `EventPriority.Exact` |
| Control status starts (Hex Mark) | the status start event in `src/sim/unit/statuses.ts` |

New status: `hexed` (Hex Mark). Stand Fast reuses `taunted` and adds a short damage-cut status. Bash, Maim and Snare reuse `stun`, `slowed` and `rooted` through buildup.

### Hidden stats

Full survey. "Now" means built in this milestone.

| Group | Hidden stat | Status | How |
|---|---|---|---|
| Offense | Spell amp | Exists, extend | `amplify` by `Category.Kind` (magical). Needs one row `[Category.Kind, event.kind]` in the amplify step of `src/sim/mechanics/damage.ts`; Kind is reduce only today. |
| Offense | Damage vs race, element, range, rank | Exists | `amplify` by `Category.Race`, `TargetElement`, `AttackElement`, `AttackRange`, `Rank`. |
| Offense | Crit damage | **New now** | `Derived.critDamage` (percent, highest source only). The Critical step multiplies by `CRITICAL_MULTIPLIER + critDamage / 100`. |
| Offense | Cooldown reduction | **New now** | `Derived.cooldownCut` (percent, cap 40). `setupSkillMechanics` sets the cooldown to `skill.cooldown * (1 - cooldownCut / 100)`. |
| Offense | Mana cost reduction | **New now** | `Derived.manaCostCut` (percent, cap 50). Applied in `skillCost` after `CheckSkillCost`. |
| Offense | Armor or resistance ignore, attack range, cast range, cast time | Later | |
| Sustain | Heals cast and received | Exists, extend | `UnitHeal` at `HealPriority.Amplify`. New `{ heal: 'dealt' \| 'taken' }` modifier. |
| Sustain | Lifesteal | **New now** | `Derived.lifesteal` (percent). After a basic attack from the wearer deals damage, a `UnitHeal` on the wearer for that share. Heals received applies. Never on a `Reflected` hit. |
| Sustain | Health regen and its amp | **New now** | `Derived.hpRegen` (per second, a tier-1 stat) and `Derived.hpRegenAmp` (percent). Tick: `hp += hpRegen * (1 + hpRegenAmp / 100) * rate * dt`. |
| Sustain | Shields (Ward) | Exists | `unit.ward`, absorbs magical damage. No item gives Ward this milestone. |
| Sustain | Mana regen amp, spell lifesteal, lifesteal amp | Later | |
| Defense | % damage reduction | Exists | `reduce` by `Category.Kind` (Shadow Veil) or any category. |
| Defense | Status resistance | Exists | `CheckBuildup` at `ValuePriority.Multiplicative`, as the Hollowed card. `{ buildupTaken }` modifier. |
| Defense | Thorns | **New now** | `Derived.thorns` (percent). When a melee basic attack damages the wearer, the attacker takes that share of the damage taken as physical damage with `DamageFlags.Reflected`. Reflected hits never reflect. |
| Defense | Flat damage block, slow resistance, debuff duration on the wearer, perfect dodge | Later | Block chance stays on the Vanguard weapon only. |
| Control | Buildup dealt, status duration dealt | Exists, extend | `CheckBuildup` and `CheckStatusDuration`. `{ buildupDealt }` and `{ statusTime }` modifiers. |
| Utility | Move speed, loot gain | Later | |

The 6 new hidden stats: lifesteal, cooldown reduction, mana cost reduction, crit damage, health regen amp (with the new tier-1 stat health regen), thorns. Each is one number on `Derived`, written with the existing `{ stat, add }` modifier, so the 6 need no new `Modifier` member.

### Item abilities: actives

An active is instant with a cooldown. No mana, no windup, no cast. Built as potions are drunk today (`drinkFromBelt` in `src/sim/ai/think.ts`): checked every think, even mid-swing or mid-cast.

**Player trigger (maintainer: toggle only).** No merc casts by hand: the player sets a mode per spell (`SkillMode`: Auto, Elites, Off). An active gets the same toggle in the merc panel, beside the spells, with its cooldown shown. Default Auto. No fire button.

**AI rule.** An active fires when all hold:

1. The merc is alive, on the party side, not the bearer, and not `disabled` (the potion check).
2. Its mode is not Off, and its cooldown is 0.
3. Its rule holds:

| Rule | Holds when | Used by |
|---|---|---|
| Allies hurt | 2 or more allies within the radius are below 60% health, or 1 is below 35%. | Toll |
| Foes near | 3 or more aware foes are within the radius of the wearer, or 1 elite or boss is. | Stand Fast |
| Target pack | The wearer's target is within 6 tiles and is an elite or boss, or has 2 or more other foes within the radius of it. | Snare |

4. In Elites mode, an aware elite or boss is within 8 tiles of the wearer.

At most one active fires per merc per think. Cooldowns tick in `Sim.tick` like spell cooldowns and reset when spell cooldowns do.

**Passives** need no toggle. Their chance rolls use the sim's seeded stream, so a replay matches.

**Auras.** Allies within the radius, the wearer included, hold the aura's modifiers. Rechecked every 0.5 s. The same aura counts once per ally (maintainer); different auras add.

**Code it needs** (node item-abilities):

| Piece | Where |
|---|---|
| `ItemAbility` union, `AbilityRule`, `ProcTrigger` types | `src/sim/item.ts` |
| `unit.itemCooldowns: Map<string, number>`, ticked in `Sim.tick`, for actives and ICDs | `src/sim/unit.ts`, `src/sim/sim.ts` |
| `useItemAbilities(unit)`, called beside `drinkFromBelt`, and the 3 rule checks | new `src/sim/ai/item-abilities.ts`, `src/sim/ai/think.ts` |
| Proc runner: listens on the trigger's event, rolls the chance, keeps the ICD, one listener per ability name per merc | new `src/sim/item-procs.ts` |
| Mode per active in `Toggles.skills`, keyed by ability id | `src/sim/ai/orders.ts` (no change in shape) |
| Event `UnitItemAbility` for the log and effects | `src/sim/events/skills.ts` |
| Aura sync every 0.5 s through a short status per aura | new `src/sim/auras.ts` |
| Status `hexed` | `src/sim/statuses.ts` |
| Toggle row and cooldown in the merc panel | `src/ui/merc-panel.tsx` |

### Stacking

How two sources of the same stat combine, on one merc or across allies. Items, cards, auras and upgrades follow the same rule. Two copies of one item on a merc give both copies' stats and hidden stats by this table; the ability counts once.

| Stat | Rule | DotA 2 rule it follows |
|---|---|---|
| Base stats (STR, AGI, VIT, INT, DEX, WIL) | Additive | Attributes add. |
| Attack, magic attack | Additive | Bonus damage adds. |
| Attack speed | Additive, cap +100% | Attack speed adds, capped. |
| Max health, max mana | Additive | Health and mana bonuses add. |
| Health regen, mana regen | Additive | Flat regen adds. |
| Health regen amp | Additive | HP regen amplification adds. |
| Armor | Additive | Armor adds. |
| Resistance | Additive points; the damage curve (`hardDefense`) gives diminishing returns | Magic resistance multiplies; the curve gives the same falling return. |
| Accuracy | Additive | A rating against evasion (`80 + accuracy - evasion`), so points add. |
| Evasion | Additive points | Here evasion is a rating, not a dodge chance. DotA's multiplicative evasion applies to dodge chances (perfect dodge, Later). See Q3. |
| Crit chance | Independent rolls: each source rolls apart, chance 1 - (1 - a)(1 - b) | Crit sources roll independently. |
| Crit damage | Highest only | The highest crit multiplier applies. |
| Lifesteal | Additive | Lifesteal adds. |
| Cooldown reduction | Multiplicative: 1 - (1 - a)(1 - b), cap 40% | Cooldown reduction multiplies. |
| Mana cost reduction | Multiplicative: 1 - (1 - a)(1 - b), cap 50% | Mana cost reduction multiplies. |
| Spell amp (magical damage) | Additive within `Category.Kind`; categories multiply | Spell amplification adds. |
| Other damage amps (race, element, range, rank) | Additive within a category; categories multiply | rAthena cardfix, already in `damage.ts`. |
| Heals cast, heals received | Additive each; the two multiply | Heal amplification adds. |
| Thorns | Additive | Damage return adds. |
| Status buildup dealt | Additive | |
| Status buildup taken | Multiplicative (factors multiply) | Status resistance multiplies. |
| Status duration dealt | Additive seconds | |
| Damage reduction (`reduce`) | Additive within a category; categories multiply | Damage reduction from different sources multiplies. |
| Block | Highest only (one source: the Vanguard weapon) | Damage block: highest only. |
| Spell ranks | Additive, up to `MAX_RANK` | |
| Defense element | Highest level | |
| Auras | Same aura once per ally; different auras add | Same aura does not stack. |
| Named passives (Bash, Cleave, Arc...) | Once per merc per name; different names roll independently | Bash and Cleave are unique per name. |
| Actives | Same name shares one cooldown per merc | Same-name actives share a cooldown. |

### Prices

| What | Gold |
|---|---|
| Component | 100 |
| Pair | 300 (2 components + 100 fee) |
| Finished item | 600 (1 pair + 1 component + 200 fee) |
| Weapon tier 2 | 200 |
| Weapon tier 3 | 400 more (600 over tier 1) |

- **Sell-back:** 50% of the item's full price. An item sold in the same Guild House visit it was bought or built in returns 100%. Cards in a sold item are lost. Weapon tiers are not sold.
- **Start kit:** each merc starts with its tier-1 weapon and 4 empty slots.
- **Start gold:** `START_GOLD`, set by measurement in recipes-shop. See [Gauging start gold](#gauging-start-gold).

### Gold per visit

From today's economy (`rollGold` in `src/gen/loot.ts`: 4 to 12 times the purse level; `spoilsOf` and `layChest` in `src/game/game/rewards.ts`). Phase 3 drops no gold and no items.

| Shop visit | Party gold to spend | Per merc (party of 4) | Source |
|---|---|---|---|
| Before phase 1 | `START_GOLD` (S) | S / 4 | Gauged. |
| Before phase 2 | about 1,000 new | about 250 | run-sim-3 measured about 1,185 at phase 1's end with S = 180. |
| Before phase 3 | about 2,300 new | about 575 | Estimate: phase 2 earns about 2,250, plus about 530 for 2 Gold rewards, less potions. |
| After phase 3 | none | none | Phase 3 area rewards offer Cards or Lives only. |

The run spends about S + 3,300 for 4 mercs, about 825 + S/4 a merc. With S = 400 that is about 925 a merc: one finished item (600), weapon tier 2 (200) and one spare component. One merc in four can take weapon tier 3 in place of the finished item. Slots rarely bind: a merc fills 2 or 3 of its 4. Prices sit on one scale: if recipes-shop measures more or less gold, scale every price and fee by the same factor.

### Worked example: one Cleric, two builds

S = 400 for the example only, so the Cleric's share is 100, 250 and 575. Unspent gold carries over.

**Support Cleric** (Heal lines, Chain Mend, Triage):

| Visit | Gold | Buys | Slots after (of 4) | Weapon |
|---|---|---|---|---|
| Before phase 1 | 100 | Mending Moss (100) | Mending Moss | Tier 1 |
| Before phase 2 | 250 | Sage's Pearl (100), Chapel Bell fee (100) | Chapel Bell (+2 health/s, +0.4 mana/s, heals cast +10%). 50 left | Tier 1 |
| Before phase 3 | 575 + 50 | Mending Moss (100), Hymnal fee (200); weapon tier 2 (200); Bloodstone (100) | Hymnal (+4 health/s, +0.4 mana/s, heals cast +25%); Bloodstone. 25 left | Tier 2 |

**Offensive Cleric** (Smite lines, Wrath, Hallowed Field):

| Visit | Gold | Buys | Slots after (of 4) | Weapon |
|---|---|---|---|---|
| Before phase 1 | 100 | Ink Stone (100) | Ink Stone | Tier 1 |
| Before phase 2 | 250 | Sage's Pearl (100), Scholar's Locket fee (100) | Scholar's Locket (+10 matk, +0.4 mana/s, magical damage +5%). 50 left | Tier 1 |
| Before phase 3 | 575 + 50 | Ink Stone (100), Sorcerer's Crown fee (200); weapon tier 2 (200); Ink Stone (100) | Sorcerer's Crown (+20 matk, +0.4 mana/s, magical damage +15%); Ink Stone. 25 left | Tier 2 |

Same job, same weapon. Each path keeps its parts worn in a slot while saving, so no gold sits idle.

### Existing items and old saves

| Old thing | Fate |
|---|---|
| `src/content/uniques.ts` (8 Uniques) | Removed. |
| `src/content/sets.ts` | Removed. |
| `BASES` gear in `src/content/items.ts` | Removed. Weapon bases fold into the job weapon tiers; potions, cards and gems stay. |
| Old gear in a save (worn or in the pack or vault) | Becomes 50 gold per item. Cards set in it go to the pack as loose cards. |
| Old weapon in a save | Dropped; the merc has its tier-1 weapon. |

Why gold and not the nearest new item (Q1): old items have rolled stats, slot kinds and job limits that no new item matches one to one. A nearest-item table (about 40 rows) would hand out pairs and finished items for free and be tested for one release only. Gold is one rule, and 50 gold (half a component) keeps old saves from gaining an edge.

### Cards

Card fits go. **Every card fits any item**, since no item has a slot kind. Today's Weapon, Shield, Head, Body and Accessory cards all fit any tier-1, tier-2 or tier-3 item with a free socket. The job weapon has no sockets. On-hit cards (Crawler, Hollowed Saint) read the basic attack, so they work from any item.

Prior art:

- **Ragnarok Online.** Damage cards are a percent of damage, keyed by race, size, element or boss: Hydra +20% vs Demi-Human, Abysmal Knight +25% vs Boss, Raydric 20% less Neutral damage. Same category adds, different categories multiply (rAthena cardfix, already in `Category`). Base stat cards are flat (Apocalipse VIT +2). Max HP is flat on some cards (Pupa +700) and percent on others (Alchemist set +7% Max HP). Status cards are a flat chance (Savage Babe 5% Stun).
- **Diablo 2.** Runes and charms give attributes, attack rating and min/max damage flat (El +50 attack rating, Sol +9 minimum damage), resistances as flat points (Um +15 all resistances), speeds and chances as percents (Shael +20% attack speed, Ber 20% crushing blow), and damage reduction both ways (Sol 7 flat, Ber 8%). Off-weapon enhanced damage is summed from all sources and applied to the total. Deadly strike and critical strike combine as independent chances.
- Sources: [iRO Card Reference](https://irowiki.org/wiki/Card_Reference), [kRO renewal card guide](https://renewal.playragnarok.com/gameguide/Cards.aspx?c=armor), [StrategyWiki RO cards](https://strategywiki.org/wiki/Ragnarok_Online/Cards), [Maxroll D2 runes](https://maxroll.gg/d2/items/runes), [Maxroll D2 damage calculation](https://maxroll.gg/d2/resources/damage-calculation).

| Bonus kind | Rule | Stacking | Why |
|---|---|---|---|
| Base stats (STR, AGI, VIT, INT, DEX, WIL) | Flat points | Add | Base stats already feed percent formulas, so a flat point keeps its share all run. |
| Max health, max mana | Percent of the wearer's total | Add, then applied once | Totals grow with level; a flat number fades. |
| Attack, magic attack | Percent of the wearer's total | Add | D2's off-weapon enhanced damage. A carded item can no longer be built, so a percent of its own stat would freeze at its tier. |
| Armor | Percent of the wearer's total | Add | Armor rises over the run with items. |
| Resistance | Flat points | Add | Most wearers have little; a percent of it is worth nothing. |
| Accuracy, evasion | Percent of the wearer's total | Add | Both grow every level. |
| Chances (crit, Riposte) | Points | Each source rolls apart: 1 - (1 - a)(1 - b), as [Stacking](#stacking). | Already a percent of an outcome. DotA 2 crit, D2 chance stacking. |
| Damage vs race, element or rank | Percent of the hit's damage | Same category adds, different categories multiply | RO cardfix, as `amplify` and `reduce` work today. |
| Speeds (mana and health regeneration, attack speed, cooldowns, move speed) | Percent of the wearer's value | Add | D2's speed bonuses are percents. |
| Spell ranks | Flat ranks | Add, up to `MAX_RANK` | D2's +skills are flat. |
| Defense element | Level | Highest wins, as today | Unchanged. |

Item stats (tier 1 to 3) are flat, as in DotA 2; the table above is for cards only. Once on the merc, a card's bonus combines with every other source by [Stacking](#stacking); the two tables agree.

Buildup and status cards, per value:

| Value | Rule | Stacking |
|---|---|---|
| Buildup a hit adds (Crawler) | Percent of the target's threshold for that status | Add: all sources fill the same bar. |
| Rate the wearer's attacks build up | Percent of each hit's buildup | Add with the wearer's other bonuses to that status, then multiply with the target's taken rate. |
| Rate the wearer takes buildup (Hollowed: Dread at half) | A factor on incoming buildup | Multiply. Only an immunity reaches 0. As `ValuePriority.Multiplicative` on `CheckBuildup` today. |
| The wearer's own threshold | Percent of the threshold | Add |
| Status duration | Flat seconds | Add |
| Damage over time of a status | Percent of that status's damage | Add with other bonuses to the same status, multiply with `amplify` categories. |
| Immunity | Absolute | Wins over every factor. |

| Card | Today | Reworked |
|---|---|---|
| Mite | +3 AGI | unchanged: flat base stat |
| Revenant Knight | +8 armor | +10% armor |
| Hollow Archer | +10 accuracy | +10% accuracy |
| Tithe-Taker, Skulker, Horn-Bearer | +10, +8, +15 evasion | +10%, +8%, +15% evasion |
| Gatekeeper | +40% armor, -15 evasion | +40% armor, -15% evasion |
| Horn Post, Confessor, Drowned Bell | +10 resistance | unchanged: flat resistance |
| Crawler | Attacks add 15 Poison buildup | Attacks add 15% of the target's Poison threshold |
| Hollowed Saint | Attacks add 25 Dread buildup | Attacks add 25% of the target's Dread threshold |
| Hollowed | Dread builds up at half the rate | unchanged: a factor |
| Penitent Slinger | +3% crit | unchanged: a chance |
| Gems | +2 STR, DEX, VIT or INT | unchanged: flat base stat |

### Gauging start gold

`START_GOLD` is not picked by feel. recipes-shop sets it with the run sim, after its buy rule lands.

| Step | Value |
|---|---|
| Tool | `simulateRun` in `test/support/run-sim.ts`, with recipes-shop's buy rule: each merc aims at one finished item by its job (Vanguard and Warden: Briar Plate; Sellsword: Reaver's Fang; Ranger and Duelist: Executioner's Edge; Arcanist: Sorcerer's Crown; Cleric: Hymnal), then weapon tier 2. Buy the cheapest missing part toward the aim, merc by merc. Parts go into free slots. |
| Seeds | 48, first try only (`replay: false`), rating 1, the parties `run-sim.test.ts` uses. |
| Candidates | 100, 200, 300, 400, 500, 600. |
| Baseline | v1's start: weapon, body and head free, `START_GOLD` 180. |
| Measure | Per candidate: phase 1 boss beaten on the first try (share of seeds), mean mercs lost in phase 1, and the share of seeds whose gold at visit 2 (`goldIn`) is 400 or more after visit 1's buys (a pair plus its finished fee). |
| Target | The smallest candidate where the phase 1 beat share is within 5 points of the baseline and at least 75% of seeds have 400 at visit 2. |
| If none passes | Add 800 and 1,000. If still none, report to the orchestrator. |

### Left out

- Per-copy rolls, quality, affixes, refine, item level and weight (strip-item-rolls).
- Slot kinds, armor bases, weight classes, STR and DEX requirements, job limits on items.
- Weapon parts, weapon recipes, weapon sockets, weapon effects.
- Named Uniques and sets.
- The v3 hidden stats `wardGiven`, `overhealWard`, `vsStatus`, `pierce`, `statusDamage`: no item uses them now.
- Other DotA 2 named passives (Spell Shield, Mana Break, evasion procs): later items.
- Hidden stats marked Later in the survey.
- Taking a card out, the Card collector, card fusion, the Smith and durability.
- Gold and items in phase 3.

### Decisions

Maintainer, 2026-12-13, four rounds. This list replaces the earlier rounds where they disagree.

| # | Decision | Where |
|---|---|---|
| D1 | Items are built as in DotA 2, simplified, in 3 tiers. | Item tiers and recipes |
| D2 | Tier 1: one component per stat aspect, no duplicates. 12: attack, attack speed, magic attack, max health, health regeneration (new stat), max mana, mana regeneration, armor, resistance, accuracy, evasion, crit. Block stays on the Vanguard weapon. | Tier 1 |
| D3 | Tier 2: two components, both aspects, plus one light hidden stat. Each role has 2-3 pairs; about 12-16 items, not all pairs. | Tier 2 (13) |
| D4 | Tier 3: finished items with one effect: a strong hidden stat, an aura, or an item ability with a cooldown. | Tier 3 (15) |
| D5 | Item abilities: a new mechanic, with a player trigger and a simple AI rule. | Item abilities |
| D6 | Hidden stats: use what exists (amplify, reduce, `HealPriority.Amplify`, Ward, buildup and duration). Add about 6 now: lifesteal, cooldown reduction, mana cost reduction, crit damage, health regen and its amp, thorns. The rest goes under Later. | Hidden stats |
| D7 | No slot kinds. 4 generic item slots per merc. Any item goes anywhere. Components and pairs are worn while saving. Body, Head, Trinket kinds, armor bases and weight classes go. | Slots |
| D8 | The job weapon is not an item and takes no slot. Part of the merc (its one signature shape and basic attack). Upgraded at the Guild House for gold only, 3 tiers, no role effect, no parts. | Job weapons |
| D9 | Exact parts as DotA 2: one recipe of exact listed items plus a fee. | Item tiers and recipes |
| D10 | Old Uniques and sets removed. Old saves load old items as gold or the nearest new item. | Existing items: gold, 50 an item |
| D11 | Sell-back 50%, 100% in the visit of purchase. | Prices |
| D12 | Base stat cards flat; card and buildup rules of v2/v3 kept. Cards fit any item. | Cards |
| D13 | Sockets by tier, fewer at higher tiers. A socketed item cannot go into a recipe. | Tiers: 3, 2, 1 |
| D14 | Start kit: the job weapon only. | Prices |
| D15 | `START_GOLD` gauged by the run sim, with the gauging plan. | Gauging start gold |
| D16 | Phase 3 drops no gold and no items. Phase 3 area rewards offer Cards or Lives only. | Gold per visit |
| D17 | Lean counts: each role has at least 3 finished choices. | Tier 3 counts |
| D18 | Every finished item has an ability, as DotA 2: an active, a passive proc or trigger with its own rules (chance, cooldown or ICD, condition), or an aura. Hidden stats may stay as numbers beside it. | Tier 3, Abilities |
| D19 | Actives: toggle only (Auto, Elites, Off) and the AI rule; no fire button. | Item abilities: actives |
| D20 | The same aura counts once per ally. | Item abilities: actives |
| D21 | Duplicates stack by the stat: additive, multiplicative, independent, highest only or unique, as DotA 2. | Stacking |
| D22 | Health regen base 0 for every unit; only items and auras give it. | Tier 1 |
| D23 | Phase 3 area rewards offer Cards or Lives only. | Gold per visit |

Derived by items-design from the decisions: every finished item costs 600 and every pair 300; a finished item's hidden stat replaces its pair's light one; the 6 new hidden stats are `Derived` numbers, not new `Modifier` members. Two choices wait for the maintainer: Q1 and Q2.

### Open questions

1. **Old gear in a save.** (a) 50 gold an item; cards set in it go to the pack. (b) The nearest new item by stat (a table of about 40 rows). (c) 100 gold an item. Recommended: (a). Old items have rolled stats, slot kinds and job limits that no new item matches; (b) hands out pairs and finished items for free and is tested for one release; (c) pays an old save a component per item.
2. **Sellsword weapon.** (a) Two-handed greatsword, no buckler, about 25% more damage. (b) Keep the sword and buckler with block. Recommended: (a). One signature shape (the sword longer than the figure), and no Sellsword spell reads block.
3. **Evasion stacking.** (a) Additive points: evasion is a rating against accuracy (`80 + accuracy - evasion`), so points already fall in value against high accuracy. (b) Multiplicative, as DotA 2 evasion. Recommended: (a). (b) needs evasion turned into a dodge chance first, which is the Later "perfect dodge" stat.

## Interface

```ts
// src/sim/item.ts

/** The tier an item sits on. Lower tiers have more sockets. */
export const enum ItemTier {
  Component = 1,
  Pair = 2,
  Finished = 3,
}

/** Item slots per merc. All alike: any item goes in any slot. */
export const ITEM_SLOTS = 4;

/** The kinds of item. Weapon, Shield, Head, Body, Cloak, Boots and Accessory go. */
export const enum ItemType {
  // Components, pairs and finished items
  Gear = 0,
  Gold = 1,
  Potion = 2,
  Card = 3,
}

/** A role an item serves. For the shop's grouping only. */
export type ItemRole = 'tank' | 'support' | 'damage' | 'caster' | 'control';

/** Status ids that count as control for items. */
export const CONTROL_STATUSES: readonly string[]; // stun, rooted, freeze, chill, petrify, blind, slowed

/** A recipe: exact part ids and the fee. Nothing stands in for a part. */
export interface Recipe {
  parts: readonly string[];
  fee: number;
}

/** When the AI fires an active. */
export type AbilityRule = 'alliesHurt' | 'foesNear' | 'targetPack';

/** What sets off a passive proc or trigger. */
export type ProcTrigger =
  | 'attackHit' // the wearer's basic attack deals damage
  | 'attacked' // a basic attack deals damage to the wearer
  | 'spellHit' // the wearer's spell deals damage
  | 'healCast' // the wearer's heal lands
  | 'lowHealth' // the wearer's health falls below `below`
  | 'windup' // the wearer starts a spell's windup
  | 'controlApplied'; // a control status from the wearer starts on a foe

/** The one named ability of a tier-3 item. Counts once per merc per `id`. */
export type ItemAbility =
  // Instant, cooldown only, fired by the AI rule under the player's mode
  | {
      kind: 'active';
      id: string;
      name: string;
      describe: string;
      cooldown: number; // seconds; same id shares one cooldown per merc
      radius: number; // tiles, read by the rule and the effect
      rule: AbilityRule;
      use: (unit: Unit, sim: Sim) => void;
    }
  // A proc or trigger with its own rules
  | {
      kind: 'passive';
      id: string;
      name: string;
      describe: string;
      trigger: ProcTrigger;
      chance: number; // 0 to 1; 1 is always
      cooldown: number; // internal cooldown in seconds; 0 for none
      melee?: boolean; // attackHit only: melee basic attacks only (Cleave)
      below?: number; // lowHealth only: share of max health
      fire: (unit: Unit, event: SimEvent, sim: Sim) => void;
    }
  // Modifiers held by allies within `radius` tiles, the wearer included; data only
  | {
      kind: 'aura';
      id: string;
      name: string;
      describe: string;
      radius: number;
      modifiers: readonly Modifier[];
    };

/** One item as the shop sells it. Every copy is the same. */
export interface ItemDef {
  id: string;
  name: string;
  type: ItemType;
  tier: ItemTier;
  // SOCKETS[tier]
  sockets: number;
  // Tier 1 only. Higher tiers: see priceOf.
  price?: number;
  // Tier 2 and 3
  recipe?: Recipe;
  // Tier 2 and 3: the roles it serves
  roles?: readonly ItemRole[];
  // Stats and the hidden stat (tier 2 light, tier 3 strong)
  modifiers: readonly Modifier[];
  // Tier 3 only, required there
  ability?: ItemAbility;
}

export const SOCKETS: Record<ItemTier, number> = { 1: 3, 2: 2, 3: 1 };
/** Share of the full price an item sells for, after the visit it was bought in. */
export const SELL_SHARE = 0.5;
/** Gold at the run's start. Set by the run-sim measurement in recipes-shop. */
export const START_GOLD: number;
/** Gold an old-save gear item turns into on load. */
export const OLD_ITEM_GOLD = 50;

/** One copy in the pack or a slot. */
export interface Item {
  uid: number;
  def: ItemDef;
  // Card and gem ids, in socket order. Never removed.
  cards: string[];
  // The Guild House visit it was bought or built in, for the full refund
  visit: number;
  // Gold and stacked potions
  quantity: number;
}

/** The full price: plain price, or parts plus fee, all the way down. */
export function priceOf(def: ItemDef): number;
/** Every item whose recipe lists this one. Derived, not written. */
export function buildsInto(def: ItemDef): readonly ItemDef[];
/** Gold still owed to build `target`: the fee plus the full price of each part not held. */
export function costToBuild(target: ItemDef, held: readonly Item[]): number;
/** Whether an item can go into a recipe: false once it holds a card. */
export function canBuildFrom(item: Item): boolean;
/** Whether a card has a free socket in the item. Every card fits every item. */
export function canSocket(card: Item, into: Item): boolean;
```

```ts
// src/sim/weapon.ts (new)

/** One weapon tier of a job. Not an item. */
export interface WeaponTier {
  name: string;
  damage: { min: number; max: number };
  matk: number;
  armor?: number;
  block?: { chance: number; amount: number };
  hands: 1 | 2;
  // Gold to reach this tier from the one below; 0 for tier 1
  cost: number;
}

/** A job's weapon line: its shape and 3 tiers. Lives in the job's module. */
export interface JobWeapon {
  shape: string;
  tiers: readonly [WeaponTier, WeaponTier, WeaponTier];
}

export type WeaponLevel = 1 | 2 | 3;
export function weaponOf(job: string, level: WeaponLevel): WeaponTier;
/** Gold for the next tier, or null at tier 3. */
export function nextWeaponCost(job: string, level: WeaponLevel): number | null;
```

Saves: `MercSave.weapon: WeaponLevel` (default 1) and `MercSave.items: (ItemSave | null)[]` of length 4 replace `equipment`. The loader turns old gear into `OLD_ITEM_GOLD` each and moves its cards to the pack. One `SAVE_VERSION` bump, by item-slots.

`Derived` gains (all base 0, not floored by `deriveStats`, raised by `{ stat, add }`):

```ts
export interface Derived {
  // ...existing fields
  attackSpeed: number; // percent; swing interval / (1 + attackSpeed / 100), cap 100
  hpRegen: number; // health per second
  hpRegenAmp: number; // percent on hpRegen
  lifesteal: number; // percent of basic attack damage dealt, healed
  critDamage: number; // percent added to CRITICAL_MULTIPLIER
  cooldownCut: number; // percent, cap 40
  manaCostCut: number; // percent, cap 50
  thorns: number; // percent of melee basic attack damage taken, dealt back
}
```

`Modifier` keeps its 6 members and gains 5. The 6 new hidden stats need none of them.

```ts
export type Modifier =
  | { base: BaseStat; add: number }
  | { stat: DerivedStat; add?: number; percent?: number }
  // Category.Kind is now allowed for amplify too (Sorcerer's Crown)
  | { amplify: Category; key: number; percent: number }
  | { reduce: Category; key: number; percent: number }
  | { defense: Element; level: number }
  | { spell: string; rank: number }
  // Heals the wearer casts ('dealt') or receives ('taken') are `percent` larger, at HealPriority.Amplify
  | { heal: 'dealt' | 'taken'; percent: number }
  // Cards: each basic attack hit adds `share` × the target's threshold of this status (Crawler: 0.15)
  | { buildupOnHit: string; share: number }
  // The wearer's buildup of these statuses is `percent` higher; sources add
  | { buildupDealt: readonly string[]; percent: number }
  // Incoming buildup of these statuses is multiplied by `factor`; sources multiply
  | { buildupTaken: readonly string[]; factor: number }
  // These statuses, when the wearer applies them, last `add` seconds longer
  | { statusTime: readonly string[]; add: number };
```

- Status keys are `StatusDef` ids; items pass `CONTROL_STATUSES`.
- `amplify` with `Category.Kind` needs one row in the amplify step of `src/sim/mechanics/damage.ts`.
- Tests: every recipe's parts exist; tier-2 stats equal the sum of their parts plus one hidden modifier; tier-3 stats equal the sum of their parts' stats; every tier-2 and tier-3 item has `roles`; every tier-3 item has exactly one ability; each role has at least 3 tier-3 items; every card fits any item; an old save's gear loads as gold.

## Changes

- v1: initial.
- v2: maintainer answers of 2026-12-13. Recipe graph with shared intermediates and a composition rule replaces fixed lines; start kit is the weapon base only; phase 3 drops no gold; per-kind card and buildup rules; start gold gauged by the run sim.
- v3: shared role-grouped item pool, job weapons grow in tier, exact parts (2026-12-13)
- v4: one component per stat, tier-2 pairs with a light hidden stat, tier-3 effects, 4 generic slots, job weapon outside slots (2026-12-13)
- v5: every finished item has an active or passive ability; stacking rules per stat (2026-12-13)
