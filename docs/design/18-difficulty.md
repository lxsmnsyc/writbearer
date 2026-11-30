# Difficulty

Draft for the maintainer's review. It designs three decisions of 2026-11-30 from `docs/roadmaps/writbearer/GOAL.md`, under "Four phases and run length". They are the monster pair of each area theme, the difficulty rating from 0 to 8, and one level per fight area. It also says what scales monsters by depth, since monsters have no level. four-phases and the run sim's follow-up are refined after review.

## Summary

- **Pairs:** each of the 20 area themes of [phases](17-phases.md#area-themes) fields one large monster and one small monster. Seven of the 20 large monsters are new. See [monster pairs](#monster-pairs).
- **Area effects:** 12 effects on every enemy of an area, and 4 more on its large monsters only. Ratings 2 to 8 roll 1 to 4 of them on every fight area. See [area effects](#area-effects).
- **Rating:** 0 is easy, 1 is the base game, and each step from 2 to 8 adds a change every run meets. Ratings 0 and 1 start open. Beating the Creditor at rating N opens N+1. See [the rating](#the-rating).
- **Experience:** every fight area gives each living merc exactly one level, from its kills and the rest on clearing it. A typical run enters the bosses at levels 10, 16 and 22, and the tomb at 28. See [experience per area](#experience-per-area).
- **Monster strength:** monsters have no level. A depth scale by phase and column multiplies their health, attack, accuracy, evasion and soft defense, so fights match the typical merc level. Bosses and the Creditor have fixed scales. See [monster strength](#monster-strength).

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

- **Large:** a monster's size is part of its kind. A large monster has 150% more health, 25% more attack and 10 more armor than a plain monster at the same depth. It is drawn 1.5 times larger. It costs 8 threat.
- **Mini-boss for scale:** a mini-boss has 250% more health, 40% more attack and 20 more armor (`src/content/minibosses.ts`). A large monster sits between a plain monster and a mini-boss.
- **Small:** a small monster keeps its stats and threat as `THREAT` in `src/gen/stage/packs.ts` has them.
- **Captain:** every large monster is its pack's captain. While it lives and is aware, it calls 2 of its theme's small monsters every 12 seconds, up to 6 alive at once. This is the existing captain rule (`appointCaptains`), made fixed for large monsters.

### Phase 1 pairs

| Theme | Large | Small | Why |
|---|---|---|---|
| Burned Village | Gibbet Keeper (new) | Husk | An executioner of the guard calls the hanged townsfolk up from the gallows. |
| Blighted Wood | Rotwood (new) | Mite | A walking dead tree drops Mites when struck. |
| Drowned Fen | Drowned Wailer (designed, not built) | Bloat | A drowned giant draws the Bloats out of the water. |
| Pilgrim Road | Cantor | Penitent Slinger | The Church's first keepers sing while pilgrims sling stones from the roadside. |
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
- **Mini-bosses:** an Elite area fields none. A mini-boss appears only in its other use in [the bestiary](13-bestiary.md#mini-bosses). That is an ordinary Hunt, Escort, Vault or Collapse a quarter of the time, from phase 2. It takes its area's depth scale.
- **Boss fields:** the two packs that stray on the near side are swarms of a small monster. It is the one of the theme whose look the boss field takes.

### Elite areas

- **Same pair:** an Elite area fields its theme's pair. Its budget is 1.4 times a Fight's, as now.
- **One more large pack:** it holds 1 large monster more than a Fight area of its column.
- **No mini-boss:** its harder monsters are the challenge. Its large monsters roll elite affixes as every area's do. Its farthest boss spot takes an elite large monster, so the area still ends on its hardest fight.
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
- **Order:** every rating change multiplies on top of the [depth scale](#depth-scale). Rating 0's cut, area effects and the director's scale all apply to the scaled stats.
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

- **Weights:** each monster rolled when the area is built has a weight. A small monster weighs 1. A large monster weighs 5. An elite adds 5. A boss weighs 30. A mini-boss in an ordinary fight weighs as an elite large monster, 10. Weights never depend on depth.
- **Counted:** packs, swarms, the lair, site keepers, quarry, mini-bosses, escorts and bosses. Every wave and mob rolled with the area counts at full size.
- **Not counted:** monsters made during the fight give nothing. These are a large monster's calls, summons, raised dead and horn calls. The part of a wave the director leaves out gives nothing either.
- **Share:** a monster's share is its weight over the total weight of the area. When it dies, every living merc gains that share of its own next level. Each merc fills its bar at the same rate whatever its level.
- **On clear:** every living merc gains the rest of its level. A full clear and a bare clear both give exactly one level.
- **Example:** a Fight area with 30 small monsters, 3 large ones and one elite among them weighs 30 + 15 + 5 = 50. A small kill fills 2% of the level, the elite 20%.

### In the code

- **Unit:** `xp` stays in the units of `xpToNext`, so saved runs keep their meaning. A share gives `share × xpToNext(level)`.
- **Kills:** `killXp` in `src/sim/progress.ts` becomes a share from weights and reads no level. `shareXp` in `src/game/game/listeners.ts` gives every living merc the full share instead of a split.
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

Monsters have no level. Their strength comes from depth, the phase and column of their area, and from the rating. Experience never reads it.

### Depth scale

A monster is built at level 1 from its template. Its area's depth scale then multiplies five stats, the ones level used to raise in `src/sim/stats.ts`:

- **Health:** max HP.
- **Attack:** weapon attack and spell attack, both ends of each range. Level did not raise attack before. The scale adds it so a hit takes the same share of a merc's health at every depth.
- **Hit and guard:** accuracy, evasion and soft defense.

The scale counts steps of depth. A step is one level of the typical merc.

- **Steps, phases 1 to 3:** column `c` of phase `p` is step `6 × (p − 1) + min(c − 1, 5)`. Column 7 has column 6's step. The boss is 1 step past column 7.
- **Steps, phase 4:** column `c` is step `18 + (c − 2)` for columns 2 to 6. The tomb's monsters are step 23.
- **Health:** `1 + 0.10 × step`. This is the growth level gave a monster's health before, about 9% to 10% of its base a level.
- **Attack:** `1 + 0.07 × step`. A merc's max health grows by about 7% of its level 5 value a level, such as the Sellsword's 24 a level on 336.
- **Hit and guard:** `1 + 0.06 × step`. A merc's accuracy and evasion grow by 1 a level from about 17 at level 5.

| Phase | Stat | Col 1 | Col 2 | Col 3 | Col 4 | Col 5 | Col 6 | Col 7 | Boss |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Health | 1.00 | 1.10 | 1.20 | 1.30 | 1.40 | 1.50 | 1.50 | 1.60 |
| 1 | Attack | 1.00 | 1.07 | 1.14 | 1.21 | 1.28 | 1.35 | 1.35 | 1.42 |
| 1 | Hit and guard | 1.00 | 1.06 | 1.12 | 1.18 | 1.24 | 1.30 | 1.30 | 1.36 |
| 2 | Health | 1.60 | 1.70 | 1.80 | 1.90 | 2.00 | 2.10 | 2.10 | 2.20 |
| 2 | Attack | 1.42 | 1.49 | 1.56 | 1.63 | 1.70 | 1.77 | 1.77 | 1.84 |
| 2 | Hit and guard | 1.36 | 1.42 | 1.48 | 1.54 | 1.60 | 1.66 | 1.66 | 1.72 |
| 3 | Health | 2.20 | 2.30 | 2.40 | 2.50 | 2.60 | 2.70 | 2.70 | 2.80 |
| 3 | Attack | 1.84 | 1.91 | 1.98 | 2.05 | 2.12 | 2.19 | 2.19 | 2.26 |
| 3 | Hit and guard | 1.72 | 1.78 | 1.84 | 1.90 | 1.96 | 2.02 | 2.02 | 2.08 |
| 4 | Health | Waystation | 2.80 | 2.90 | 3.00 | 3.10 | 3.20 | Camp | Tomb 3.30, the Creditor 3.50 |
| 4 | Attack | Waystation | 2.26 | 2.33 | 2.40 | 2.47 | 2.54 | Camp | Tomb 2.61, the Creditor 2.75 |
| 4 | Hit and guard | Waystation | 2.08 | 2.14 | 2.20 | 2.26 | 2.32 | Camp | Tomb 2.38, the Creditor 2.50 |

- **Target:** each scale is set for the typical merc level at that point. That is 5 at the start, 10, 16 and 22 at the bosses of phases 1 to 3, and 28 at the tomb. See [levels over a run](#levels-over-a-run).
- **Same matchup as before:** the steps follow the monster levels of the first draft. Those sat 3 under the typical mercs, the gap the director scores as even. Health, hit and guard grow as level made them grow. Attack is new.
- **Today:** monsters run levels 2 to 9 in phase 1 and the boss is 10. The tomb's monsters are 34 and the Creditor 36. fit-final measured mercs at 7.0 to 7.2 against the phase 1 boss.
- **On top:** a large monster's size, an elite's affixes and a mini-boss's bonus multiply on top of its area's scale. So do the rating and the director.
- **Endless:** each phase adds 6 steps, as phases 2 and 3 do.

### Bosses

- **Fixed scale:** each phase's boss has one fixed scale, the Boss column above. Every boss of a phase's pool of four gets the same scale. It is set for four typical mercs, at level 10 in phase 1, 16 in phase 2 and 22 in phase 3.
- **The path does not move it:** a party that took more fights meets the same boss and is stronger for it.

### The Creditor

- **Fixed scale:** health 3.50, attack 2.75, hit and guard 2.50. That is step 25, 2 steps past the tomb's monsters.
- **Balance:** the Creditor is balanced for four level-28 mercs, the typical party at the tomb. With correct picks, such a party beats it. `src/game/game/tomb.ts` sets its scale from this section, not as 2 levels above the tomb's monsters.
- **Sim check:** the follow-up sim checks that a typical party at level 28 beats it. fit-final's target is a win in at least half of the runs that reach it. If not, the Creditor's scale moves, not the mercs' levels. fit-final found that parties reaching the Creditor mostly beat it even 12 levels under it, since its souls, raised mercs and shrines carry the fight.
- **Sim faults first:** fit-final found the sim party wearing down in phase 2 and the bearer dying in a third of losses. Those are sim faults to fix before any number here is tuned.

### In the code

- **Spawn:** `spawnMonster` in `src/content/spawn.ts` takes a depth scale instead of a level. It builds the monster at level 1 and multiplies `maxHp`, `atkMin`, `atkMax`, `matkMin`, `matkMax`, `accuracy`, `evasion` and `softDef`.
- **Depth:** `monsterLevel(index)` in `src/gen/stage` gives way to a scale read from the phase and column.
- **Templates:** a monster's `hpPerLevel` is no longer read.

### What the player sees

- **No level:** a monster shows no level, on the field, in its tooltip or in the compendium. No threat marker takes its place. A large monster's size and an elite's affix names already show which foes are harder.
- **Depth:** the phase and column set a monster's scale, so the map already says how deep an area is. The signpost shows no scale.
- **The bar:** each merc's experience bar fills with the area's kills and tops up on clearing it. A merc's level is the count of fight areas cleared, plus 5.

## What the docs change

- [Phases](17-phases.md#area-themes): each phase's theme table points at its pairs here.
- [The bestiary](13-bestiary.md#monsters-for-the-pairs): the 7 new monsters and the large size. [Its mini-bosses](13-bestiary.md#mini-bosses) gain a line: Elite areas field none.
- [The level director](15-director.md#difficulty-rating): the rating 8 floor, and the strength signal without monster levels.
- [Overview](01-overview.md#difficulty-rating): the rating and which ratings are open.

## Settled

- **Monster levels:** none. The depth scale replaces them (maintainer, 2026-11-30).
- **Elite areas:** no mini-boss and no champion. The extra large pack, elite affixes and the extra area effect are the challenge (maintainer, 2026-11-30).
- **Penitent Slinger:** the Pilgrim Road's small monster. The Cloister keeps the Penitent.
- **Traps at 100% from rating 7:** settled. From rating 7 a full-health merc dies to one trap hit. This replaces the 2026-11-29 "40%, no instant kill" rule for ratings 7 and 8 only (maintainer, 2026-11-30).
- **The saved rating:** keeping the highest open rating between runs is not meta progression, since it gives no power (maintainer, 2026-11-30).

## Open choices

- **Depth scale numbers:** 10% health, 7% attack and 6% hit and guard a step are first guesses. The follow-up sim tunes them.
- **Large monster numbers:** 150% more health, 25% more attack, 10 more armor and 8 threat are first guesses.
- **Weights:** small 1, large 5, elite +5, boss 30.
- **Elite area effects:** an Elite area rolls one more effect only from rating 2. At ratings 0 and 1 it has its mutator and no effect.
- **Hired mercs:** join at the lowest living merc's level. The other choice is the typical level for the column.
- **The Creditor's effect at rating 7:** "bosses" here includes the Creditor.
- **Links with a locked rating:** start at the highest open rating. The other choice is to let a link start any rating, which opens the ladder to anyone with a link.
- **No rewards by rating:** the Labyrinth's gold cut at Sorcerer is left out.
- **Draw order:** the extra Elite of rating 3 and the area effects draw after the theme roll. A seed keeps its map across ratings. Old saves keep their maps, since rating 1 adds no draw.
