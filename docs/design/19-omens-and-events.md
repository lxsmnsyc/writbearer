# Omens and Events

Draft. Not settled. Drafted with the maintainer on 2026-12-11 and written down on 2026-12-12. It covers two systems: the Major Arcana, drawn as phase omens, and a redesign of the Events. `docs/roadmaps/writbearer/GOAL.md` (sixth round) lists both as open. Nothing here is built, and no roadmap node builds it until the maintainer settles it.

The two systems split the work:

| System | Who it affects | Lasts |
|---|---|---|
| Major Arcana | The whole party | One phase |
| Event | One merc the player picks, for most choices | The rest of the run |

## Major Arcana: phase omens

### The draw

- **When:** once at the start of each phase, at the Guild House, before the party takes the phase's road. That makes 3 draws a run. The first draft drew at the Guild House and at each Waystation; the seventh round removed the Waystations, and every phase now starts at the Guild House. See [the Guild House](17-phases.md#the-guild-house).
- **The deal:** 3 cards are dealt and the player keeps 1.
- **Which way up:** the player chooses.
  - **Upright:** the base effect.
  - **Reversed:** the base effect plus the extra in the last column, and the Creditor gains 1 soul. The Devil gives 2.
- **How long:** a kept card's effect lasts for the whole phase.
- **Lore:** the Guild's reader deals the cards. The reversed ones serve the Creditor, one more clue to the twist. See [lore](10-lore.md#the-creditors-strength).
- **Replaces shrines:** a reversed Arcana does what a shrine did: a stronger boon, a soul fed, chosen by the player. Shrines leave the design. The Creditor's altar Event (below) keeps a shrine-like choice on one merc.

Numbers are first guesses for the run sim to tune.

### The cards

| # | Arcana | Theme | Upright | Reversed adds |
|---|---|---|---|---|
| 0 | The Fool | The bearer | The bearer moves 20% faster. | Monsters ignore the bearer for the first 10 s of each fight. |
| I | The Magician | Mana | Mercs regain mana 25% faster. | Spell cooldowns are 20% shorter. |
| II | The High Priestess | Knowledge | Before the player chooses at an Event, it shows what each option gives, hidden odds and costs included. | Every Event offers one extra choice. |
| III | The Empress | Plenty | Every chest holds 1 extra potion. | Every chest holds 1 extra item. *Stale: see below.* |
| IV | The Emperor | Order | Every merc gets +10 Discipline. | Morale cannot drop below Normal. |
| V | The Hierophant | The Church | Radiant damage is 20% stronger. | Penitents do not attack the bearer. |
| VI | The Lovers | Bonds | Mercs within 3 tiles of another merc deal 10% more damage. | Damage a merc takes is shared with the nearest merc within 3 tiles. |
| VII | The Chariot | Speed | The party moves 15% faster. | A merc's first attack after moving 3 or more tiles deals 50% more damage. |
| VIII | Strength | Courage | Dread cannot take hold of a merc. | Mercs deal 20% more damage to large monsters. |
| IX | The Hermit | Solitude | Monsters wake from 30% shorter range. | Mercs deal 50% more damage to monsters that have not woken. |
| X | Wheel of Fortune | Luck | Chests roll one reward step better. | Upgrade offers show 4 cards instead of 3. *Check: see below.* |
| XI | Justice | The ledger | Cards drop twice as often. | Elites and bosses always drop their card. |
| XII | The Hanged Man | Sacrifice | When a merc falls, the others are healed by 30%. | When a merc falls, the others also deal 20% more damage for the rest of the fight. |
| XIII | Death | Endings | Slain monsters leave no corpses, so the restless dead cannot rise. | Elites under 15% health die to the next hit. |
| XIV | Temperance | Restraint | Potions heal 30% more. | Belts refill when an area is cleared. *Check: see below.* |
| XV | The Devil | Greed | Gold drops are 30% larger. | Every merc deals 25% more damage. Feeds 2 souls. |
| XVI | The Tower | Ruin | Traps hurt monsters too. | Every boss and elite loses 15% of its health when the fight opens. |
| XVII | The Star | Hope | Every merc gains 1 life when the phase begins. | 1 more life, 2 in total. |
| XVIII | The Moon | Fear | Monsters lose the bearer when it is more than 8 tiles away. | More than 5 tiles. |
| XIX | The Sun | Light | Occult damage taken is 20% lower. | The party regains health quickly outside fights. |
| XX | Judgement | Rising | A merc that spends a life stands up after 5 s instead of 10. | It deals 30% more damage for 10 s after standing up. |
| XXI | The World | Completion | Every merc gets 1 extra shard at the end of the phase. | Every merc gets 1 extra upgrade offer at the phase's next clear, of the kind that clear gives. |

### Changes during the draft

- **The High Priestess:** first drafted to show the map's encounters and effects. The roads already show those, so she moved to Events, where choices are hidden.
- **The Star:** first mixed the Camp heal with lives. Now lives only.
- **Judgement:** revival already heals fully, and since `af9ef2f` it refills mana too, as in Aghanim's Labyrinth. The card is about how fast a merc comes back.
- **The Hermit:** its reversed extra was a sure Camp, which does nothing in phase 3.
- **The Moon:** first drafted on Dread buildup from mercs' attacks, which mercs cannot apply.
- **The Lovers, the Empress, the Chariot:** reversed extras that overlapped the Hanged Man, Temperance and the Tower were replaced.

