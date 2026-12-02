# Bestiary

Draft. New monsters, mini-bosses and bosses, so that no two runs meet the same Hollow. It builds on the enemy types in [enemies](07-citizen-npcs-enemies.md#enemies) and the factions in [lore](10-lore.md#who-the-party-fights).

## Goals

- Each phase fields at least six kinds of monster, from at least two factions.
- Every enemy type in the enemies table has at least one monster. Today only the plain, weak, healer and assassin types do.
- Each monster asks the player to change a toggle, a stance, a merc or gear. A monster that asks nothing is cut.
- A run meets one boss in each of phases 1 and 2, rolled from a pool of five. That gives 25 boss orders. Phase 3 ends at the Creditor and has no other boss. See [phases](17-phases.md#bosses).
- Mini-bosses lead the gauntlets, so a fight area can end on a named enemy instead of a pack.
- Names are titles, as the lore asks. No personal names.

## Area effects

Superseded: this section held the elite affixes (Swift, Stoneskin, the Enchanted and the rest). Monsters roll no affixes now. Area effects are the game's only monster modifier. They buff every enemy of an area, or its large monsters only. See [area effects](18-difficulty.md#area-effects) for the 20 effects, how they roll and what the player sees. Item affixes are a different system and stay.

Ranged monsters shoot from 6 tiles, step back 2.5 tiles from anyone nearer than 3 unless taunted, and do not stop for whoever stands in the way of their target. They need a clear line to shoot, and walk to find one. Barriers stop their shots as they stop any enemy's.

## New monsters

Each phase gains monsters that fill the missing enemy types. Every one has a race, an element, a card and a bestiary line, like the monsters already in the game. The sections below name the old layers the monsters were designed for. Read them as phases. See [phases](17-phases.md#reading-the-older-docs).

### The Marches

The Blight, the drowned townsfolk and the Church's first keepers.

| Monster | Faction | Type | What it does | Element | What answers it |
|---|---|---|---|---|---|
| Bloat | Blight | Bomber | A slow, swollen sac. Walks into the party and bursts in a Venom cloud, shown on the ground first. In the game: a crawler under a pale sac, in the Marches from the third area and on the Rift Road from the fourth. It bursts 1.2 seconds after it reaches the party, within 2.2 tiles, and leaves a cloud that poisons for 5 seconds. Killed first, it only pops. | Venom | Ranged mercs, spreading out, not letting it reach the bearer. |
| Carrion Moth | Blight | Flyer | Flies in threes, drawn to the lantern. Melee mercs cannot reach it until it lands to bite. Each bite dims the bearer's light for a moment. | Venom | Ranger, Pin Down, Flare. |
| Drowned Wailer | Drowned | Spectral | A husk with nothing left inside. Neutral hits lose up to half their damage on it. | Spectral | Elemental gear, the Medium, the Monk. |
| Penitent Slinger | Church | Archer | Keeps 6 tiles back and slings stones at the bearer. In the game: a Penitent whirling a sling, from the Marches' fourth area and the Undercroft. | Radiant | Rampart, Veil, the Arbalist. |

### The Rift Road

The Old King's guard holds the road down.

| Monster | Faction | Type | What it does | Element | What answers it |
|---|---|---|---|---|---|
| Hollow Archer | Old King's guard | Archer | Shoots from ledges and behind pillars, in pairs. In the game: a Hollow soldier with a long bow, in pairs behind soldiers, on the Rift Road and in the Crown. | Neutral | Rampart, Bastion, Veil, the Arbalist. |
| Hollow Shieldbearer | Old King's guard | Shielder | A tower shield that blocks every blow from the front. It turns slowly. In the game: its shield takes 80% of every physical hit from the front, magic passes it, and it turns at about 80 degrees a second. On the Rift Road from its second area, and in the Crown. | Neutral | Flanking, Sunder, magic. |
| Horn-Bearer | Old King's guard | Herald | Runs to the nearest horn post when its pack wakes. If it blows the horn, a fresh pack marches in. In the game: a Hollow soldier with a gold horn, light armor and quick. Mercs can be told to go for Heralds first. | Neutral | The Heralds priority, Snare, Pin Down. |
| Chain Warden | Old King's guard | Kidnapper | Throws a hook at the bearer and drags it back toward its pack. The hook is shown as a line first. | Neutral | Shield Bash, Stun, the Monk's Blade Catch, keeping the bearer behind a merc. |
| Rift Vulture | Blight | Flyer | Circles high, then dives at whoever is weakest. | Storm | Ranger, Pin Down, Flare. |

### The Drowned Undercroft

The Church's keepers and the drowned, in the flooded cellars.

| Monster | Faction | Type | What it does | Element | What answers it |
|---|---|---|---|---|---|
| Ossuary Priest | Church | Summoner | Keeps back and raises the party's kills as Husks. | Radiant | The Casters priority, Consecrate, Pyre, tearing bodies apart. |
| Tithe-Taker | Church | Thief | Runs at the bearer, takes gold or an item from the pack, and flees for an exit. Killed, it drops what it took. If it gets away, it is gone. | Radiant | Snare, Pin Down, ranged mercs, Covering Fire. |
| Confessor | Church | Stripper | Its chain takes a merc's weapon for the rest of the area. The merc fights bare-handed. | Radiant | Kill it fast, a spare weapon in the pack. |
| Flagellant | Church | Berserker | Grows stronger as it is hurt, and bleeds the mercs it hits. | Radiant | Burst damage, Disarm, keeping its health high until it can be finished. |
| Drowned Bell | Drowned | Fear caster | A cracked bell that rings Dread across a wide area while monsters stand near it. It does not move. | Spectral | Break it first, Brave and Devout mercs, Banner. |

### The Sunken Crown

The Hollowed, and the last of the guard, in the ruins of the capital.

| Monster | Faction | Type | What it does | Element | What answers it |
|---|---|---|---|---|---|
| Whisperer | Hollowed | Fear caster | Follows behind other Hollowed, building Dread in mercs within 4 tiles. | Occult | The Casters priority, Banner, Brave mercs. |
| Skulker | Hollowed | Assassin | Unseen until 2 tiles from the bearer. Then it strikes and vanishes again. | Occult | Lamplighter, the Warden's Sentry, Guard stance. |
| Revenant Knight | Old King's guard | Spectral | A guard captain in full plate, so long dead that only the armor remains. Heavy, slow, and Spectral. | Spectral | Elemental gear, Radiant, the Medium. |
| Gilded Effigy | Old King's guard | Construct | A statue of the Old King that wakes when the bearer passes. It cannot be stunned or frightened. | Earth | Fire, Investigate, armor breaking. |
| Crown-Moth | Blight | Flyer | A Carrion Moth grown in the dark. Swarms put out the bearer's light entirely while they live. | Occult | Lamplighter, area damage. |

### What the engine needs

- **Flyers:** a unit that melee cannot reach while it is aloft. Pin Down grounds it, as its text already says.
- **Ranged monsters:** a basic attack that fires projectiles. Mercs already have one, so monsters only need the same path. This gives Rampart, Bastion and Veil their first use.
- **Bombers:** a monster that dies on purpose, through a warning.
- **Thieves:** a monster that takes an item from the pack and leaves by an exit.
- **Hidden units:** unseen until close. The Lamplighter, the Warden and the Scout reveal them.
- **Horn posts:** alarms, as in [stages](11-stages.md#alarms).
- **Raising corpses:** monsters that raise the dead. Consecrate and Pyre stop it.

## Mini-bosses

Named monsters, as Diablo 2's Bishibosh and Rakanishu. Each has a title, one skill, a gimmick, and its own compendium entry and card. The skill replaces the two or three fixed modifiers of the first design.

Where they appear:

- An ordinary Hunt, Escort, Vault or Collapse, about one in four.

Phases 1 and 2 use the four mini-bosses of their old layer. Phase 3 uses those of the Drowned Undercroft and the Sunken Crown. A run meets each at most once.

In the game so far (`src/content/minibosses.ts`):

- Seven are in, each built on a monster already in the game: the Bell-Ringer and the First Keeper in the Marches, the Shield-Oath, the Bone Quartermaster and the Horn of the Road on the Rift Road, the Drowned Cantor in the Undercroft and the Last Herald in the Sunken Crown. The other nine wait for their monsters and for skills. Open question: the skill of each of the nine.
- A mini-boss has 250% more health, 40% more attack and 20 more armor than its base monster, and is drawn larger. It comes with its escort. It carries no modifier of its own. It has one skill (`src/content/miniboss-skills.ts`), and the log names it and its gimmick as it joins the fight. Area effects act on it like on any monster.
- Skills: the Bell-Ringer's Toll wakes the nearest sleeping pack after a ground warning. The First Keeper's Keeper's Vigil mends it while its Cantors live. The Shield-Oath's Close Ranks adds armor to the monsters near it. The Bone Quartermaster's Volley looses arrows that land on shown circles. The Horn of the Road's Horn Blink blinks it beside the party after a warning. The Drowned Cantor's Cold Tide chills in a shown ring. The Last Herald's Rally Cry raises the attack of the monsters near it.
- Where: an ordinary Hunt, Escort, Vault or Collapse holds one a quarter of the time, from the `director` stream. It stands at one of the area's boss spots. A Hunt's first quarry can be it, and a Vault's key is on it. No Elite area, Labyrinth area or Ritual holds one.
- Not yet: their compendium entries and cards.
- Elite areas (doc 18): an Elite area fields no mini-boss. Mini-bosses appear only in an ordinary Hunt, Escort, Vault or Collapse, a quarter of the time. Monsters have no level, so a mini-boss takes its base monster's stats with its bonus on top. It stands only in its base monster's encounter. See [difficulty](18-difficulty.md#mini-bosses).

| Old layer | Mini-boss | Skill | Gimmick |
| ---|---|---|--- |
| Marches | The Bloated Reeve | Not designed | A drowned magistrate trailing Bloats. Each Bloat that bursts near it heals it. |
| Marches | The Moth-Queen | Not designed | Flies above the fight. Her swarm dims the light more with each moth. She lands only when her swarm is dead. |
| Marches | The Bell-Ringer | Toll | A Penitent who rings a hand bell. Every ten seconds the bell wakes the next pack in the area. |
| Marches | The First Keeper | Keeper's Vigil | The oldest Penitent of the Marches, with two Cantors. Kill the Cantors and the Ward stops refilling. |
| Rift Road | The Bone Quartermaster | Volley | A Hollow Archer captain. Fires volleys shown on the ground as lines. |
| Rift Road | The Shield-Oath | Close Ranks | A Shieldbearer whose pack locks shields in a wall. The wall turns as one. Flank it, or break it with magic. |
| Rift Road | The Hooked Gaoler | Not designed | A Chain Warden that hooks the bearer every few seconds and drags it toward a cage. |
| Rift Road | The Horn of the Road | Horn Blink | A Horn-Bearer that blinks from post to post. Each horn blown sends a pack. |
| Undercroft | The Tithe-Collector | Not designed | A Tithe-Taker that steals from the pack three times, then runs. Killed, it drops everything, with interest. |
| Undercroft | The Flayed Penitent | Not designed | A Flagellant who whips itself and grows with each lash. At low health it burns. |
| Undercroft | The Drowned Cantor | Cold Tide | Sings while the floor floods around it. The water slows the party until it is silenced. |
| Undercroft | The Ossuary Warden | Not designed | An Ossuary Priest with its raised dead. Its Ward holds while any of them stand. |
| Sunken Crown | The Whispering Choir | Not designed | Three Whisperers that share health. Their Dread grows when they stand together. |
| Sunken Crown | The Skulker Prince | Not designed | A Skulker that strikes the bearer from the dark, then hides. Found only by light. |
| Sunken Crown | The Gilded Champion | Not designed | A Gilded Effigy of the Old King's champion. It petrifies the ground in lines. |
| Sunken Crown | The Last Herald | Rally Cry | The Crown's last guard captain. Calls Revenant Knights from the ruins. |

## Bosses

Each of phases 1 and 2 rolls its boss from a pool of five, from the `map` stream. The phase map shows the boss's name from the start, so the player can prepare for it. Phase 3 has no boss before the Creditor. [Phases](17-phases.md#bosses) says why each boss fits its phase.

| Phase | Boss pool |
|---|---|
| 1 | The Brood Mother, the Drowned Reeve, the Lantern-Eater, the Abbess, the Drowned Choir |
| 2 | The Gatekeeper, the Siege Crew, the Bridge-Warden, the Ossuary Bishop, the Usurper |
| Parked | The Hollowed Saint, the Faceless Regent |
| 3 | The Drowned Choir, the Hollowed Saint, the Usurper, the Faceless Regent |

The tables below group the bosses by the old layer they were designed for. The pools above decide where each one fights. The Hollowed Saint and the Faceless Regent are parked: they are Hollowed, who appear only inside the walls, so no pool holds them until a phase fits them.

Every boss follows the rules the current four follow:

- It tests a setup, so preparation matters more than numbers.
- Its big moves show on the ground first. See `src/content/boss-moves.ts`.
- It changes at half health.
- It fights in the open boss field, with room to run.
- It drops its card every time.

### The Marches

| Boss | Faction | What it tests | Moves | At half health |
|---|---|---|---|---|
| The Brood Mother | Blight | Target priorities. See [enemies](07-citizen-npcs-enemies.md#in-the-game-so-far). | Lays mites. Spits acid where the bearer stands. | She and her brood go for the bearer. |
| The Drowned Reeve | Drowned | Positioning and mobility. | Pools of black water rise across the field, slowing all who stand in them. He drags Husks up from the pools. A wave rolls across the field in a line. | The pools join. Only islands stay dry. |
| The Lantern-Eater | Blight | Light and sight. | A great moth that feeds on the lantern. Each bite shrinks the bearer's light. It dives at the bearer along a line. Its dust Blinds mercs. | It puts the light out for 10 seconds at a time. Only flares, braziers and the Lamplighter's light hold. |

### The Rift Road

| Boss | Faction | What it tests | Moves | At half health |
|---|---|---|---|---|
| The Gatekeeper | Old King's guard | Armor breaking and Fall back. | Cleave, charge, slam. | Calls three soldiers. |
| The Siege Crew | Old King's guard | Ranged defense and target choice. | A ballista on the far side of the field fires bolts along lines at the bearer. Four crew reload it. With fewer crew it fires slower. Archers guard it. | The crew turn the ballista to fire chains that sweep across the field. |
| The Bridge-Warden | Old King's guard | Pushing forward, and Rally. | The field is a long bridge over the chasm. Sections fall in turn from the west, shown on the ground first. He holds the east end with a halberd sweep. | Sections fall twice as fast. |

### The Drowned Undercroft

| Boss | Faction | What it tests | Moves | At half health |
|---|---|---|---|---|
| The Abbess | Church | Interrupts, and going past her flock. | Litany, consecrated ground, judgement. | See [stages](11-stages.md#in-the-game-so-far). |
| The Ossuary Bishop | Church | Corpses. | Raises every monster body on the field as a Husk, for the fight. Bone spears rise in lines. No merc is ever raised. | He raises the field's dead as Revenants, not Husks. Consecrate and Pyre stop him. |
| The Drowned Choir | Church | Splitting damage, and the Focus shout. | Three Cantor sisters on three islands. Each heals the others. They must fall within 10 seconds of each other, or the fallen rise. | The two left alive swap places when one is nearly dead. |

### The Sunken Crown

| Boss | Faction | What it tests | Moves | At half health |
|---|---|---|---|---|
| The Hollowed Saint | Hollowed | Brave and Devout mercs, taunts, and where the bearer stands. | Dread aura, lunge, Dread nova. | She widens her aura and hunts the bearer. |
| The Usurper | Hollowed | Buffs and the party's strongest merc. | A Hollowed noble in the Old King's broken crown. He takes the party's buffs for himself, and copies the last skill the strongest merc used. | He takes a merc's mind for 6 seconds at a time. It fights for him. |
| The Faceless Regent | Hollowed | Light, and reading the field. | Splits into four images. Only the real one casts a shadow from the lantern. Images that are struck burst in Dread. | The images stop casting shadows. Only Sear, Flare or the Medium shows the real one. |

### What the engine needs

- **Rolled bosses:** a boss pool per phase, 1 to 3, picked from the `map` stream and shown on the map.
- **Field changes:** rising water, falling floor sections and darkness, as zones and warnings that change over a fight.
- **Linked units:** health shared between units, and units that must die together.
- **Mind control:** a merc fighting for the other side for a while. The Creditor's final fight already turns mercs.
- **Copied skills:** a boss using a merc's skill. Skills already run on any unit.

## Order to build in

1. Area effects. They change every fight at once, with no new art. They are built. See [difficulty](18-difficulty.md#area-effects).
2. Ranged monsters: the Hollow Archer and the Penitent Slinger. They give Rampart, Bastion and Veil a use.
3. The Shieldbearer, the Bloat and the Horn-Bearer. Each needs only a small new rule.
4. Mini-bosses with skills, one per old layer first. Seven are built.
5. The second boss of each pool: the Drowned Reeve, the Siege Crew, the Ossuary Bishop and the Usurper.
6. Flyers, thieves, hidden units, and the rest of each pool.

## Art

Each new monster needs a figure. The rig already draws paper figures on a skeleton. Most new monsters can reuse a figure with one large added shape, as the merc design asks:

| Monster | Built on | Added shape |
|---|---|---|
| Hollow Archer | Hollow soldier | A long bow |
| Hollow Shieldbearer | Hollow soldier | A tower shield taller than it |
| Horn-Bearer | Hollow soldier | A curled horn |
| Chain Warden | Hollow soldier | A hook on a long chain |
| Penitent Slinger, Tithe-Taker, Confessor, Flagellant | Penitent | A sling, a sack, a chain, a whip |
| Ossuary Priest, Whisperer | Cantor | A bone staff, a veil |
| Bloat, Carrion Moth | Crawler | A swollen body, wings |
| Drowned Wailer, Revenant Knight | Husk, Hollow soldier | Drawn pale and see-through |
| Gilded Effigy | Hollow soldier | Drawn in gold, with a crown |

## Monsters for the pairs

Each encounter fields one pair: a large monster and a small one. The phases have 8, 8 and 16 encounters, so 32 encounters and 64 monsters in all, and no monster serves two encounters. See [difficulty](18-difficulty.md#monster-pairs) for the pairs and how areas form from them, and [phases](17-phases.md#encounters) for the encounters.

### Large and small

- **Stats:** monsters have no level. Each monster's stats are written for its phase, inside its phase's band in [stat bands](18-difficulty.md#stat-bands). A large monster is drawn 1.5 times larger and costs 8 threat.
- **Large:** one signature ability each. It calls 2 of its encounter's small monsters every 12 seconds while aware, up to 6 alive at once.
- **Small:** at most one simple trait. Some only attack.
- **Elites:** monsters roll no affixes. An elite large monster keeps its stat boost, and an Elite area rolls extra area effects instead. See [Elite areas](18-difficulty.md#elite-areas) and [the rating](18-difficulty.md#the-rating).
- **Built and designed:** 20 monsters in the game and 12 designed above serve as pairs. The Tithe-Taker moves to phase 1's Tithe Barn. The Blight Mound buds Seam Grubs, the Siege Captain's banner helps any monster near it, the Hollowed Noble grows on its Courtiers' deaths, and the Ossuary Priest raises Bone Thralls.
- **Left out:** the Horn-Bearer and horn posts stay in the Alarmed mutator and the Horn of the Road. Bosses and mini-bosses keep their own uses.

### New monsters

The first 7 come from the first draft of [difficulty](18-difficulty.md). The other 32 are new for the 8 encounters a phase.

| Monster | Faction | Encounter | Size | What it does | Element | What answers it |
|---|---|---|---|---|---|---|
| Gibbet Keeper | Old King's guard | Burned Village | Large | A hooded executioner with a great axe. Its chop lands along a 3 tile line, shown first. It calls Husks up from the gallows. | Neutral | Stepping off the line, killing it before its Husks pile up. |
| Rotwood | Blight | Blighted Wood | Large | A dead tree walking under the Blight. Roots burst along a line toward the bearer, shown first, and hold whoever they catch for 2 seconds. Mites drop from it when struck. | Venom | Fire, ranged mercs, keeping the bearer off its lines. |
| Blight Mound | Blight | Blight Seam | Large | A heap of Blight grown into the rock. It does not move. It spits Venom at 6 tiles and buds a Seam Grub every 4 seconds. | Venom | Breaking it first, area damage for the grubs. |
| Siege Captain | Old King's guard | Siege Lines | Large | Plants a war banner as it wakes. Monsters within 5 tiles of the banner deal 20% more damage. The banner breaks as a horn post does. | Neutral | Breaking the banner, pulling the Pikemen away from it. |
| Hollow Halberdier | Old King's guard | Barracks | Large | A tall soldier whose halberd sweeps a half circle 2.5 tiles deep, shown first, and knocks back whoever it hits. | Neutral | Flanking, ranged mercs, Fall back. |
| Censer-Bearer | Church | Cathedral of the Seal | Large | Swings a great censer. Its smoke fills 3 tiles around it and moves with it. Shots and spells from outside the smoke cannot target those inside. | Radiant | Melee mercs in the smoke, killing it first. |
| Hollowed Noble | Hollowed | Palace Plazas | Large | A mad courtier in rotten finery. Each Courtier that dies within 6 tiles of it gives it 10% more attack, for the rest of the area. | Occult | Killing it first, or pulling the Courtiers away from it. |
| Grave Gorger | Blight | Carrion Field | Large | A Blight beast swollen on the war dead. Every 8 seconds it eats a body within 3 tiles and heals 15% of its health. | Venom | Tearing bodies apart, Consecrate, Pyre, burst damage. |
| Tithe Bailiff | Church | Tithe Barn | Large | The Church's bailiff with a ledger and a cudgel. Every 10 seconds it marks a merc, shown over it. The marked merc deals 30% less damage until it hits the Bailiff. | Radiant | The marked merc hitting it, ranged mercs. |
| Drowned Miller | Drowned | Mill Weir | Large | Rolls its millstone along a 6 tile line, shown first. The stone knocks back whoever it hits. | Spectral | Stepping off the line, elemental gear. |
| Weir Leech | Drowned | Mill Weir | Small | Its bite slows a merc by 20% for 2 seconds. | Venom | Cleanse, area damage. |
| Hollow Pikeman | Old King's guard | Siege Lines | Small | Only attacks, with a pike that reaches 2 tiles. | Neutral | Armor, a Vanguard in front. |
| Bone Thrall | Church | Necropolis | Small | A skeleton of the necropolis. Only attacks. | Neutral | Area damage, Consecrate. |
| Seam Grub | Blight | Blight Seam | Small | A pale grub of the rock. Only attacks. | Venom | Area damage. |
| Kiln Brute | Old King's guard | Ember Kilns | Large | Hurls a pot of slag at a 2 tile circle, shown first. The circle burns for 5 seconds. | Fire | Frost gear, not standing in it. |
| Ember Husk | Old King's guard | Ember Kilns | Small | A stoker burned at the kilns. Its hits Burn. | Fire | Frost gear, Cleanse. |
| Beacon Keeper | Old King's guard | Signal Towers | Large | Lights a beacon as it wakes. Every 10 seconds while the beacon burns, the nearest unaware pack wakes and marches in. The beacon breaks as a horn post does. | Neutral | Breaking the beacon, the Heralds priority. |
| Hollow Runner | Old King's guard | Signal Towers | Small | Moves 50% faster than a soldier and goes for the bearer. Only attacks. | Neutral | Snare, Pin Down, Guard stance. |
| Pyre Monk | Church | Plague Pits | Large | Every 6 seconds it lights a body within 6 tiles. The body burns in a 2 tile circle for 5 seconds. | Fire | Tearing bodies apart, keeping off the bodies. |
| Gravedigger | Church | Plague Pits | Small | Digs the pits with a shovel. Only attacks. | Neutral | Area damage. |
| Bilge Rat | Drowned | Flooded Cellars | Small | Swarms through the water. Only attacks. | Venom | Area damage. |
| Chain Acolyte | Church | Sunken Streets | Small | A novice of the Confessors with a short chain. Only attacks. | Radiant | Area damage, a Vanguard in front. |
| Hollow Crossbowman | Old King's guard | Barracks | Small | Its bolt flies along a line, shown first, and hits every merc on it. | Neutral | Stepping off the line, Rampart. |
| Drowned Diver | Drowned | Cistern | Large | Sinks into water and rises under a merc 2 seconds later, shown as a ring first. It knocks the merc down. | Spectral | Dry ground, leaving the ring, elemental gear. |
| Cistern Eel | Drowned | Cistern | Small | Its bite Shocks. | Storm | Staying out of the water, Storm resist. |
| Inquisitor | Church | Scriptorium | Large | Every 10 seconds it brands a merc, shown over it. For 6 seconds the branded merc takes 30% more damage. | Radiant | Cleanse, pulling the branded merc back, killing it first. |
| Scribe | Church | Scriptorium | Small | Throws ink. Its hits Blind for 1 second. | Radiant | Cleanse, area damage. |
| Hollowed Butcher | Hollowed | Hollowed Market | Large | Throws a cleaver along a 5 tile line, shown first. Whoever it hits bleeds. | Occult | Stepping off the line, Cleanse. |
| Hollowed Urchin | Hollowed | Hollowed Market | Small | Small and quick, and goes for the bearer. Only attacks. | Occult | Guard stance, area damage. |
| Hollowed Courtier | Hollowed | Palace Plazas | Small | A Hollowed of the court. Only attacks. | Occult | Area damage. |
| Royal Guardsman | Old King's guard | Throne Halls | Small | A guard of the throne in a plumed helm. Only attacks. | Neutral | Armor breaking, area damage. |
| Seal Zealot | Church | Cathedral of the Seal | Small | Runs at the bearer. Only attacks. | Radiant | Guard stance, Intercept. |
| Crypt Shade | Old King's guard | Royal Crypts | Small | A dead guard so faded it is Spectral. Neutral hits lose a third. | Spectral | Elemental gear, Radiant. |
| Kennel Beast | Hollowed | Royal Kennels | Large | Leaps at the bearer from up to 6 tiles. It lands in a 1.5 tile circle shown first. | Occult | Moving the bearer, Guard stance, Intercept. |
| Hollowed Hound | Hollowed | Royal Kennels | Small | Quick. Only attacks. | Occult | Snare, area damage. |
| Royal Armorer | Old King's guard | Armory | Large | Every 8 seconds it gives the nearest monster 20 more armor, up to 60 a monster. | Neutral | Killing it first, spells, Sunder. |
| Hollow Squire | Old King's guard | Armory | Small | Carries spare blades. Only attacks. | Neutral | Area damage. |
| Reliquary Bearer | Church | Reliquary | Large | While it lives, monsters within 6 tiles cannot fall below 1 health. | Radiant | Killing it first, pulling monsters away from it. |
| Chorister | Church | Reliquary | Small | Every 3 seconds it heals the nearest monster 3% of its health. | Radiant | The Casters priority, area damage. |

### Art for the pairs

| Monster | Built on | Added shape |
|---|---|---|
| Gibbet Keeper | Hollow soldier | A hood and a great axe |
| Rotwood | Dead tree | Legs of roots |
| Blight Mound | Crawler | A swollen heap with no legs |
| Siege Captain | Hollow soldier | A tall banner |
| Hollow Halberdier | Hollow soldier | A halberd taller than it |
| Censer-Bearer | Penitent | A censer on a long chain |
| Hollowed Noble | the Hollowed | A high collar and a long coat |
| Grave Gorger | Crawler | A swollen belly and tusks |
| Tithe Bailiff | Penitent | A ledger and a cudgel |
| Drowned Miller | Husk | A millstone on its back |
| Weir Leech | Crawler | A long flat body, no legs |
| Hollow Pikeman | Hollow soldier | A pike twice its height |
| Bone Thrall | Husk | Drawn as bare bones |
| Seam Grub | Mite | A pale, ringed body |
| Kiln Brute | Hollow soldier | A leather apron and a slag pot |
| Ember Husk | Husk | Drawn charred, with embers |
| Beacon Keeper | Hollow soldier | A torch on a pole |
| Hollow Runner | Hollow soldier | No armor, a short spear |
| Pyre Monk | Cantor | A hood and a torch |
| Gravedigger | Penitent | A shovel |
| Bilge Rat | Mite | A long tail |
| Chain Acolyte | Penitent | A short chain |
| Hollow Crossbowman | Hollow soldier | A crossbow |
| Drowned Diver | Husk | A diving helm |
| Cistern Eel | Crawler | A long body with no legs, drawn pale |
| Inquisitor | Cantor | A tall hat and a brand iron |
| Scribe | Penitent | A quill and an ink pot |
| Hollowed Butcher | the Hollowed | An apron and a cleaver |
| Hollowed Urchin | the Hollowed | Drawn small |
| Hollowed Courtier | the Hollowed | A ruff |
| Royal Guardsman | Hollow soldier | A plumed helm |
| Seal Zealot | Penitent | A seal on a cord |
| Crypt Shade | Husk | Drawn pale and see-through |
| Kennel Beast | Crawler | Drawn large, with a collar |
| Hollowed Hound | Crawler | A collar |
| Royal Armorer | Hollow soldier | A hammer and an anvil on its back |
| Hollow Squire | Hollow soldier | A bundle of blades |
| Reliquary Bearer | Cantor | A reliquary box on its back |
| Chorister | Penitent | A candle |
