# Difficulty

Draft for the maintainer's review. It designs three decisions of 2026-11-30 from `docs/roadmaps/writbearer/GOAL.md`, under "Four phases and run length". They are the monster pair of each area theme, the difficulty rating from 0 to 8, and one level per fight area. It also says what scales monsters by depth once their level no longer drives experience. four-phases and the run sim's follow-up are refined after review.

## Summary

- **Pairs:** each of the 20 area themes of [phases](17-phases.md#area-themes) fields one large monster and one small monster. Seven of the 20 large monsters are new. See [monster pairs](#monster-pairs).
- **Area effects:** 12 effects on every enemy of an area, and 4 more on its large monsters only. Ratings 2 to 8 roll 1 to 4 of them on every fight area. See [area effects](#area-effects).
- **Rating:** 0 is easy, 1 is the base game, and each step from 2 to 8 adds a change every run meets. Ratings 0 and 1 start open. Beating the Creditor at rating N opens N+1. See [the rating](#the-rating).
- **Experience:** every fight area gives each living merc exactly one level, from its kills and the rest on clearing it. A typical run enters the bosses at levels 10, 16 and 22, and the tomb at 28. See [experience per area](#experience-per-area).
- **Monster strength:** monster levels stay, but come from a fixed table by phase and column, 3 under the typical merc level. The Creditor is level 30. See [monster strength](#monster-strength).

## How the Labyrinth does it

Aghanim's Labyrinth (2021) is the model for both pairs and tiers.

- **Rooms:** most rooms field one large creep and one small creep type. The large creep is close to a mini-boss in strength. The small ones are its summons and the room's usual spawns.
- **Tiers:** Apprentice is the base. Magician gives 2 lives and 1 room effect a room. Sorcerer takes 10% of the gold and gives 2 room effects. Grand Magus gives 3, locks 3 of 6 item slots until act bosses or keys, and lets traps kill in one hit. Apex Mage gives 4, and bosses get one too.
- **Room effects:** buffs on every enemy of a room, such as +40% spell resistance, +35% damage or +40% move speed. Others add armor, or attack speed at low health. Some work only on captains or elites, often when they die.
- **Elite rooms:** a random harder copy of a challenge room, with 1 more room effect.
- **Opening tiers:** each tier opens by beating the one below.

This game keeps the pairs, the effects and the ladder. It leaves out lives, gold cuts and locked item slots: a merc's death is already permanent, and the run has no item slots to lock.

## Monster pairs

Each themed area fields one pair. The large monster stands close to a mini-boss and leads. The small monster is the swarm, the large one's summons and the area's waves. A theme's look and layout stay as doc 17 has them.

### Sizes

- **Large:** a monster's size is part of its kind. A large monster has 150% more health, 25% more attack and 10 more armor than a plain monster of its level. It is drawn 1.5 times larger. It costs 8 threat.
- **Mini-boss for scale:** a mini-boss has 250% more health, 40% more attack and 20 more armor (`src/content/minibosses.ts`). A large monster sits between a plain monster and a mini-boss.
- **Small:** a small monster keeps its stats and threat as `THREAT` in `src/gen/stage/packs.ts` has them.
- **Captain:** every large monster is its pack's captain. While it lives and is aware, it calls 2 of its theme's small monsters every 12 seconds, up to 6 alive at once. This is the existing captain rule (`appointCaptains`), made fixed for large monsters.

### Phase 1 pairs

| Theme | Large | Small | Why |
|---|---|---|---|
| Burned Village | Gibbet Keeper (new) | Husk | An executioner of the guard calls the hanged townsfolk up from the gallows. |
| Blighted Wood | Rotwood (new) | Mite | A walking dead tree drops Mites when struck. |
| Drowned Fen | Drowned Wailer (designed, not built) | Bloat | A drowned giant draws the Bloats out of the water. |
| Pilgrim Road | Cantor | Penitent | The Church's first keepers sing over their flock. |
| The Rim | Chain Warden (designed, not built) | Hollow soldier | The guard holds the edge, and the Warden hooks the bearer toward its squad. |

### Phase 2 pairs

| Theme | Large | Small | Why |
|---|---|---|---|
| Cliff Terraces | Hollow Shieldbearer | Hollow Archer | Archers shoot from behind the tower shield. |
| Chasm Bridges | Rift Vulture (designed, not built) | Crawler | Crawlers swarm the bridges while the vulture dives. |
| Siege Lines | Siege Captain (new) | Hollow soldier | The captain's banner holds the soldiers on the line. |
| Necropolis | Ossuary Priest | Husk | The priest raises the dead as Husks. |
| Blight Seam | Blight Mound (new) | Mite | A heap of Blight in the rock buds Mites. |

### Phase 3 pairs

| Theme | Large | Small | Why |
|---|---|---|---|
| Flooded Cellars | Drowned Bell | Husk | The bell rings Dread over the drowned. |
| Cloister | Flagellant | Penitent | The whipping monk leads the flock. |
| Sunken Streets | Confessor | Tithe-Taker | The Confessor chains a merc's weapon while thieves run for the pack. |
| Barracks | Hollow Halberdier (new) | Hollow soldier | The guard's drill hall, with a halberd that sweeps the front. |
| Hollowed Warrens | Whisperer | the Hollowed | The Whisperer drives the Hollowed with Dread. |

### Phase 4 pairs

| Theme | Large | Small | Why |
|---|---|---|---|
| Palace Plazas | Hollowed Noble (new) | the Hollowed | A mad courtier holds court over the Hollowed in the plazas. |
| Throne Halls | Gilded Effigy | Hollow soldier | The Old King's statues wake among his last guard. |
| Cathedral of the Seal | Censer-Bearer (new) | Penitent | The censer's smoke hides the Church's last stand. |
| Dark Gardens | Skulker | Crown-Moth (designed, not built) | The moths put out the light, and the Skulker strikes in the dark. |
| Royal Crypts | Revenant Knight | Husk | Dead captains in full plate keep the crypts' dead. |

- **Distinct large monsters:** each of the 20 large monsters leads one theme only.
- **Repeated small monsters:** a small monster may serve several themes, as the Labyrinth reuses its small creeps. Within a phase, the 5 small monsters are different, except the Hollowed in phase 4 while Crown-Moths are not built.

### New monsters

One line each. [The bestiary](13-bestiary.md#monsters-for-the-pairs) holds them with faction, element and answer.

- **Gibbet Keeper:** a hooded executioner with a great axe. Its chop lands along a 3 tile line shown first, and it calls Husks up from the gallows.
- **Rotwood:** a dead tree walking under the Blight. Roots burst along a line toward the bearer, shown first, and hold whoever they catch for 2 seconds. Mites drop from it when struck.
- **Blight Mound:** a heap of Blight grown into the rock. It does not move, spits Venom at 6 tiles, and buds a Mite every 4 seconds.
- **Siege Captain:** plants a war banner as it wakes. Soldiers within 5 tiles of the banner deal 20% more damage. The banner breaks as a horn post does.
- **Hollow Halberdier:** a tall soldier whose halberd sweeps a half circle 2.5 tiles deep, shown first, and knocks back whoever it hits.
- **Censer-Bearer:** swings a great censer. Its smoke fills 3 tiles around it and moves with it. Shots and spells from outside the smoke cannot target those inside.
- **Hollowed Noble:** a mad courtier in rotten finery. Each Hollowed that dies within 6 tiles of it gives it 10% more attack, for the rest of the area.

### Designed monsters made large

- **Drowned Wailer, Chain Warden, Rift Vulture:** doc 13 designs them. They become large monsters with the rules above.
- **Cantor, Hollow Shieldbearer, Ossuary Priest, Drowned Bell, Flagellant, Confessor, Whisperer, Gilded Effigy, Skulker, Revenant Knight:** in the game today. They become large monsters.

### Monsters left out of the pairs

- **Horn-Bearer:** stays in the Alarmed mutator, which gives every pack one, and in the Horn of the Road mini-boss.
- **Penitent Slinger:** no theme fields it. It stays only as a mini-boss escort. See [open choices](#open-choices).
- **Carrion Moth:** no theme fields it. It stays in the Moth-Queen mini-boss and the Lantern-Eater's field.

### Before a pair is built

A theme with a monster not yet in the game fields doc 17's enemy group instead, as `FACTIONS` does today. It switches to its pair once both monsters are built. Until then, a built monster of the group stands in as the large one and gets the large rules.

### How an area forms from its pair

- **Packs:** a large pack is 1 large monster with 2 to 4 of its small monsters. A swarm is small monsters only, in the size the small kind has today. That is 6 to 12 Mites or Husks, 3 to 5 Hollow soldiers, and 4 to 8 of the rest.
- **Threat:** the area's budget (`areaBudget`) buys packs as now. A large pack costs 8 for the large monster plus its small ones. Fight areas get 2 large monsters in columns 1 and 2, 3 in columns 3 to 5, and 4 in columns 6 and 7. The rest of the budget buys swarms.
- **The lair:** the farthest large pack. From column 4, its large monster is an elite, as `ELITE_FROM` has it.
- **The Church's site and the watch:** their packs become swarms of the theme's small monster.
- **Waves and mobs:** a Horde's, Ritual's or Ambush's wave is a swarm of small monsters. Every second wave is led by a large monster. Hunt and Escort mobs are small monsters only.
- **Elites:** only large monsters roll elite affixes. The pack shares the first affix at half strength, as today. Elite counts stay 1, 2, 2 and 3 by phase.
- **Mini-bosses:** a mini-boss is a named large monster. An Elite area takes a mini-boss of its phase whose base monster is in its pair. If none fits, it takes the pair's large monster as a champion: mini-boss stats, 2 affixes rolled from the `layout` stream, named "the <monster> Champion".
- **Boss fields:** the two packs that stray on the near side are swarms of a small monster. It is the one of the theme whose look the boss field takes.

### Elite areas

- **Same pair:** an Elite area fields its theme's pair. Its budget is 1.4 times a Fight's, as now.
- **One more large pack:** it holds 1 large monster more than a Fight area of its column.
- **Mini-boss:** it ends on a mini-boss at its farthest boss spot, as now.
- **Effects:** from rating 2, it rolls 1 area effect more than the rating gives a Fight area, as the Labyrinth's Elite rooms do.

### The Labyrinth objective

- It fields no monsters, so the pair is unused. The theme gives only its look.
- Its traps follow the rating's trap damage. It rolls no area effects.
- An Elite Labyrinth keeps its 3 extra traps.

## Area effects

An area effect works on every enemy of the area, or on its large monsters only. Effects come from the rating, not from the road. They pay nothing more, unlike mutators.

### Effects on every enemy

| Effect | What it does | Built from |
|---|---|---|
| Brutal | Enemies deal 30% more damage. | Aura: Might |
| Quick | Enemies move 35% faster. | Swift |
| Armored | Enemies have 15 more armor. | Stoneskin |
| Warded | Enemies take 30% less damage from spells. | Warded |
| Enraged | Below half health, enemies attack 50% faster. | Labyrinth |
| Venomous | Enemies' hits Poison. Poison cuts healing. | Venomous |
| Vampiric | Enemies heal 15% of the damage they deal. | Vampiric |
| Thorns | Enemies throw back 10% of melee damage. | Thorns |
| Mana Burn | Enemies' hits drain mana equal to a quarter of the damage. | Mana Burn |
| Unshaken | Stuns, snares, fear and knockback last half as long on enemies. | Labyrinth |
| Mending | An enemy not hit for 3 seconds heals 2% of its health a second. | Aura: Mending |
| Crowded | Every swarm and wave holds 25% more small monsters. | Labyrinth |

### Effects on large monsters only

| Effect | What it does | Built from |
|---|---|---|
| Death Burst | A large monster bursts as it dies, in a 2.5 tile circle shown for 1 second, for 15% of health. | Fire Enchanted |
| Last Call | A large monster calls 3 of its small monsters at once when it falls below half health. | Labyrinth captains |
| Martyr | When a large monster dies, small monsters within 6 tiles heal 30% of their health and deal 20% more damage for 10 seconds. | Labyrinth elites |
| Shielded | A large monster carries a ward of 25% of its health that takes damage first and refills after 5 seconds unhit. | Warded |

### How effects roll

- **Count:** a Fight or Ambush area rolls 1 effect at ratings 2 and 3, 2 at 4 and 5, 3 at 6 and 7, and 4 at 8.
- **Others:** an Elite area rolls 1 more. Boss fields roll 1 from rating 7. The Labyrinth objective rolls none.
- **Pool:** all 16 effects. A large-only effect counts as one of the area's effects.
- **Repeat rule:** an area never holds the same effect twice. Within a phase, effects are dealt from a shuffled deck of all 16, so no effect repeats until every effect has been dealt once. The deck is shuffled again when it runs out.
- **Boss pool:** a boss rolls from Brutal, Quick, Armored, Warded, Enraged, Vampiric, Unshaken and Mending. The others need small monsters or a large one.
- **Mutator clash:** an effect that repeats a rolled mutator is dealt again. Quick is not dealt with Frenzy.
- **Stream:** effects roll with the layer map, from the `map` stream, after the theme roll. The layer map's rooms, kinds and themes do not move between ratings, so one seed shows one map at every rating, plus the rating's changes.

### What the player sees

- **Map:** each area lists its effects under its name, after its mutators, in a different color from mutators.
- **Signpost:** the road's signpost lists them on a line under the objective and mutators.
- **Badge:** the badge shows them as chips, with what each does on hover, as it shows mutators.
- **Boss:** from rating 7, the boss's effect shows on the map beside its name from the start of the phase.

### Mutators and phase modifiers

- **Mutators** (`docs/design/14-gauntlets.md#mutators`, node `gs-mutators`): a mutator changes the field or the packs and raises the area's reward one step. An area effect only buffs enemies and pays nothing. Both show on the signpost. Mutators keep their own rolls and are not part of the rating.
- **Phase modifiers** (`docs/design/01-overview.md#phases`, node `gs-phase-modifiers`): night, rain, plague, war zone and faction control change a whole phase's world. They are not enemy buffs and do not count as area effects.
- **Overlap:** only Quick and the Frenzy mutator touch the same number. The mutator clash rule handles it. `gs-mutators` and `gs-phase-modifiers` need no change for this doc.

## The rating

The player picks a rating from 0 to 8 before the run. Each rating keeps every change of the ratings below it. Each step from 2 adds a change every run meets. A trap change never stands alone.

### Ratings

| Rating | Adds | What the player meets |
|---|---|---|
| 0 (easy) | Enemies have 25% less health and deal 25% less damage. Traps deal 25% of max health. | Every fight is shorter and softer, bosses and the Creditor included. Two trap hits no longer put a merc down. |
| 1 (default) | The base game. Traps deal 40% of max health. | The game as the other docs describe it. |
| 2 | 1 area effect on every fight area. | Every fight area shows an effect on its signpost. The player picks roads by effect. |
| 3 | 1 more Elite area per phase. Traps deal 60% of max health. | Each phase holds one more Elite on the map, so more paths cross one. Two trap hits kill a merc from full health. |
| 4 | 2 area effects. | Effects start to combine, such as Brutal with Vampiric. |
| 5 | Offers show 2 cards instead of 3. | Every common, elite and legendary offer, the run's start included, is a pick of 1 from 2. Builds are harder to steer. |
| 6 | 3 area effects. Elites and mini-bosses roll 1 more affix. | Elites roll 2, 3, 3 and 4 affixes by phase. |
| 7 | Bosses get 1 area effect. Camps heal half. Traps deal 100% of max health. | The boss shows its effect on the map. A Camp's fire restores half of the missing health and mana. A trap hit kills from full health. |
| 8 | 4 area effects. The director never eases a fight below 1. | No relief from a bad standing. Fights scale from 1 to 1.25. |

### Details

- **Traps:** the damage covers every trap: the Labyrinth objective's and the Vault's ring. Boss and monster warnings do not change.
- **Extra Elite:** rolled after the themes, from the `map` stream. It turns one Fight room of columns 3 to 6 into an Elite, never on a road to or from another Elite. The room keeps its theme and objective.
- **Camps heal half:** applies to the Camp's fire and the fire after an Ambush. Blossoms, potions and Towns do not change.
- **Rating 0 scope:** the 25% applies to every enemy: monsters, mini-bosses, bosses and the Creditor. Experience does not change.
- **Director:** see [the level director](15-director.md#difficulty-rating). At rating 8 the director's scale floor is 1 for every fight and for the Labyrinth's traps.

### Opening ratings

- **Open at the start:** ratings 0 and 1. Rating 1 is the default.
- **Next rating:** beating the Creditor at rating N opens N+1. Beating it at rating 0 opens nothing new.
- **Stored:** the highest open rating is kept in the compendium. It gives no power, so it fits doc 01's rule of no meta progression. See [between runs](01-overview.md#difficulty-rating).
- **Endless:** endless mode runs at the rating picked and opens nothing.
- **Seeds:** a shared link carries the rating (`&rating=3`). A link with a rating not yet open starts at the highest open rating, and the start screen says so.

### Rewards by rating

None. The rating changes only the challenge. Gold, items and offers stay the same, except the card count at rating 5. The end-of-run screen and the compendium's run list show the rating, so players can compare.

## Experience per area

Clearing a fight area gives each living merc exactly one level. Kills fill that level as the fight goes. Whatever is left is given on clearing the area.

### Fight areas

- **Give a level:** Fight, Elite and Ambush areas, with every objective, the Labyrinth's included, and the boss fields of phases 1 to 3.
- **Give none:** Camps, Events, Towns, Waystations and the Guild House. The tomb gives none, since the run ends there.

### The split

- **Weights:** each monster rolled when the area is built has a weight. A small monster weighs 1. A large monster weighs 5. An elite adds 5. A mini-boss weighs 15, and a boss 30.
- **Counted:** packs, swarms, the lair, site keepers, quarry, mini-bosses, escorts and bosses. Every wave and mob rolled with the area counts at full size.
- **Not counted:** monsters made during the fight give nothing. These are a large monster's calls, summons, raised dead and horn calls. The part of a wave the director leaves out gives nothing either.
- **Share:** a monster's share is its weight over the total weight of the area. When it dies, every living merc gains that share of its own next level. Each merc fills its bar at the same rate whatever its level.
- **On clear:** every living merc gains the rest of its level. A full clear and a bare clear both give exactly one level.
- **Example:** a Fight area with 30 small monsters, 3 large ones and one elite among them weighs 30 + 15 + 5 = 50. A small kill fills 2% of the level, the elite 20%.

### In the code

- **Unit:** `xp` stays in the units of `xpToNext`, so saved runs keep their meaning. A share gives `share × xpToNext(level)`.
- **Kills:** `killXp` in `src/sim/progress.ts` becomes a share from weights, not 5, 35 or 150 per monster level. `shareXp` in `src/game/game/listeners.ts` gives every living merc the full share instead of a split.
- **Clear:** a new step on clearing an area tops each living merc up to its next level, before the offers.
- **Curve:** `xpToNext` no longer sets pacing. It stays as the unit of the bar.

### Mercs that join later

A merc hired at a Camp, a Town or by a wanderer's fire joins at the level of the lowest living merc. Today it joins at `START_LEVEL + floor(stageIndex / 2)`.

### Levels over a run

`START_LEVEL` stays 5. With 8 areas a phase, a phase's layer map has 7 columns of areas and the boss's column. Column 7 always has a Camp.

- **Typical path, phases 1 to 3:** 5 fight areas, a Camp in column 7 and one other Event, Town or Camp, then the boss.
- **Typical path, phase 4:** the Waystation in column 1, then 5 fight areas in columns 2 to 6. The Camp stands in column 7, then the tomb. See [phase 4](17-phases.md#phase-4-and-the-tomb).
- **Most:** every area a fight. In phases 1 to 3 that is 7, where column 7 holds a room besides its Camp.

| Point | Typical merc level | Most |
|---|---|---|
| Start | 5 | 5 |
| Phase 1 boss | 10 | 12 |
| After it | 11 | 13 |
| Phase 2 boss | 16 | 20 |
| After it | 17 | 21 |
| Phase 3 boss | 22 | 28 |
| After it | 23 | 29 |
| The tomb | 28 | 34 |

- **Shards:** a typical run gives each merc 23 shards, from level 5 to 28. Doc 16 counts about 24.
- **Every fight skipped** is a level less. The route now sets the party's level, not how many monsters it kills.

### At 10 areas

If the maintainer picks 10 areas a phase: 7 fight areas and the boss a phase. Typical levels at the bosses are 12, 20 and 28. At the tomb it is 36, with 7 fight areas in columns 2 to 8 of phase 4.

## Monster strength

Monster level no longer drives experience. It still drives health, accuracy, evasion and soft defense (`src/sim/stats.ts`). Monster levels stay, set by a fixed table by phase and column, not by `monsterLevel(index) = 2 + index`.

### The rule

- **Gap:** a monster's level is the typical merc level on entering its column, less 3. The director already scores a party at 3 levels over the depth's monsters as even (strength, [the level director](15-director.md#in-the-game-so-far)).
- **Steps:** one level a column for columns 1 to 6, the same in column 7, and the boss 1 above column 7.
- **Formula:** in phases 1 to 3, a column `c` monster of phase `p` is `2 + 6 × (p − 1) + min(c − 1, 5)`. In phase 4, it is `20 + (c − 2)` for columns 2 to 6.

| Phase | Columns 1 to 7 | Boss | Mercs at the boss, typical |
|---|---|---|---|
| 1 | 2, 3, 4, 5, 6, 7, 7 | 8 | 10 |
| 2 | 8, 9, 10, 11, 12, 13, 13 | 14 | 16 |
| 3 | 14, 15, 16, 17, 18, 19, 19 | 20 | 22 |
| 4 | Waystation, 20, 21, 22, 23, 24, camp | Tomb 25, the Creditor 30 | 28 |

- **Today:** monsters run 2 to 9 in phase 1 and the boss is 10. The tomb's monsters are 34 and the Creditor 36. fit-final measured mercs at 7.0 to 7.2 against the phase 1 boss.
- **Mini-bosses and large monsters:** a mini-boss stays 1 level above its area. A large monster has its area's level, and its size gives its strength.
- **Endless:** each phase adds 6 levels, as phases 2 and 3 do.

### The Creditor

- **Level:** 30, the typical merc level at the tomb plus 2. The tomb is the only fight where the enemy stands above the mercs. `src/game/game/tomb.ts` sets it from the table, not as 2 above the tomb's monsters.
- **Balance:** fit-final found that parties reaching the Creditor mostly beat it even 12 levels under it. Its souls, raised mercs and shrines carry the fight. The follow-up sim checks that a typical party at level 28 beats it in at least half of the runs that reach it. That is fit-final's target. If not, its level moves, not the mercs'.
- **Sim faults first:** fit-final found the sim party wearing down in phase 2 and the bearer dying in a third of losses. Those are sim faults to fix before any number here is tuned.

### What the player sees

- **Levels:** a monster's level shows where it shows today. The compendium shows it once the kind is beaten.
- **The bar:** each merc's experience bar fills with the area's kills and tops up on clearing it. A merc's level is the count of fight areas cleared, plus 5.
- **No level gap shown:** the signpost does not show monster levels. The phase and column set them, so the map already says how deep an area is.

## What the docs change

- [Phases](17-phases.md#area-themes): each phase's theme table points at its pairs here.
- [The bestiary](13-bestiary.md#monsters-for-the-pairs): the 7 new monsters and the large size.
- [The level director](15-director.md#difficulty-rating): the rating 8 floor.
- [Overview](01-overview.md#difficulty-rating): the rating and which ratings are open.

## Open choices

- **Monster level gap:** 3 under the typical merc level, to match the director's even score. A gap of 2 would make every fight harder at rating 1.
- **The Creditor at 30:** 2 above the typical mercs. fit-final's numbers suggest the fight stays winnable well under its level.
- **Large monster numbers:** 150% more health, 25% more attack, 10 more armor and 8 threat are first guesses.
- **Weights:** small 1, large 5, elite +5, mini-boss 15, boss 30.
- **Elite area effects:** an Elite area rolls one more effect only from rating 2. At ratings 0 and 1 it has its mutator and no effect.
- **Champion:** an Elite area whose pair has no doc 13 mini-boss takes "the <monster> Champion". The other choice is to design one mini-boss per large monster, 20 in all.
- **Penitent Slinger:** no pair fields it. It could replace the Penitent as the Pilgrim Road's small monster, or be cut from areas.
- **Hired mercs:** join at the lowest living merc's level. The other choice is the typical level for the column.
- **Traps at 100% from rating 7:** the accepted draft has it. The 2026-11-29 trap decision chose 40% and no instant kill because a merc's death is permanent. At rating 7 a full-health merc dies to one trap hit.
- **The Creditor's effect at rating 7:** "bosses" here includes the Creditor.
- **Links with a locked rating:** start at the highest open rating. The other choice is to let a link start any rating, which opens the ladder to anyone with a link.
- **No rewards by rating:** the Labyrinth's gold cut at Sorcerer is left out.
- **Draw order:** the extra Elite of rating 3 and the area effects draw after the theme roll. A seed keeps its map across ratings. Old saves keep their maps, since rating 1 adds no draw.
