# Phases

Draft for the maintainer's review. The three phases of the story run, the encounters in each, the Labyrinth areas, the Events, and which boss stands at the end of each phase. It follows the decision "Three phases, act 3 style" in `docs/roadmaps/writbearer/GOAL.md` (2026-12-01), which replaces parts of "Four phases and run length" (2026-11-30). Sections marked "Draft 2026-12-01, for review" are revised by that decision.

## Summary

Draft 2026-12-01, for review.

| Phase | Setting | Ground | Encounters | Ends at |
|---|---|---|---|---|
| 1 | The outskirts and the approach: the surface, up to the rim of the Hollow. | Earth | 8 | A boss from Brood Mother, Drowned Reeve, Lantern-Eater, Abbess |
| 2 | The exterior of the capital: the chasm walls and the ground outside the city walls. | Rock | 8 | A boss from `Gatekeeper`, Siege Crew, Bridge-Warden, Ossuary Bishop |
| 3 | The interior of the capital and the palace: the streets, cellars, cloisters, palace and cathedral over the tomb. | Flagstone | 16 | The Creditor's tomb |

- **Run length:** 45 to 60 minutes, so 15 to 20 minutes a phase. See [run length](01-overview.md#run-length).
- **Areas:** 8 areas a phase, the layer map's 8 columns. A phase has 5 fight areas on a typical path.
- **Shapes:** phases 1 and 2 end at a boss in column 8. Phase 3 has the shape act 3 has in Aghanim's Labyrinth: a Waystation in column 1, fights in columns 2 to 6, a Camp in column 7 and the tomb in column 8. See [phase 3 and the tomb](#phase-3-and-the-tomb).
- **Labyrinth and Events:** the Labyrinth is a kind of map area, not an objective. It stands in dedicated columns. Events lead on from fight areas in dedicated columns. See [Labyrinth areas](#labyrinth-areas) and [Events](#events).
- **Old layers:** the Marches, the Rift Road, the Drowned Undercroft and the Sunken Crown are not phases. Their monsters, bosses and looks are the material the encounters draw on.
- **At 10 areas:** this doc designs for 8 areas a phase. fit-final may set 10. See [at 10 areas](#at-10-areas).

## How the Labyrinth does it

Aghanim's Labyrinth (Continuum Conundrum) is the model. Only its structure is used here, not its rooms or names.

- Each room is a fixed encounter: an enemy roster, a spawn style and a map. Enemies are placed, come in waves, or are fed by a captain.
- Each depth draws from its own pool of rooms. Some rooms come back at a later depth, harder.
- The act's boss is shown at the start of the act, so the team can prepare.
- A rest room with all shops stands before acts 2 and 3 and before the final boss.

This game maps those parts as follows.

| Labyrinth | This game |
|---|---|
| Room | Encounter: a name, a monster pair, a terrain look and a layout. |
| Act | Phase, with its own pool of encounters. |
| Depth bands | An encounter may open only from a given column. |
| Boss statue at the act's start | The boss's name on the layer map, as now. |
| Rest room | The Waystation at the top of phases 2 and 3. |
| Trap room | A Labyrinth area. See [Labyrinth areas](#labyrinth-areas). |
| Event room | An Event. See [Events](#events). |

## Phases

### Phase 1: the outskirts and the approach

The bearer leaves the Guild House and walks the old king's road toward the Hollow. The land near the rim is dying. The Blight spreads through the woods, the drowned walk out of the flooded fens, and the Church's first keepers watch the road.

- **Where:** the surface, from the Guild House to the rim of the chasm. Draws on the Marches.
- **Ground:** earth. Blossoms 2. Water 1 to 2. No embers.
- **Factions:** Blight, the drowned, the Church's first keepers. A few Hollow soldiers from the third column.
- **Elite affixes:** 1.

### Phase 2: the exterior of the capital

The road goes down the chasm walls to the sunken city. The Old King's guard holds every terrace and bridge, and their siege lines face the city gate. Outside the walls lies the capital's necropolis, still kept by the Church.

- **Where:** the chasm walls and the ground outside the city walls. Draws on the Rift Road, with the Church's dead from the Undercroft.
- **Ground:** rock. The Necropolis is flagstone. Embers 2 to 3. Blossoms 1. No water.
- **Factions:** the Old King's guard first. The Blight in the walls. The Church at the necropolis.
- **Elite affixes:** 2.

### Phase 3: the interior of the capital and the palace

Draft 2026-12-01, for review.

Inside the walls the city is flooded and dark. The Church keeps its seal in the cloisters, the drowned fill the cellars, and the first of the Hollowed hunt in the streets. Deeper in, the palace and the cathedral stand over the Creditor's tomb. The Hollowed rule the ruins, the Old King's statues wake, and the Church makes its last stand at the seal. The phase ends at the tomb, where the seal breaks.

- **Where:** the streets, cellars and cloisters inside the walls, then the palace, the cathedral and the royal crypts. Draws on the Drowned Undercroft and the Sunken Crown.
- **Ground:** flagstone. Water 1 to 3. Embers 0 to 2. Blossoms 1 to 2.
- **Factions:** the Church and the drowned first. The Hollowed from column 3. The Old King's guard in the barracks and the palace. The Church again at the cathedral.
- **Elite affixes:** 3.

## Encounters

Each Fight, Elite or Ambush area is an encounter, as each room is in the Labyrinth. An encounter sets four things:

- **Name:** shown on the map and the signpost.
- **Pair:** one large monster and one small one, in [monster pairs](18-difficulty.md#monster-pairs). A monster belongs to one encounter and appears in no other. `src/gen/stage/packs.ts` keys each `FACTIONS` row by encounter instead of by layer. The monsters' own `from` gates go: the encounter's opening column is the only gate.
- **Look:** the ground kind, the patch counts and the props.
- **Layout:** a ground plan from `src/gen/fields.ts`.

Draft 2026-12-01, for review. Phases 1 and 2 have 8 encounters each. Phase 3 has 16, the old phase 3 and phase 4 pools together. That is 32 encounters in all, as before. Nothing is cut. The roll never reads the pool's size. The first 5 of phases 1 and 2 are the themes approved on 2026-11-30. The rest are new. The pool is meant to grow, as the Labyrinth's does. An encounter whose monsters are not all built fields stand-ins. See [before a pair is built](18-difficulty.md#before-a-pair-is-built).

The Labyrinth is no longer an objective, so no encounter lists it. A Labyrinth area still takes an encounter's look. See [Labyrinth areas](#labyrinth-areas).

Objectives by phase:

| Objective | Phases |
|---|---|
| Hunt, Horde, Vault, Ambush | All |
| Escort | 1 and 2 |
| Collapse | 2 |
| Ritual | 3 |

This keeps the old limits: Escort in the Marches and the Rift Road, Collapse on the Rift Road, Ritual from the Undercroft down.

### Phase 1 encounters

| Encounter | Opens | Pair (large, small) | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Burned Village | Column 2 | Gibbet Keeper, Husk | Earth. Burned house walls, rubble, gibbets. 1 water. | Ruins (new) | Hunt, Horde, Escort, Ambush |
| Blighted Wood | Column 2 | Rotwood, Mite | Earth. Dense dead trees. 2 blossoms. | Grove, dense | Hunt, Horde, Vault, Ambush |
| Drowned Fen | Column 2 | Drowned Wailer, Bloat | Earth. 3 to 4 water, dead reeds as dead trees. | Grove, sparse | Hunt, Escort, Vault |
| Pilgrim Road | Column 2 | Cantor, Penitent Slinger | Earth. Wayside altars, candles, banners, pikes along the road. | Grove, sparse | Hunt, Horde, Escort, Vault |
| The Rim | Column 4 | Chain Warden, Hollow soldier | Earth at the edge of the chasm. Chasm cells, few trees. | Bridges | Hunt, Horde, Ambush |
| Carrion Field | Column 2 | Grave Gorger, Carrion Moth | Earth. An old battlefield of the Old King's war: broken carts and pikes as rubble, few dead trees. 1 blossom. | Grove, sparse | Hunt, Horde, Vault, Ambush |
| Tithe Barn | Column 2 | Tithe Bailiff, Tithe-Taker | Earth. The Church's barns and granaries as house walls, hay as rubble, eye banners. | Ruins (new) | Hunt, Horde, Escort, Vault |
| Mill Weir | Column 3 | Drowned Miller, Weir Leech | Earth. A flooded mill race: 3 water in a line, the mill's walls, dead reeds as dead trees. | Grove, sparse | Hunt, Escort, Vault, Ambush |

- **Boss fields:** the Brood Mother and the Lantern-Eater fight in the Blighted Wood's look. The Drowned Reeve fights in the Drowned Fen's. The Abbess fights in the Pilgrim Road's, at a roofless abbey.
- **The Rim** is the first view down into the Hollow, so it opens late in the phase.
- **New:** the Carrion Field gives the Blight a second encounter, the Tithe Barn the Church, and the Mill Weir the drowned.

### Phase 2 encounters

| Encounter | Opens | Pair (large, small) | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Cliff Terraces | Column 2 | Hollow Shieldbearer, Hollow Archer | Rock. Stone pillars. 2 to 3 embers as the guard's watch fires. | Cavern | Hunt, Horde, Escort, Collapse |
| Chasm Bridges | Column 2 | Rift Vulture, Crawler | Rock islands over the chasm. | Bridges | Hunt, Escort, Collapse |
| Siege Lines | Column 3 | Siege Captain, Hollow Pikeman | Rock and earth. Palisades of pikes, horn posts, rubble. | Ruins (new) | Hunt, Horde, Vault, Ambush, Escort |
| Necropolis | Column 2 | Ossuary Priest, Bone Thrall | Flagstone. Tomb walls in rows, candles, altars. | Halls | Hunt, Horde, Vault |
| Blight Seam | Column 4 | Blight Mound, Seam Grub | Rock. Ragged walls, few pillars, 1 ember. | Cavern | Hunt, Horde, Vault, Ambush |
| Ember Kilns | Column 2 | Kiln Brute, Ember Husk | Rock. The guard's forges in the chasm wall: 3 to 4 embers, stone pillars, slag as rubble. | Cavern | Hunt, Horde, Vault, Collapse |
| Signal Towers | Column 3 | Beacon Keeper, Hollow Runner | Rock ledges with watch towers: braziers on pillars, the guard's banners. 1 ember. | Bridges | Hunt, Escort, Ambush |
| Plague Pits | Column 3 | Pyre Monk, Gravedigger | Rock and earth outside the walls. Burial pits as chasm cells, altars, candles, 2 embers as pyres. | Ruins (new) | Hunt, Horde, Vault, Ambush |

- **Boss fields:** the `Gatekeeper` and the Siege Crew fight in the Siege Lines' look, before the city gate. The Bridge-Warden fights on his bridge, in the Chasm Bridges' look. The Ossuary Bishop fights in the Necropolis.
- **The Signet** of the Old King is found here. See [regalia](#regalia).
- **New:** the Ember Kilns and the Signal Towers are the guard's. The Plague Pits are the Church's, where the capital burns its dead outside the walls.

### Phase 3 encounters

Draft 2026-12-01, for review.

Phase 3 rolls from 16 encounters. The first 8 are the old phase 3's, the interior of the capital. The last 8 are the old phase 4's, the palace. Fights stand in columns 2 to 6, so the opening columns change: the interior opens first, the palace from column 4 and the way down to the tomb in column 6. Nothing is cut.

| Encounter | Opens | Pair (large, small) | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Flooded Cellars | Column 2 | Drowned Bell, Bilge Rat | Flagstone. 3 to 4 water. Broken barrels as rubble. | Cavern | Hunt, Horde, Vault, Ritual |
| Cloister | Column 2 | Flagellant, Penitent | Flagstone. Altars on blood sigils, candles, eye banners. | Halls | Hunt, Horde, Ritual |
| Sunken Streets | Column 2 | Confessor, Chain Acolyte | Flagstone. Broad streets between broken houses. 2 water. | Ruins (new) | Hunt, Horde, Vault, Ambush |
| Cistern | Column 2 | Drowned Diver, Cistern Eel | Flagstone. 4 to 5 water between rows of pillars. | Halls | Hunt, Vault, Ambush, Ritual |
| Scriptorium | Column 2 | Inquisitor, Scribe | Flagstone. Desks and shelves as rubble, candles, eye banners. | Halls | Hunt, Horde, Ritual |
| Barracks | Column 3 | Hollow Halberdier, Hollow Crossbowman | Flagstone. Pillared halls, weapon racks as rubble. | Halls | Hunt, Horde, Vault |
| Hollowed Market | Column 3 | Hollowed Butcher, Hollowed Urchin | Flagstone. Stalls as house walls, 1 water. Few braziers. | Ruins (new) | Hunt, Horde, Vault, Ambush |
| Royal Kennels | Column 3 | Kennel Beast, Hollowed Hound | Flagstone yards. Kennel walls, straw as rubble, dead trees. | Ruins (new) | Hunt, Horde, Ambush |
| Hollowed Warrens | Column 4 | Whisperer, the Hollowed | Flagstone and rubble. Few braziers, so less light. | Cavern | Hunt, Ambush, Ritual |
| Palace Plazas | Column 4 | Hollowed Noble, Hollowed Courtier | Flagstone. Wide plazas, fallen statues as rubble. 1 to 2 embers. | Ruins (new), open | Hunt, Horde, Vault, Ambush |
| Throne Halls | Column 4 | Gilded Effigy, Royal Guardsman | Flagstone. Pillared halls, banners of the Old King. | Halls | Hunt, Vault |
| Dark Gardens | Column 4 | Skulker, Crown-Moth | Flagstone paths, dead trees, 2 water. Few braziers. | Grove | Hunt, Horde, Ambush |
| Armory | Column 4 | Royal Armorer, Hollow Squire | Flagstone. Pillared halls, weapon racks as rubble, 2 embers as forges. | Halls | Hunt, Horde, Vault |
| Cathedral of the Seal | Column 5 | Censer-Bearer, Seal Zealot | Flagstone. Altars, candles, eye banners, blood sigils. | Halls | Hunt, Horde, Ritual |
| Reliquary | Column 5 | Reliquary Bearer, Chorister | Flagstone. Shelves of relics, altars on blood sigils, candles. | Halls | Hunt, Vault, Ritual |
| Royal Crypts | Column 6 | Revenant Knight, Crypt Shade | Flagstone. Tomb walls, sarcophagi as rubble, candles. | Halls | Hunt, Vault, Ritual |

- **Opening columns:** column 2 offers 5 encounters, column 3 offers 8, column 4 offers 13, column 5 offers 15 and column 6 offers 16. A column of 2 or 3 rooms never runs short.
- **Moved from the old pools:** the Palace Plazas, Throne Halls, Dark Gardens and Armory open at column 4 (they were column 2 or 3). The Cathedral of the Seal opens at column 5 (was 2). The Reliquary opens at column 5 (was 4). The Royal Crypts open at column 6 (was 5), since they are the way down to the tomb. The Royal Kennels open at column 3 (was 2).
- **Boss fields:** none. The old phase 3 bosses lose their place; see [open choices](#open-choices).
- **The Scepter and the Crown** of the Old King are found here. See [regalia](#regalia).
- **New:** the Cistern is the drowned's and the Scriptorium the Church's. In the Hollowed Market the Hollowed first hunt the streets, from column 3. The Royal Kennels are the Hollowed's, the Armory the guard's, and the Reliquary the Church's last relics before the seal.

### Other areas

- **Camps and Towns** take no encounter. They use the phase's ground and its plainest look: the look of the phase's first encounter, with no enemies.
- **Waystations** stand at the top of phases 2 and 3. Phase 1 begins at the Guild House.
- **Towns** stay in phases 1 and 2 only.
- **Events** are no longer areas. See [Events](#events).

## Choosing an area's encounter

Encounters are rolled with the layer map, from the `map` stream, after its last existing draw (`rollMutators`). The draws before it do not move, so every saved and shared seed keeps its map (`src/gen/CLAUDE.md`).

An area's objective follows its encounter's theme: the encounter is chosen first, and the objective comes from its list (maintainer, 2026-12-01). The map draws before the encounter roll stay as they are, so the objective the map rolled is kept when the encounter lists it.

For each column, from the first to the last, and for each Fight, Elite or Ambush room in it:

1. Start from the phase's pool: every encounter open at this column. An Ambush room takes only encounters that list Ambush, since the room is laid as a Camp before the roll. A Silence room takes any.
6. Fit the objective to the encounter. If the encounter lists the room's objective, keep it. Otherwise pick one of the encounter's objectives that the depth allows (`objectivesFor`), each with the same weight, then roll the room's challenge again and drop the mutators the new objective does not allow, picking replacements from what it allows. Every encounter lists Hunt, so a fit always exists. The opening Hunt of the run stays a Hunt.
2. Remove every encounter already given to a room on any path into this one. No walked path meets an encounter twice.
3. Remove every encounter already given to another room of this column. A column's choices never show the same encounter twice.
4. Pick one of what is left, each with the same weight.
5. If nothing is left, put back what step 3 removed and pick again. If still nothing is left, put back what step 2 removed, the encounter seen longest ago on the path first.

- **Twice on a map:** an encounter may stand twice on one phase's map, in two columns no path joins.
- **Openers:** column 1 and 2 rooms roll like any other, so no phase always opens on the same encounter.
- **A growing pool:** the rule never counts the pool. A new encounter is one more entry in its phase's list, with an opening column and its objectives. The roll takes it as it is. A larger pool only makes step 5 rarer.
- **Pool of 8:** a path in phases 1 and 2 crosses at most 7 fight areas, so steps 2 and 3 alone rarely empty a pool of 8. Only Ambush rooms roll from a smaller pool.
- **Pool of 16:** a path in phase 3 crosses 5 fight areas, so steps 2 and 3 never empty it. Column 2 is the narrowest: 5 encounters are open, and a column holds 2 or 3 rooms.
- **Labyrinth areas:** they roll an encounter by steps 1 to 4, skipping the objective fit. See [Labyrinth areas](#labyrinth-areas).
- **Seeds:** a new encounter changes the rolls of seeds made before it. Three-phases records the pool's order in its outcome, as it does for boss pools.

The map and the signpost show the encounter's name next to the objective, as the Labyrinth's outposts show a room's name.

### At 10 areas

- **Repeat rule:** a 10-column path holds up to 9 fight areas, one more than the pool. Step 5 puts back the encounter seen longest ago, so a long path meets one encounter twice, far apart.
- **Opening columns:** each encounter's column moves to round(column × 10 / 8). Column 4 becomes 5, column 5 becomes 6, column 6 becomes 8. Phase 3 fights then run in columns 2 to 8.

## Bosses

Draft 2026-12-01, for review.

Each of phases 1 and 2 rolls its boss from a pool of 4, from the `map` stream, as now. The layer map shows its name from the start. Phase 3 has no pool: its last column is the Creditor's tomb. With two pools of 4, a run has 16 boss orders.

| Boss | Phase | Why it fits |
|---|---|---|
| The Brood Mother | 1 | A Blight boss of the woods, and the simplest test: target priorities. |
| The Drowned Reeve | 1 | A drowned magistrate of the flooded fens on the surface. |
| The Lantern-Eater | 1 | A Blight moth. It teaches the lantern early, before the dark phases. |
| The Abbess | 1 | The Church's first keepers watch the road. She is their abbess, at a roofless abbey on the pilgrim road. |
| The `Gatekeeper` | 2 | Holds the city gate, the end of the exterior. |
| The Siege Crew | 2 | The guard's ballista on the siege lines before the gate. |
| The Bridge-Warden | 2 | His field is a bridge over the chasm, the middle of the Rift Road. |
| The Ossuary Bishop | 2 | The capital's dead lie outside its walls, in the necropolis he keeps. |

- **Parked bosses:** the Drowned Choir, the Hollowed Saint, the Usurper and the Faceless Regent have no phase. Their fate is an [open choice](#open-choices). Until the maintainer picks, they stay in the code and the bestiary.
- **Field look:** each boss field takes the look of the encounter named in its phase's section.
- **Built today:** the Brood Mother, the `Gatekeeper`, the Abbess and the Hollowed Saint. `resolveBoss` falls back to the first built boss of a pool. Phase 1 holds two built bosses and phase 2 holds the `Gatekeeper`.
- **Pools in code:** `POOLS` in `src/content/bosses/index.ts` becomes two pools of 4. The order of ids inside a pool decides old seeds' rolls, so three-phases records the change in its outcome.
- **Endless:** rolls its boss from the 8 above and the 4 parked bosses, as now. See [endless](18-difficulty.md#endless).

## Phase 3 and the tomb

Draft 2026-12-01, for review.

Phase 3 begins at the last Waystation and ends at the tomb. It has no boss, so it gives no legendary. A story run gives 3 legendaries: the start and the bosses of phases 1 and 2. See [open choices](#open-choices).

| Column | What stands there |
|---|---|
| 1 | The last Waystation: the paymaster, the vault, the consumables stall. The last chance to pay wages. |
| 2 to 6 | Fight areas, each rolled from phase 3's 16 encounters, by the [opening columns](#phase-3-encounters). Labyrinth areas and Events may stand here. |
| 7 | A Camp, as before every boss. The bearer's dreams of the tomb are clearest here. |
| 8 | The Creditor's tomb, the closed chamber of [the final fight](10-lore.md#the-final-fight). |

- **The way in:** the last area of column 7 has a stair down, between two braziers, as a boss field's way down. It is open from the start.
- **Why no boss:** the Creditor is the phase's boss. The party's fight in phase 3 is the way through its 5 fight areas, with 3 affixes on every elite.
- **At 10 areas:** columns 2 to 8 are fight areas, column 9 is the Camp, column 10 is the tomb.

## Labyrinth areas

Draft 2026-12-01, for review.

A Labyrinth area is a kind of map area, as a Trap room is in Aghanim's Labyrinth. It is not an objective, and no encounter rolls it. Its floor is the maze of `src/gen/stage/maze.ts`, with traps and no enemies. It is optional: the other choice at the same branch is a fight.

### Aghanim's rule

- Trap rooms are offered at depths 1-2 to 1-4, 2-1 to 2-4 and 3-1 to 3-3. Never at the run's first depth.
- Each depth offers 2 rooms. One may be a Trap room, so the other is a fight.
- A Trap room always gives the elite reward, with chests on the course and bonus gold for no deaths and for no damage.

### Columns

| Phase | Labyrinth columns | Why |
|---|---|---|
| 1 | 2 to 5 | Column 1 is the run's first depth, so no Labyrinth. Column 6 is the last fight before the Camp and the boss. |
| 2 | 2 to 5 | Column 1 is the Waystation. Column 6 stays a fight. |
| 3 | 3 to 5 | Act 3 has 3 depths, so 3 columns. Column 2 stays a fight, and column 6 leads to the Camp. |

- **Count:** 11 Labyrinth columns in a run (4, 4 and 3), the same as Aghanim's 11 trap depths.
- **Rooms:** a Labyrinth column holds at most 1 Labyrinth area for every 2 rooms. A column of 3 rooms holds at most 1.

### The map guarantees a way in

- **Rule:** at every branch that leads into a Labyrinth column, at least one exit is a Labyrinth area and at least one exit is not. A branch is an area, or an Event that holds the road choice. Dedicated columns always hold at least 2 rooms.
- **Why every path reaches one:** each path crosses every Labyrinth column through some branch. Every such branch offers a Labyrinth area, so a party can take one in every Labyrinth column. Taking it stays optional.
- **Joins:** where two parents share an exit room, that room counts for both. The map marks the rooms shared by two parents first, to keep the number of Labyrinth areas low.
- **When the rule cannot hold:** the generator re-rolls the column. A map that fails after 20 re-rolls is a bug.
- **Draw order:** the Labyrinth marks draw after the encounter roll, from the `map` stream. The draws before it do not move, so every saved and shared seed keeps its map.

### Reward

- **Offer:** the elite-tier offer, as an Elite area gives. Every living merc picks 1 of 3 cards.
- **Level:** the area's level, since a Labyrinth area is a fight-area kind that gives one. See [experience per area](18-difficulty.md#experience-per-area).
- **Chest:** the area's chest, as now.
- **Bonus gold (proposed):** 50% of the road gold more for no merc death, and 25% more for no trap hit on the party.
- **No effects:** it rolls no area effects and no mutators. It fields no monsters.

### Its look

- **Pick:** a Labyrinth area picks an encounter by the roll's steps 1 to 4: open at its column, not on a path into it, not in its column, picked at random. It skips the objective fit, since no encounter lists the Labyrinth.
- **Take:** only the encounter's look: ground kind, patch counts and props. The maze replaces its layout. The pair is not fielded.
- **Count as seen:** the encounter counts as given to this room in later steps, so a path does not see the same look twice.
- **Boss and mini-boss:** none stand here.

## Events

Draft 2026-12-01, for review.

An Event follows Aghanim's event rooms. It never replaces a challenge room and the player cannot pick it. It appears between rooms at random, and its list is gated by phase. No Event is guaranteed.

### Columns and chance

| Phase | Source columns | Chance per fight area | Expected Events on a path |
|---|---|---|---|
| 1 | 2 to 5 | 20% | 0.8 |
| 2 | 2 to 5 | 20% | 0.8 |
| 3 | 2 to 5 | 15% | 0.6 |

- **Source column:** a Fight, Elite or Ambush area in a source column may lead into an Event. Labyrinth areas, Camps, Towns and Waystations never do. Columns 1 and 6 are not source columns, so an Event never stands in front of a Camp or a boss.
- **Chance:** about 59% of phase 1 and 2 paths meet at least 1 Event, and 48% of phase 3 paths. A run meets 2.2 Events on average.
- **Draw order:** the chance rolls after the Labyrinth marks, from the `map` stream. Old seeds keep their maps.

### Map rule

- **One exit:** an area that leads into an Event has one exit, to the Event. It shows no road choice of its own.
- **The Event holds the branches:** the exits the area would have shown are shown by the Event, after the party finishes it. The Event is a node between two columns. It has no column and no level, and it replaces no fight.
- **Labyrinth guarantee:** an Event keeps [the rule above](#the-map-guarantees-a-way-in). When it leads into a Labyrinth column, one of its exits is a Labyrinth area.
- **Old Event rooms:** the Event rooms of today's layer map go. Events are only these nodes. Camps and Towns stay as areas.
- **Signpost:** the area's signpost shows an Event symbol and no branches, so the player knows a choice follows.

### Lists by phase

`src/content/events.ts` gates each Event by `layers` 0 to 3. Phase 3 takes the union of layers 2 and 3.

| Event | Today's layers | Phase 1 | Phase 2 | Phase 3 |
|---|---|---|---|---|
| `toll` | 0, 1, 2 | Yes | Yes | Yes |
| `deadBearer` | 0 to 3 | Yes | Yes | Yes |
| `refugees` | 0, 1 | Yes | Yes | No |
| `sergeant` | 0, 1, 2 | Yes | Yes | Yes |
| `penitents` | 0 to 3 | Yes | Yes | Yes |
| `dice` | 0, 1, 2 | Yes | Yes | Yes |
| `cellar` | 1, 2, 3 | No | Yes | Yes |
| `deserter` | 0, 1 | Yes | Yes | No |

- **Counts:** 7 Events in phase 1, 8 in phase 2 and 6 in phase 3.
- **Code:** `layers` become 0 to 2. `ALL_LAYERS` is `[0, 1, 2]`. `cellar` is `[1, 2]`. Nothing else in an Event changes.

## Regalia

Draft 2026-12-01, for review.

The Old King's regalia stays in phases 2 and 3, as [lore](10-lore.md#the-old-king) has it. The Crown moves from phase 4 to phase 3. Each piece has an encounter it favors.

| Piece | Phase | Where |
|---|---|---|
| The Signet | 2 | An Event, or the elite of a Siege Lines area. |
| The Scepter | 3 | An Event, or the elite of a Barracks area (columns 3 to 6). |
| The Crown | 3 | The elite of a Throne Halls area (columns 4 to 6), or a hidden node. |

- **Both in phase 3:** the Barracks open at column 3 and the Throne Halls at column 4, so the Scepter can come first. The two cannot drop from the same area.

## Reading the older docs

Docs 11, 13 and 14 name the old layers. Read them as phases, in order, unless this doc says otherwise.

| Old layer | Read as | Exceptions |
|---|---|---|
| The Marches | Phase 1 | The Abbess is in phase 1. |
| The Rift Road | Phase 2 | The Ossuary Bishop is in phase 2. |
| The Drowned Undercroft | Phase 3 | The Abbess and the Ossuary Bishop are not in phase 3. The Drowned Choir has no phase; see open choices. |
| The Sunken Crown | Phase 3 | Its monsters join the Drowned Undercroft's. The Hollowed Saint, the Usurper and the Faceless Regent have no phase; see open choices. |

- **Elite affixes:** 1, 2 and 3, by phase.
- **Mini-bosses:** phases 1 and 2 use the four of their old layer. Phase 3 uses those of the Drowned Undercroft and the Sunken Crown. Elite areas field no mini-boss; see [difficulty](18-difficulty.md#elite-areas). Mini-bosses appear only in ordinary areas, as doc 13 says.
- **Ground patches:** the counts of `GROUND` in `src/gen/stage/ground.ts` are the phase defaults. An encounter may set its own, as its row says.

## New in this doc

- **Ruins layout:** a new ground plan for `src/gen/fields.ts`. Loose shells of house walls, two to four tiles a side, each with one or two gaps, on open ground with streets between. Used by 8 encounters: the Burned Village, Tithe Barn, Siege Lines, Plague Pits, Sunken Streets, Hollowed Market, Palace Plazas and Royal Kennels.
- **Encounters:** 32 as data: 8, 8 and 16. 12 are new, 3 in each of phases 1 and 2 and 6 in phase 3.
- **Monsters:** each encounter's pair is in [difficulty](18-difficulty.md#monster-pairs): 64 monsters, 32 of them new. [The bestiary](13-bestiary.md#monsters-for-the-pairs) holds the new ones.

## Open choices

Draft 2026-12-01, for review. The three-phases design leaves these to the maintainer. Each has a proposed answer.

- **Legendaries:** a story run gives 3, not 4: the start and the bosses of phases 1 and 2. Should another source give the 4th? Proposed: yes, the phase 3 Waystation. It offers one legendary pick for a high price, such as 600 gold, so a build like 3-0-1-0 stays possible and the choice costs wages. The other choice is to accept 3.
- **The old phase 3 bosses:** the Drowned Choir, the Hollowed Saint, the Usurper and the Faceless Regent. The choices are endless-only, phase 1 or 2 pools, or parked. Proposed: endless-only. Phases 1 and 2 hold 4 each and fit their layers. Endless needs more bosses, and a phase 3 repeat ends at one. The four stay in code and the bestiary.
- **The trap field:** pressure plates and pits roll in 45% of non-Vault fights (`FIELD_CHANCE` in `src/gen/stage/hazards.ts`). Should they roll only in some encounters? Proposed: yes. Only encounters whose look has stone floors and pillars roll it, at 45%: the Cliff Terraces, Chasm Bridges, Ember Kilns, Barracks, Armory, Throne Halls, Royal Crypts and Reliquary. The Labyrinth area is then the one place where traps are the whole fight.
- **The rating's trap damage:** should it cover the trap field? Proposed: no. The rating covers the Labyrinth area's traps and the Vault's ring, where the player chose the risk. A plate in an open fight is a hazard of the area, and rating 7's 100% would turn one missed step in a fight into a lost merc. The trap field keeps its own damage, as now.
- **Old Event rooms:** today's layer map has Event rooms as areas. This draft removes them. Proposed: yes, and keep Camps and Towns as they are.
- **Bonus gold:** Aghanim pays bonus gold for no deaths and no damage in a Trap room. Proposed: keep it, at 50% and 25% of the road gold.
- **Phase 3's elite affixes:** 3 for the whole phase, the old phase 4 value, even in the interior columns. Proposed: 3, since it is the last phase and has 5 fight areas.
- **The Abbess:** her Litany and flock are a harder test than the other phase 1 bosses. Proposed: keep her in phase 1.
- **Encounter name on the map:** should an encounter's name show on the map and the signpost, or only its look once the party is in it? Proposed: show it.
- **The Necropolis and Ritual:** it could suit Ritual too, which would open Ritual one phase early. Proposed: no.
