# Difficulty

Second draft for the maintainer's review, 2026-12-01. It designs three decisions of 2026-11-30 from `docs/roadmaps/writbearer/GOAL.md`, under "Four phases and run length", revised by "Three phases, act 3 style" and "Road rewards and merc lives" (2026-12-01). The decisions are the monster pair of each encounter, the difficulty rating from 0 to 8, and one level per fight area. It also says how strong monsters are, since monsters have no level and there is no depth scale. four-phases and the run sim's follow-up are refined after review.

## Summary

- **Pairs:** each of the 32 encounters of [phases](17-phases.md#encounters) fields one large monster and one small monster. The 64 monsters are all different. 32 are in the game or designed in doc 13, and 32 are new. See [monster pairs](#monster-pairs).
- **Area effects:** 12 effects on every enemy of an area, and 4 more on its large monsters only. Ratings 2 to 8 roll 1 to 4 of them on every fight area. See [area effects](#area-effects).
- **Lives:** every merc starts with 4 to 0 lives by rating. A merc with a life stands up after 10 seconds. A merc with none stands up when the area is cleared. See [lives](#lives).
- **Rating:** 0 is easy, 1 is the base game, and each step from 2 to 8 adds a change every run meets. Ratings 0 and 1 start open. Beating the Creditor at rating N opens N+1. See [the rating](#the-rating).
- **Experience:** every fight area gives each living merc exactly one level, from its kills and the rest on clearing it. A run enters the bosses of phases 1 and 2 at levels 9 and 14, and the tomb at 19. See [experience per area](#experience-per-area).
- **Monster strength:** monsters have no level and no depth scale. Each monster's stats are written for its phase, inside the phase's stat band. Within a phase only the threat budget rises. Monsters roll no elite affixes. Bosses and the Creditor have fixed stats. Endless multiplies a repeated phase's stats by one number. See [monster strength](#monster-strength).

## How the Labyrinth does it

Aghanim's Labyrinth (2021) is the model for both pairs and tiers.

- **Rooms:** most rooms field one large creep and one small creep type. The large creep is close to a mini-boss in strength. The small ones are its summons and the room's usual spawns.
- **Tiers:** Apprentice is the base. Magician gives 2 lives and 1 room effect a room. Sorcerer takes 10% of the gold and gives 2 room effects. Grand Magus gives 3, locks 3 of 6 item slots until act bosses or keys, and lets traps kill in one hit. Apex Mage gives 4, and bosses get one too.
- **Room effects:** buffs on every enemy of a room, such as +40% spell resistance, +35% damage or +40% move speed. Others add armor, or attack speed at low health. Some work only on captains or elites, often when they die.
- **Elite rooms:** a random harder copy of a challenge room, with 1 more room effect.
- **Opening tiers:** each tier opens by beating the one below.

This game keeps the pairs, the effects and the ladder. It keeps lives, as a start by rating. It leaves out gold cuts and locked item slots, since the run has no item slots to lock.

## Monster pairs

Each encounter fields one pair. The large monster stands close to a mini-boss and leads. The small monster is the swarm, the large one's summons and the area's waves. An encounter's name, look and layout are in [doc 17](17-phases.md#encounters).

### Sizes

- **Large:** a large monster's stats come from its phase's large band in [stat bands](#stat-bands). It is drawn 1.5 times larger. It costs 8 threat.
- **Signature:** each large monster has one signature ability, named in its row. It is what the encounter asks the party to answer.
- **Small:** a small monster's stats come from its phase's small band. It has at most one simple trait, and some only attack. Its threat is 1 for a swarm kind such as the Mite, 3 for a soldier kind, and 2 for the rest. Built monsters keep their `THREAT` in `src/gen/stage/packs.ts`.
- **Captain:** every large monster is its pack's captain. While it lives and is aware, it calls 2 of its encounter's small monsters every 12 seconds, up to 6 alive at once. This is the existing captain rule (`appointCaptains`), made fixed for large monsters.
- **Mini-boss for scale:** a mini-boss has 250% more health, 40% more attack and 20 more armor than its base monster (`src/content/minibosses.ts`). A large monster's band sits between the small band and that.

### Phase 1 pairs

| Encounter | Large | Small | Why |
|---|---|---|---|
| Burned Village | Gibbet Keeper (designed) | Husk | An executioner of the guard calls the hanged townsfolk up from the gallows. |
| Blighted Wood | Rotwood (designed) | Mite | A walking dead tree drops Mites when struck. |
| Drowned Fen | Drowned Wailer (designed) | Bloat | A drowned giant draws the Bloats out of the water. |
| Pilgrim Road | Cantor | Penitent Slinger | The Church's first keepers sing while pilgrims sling stones from the roadside. |
| The Rim | Chain Warden (designed) | Hollow soldier | The guard holds the edge, and the Warden hooks the bearer toward its squad. |
| Carrion Field | Grave Gorger (new) | Carrion Moth (designed) | A Blight beast feeds on the old war's dead while the moths swarm the lantern. |
| Tithe Barn | Tithe Bailiff (new) | Tithe-Taker | The Church's bailiff guards the tithe, and its takers run for the party's pack. |
| Mill Weir | Drowned Miller (new) | Weir Leech (new) | A drowned miller rolls its stone down the race, and leeches fill the water. |

### Phase 2 pairs

| Encounter | Large | Small | Why |
|---|---|---|---|
| Cliff Terraces | Hollow Shieldbearer | Hollow Archer | Archers shoot from behind the tower shield. |
| Chasm Bridges | Rift Vulture (designed) | Crawler | Crawlers swarm the bridges while the vulture dives. |
| Siege Lines | Siege Captain (designed) | Hollow Pikeman (new) | The captain's banner holds the pikes on the line. |
| Necropolis | Ossuary Priest | Bone Thrall (new) | The priest raises the dead as Thralls. |
| Blight Seam | Blight Mound (designed) | Seam Grub (new) | A heap of Blight in the rock buds grubs. |
| Ember Kilns | Kiln Brute (new) | Ember Husk (new) | The guard's forge-hand throws slag among the burned stokers. |
| Signal Towers | Beacon Keeper (new) | Hollow Runner (new) | The keeper's beacon wakes the line, and runners carry the word. |
| Plague Pits | Pyre Monk (new) | Gravedigger (new) | The Church burns the capital's dead outside its walls. |

### Phase 3 pairs, interior

| Encounter | Large | Small | Why |
|---|---|---|---|
| Flooded Cellars | Drowned Bell | Bilge Rat (new) | The bell rings Dread through the cellars, and rats swarm the water. |
| Cloister | Flagellant | Penitent | The whipping monk leads the flock. |
| Sunken Streets | Confessor | Chain Acolyte (new) | The Confessor chains a merc's weapon while its acolytes close in. |
| Barracks | Hollow Halberdier (designed) | Hollow Crossbowman (new) | The guard's drill hall, with a halberd that sweeps the front and bolts from the back. |
| Hollowed Warrens | Whisperer | the Hollowed | The Whisperer drives the Hollowed with Dread. |
| Cistern | Drowned Diver (new) | Cistern Eel (new) | The diver rises under the party, and eels shock whoever wades. |
| Scriptorium | Inquisitor (new) | Scribe (new) | The Church's judge brands a merc while its scribes throw ink. |
| Hollowed Market | Hollowed Butcher (new) | Hollowed Urchin (new) | The first Hollowed hunt the streets among the stalls. |

### Phase 3 pairs, palace

| Encounter | Large | Small | Why |
|---|---|---|---|
| Palace Plazas | Hollowed Noble (designed) | Hollowed Courtier (new) | A mad courtier holds court over the Hollowed in the plazas. |
| Throne Halls | Gilded Effigy | Royal Guardsman (new) | The Old King's statues wake among his last guard. |
| Cathedral of the Seal | Censer-Bearer (designed) | Seal Zealot (new) | The censer's smoke hides the Church's last stand. |
| Dark Gardens | Skulker | Crown-Moth (designed) | The moths put out the light, and the Skulker strikes in the dark. |
| Royal Crypts | Revenant Knight | Crypt Shade (new) | Dead captains in full plate keep the crypts' shades. |
| Royal Kennels | Kennel Beast (new) | Hollowed Hound (new) | The Old King's hounds, Hollowed with their masters. |
| Armory | Royal Armorer (new) | Hollow Squire (new) | The armorer tempers the guard's plate as its squires fight. |
| Reliquary | Reliquary Bearer (new) | Chorister (new) | The Church carries its relics to the seal while its choir sings. |

- **Exclusive:** each of the 64 monsters belongs to one encounter and appears in no other encounter, wave, mob or mutator pack.
- **Where each comes from:** 20 are in the game. 12 are designed in doc 13 but not built: the Drowned Wailer, Chain Warden, Rift Vulture, Carrion Moth and Crown-Moth, and the 7 of this doc's first draft. 32 are new.
- **New monsters:** one row each in [the bestiary](13-bestiary.md#monsters-for-the-pairs), with faction, encounter, what it does, element and answer, and an art row on an existing rig.

### Changes to monsters already designed

- **Blight Mound:** buds a Seam Grub every 4 seconds, not a Mite.
- **Siege Captain:** its banner raises the damage of any monster within 5 tiles, its Pikemen in practice.
- **Hollowed Noble:** gains attack when its Courtiers die near it, not the Hollowed.
- **Ossuary Priest:** raises the party's kills as Bone Thralls, not Husks.
- **Moved:** the Tithe-Taker goes from the Undercroft to the Tithe Barn in phase 1. The Hollow soldier serves only the Rim. The Husk serves only the Burned Village.

### Monsters left out of the pairs

These leave the area pool. They keep their other uses.

- **Horn-Bearer and horn posts:** stay in the Alarmed mutator and the Horn of the Road mini-boss. A Siege Lines area's horn posts are props unless Alarmed rolls.
- **Bosses:** the 12 bosses and the Creditor. Their own summons, such as the Brood Mother's mites and the `Gatekeeper`'s soldiers, are part of the boss's kit.
- **Mini-bosses:** they are built on pair monsters and keep their own rules. See [mini-bosses](#mini-bosses).

### Before a pair is built

An encounter whose two monsters are not both built fields stand-ins. A built monster of the same faction takes the missing slot: a large stand-in gets the large rules and its phase's large band. Stand-ins are the one exception to the exclusive rule, and they end when the pair is built. four-phases lists them in its outcome.

### How an area forms from its pair

- **Packs:** a large pack is 1 large monster with 2 to 4 of its small monsters. A swarm is small monsters only. Its size follows the small monster's threat: 6 to 12 at threat 1, 4 to 8 at threat 2, 3 to 5 at threat 3.
- **Threat:** the area's budget buys packs, as [threat budget](#threat-budget) sets it. A large pack costs 8 for the large monster plus its small ones. Fight areas get 2 large monsters in columns 1 and 2, 3 in column 3 and 4 in column 4. The rest of the budget buys swarms.
- **The lair:** the farthest large pack. From column 3 of every phase, its large monster is an elite.
- **The Church's site and the watch:** their packs become swarms of the encounter's small monster.
- **Waves and mobs:** a Horde's or Ritual's wave is a swarm of small monsters. Every second wave is led by a large monster. Hunt and Escort mobs are small monsters only.
- **Elites:** only large monsters are elite, and an elite has no affix. See [elite areas](#elite-areas).
- **Boss fields:** the two packs that stray on the near side are swarms of one small monster: the one of the encounter whose look the boss field takes.

### Mini-bosses

- **Where:** an Elite area fields none. A mini-boss appears only in its other use in [the bestiary](13-bestiary.md#mini-bosses): an ordinary Hunt, Escort, Vault or Collapse, a quarter of the time.
- **Which encounter:** a mini-boss appears only in the encounter whose pair holds its base monster. The Shield-Oath stands only in the Cliff Terraces, the Hooked Gaoler only in the Rim. This keeps the exclusive rule, and drops the old "from phase 2" gate. See [open choices](#open-choices).
- **Stats:** its base monster's stats, with its bonus on top.

### Elite areas

- **Same pair:** an Elite area fields its encounter's pair. Its budget is 1.4 times a Fight's, as now. Elite areas stand from column 2.
- **One more large pack:** it holds 1 large monster more than a Fight area of its column.
- **No mini-boss and no affixes:** monsters roll no affixes, as in Aghanim's Labyrinth. An Elite area is harder through its extra large pack, its extra area effects and its elite large monster. Its farthest boss spot takes an elite large monster, so the area still ends on its hardest fight.
- **Elite large monster:** a large monster with today's elite stat boost and a floor label, and no affix. It weighs 5 more for experience.
- **Effects:** from rating 2, it rolls 1 area effect more than the rating gives a Fight area, as the Labyrinth's Elite rooms do. From rating 6 it rolls 1 more again. See [how effects roll](#how-effects-roll).

### Labyrinth areas

- A Labyrinth is its own map area, not an objective. See [Labyrinth areas](17-phases.md#labyrinth-areas). It fields no monsters, so the pair is unused. The encounter gives only its look.
- Its traps follow the rating's trap damage. It rolls no area effects.
- It has no Elite form. It always gives the elite-tier offer.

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

- **Count:** a Fight area rolls 1 effect at ratings 2 and 3, 2 at 4 and 5, 3 at 6 and 7, and 4 at 8.
- **Elite areas:** an Elite area rolls 1 more than a Fight area from rating 2. From rating 6 it rolls 1 more again. See the table below.
- **Others:** boss fields roll 1 from rating 7. A Labyrinth area rolls none.

| Rating | Fight area | Elite area |
|---|---|---|
| 0 and 1 | 0 | 0 |
| 2 and 3 | 1 | 2 |
| 4 and 5 | 2 | 3 |
| 6 and 7 | 3 | 5 |
| 8 | 4 | 6 |
- **Pool:** all 16 effects. An Elite area at rating 8 rolls 6 of them. A large-only effect counts as one of the area's effects.
- **Repeat rule:** an area never holds the same effect twice. Within a phase, effects are dealt from a shuffled deck of all 16, so no effect repeats until every effect has been dealt once. The deck is shuffled again when it runs out.
- **Boss pool:** a boss rolls from Brutal, Quick, Armored, Warded, Enraged, Vampiric, Unshaken and Mending. The others need small monsters or a large one.
- **Mutator clash:** an effect that repeats a rolled mutator is dealt again. Quick is not dealt with Frenzy.
- **Stream:** effects roll with the layer map, from the `map` stream, after the encounter roll. The layer map's rooms, kinds and encounters do not move between ratings, so one seed shows one map at every rating, plus the rating's changes.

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
| 0 (easy) | Enemies have 25% less health and deal 25% less damage. Traps deal 25% of max health. Mercs start with 4 lives. | Every fight is shorter and softer, bosses and the Creditor included. Two trap hits no longer put a merc down. |
| 1 (default) | The base game. Traps deal 40% of max health. Mercs start with 3 lives. | The game as the other docs describe it. |
| 2 | 1 area effect on every fight area. | Every fight area shows an effect on its signpost. The player picks roads by effect. |
| 3 | 1 more Elite area per phase. Traps deal 60% of max health. Mercs start with 2 lives. | Each phase holds one more Elite on the map, so more paths cross one. Two trap hits kill a merc from full health. |
| 4 | 2 area effects. | Effects start to combine, such as Brutal with Vampiric. |
| 5 | Offers show 2 cards instead of 3. Mercs start with 1 life. | Every common, elite and legendary offer, the run's start included, is a pick of 1 from 2. Builds are harder to steer. |
| 6 | 3 area effects. Elite areas roll 1 more area effect than Fight areas, on top of the Elite's usual extra one. | An Elite area shows 2 more effects than a Fight area. |
| 7 | Bosses get 1 area effect. Camps heal half. Traps deal 100% of max health. | The boss shows its effect on the map. A Camp restores half of the missing health and mana. A trap hit kills from full health. |
| 8 | 4 area effects. The director never eases a fight below 1. Mercs start with 0 lives. | No relief from a bad standing, and a fallen merc stays down until the area is cleared. Fights scale from 1 to 1.25. |

### Details

- **Traps:** the damage covers every trap: the Labyrinth area's traps, the Vault's ring and the trap field. The trap field rolls only in stone encounters (Cliff Terraces, Chasm Bridges, Ember Kilns, Barracks, Armory, Throne Halls, Royal Crypts and Reliquary), in 45% of their fights. At rating 7 one missed step on a plate in such a fight kills a full-health merc, unless it has a life. Boss and monster warnings do not change.
- **Extra Elite:** rolled after the encounters, from the `map` stream. It turns one Fight area of columns 2 to 4 into an Elite, never on a road to or from another Elite. The area keeps its encounter and objective.
- **Camps heal half:** applies to Camp Events. Blossoms, potions and Towns do not change.
- **Rating 0 scope:** the 25% applies to every enemy: monsters, mini-bosses, bosses and the Creditor. Experience does not change.
- **Order:** every rating change multiplies a monster's written stats. Rating 0's cut, area effects and the director's scale all apply on top of them.
- **Director:** see [the level director](15-director.md#difficulty-rating). At rating 8 the director's scale floor is 1 for every fight and for the Labyrinth's traps.

- **Lives:** the table gives the lives each merc starts with. The merc rules are in [lives](#lives).
- **Why lives fit the ladder:** rating 8 gives no lives, so a fall leaves the merc down until the area is cleared. That change cannot be skipped.

### Opening ratings

- **Open at the start:** ratings 0 and 1. Rating 1 is the default.
- **Next rating:** beating the Creditor at rating N opens N+1. Beating it at rating 0 opens nothing new.
- **Stored:** the highest open rating is kept in the compendium. It gives no power, so it fits doc 01's rule of no meta progression. See [between runs](01-overview.md#difficulty-rating).
- **Endless:** endless mode runs at the rating picked and opens nothing.
- **Seeds:** a shared link carries the rating (`&rating=3`). A link with a rating not yet open starts at the highest open rating, and the start screen says so.

### Rewards by rating

None. The rating changes only the challenge. Gold, items, Lives chests and offers stay the same, except the card count at rating 5. The end-of-run screen and the compendium's run list show the rating, so players can compare.

## Lives

Every merc has lives, set by the rating. The full rules are in [merc lives](17-phases.md#merc-lives).

- **Start:** 4 at rating 0, 3 at ratings 1 and 2, 2 at ratings 3 and 4, 1 at ratings 5 to 7 and 0 at rating 8.
- **A fall with a life:** the merc spends 1 and stands up after 10 seconds.
- **A fall with none:** the merc stays down until the area is cleared, then stands up. No merc is lost for good.
- **The bearer:** it has no lives. Its death ends the run.
- **Lives chest:** a Lives road reward gives 4 lives, assigned by the player.
- **Where it counts:** lives change the sim's loss rate, not the monster stats. At rating 8 no merc has a life, so the bearer's guard matters most there.
- **Sim:** the run sim gives each merc the rating's lives, assigns Lives chests to the merc with the fewest, and lets a merc with none stay down until the area clears.

## Experience per area

Clearing a fight area gives each living merc exactly one level. Kills fill that level as the fight goes. Whatever is left is given on clearing the area.

### Fight areas

- **Give a level:** Fight and Elite areas, with every objective, Labyrinth areas and the boss fields of phases 1 and 2. A Labyrinth area has no monsters, so it gives its level on clearing.
- **Give none:** Events (Camps and Towns included), Waystations and the Guild House. The tomb gives none, since the run ends there.

### The split

- **Weights:** each monster rolled when the area is built has a weight. A small monster weighs 1. A large monster weighs 5. An elite adds 5. A boss weighs 30 (kept, see below). A mini-boss in an ordinary fight weighs as an elite large monster, 10. Weights never depend on the phase or column.
- **Counted:** packs, swarms, the lair, site keepers, quarry, mini-bosses, escorts and bosses. Every wave and mob rolled with the area counts at full size.
- **Not counted:** monsters made during the fight give nothing. These are a large monster's calls, summons, raised dead and horn calls. The part of a wave the director leaves out gives nothing either.
- **Share:** a monster's share is its weight over the total weight of the area. When it dies, every living merc gains that share of its own next level. Each merc fills its bar at the same rate whatever its level.
- **On clear:** every living merc gains the rest of its level. A full clear and a bare clear both give exactly one level.
- **Boss weight:** a boss field's two swarms of 4 to 8 small monsters each weigh 8 to 16 in all. With the boss at 30, the boss pays 65% to 79% of its level. The Brood Mother's mites and other summons give nothing. The weight stays 30.
- **Example:** a Fight area with 30 small monsters, 3 large ones and one elite among them weighs 30 + 15 + 5 = 50. A small kill fills 2% of the level, the elite 20%.

### In the code

- **Unit:** `xp` stays in the units of `xpToNext`, so saved runs keep their meaning. A share gives `share × xpToNext(level)`.
- **Kills:** `killXp` in `src/sim/progress.ts` becomes a share from weights and reads no level. `shareXp` in `src/game/game/listeners.ts` gives every living merc the full share instead of a split.
- **Clear:** a new step on clearing an area tops each living merc up to its next level, before the offers.
- **Curve:** `xpToNext` no longer sets pacing. It stays as the unit of the bar.

### Mercs that join later

A merc hired in a Town Event, a Camp Event or by a wanderer joins at the level of the lowest merc. Today it joins at `START_LEVEL + floor(stageIndex / 2)`. It starts with the rating's lives.

### Levels over a run

`START_LEVEL` stays 5. A phase has 4 fight columns and every path crosses all of them. A Labyrinth area gives a level, so taking one in place of a fight changes nothing. An Event gives none and takes no column. A boss gives 1. So a run's levels never depend on the route.

| Point | Merc level |
|---|---|
| Start | 5 |
| Phase 1 boss | 9 |
| After it | 10 |
| Phase 2 boss | 14 |
| After it | 15 |
| The tomb | 19 |

- **Levels per run:** each merc gains 14 levels, from 5 to 19: 4 in the columns of phase 1, 1 for its boss, 4 and 1 in phase 2 and 4 in phase 3.
- **Shards:** each level gives 1 shard, so a run gives each merc 14 shards. The four-phase run gave 23. Doc 16 counts about 24 and needs a new count.
- **No fight can be skipped:** every column gives a level. The route sets which fights and rewards the party meets, not its level.
- **No "most" row:** the first draft's "most" case is gone. The levels are the same on every path.

## Monster strength

Monsters have no level, and no scale reads the column. Each monster's stats are written once, in its template, for the phase its encounter belongs to. A monster meets the party at the same strength in column 1 and in column 7 of its phase. Experience never reads a monster's stats.

### Stat bands

Each phase has one band for small monsters and one for large monsters. A monster's written stats fall inside its band. The bands are set for the phase's typical merc levels. These are 5 to 9, 10 to 14 and 15 to 19 in phases 1 to 3. Phase 3 holds all 16 of its encounters, so the 8 palace pairs, written for the old phase 4, take the phase 3 band. The numbers below were set for levels 5 to 10, 11 to 16 and 17 to 22 and are kept as first guesses. See [open choices](#open-choices).

| Phase | Size | Health | Attack per hit | Armor | Accuracy | Evasion |
|---|---|---|---|---|---|---|
| 1 | Small | 40 to 220 | 12 to 44 | 0 to 30 | 10 to 18 | 3 to 12 |
| 1 | Large | 500 to 900 | 40 to 64 | 30 to 60 | 14 to 18 | 3 to 8 |
| 2 | Small | 60 to 330 | 16 to 60 | 10 to 50 | 16 to 24 | 9 to 18 |
| 2 | Large | 750 to 1350 | 55 to 86 | 50 to 80 | 20 to 24 | 9 to 14 |
| 3 | Small | 80 to 440 | 20 to 75 | 20 to 70 | 22 to 30 | 15 to 24 |
| 3 | Large | 1000 to 1800 | 68 to 108 | 70 to 100 | 26 to 30 | 15 to 20 |

- **Attack per hit:** the weapon hit after the monster's own stats, before armor. Spells and signature abilities set their own damage in the same share of a merc's health.
- **Health:** phases 2 and 3 hold 1.5 and 2 times phase 1's band. Mercs gain spell ranks and gear as well as levels, so their damage grows faster than their health.
- **Attack:** phases 2 and 3 hold about 1.35 and 1.7 times phase 1's band. A Sellsword's max health grows by about 24 a level, from about 380 at level 5 to about 720 at level 19. A hit takes 9% to 15% of a merc's health from the top of the small and large bands. The top of phase 3's large band is the highest, at 15% of a level-19 merc.
- **Accuracy and evasion:** each phase adds 6, one per typical merc level. A merc's accuracy and evasion grow by 1 a level. From `hitChance = 80 + accuracy − evasion`, monsters hit about 75% to 85% of the time and are hit 85% to 95%.
- **Armor:** 30 armor takes 6% of a physical hit, 120 takes 22% (`hardDefense`, `ARMOR_SCALE` 4000).
- **Today, for reference:** a Hollow soldier at monster level 5 has 226 health, attack 37 to 43, 30 armor, accuracy 13, evasion 9. That sits in phase 1's small band.
- **Elites and mini-bosses:** an elite's boost and a mini-boss's bonus multiply on top of the written stats. So do the rating and the director.

### Threat budget

Within a phase, only the threat budget rises. Each fight area's budget is `areaBudget` in `src/gen/stage/packs.ts`: `24 + 12 × index`, times 1.4 in an Elite area, with `index` the area's column in its phase less 1. Column 1 buys 24 threat and column 4 buys 60. The step is 12, not 6, so 4 columns span the range that 7 columns spanned. Phase 3 uses the same budgets.

- **Why it works:** a party gains 4 levels over a phase's fight columns. The first fight of a phase meets the phase's monsters at the party's weakest, in the smallest budget. The last fights meet more of the same monsters with 3 more levels.
- **Between phases:** the budget starts again at 24, and the stat bands step up. The first area after a boss is lighter than the last area before it.
- **Large count:** the large monsters per column, in [how an area forms](#how-an-area-forms-from-its-pair), come out of this budget.

### Bosses

Each boss has fixed stats, written for its phase. The path does not move them: every party has the same levels. Phases 1 and 2 end at a boss. Phase 3 ends at the Creditor.

The bands of 2026-11-30 were set for four level-10 and four level-16 mercs. The party now meets the bosses at levels 9 and 14. A merc's max health and evasion grow about as `level + 9`, so health and attack scale by `(L + 9) / (L_old + 9)`. Accuracy and evasion each lose 1 per merc level. Armor stays.

| Boss of | Set for | Scale | Health | Attack per hit | Armor | Accuracy | Evasion |
|---|---|---|---|---|---|---|---|
| Phase 1 | Four level-9 mercs | 18 / 19 = 0.95 | 2800 to 4700 | 43 to 62 | 20 to 70 | 19 | 11 |
| Phase 2 | Four level-14 mercs | 23 / 25 = 0.92 | 4600 to 6900 | 55 to 78 | 40 to 100 | 24 | 16 |

- **Pools of 5:** each phase pool holds 5 bosses. The Drowned Choir takes phase 1's row and the Usurper phase 2's. Their numbers were written for the old phase 3 band, so each is rewritten inside its new row. See [phases](17-phases.md#bosses).
- **Endless only:** the Hollowed Saint and the Faceless Regent keep a phase 3 band: four level-19 mercs, scale 28 / 31 = 0.90 of the old band. Health 6300 to 9000, attack 68 to 95, armor 60 to 130, accuracy 29, evasion 21. They meet the party only in endless.
- **Within the band:** each boss of a pool gets its own numbers. A boss that fights with a flock, or splits its health, such as the Abbess, sits at the low end of health. A boss with heavy armor, such as the `Gatekeeper`, sits at the low end of health and the high end of armor.
- **Big moves:** the moves of `src/content/boss-moves.ts` keep their own damage, written for the same phase.
- **Today, for reference:** the Brood Mother at monster level 10 has about 4400 health.

### The Creditor

- **Fixed stats:** health 9100, attack 61 to 72 a hit (Occult), 60 armor, accuracy 31, evasion 23. Its skill, souls and raised mercs keep their own rules.
- **How retuned:** the old stats were set for four level-28 mercs. The party now reaches the tomb at level 19. A merc's max health and evasion grow about as `level + 9`, so health and attack scale by `(19 + 9) / (28 + 9) = 0.76`: health 12000 becomes 9100, attack 80 to 95 becomes 61 to 72. Accuracy and evasion each lose 9, one per merc level: 40 becomes 31 and 32 becomes 23. Armor stays 60, as the Creditor's fight is not an armor test.
- **Balance:** the Creditor is balanced for four level-19 mercs, the party at the tomb. With correct picks, such a party beats it. `src/game/game/tomb.ts` reads these stats.
- **Against the bands:** its health sits above the top of the phase 3 band for the endless-only bosses, 6300 to 9000, and its attack under that band's 68 to 95. The Creditor's souls, raised mercs and shrines carry the rest of the fight.
- **The tomb's other foes:** they take phase 3's bands.
- **Sim check:** the follow-up sim checks that a party at level 19 beats it. fit-final's target is a win in at least half of the runs that reach it. If not, the Creditor's stats move, not the mercs' levels. fit-final found that parties reaching the Creditor mostly beat it even 12 levels under it, since its souls, raised mercs and shrines carry the fight.
- **Sim faults first:** the bearer takes no scaling. A run where the bearer dies means the sim's mercs failed to protect it, and the sim must be fixed. A seed the sim loses is replayed from the failed area with other choices before it counts as unbeatable (maintainer, 2026-12-01). Fix those faults before any number here is tuned.

### Endless

Endless is the only place monsters scale. Phase `n` repeats phase `r = ((n − 1) mod 3) + 1`: its encounters, its pairs and its written stats. One multiplier per repeated phase then multiplies health, attack, armor, accuracy and evasion.

- **Multiplier:** `m = (L(n) + 9) / (L(r) + 9)`, with `L(p) = 4 + 5 × p` the typical merc level at the end of phase `p`. That is 9, 14 and 19 for phases 1 to 3. Every endless phase has 4 fight columns and a boss, so each gives 5 levels. A merc's max health and evasion grow about as `level + 9`. So `m` keeps the share of health a hit takes and the hit chance about where they were.
- **Values:** see the table.

| Phase | Repeats | L(n) | Multiplier |
|---|---|---|---|
| 4 | 1 | 24 | 1.83 |
| 5 | 2 | 29 | 1.65 |
| 6 | 3 | 34 | 1.54 |
| 7 | 1 | 39 | 2.67 |
| 8 | 2 | 44 | 2.30 |
| 9 | 3 | 49 | 2.07 |
| 10 | 1 | 54 | 3.50 |

- **Phase 3 repeats:** phases 3, 6, 9 and so on use phase 3's pool. They end at a boss in a fifth column, since endless has no tomb and the Creditor is beaten once. The boss is rolled from every boss but the Creditor: the 10 story bosses and the Hollowed Saint and the Faceless Regent. That is 12. A phase 3 repeat has no guaranteed Camp.
- **Phases 1 and 2 repeats:** they roll their boss from the same 12.
- **Boss stats:** a boss takes its own phase's stats times `(L(n) + 9) / (L(own phase) + 9)`. The Hollowed Saint and the Faceless Regent count as phase 3. The Drowned Choir counts as phase 1 and the Usurper as phase 2. A phase 1 boss in endless phase 3 takes `28 / 18 = 1.56`.
- **Budget:** each phase's budget starts again at 24, as in the story.

### In the code

- **Templates:** each monster's template holds its stats for its phase. `hpPerLevel` and the level parts of `deriveStats` are not read for monsters. A build node may keep `level` at 1 and write the stats straight, or store them as finished numbers.
- **Spawn:** `spawnMonster` in `src/content/spawn.ts` takes no level. It takes the endless multiplier, 1 in a story run.
- **Gone:** `monsterLevel(index)` in `src/gen/stage/packs.ts`. `areaBudget` takes the column in the phase. `src/game/game/smith.ts` needs an item level from the phase and column instead.

### What the player sees

- **No level:** a monster shows no level, on the field, in its tooltip or in the compendium. No threat marker takes its place. A large monster's size and an elite's affix names already show which foes are harder.
- **Strength:** the phase sets a monster's stats, and the map shows the phase. The signpost shows the encounter's name, which names the pair.
- **The bar:** each merc's experience bar fills with the area's kills and tops up on clearing it. A merc's level is the count of fight areas cleared, plus 5.

## What the docs change

- [Phases](17-phases.md#encounters): 8, 8 and 16 encounters by phase, each with its pair, and the roll that keeps an encounter off a walked path twice. [Merc lives](17-phases.md#merc-lives) and [road rewards](17-phases.md#road-rewards).
- [The bestiary](13-bestiary.md#monsters-for-the-pairs): the 32 new monsters, their art and the large size. [Its mini-bosses](13-bestiary.md#mini-bosses) gain a line: Elite areas field none. Its elite affixes go.
- [The level director](15-director.md#difficulty-rating): the rating 8 floor, and the strength signal without monster levels.
- [Overview](01-overview.md#difficulty-rating): the rating and which ratings are open.

## Settled

- **Monster levels:** none (maintainer, 2026-11-30).
- **Pairs are exclusive:** 32 encounters, 64 monsters, no monster in two encounters. Stats are written per phase, and there is no depth scale (maintainer, 2026-11-30).
- **Encounter variety:** encounters roll per area, and the roll never depends on the pool's size (maintainer, 2026-11-30).
- **Elite areas:** no mini-boss and no champion. The extra large pack, the extra area effects and the elite large monster are the challenge (maintainer, 2026-11-30, revised 2026-12-01).
- **Lives and no permanent death:** settled 2026-12-01. See [lives](#lives).
- **No elite affixes:** monsters roll none (maintainer, 2026-12-01).
- **The trap field:** rolls only in stone encounters, and the rating's trap damage covers it (maintainer, 2026-12-01).
- **Three phases of 5 areas:** 4 fight columns and a boss or the tomb (orchestrator, 2026-12-01).
- **Penitent Slinger:** the Pilgrim Road's small monster. The Cloister keeps the Penitent.
- **Traps at 100% from rating 7:** settled. From rating 7 a full-health merc dies to one trap hit. This replaces the 2026-11-29 "40%, no instant kill" rule for ratings 7 and 8 only (maintainer, 2026-11-30).
- **The saved rating:** keeping the highest open rating between runs is not meta progression, since it gives no power (maintainer, 2026-11-30).

## Open choices

- **Stat bands:** every number in [stat bands](#stat-bands), the boss rows and the Creditor's stats are first guesses. The follow-up sim tunes them.
- **Monster bands at the new levels:** the monster bands were set for levels 5 to 10, 11 to 16 and 17 to 22. The party now has 5 to 9, 10 to 14 and 15 to 19. Scaling by `(L + 9) / (L_old + 9)` gives 0.95, 0.92 and 0.90. Proposed: keep the bands and let the sim decide, since the pairs' stats are not written yet.
- **The 32 new monsters and 12 new encounters:** first guesses for the maintainer to cut, rename or redraw.
- **The dip after a boss:** the budget starts again at 24 each phase. The other choice is to start each phase where the last one ended less one column. Proposed: keep the restart.
- **Mini-bosses:** they stand only in their base monster's encounter, which drops the "from phase 2" gate. They keep their fixed affixes, as [phases](17-phases.md#open-choices) proposes.
- **Large monster numbers:** 8 threat and the captain's call of 2 every 12 seconds are first guesses.
- **Weights:** small 1, large 5, elite +5, boss 30.
- **Elite area effects:** an Elite area rolls one more effect only from rating 2. At ratings 0 and 1 it has its mutator and no effect.
- **Hired mercs:** join at the lowest merc's level. The other choice is the typical level for the column.
- **The Creditor's effect at rating 7:** "bosses" here includes the Creditor.
- **Links with a locked rating:** start at the highest open rating. The other choice is to let a link start any rating, which opens the ladder to anyone with a link.
- **No rewards by rating:** the Labyrinth's gold cut at Sorcerer is left out.
- **Draw order:** the extra Elite of rating 3 and the area effects draw after the encounter roll. A seed keeps its map across ratings. Old saves keep their maps, since rating 1 adds no draw.
- **Lives details:** the stand-up health, raises and the Elite Lives chest are open in [phases](17-phases.md#open-choices).