### Cards that later decisions made stale

These were drafted before the item rework and the eighth round. Each needs a fix before the Arcana settle.

- **The Empress, reversed:** "1 extra item" in every chest. Gear no longer drops and the Items chest is now Cards (06, item rework). A replacement could be 1 extra card, but that overlaps Justice.
- **Wheel of Fortune, reversed:** "4 cards instead of 3". With 8 rarities (16, rarity tiers) a rarity shift may fit better than a fourth card. Both work; pick one.
- **Temperance, reversed:** "belts refill". The belt is not named in the item rework's slots; check it survives.
- **The World, reversed:** says "upgrade offer of the kind that clear gives", so it stays inside the 3 Covenants a run. Keep that wording when rarities land.
- **No Arcana gives a Covenant.** The cap stays 3 a run: the run's start and the bosses of phases 1 and 2.

## Events: redesign

### Rules

- **No monsters.** Nothing at an Event fights. The old ambush outcomes are gone.
- **Where:** an Event stands in a fork room. See [where an Event stands](17-phases.md#where-an-event-stands).
- **Lore:** phase 1 is outside the seal, where living people can still be met. Phases 2 and 3 are inside, where only Penitents, the Guild, the Stranger and the dead remain. Phases 1 and 2 are now contracts to regions (17, seventh round); check each Event's phases against the regions once they exist.
- **One merc:** a choice marked *(pick a merc)* opens a merc picker. That merc carries the result for the rest of the run.
- **Rewards** use only systems that survive the item rework: gold, cards, potions, lives, upgrade offers, Discipline and morale.
- **Souls:** a choice that feeds the Creditor says so on its button.
- **Covenants:** no Event gives one.

### The Events

| Event | Phases | Scene | Choices |
|---|---|---|---|
| Another bearer | 1 to 3 | A dead bearer still holding the same Writ. | **Search the body:** an item from its escort's gear. *Stale.* **Bury it** *(pick a merc)*: that merc gains 1 life, since "someone will do the same for them." **Read its Writ:** lore, the same words in the same hand. |
| The Creditor's altar | 1 to 3 | A Church altar with the eye scraped off and a Guild seal pressed into the wax. Replaces shrines. | *(pick a merc)* **Take its gift:** a free upgrade offer. **Take all of it:** a free upgrade offer shifted up one rarity, but the merc carries a curse (−10% max health) and the Creditor gains 1 soul. **Leave it.** |
| The last Penitent | 1 | A Penitent dying near the rim. Away from the seal, his centuries are catching up with him. | **Give him a Healing Draught** *(pick a merc)*: he blesses that merc, whose attacks deal Radiant damage for the run. **Hear his confession:** lore, "it is not a letter." **Leave him.** |
| The Stranger | Once a run, any phase | The figure who appears in every run warns the bearer not to reach the bottom. | **Ask for a reading:** draw 1 extra Arcana for this phase. **Listen:** lore. **Walk on.** |
| The deserter | 1 and 2 | A sellsword from an earlier bearer's escort, who ran before the bottom. | **Buy his kit:** an item for gold. *Stale.* **Ask what he saw:** lore, hinting that the escort fought the bearer. **Let him drill one** *(pick a merc)*: that merc gains +10 Discipline. |
| Dice by the fire | 1 and 2 | A smiling stranger with bone dice. | **Wager gold:** a 45% chance to double it. **Wager a life** *(pick a merc)*: win and the merc gains 2 lives, lose and it loses 1. **Walk on.** |
| A fallen cellar | 2 and 3 | A house collapsed into its own cellar. Something glints under the rubble. | **Dig it out** *(pick a merc)*: 2 items, but the digger enters the next area at half health. *Stale.* **Leave it.** |
| Refugees | 1 | A family from a burned village. | **Give them two Healing Draughts:** they hand over an heirloom trinket. *Stale.* **Share their fire:** they share their gold and news of the road. **Walk on.** |
| The Guild's courier | 1 and 2 | A Guild rider with supplies who asks to see the Writ. | **Buy potions** at the stall's prices. **Show him the Writ:** a card, and he checks the seal a little too carefully (a clue). **Send him off.** |
| The weapon master | 1 to 3 | An old fighter, contracted to the Guild, who teaches for gold. | *(pick a merc)* **Retrain:** that merc's shards are reset for gold (the Trainer of doc 16). **Walk on.** |

### Removed

- **The toll:** it relied on an ambush.
- **The old sergeant:** a living soldier of the Old King 300 years later breaks the lore. The deserter's drill covers what it did.
- **The Penitents' blessing:** Penitents on the road would attack the bearer. The last Penitent replaces it.
- **The Town:** removed by the item rework (17, Events).

### Stale since the item rework

Gear no longer drops, so the Events that give an item need another reward: Another bearer's search, the deserter's kit, the cellar's 2 items and the refugees' heirloom. Cards or gold fit the rework; a component from the shop's list is another option once `items-design` writes it.

## Open questions

- Settle the 22 cards, with the stale ones fixed.
- Is 10 Events the right count? Aghanim's Labyrinth has about that many event rooms, and a run meets about 3.
- Does the draw stand in the Guild House itself, or in each phase's first fork room, which gives no rewards?
- Shrines in docs 01, 07 and 10 (the Pilgrim background, souls from shrine curses) move to reversed Arcana and the altar Event once this settles. The Pilgrim would turn a card reversed without seeing its soul cost.
