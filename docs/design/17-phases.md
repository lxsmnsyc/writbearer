# Phases

Draft for the maintainer's review. The four phases of the story run, the encounters in each, and which boss stands at the end of each phase. It follows the decision "Four phases and run length" in `docs/roadmaps/writbearer/GOAL.md` (2026-11-30). The four-phases node builds it after review.

## Summary

| Phase | Setting | Ground | Encounters | Boss pool |
|---|---|---|---|---|
| 1 | The outskirts and the approach: the surface, up to the rim of the Hollow. | Earth | 8 | Brood Mother, Drowned Reeve, Lantern-Eater, Abbess |
| 2 | The exterior of the capital: the chasm walls and the ground outside the city walls. | Rock | 8 | `Gatekeeper`, Siege Crew, Bridge-Warden, Ossuary Bishop |
| 3 | The interior of the capital: the streets and cellars inside the walls. | Flagstone | 8 | Drowned Choir, Hollowed Saint, Usurper, Faceless Regent |
| 4 | The center of the capital: the palace and the cathedral over the tomb. | Flagstone | 8 | None. The phase ends at the Creditor's tomb. |

- **Run length:** 60 to 90 minutes, so 15 to 22 minutes a phase. See [run length](01-overview.md#run-length).
- **Areas:** this doc designs for 8 areas a phase, the layer map's 8 columns. fit-final may set 10. See [at 10 areas](#at-10-areas) and [phase 4 and the tomb](#phase-4-and-the-tomb).
- **Old layers:** the Marches, the Rift Road, the Drowned Undercroft and the Sunken Crown are no longer phases. Their monsters, bosses and looks are the material the encounters draw on.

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
| Rest room | The Waystation at the top of phases 2 to 4. |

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

### Phase 3: the interior of the capital

Inside the walls the city is flooded and dark. The Church keeps its seal in the cloisters, the drowned fill the cellars, and the first of the Hollowed hunt in the streets.

- **Where:** the streets, cellars and cloisters inside the walls. Draws on the Drowned Undercroft and the outer Sunken Crown.
- **Ground:** flagstone. Water 2 to 3. Blossoms 1 to 2. No embers.
- **Factions:** the Church and the drowned first. The Hollowed from the third column. The last of the guard in the barracks.
- **Elite affixes:** 2.

### Phase 4: the palace and the tomb

The palace and the cathedral stand over the Creditor's tomb. Here the Hollowed rule the ruins, the Old King's statues wake, and the Church makes its last stand at the seal. The phase ends at the tomb, where the seal breaks.

- **Where:** the palace, the cathedral and the royal crypts. Draws on the Sunken Crown.
- **Ground:** flagstone. Water 1 to 2. Embers 1 to 2. Blossoms 1.
- **Factions:** the Hollowed and the Old King's guard first. The Church at the cathedral.
- **Elite affixes:** 3.

## Encounters

Each Fight, Elite or Ambush area is an encounter, as each room is in the Labyrinth. An encounter sets four things:

- **Name:** shown on the map and the signpost.
- **Pair:** one large monster and one small one, in [monster pairs](18-difficulty.md#monster-pairs). A monster belongs to one encounter and appears in no other. `src/gen/stage/packs.ts` keys each `FACTIONS` row by encounter instead of by layer. The monsters' own `from` gates go: the encounter's opening column is the only gate.
- **Look:** the ground kind, the patch counts and the props.
- **Layout:** a ground plan from `src/gen/fields.ts`. A Labyrinth objective always uses the maze of `src/gen/stage/maze.ts`, with the encounter's look.

Each phase has 8 encounters, 32 in all. The first 5 of each phase are the themes approved on 2026-11-30, with their names, looks and layouts. The last 3 are new. The pool is meant to grow, as the Labyrinth's does. An encounter whose monsters are not all built fields stand-ins. See [before a pair is built](18-difficulty.md#before-a-pair-is-built).

Objectives by phase:

| Objective | Phases |
|---|---|
| Hunt, Horde, Vault, Labyrinth, Ambush | All |
| Escort | 1 and 2 |
| Collapse | 2 |
| Ritual | 3 and 4 |

This keeps the old limits: Escort in the Marches and the Rift Road, Collapse on the Rift Road, Ritual from the Undercroft down.

### Phase 1 encounters

| Encounter | Opens | Pair (large, small) | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Burned Village | Column 2 | Gibbet Keeper, Husk | Earth. Burned house walls, rubble, gibbets. 1 water. | Ruins (new) | Hunt, Horde, Escort, Ambush, Labyrinth |
| Blighted Wood | Column 2 | Rotwood, Mite | Earth. Dense dead trees. 2 blossoms. | Grove, dense | Hunt, Horde, Vault, Ambush |
| Drowned Fen | Column 2 | Drowned Wailer, Bloat | Earth. 3 to 4 water, dead reeds as dead trees. | Grove, sparse | Hunt, Escort, Vault |
| Pilgrim Road | Column 2 | Cantor, Penitent Slinger | Earth. Wayside altars, candles, banners, pikes along the road. | Grove, sparse | Hunt, Horde, Escort, Vault, Labyrinth |
| The Rim | Column 4 | Chain Warden, Hollow soldier | Earth at the edge of the chasm. Chasm cells, few trees. | Bridges | Hunt, Horde, Ambush |
| Carrion Field | Column 2 | Grave Gorger, Carrion Moth | Earth. An old battlefield of the Old King's war: broken carts and pikes as rubble, few dead trees. 1 blossom. | Grove, sparse | Hunt, Horde, Vault, Ambush |
| Tithe Barn | Column 2 | Tithe Bailiff, Tithe-Taker | Earth. The Church's barns and granaries as house walls, hay as rubble, eye banners. | Ruins (new) | Hunt, Horde, Escort, Vault, Labyrinth |
| Mill Weir | Column 3 | Drowned Miller, Weir Leech | Earth. A flooded mill race: 3 water in a line, the mill's walls, dead reeds as dead trees. | Grove, sparse | Hunt, Escort, Vault, Ambush |

- **Boss fields:** the Brood Mother and the Lantern-Eater fight in the Blighted Wood's look. The Drowned Reeve fights in the Drowned Fen's. The Abbess fights in the Pilgrim Road's, at a roofless abbey.
- **The Rim** is the first view down into the Hollow, so it opens late in the phase.
- **New:** the Carrion Field gives the Blight a second encounter, the Tithe Barn the Church, and the Mill Weir the drowned.

### Phase 2 encounters

| Encounter | Opens | Pair (large, small) | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Cliff Terraces | Column 2 | Hollow Shieldbearer, Hollow Archer | Rock. Stone pillars. 2 to 3 embers as the guard's watch fires. | Cavern | Hunt, Horde, Escort, Collapse |
| Chasm Bridges | Column 2 | Rift Vulture, Crawler | Rock islands over the chasm. | Bridges | Hunt, Escort, Collapse |
| Siege Lines | Column 3 | Siege Captain, Hollow Pikeman | Rock and earth. Palisades of pikes, horn posts, rubble. | Ruins (new) | Hunt, Horde, Vault, Ambush, Labyrinth, Escort |
| Necropolis | Column 2 | Ossuary Priest, Bone Thrall | Flagstone. Tomb walls in rows, candles, altars. | Halls | Hunt, Horde, Vault, Labyrinth |
| Blight Seam | Column 4 | Blight Mound, Seam Grub | Rock. Ragged walls, few pillars, 1 ember. | Cavern | Hunt, Horde, Vault, Ambush |
| Ember Kilns | Column 2 | Kiln Brute, Ember Husk | Rock. The guard's forges in the chasm wall: 3 to 4 embers, stone pillars, slag as rubble. | Cavern | Hunt, Horde, Vault, Collapse |
| Signal Towers | Column 3 | Beacon Keeper, Hollow Runner | Rock ledges with watch towers: braziers on pillars, the guard's banners. 1 ember. | Bridges | Hunt, Escort, Ambush, Labyrinth |
| Plague Pits | Column 3 | Pyre Monk, Gravedigger | Rock and earth outside the walls. Burial pits as chasm cells, altars, candles, 2 embers as pyres. | Ruins (new) | Hunt, Horde, Vault, Ambush |

- **Boss fields:** the `Gatekeeper` and the Siege Crew fight in the Siege Lines' look, before the city gate. The Bridge-Warden fights on his bridge, in the Chasm Bridges' look. The Ossuary Bishop fights in the Necropolis.
- **The Signet** of the Old King is found here. See [regalia](#regalia).
- **New:** the Ember Kilns and the Signal Towers are the guard's. The Plague Pits are the Church's, where the capital burns its dead outside the walls.

### Phase 3 encounters

| Encounter | Opens | Pair (large, small) | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Flooded Cellars | Column 2 | Drowned Bell, Bilge Rat | Flagstone. 3 to 4 water. Broken barrels as rubble. | Cavern | Hunt, Horde, Vault, Ritual |
| Cloister | Column 2 | Flagellant, Penitent | Flagstone. Altars on blood sigils, candles, eye banners. | Halls | Hunt, Horde, Ritual, Labyrinth |
| Sunken Streets | Column 2 | Confessor, Chain Acolyte | Flagstone. Broad streets between broken houses. 2 water. | Ruins (new) | Hunt, Horde, Vault, Ambush |
| Barracks | Column 3 | Hollow Halberdier, Hollow Crossbowman | Flagstone. Pillared halls, weapon racks as rubble. | Halls | Hunt, Horde, Vault, Labyrinth |
| Hollowed Warrens | Column 4 | Whisperer, the Hollowed | Flagstone and rubble. Few braziers, so less light. | Cavern | Hunt, Ambush, Ritual |
| Cistern | Column 2 | Drowned Diver, Cistern Eel | Flagstone. 4 to 5 water between rows of pillars. | Halls | Hunt, Vault, Ambush, Ritual |
| Scriptorium | Column 2 | Inquisitor, Scribe | Flagstone. Desks and shelves as rubble, candles, eye banners. | Halls | Hunt, Horde, Labyrinth, Ritual |
| Hollowed Market | Column 3 | Hollowed Butcher, Hollowed Urchin | Flagstone. Stalls as house walls, 1 water. Few braziers. | Ruins (new) | Hunt, Horde, Vault, Ambush |

- **Boss fields:** the Drowned Choir fights on islands in the Flooded Cellars' look. The Hollowed Saint and the Faceless Regent fight in the Hollowed Warrens'. The Usurper fights in the Barracks', in the guard's old hall.
- **The Scepter** of the Old King is found here. See [regalia](#regalia).
- **New:** the Cistern is the drowned's and the Scriptorium the Church's. In the Hollowed Market the Hollowed first hunt the streets, from column 3.

### Phase 4 encounters

| Encounter | Opens | Pair (large, small) | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Palace Plazas | Column 2 | Hollowed Noble, Hollowed Courtier | Flagstone. Wide plazas, fallen statues as rubble. 1 to 2 embers. | Ruins (new), open | Hunt, Horde, Vault, Ambush |
| Throne Halls | Column 2 | Gilded Effigy, Royal Guardsman | Flagstone. Pillared halls, banners of the Old King. | Halls | Hunt, Vault, Labyrinth |
| Cathedral of the Seal | Column 2 | Censer-Bearer, Seal Zealot | Flagstone. Altars, candles, eye banners, blood sigils. | Halls | Hunt, Horde, Ritual |
| Dark Gardens | Column 3 | Skulker, Crown-Moth | Flagstone paths, dead trees, 2 water. Few braziers. | Grove | Hunt, Horde, Ambush |
| Royal Crypts | Column 5 | Revenant Knight, Crypt Shade | Flagstone. Tomb walls, sarcophagi as rubble, candles. | Halls | Hunt, Vault, Labyrinth, Ritual |
| Royal Kennels | Column 2 | Kennel Beast, Hollowed Hound | Flagstone yards. Kennel walls, straw as rubble, dead trees. | Ruins (new) | Hunt, Horde, Ambush |
| Armory | Column 3 | Royal Armorer, Hollow Squire | Flagstone. Pillared halls, weapon racks as rubble, 2 embers as forges. | Halls | Hunt, Horde, Vault, Labyrinth |
| Reliquary | Column 4 | Reliquary Bearer, Chorister | Flagstone. Shelves of relics, altars on blood sigils, candles. | Halls | Hunt, Vault, Ritual, Labyrinth |

- **The Royal Crypts** are the way down to the tomb, so they open late.
- **The Crown** of the Old King is found here. See [regalia](#regalia).
- **New:** the Royal Kennels are the Hollowed's, the Armory the guard's, and the Reliquary the Church's last relics before the seal.

### Other areas

- **Camps, Events and Towns** take no encounter. They use the phase's ground and its plainest look: the look of the phase's first encounter, with no enemies.
- **Waystations** stand at the top of phases 2 to 4. Phase 1 begins at the Guild House.
- **Towns** stay in phases 1 and 2 only.
- **Events** keep their layer limits, read as phases (layer 1 is phase 1).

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
- **Pool of 8:** a path in phases 1 to 3 crosses at most 7 fight areas, so steps 2 and 3 alone rarely empty a pool of 8. Only Ambush rooms roll from a smaller pool.
- **Seeds:** a new encounter changes the rolls of seeds made before it. Four-phases records the pool's order in its outcome, as it does for boss pools.

The map and the signpost show the encounter's name next to the objective, as the Labyrinth's outposts show a room's name.

### At 10 areas

- **Repeat rule:** a 10-column path holds up to 9 fight areas, one more than the pool. Step 5 puts back the encounter seen longest ago, so a long path meets one encounter twice, far apart.
- **Opening columns:** each encounter's column moves to round(column × 10 / 8). Column 4 becomes 5, column 5 becomes 6.

## Bosses

Each of phases 1 to 3 rolls its boss from a pool of 4, from the `map` stream, as now. The layer map shows its name from the start. Phase 4 has no boss: its last column is the Creditor's tomb. With three pools of 4, a run has 64 boss orders.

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
| The Drowned Choir | 3 | Three sisters on islands in the flooded cellars. |
| The Hollowed Saint | 3 | The Hollowed rise inside the walls. Her Dread tests Brave and Devout mercs before the last phase. |
| The Usurper | 3 | A Hollowed noble who holds the guard's hall. He copies skills and takes minds, a hard test for a deep phase. |
| The Faceless Regent | 3 | Fights in the dark warrens, where light decides the fight. |

- **Field look:** each boss field takes the look of the encounter named in its phase's section.
- **Built today:** the Brood Mother, the `Gatekeeper`, the Abbess and the Hollowed Saint. `resolveBoss` falls back to the first built boss of a pool. Each phase pool holds at least one built boss: two in phase 1, the `Gatekeeper` in phase 2, the Hollowed Saint in phase 3.
- **Pools in code:** `POOLS` in `src/content/bosses/index.ts` becomes three pools of 4. The order of ids inside a pool decides old seeds' rolls, so four-phases records the change in its outcome.
- **Endless:** rolls from all 12, as now.

## Phase 4 and the tomb

Phase 4 begins at the last Waystation and ends at the tomb. It has no boss, so it gives no legendary. The run's 4 legendaries come from the start and the bosses of phases 1 to 3.

| Column | What stands there |
|---|---|
| 1 | The last Waystation: the paymaster, the vault, the consumables stall. The last chance to pay wages. |
| 2 to 6 | Fight areas, each rolled from phase 4's 8 encounters. The Reliquary opens from column 4, the Royal Crypts from column 5. |
| 7 | A Camp, as before every boss. The bearer's dreams of the tomb are clearest here. |
| 8 | The Creditor's tomb, the closed chamber of [the final fight](10-lore.md#the-final-fight). |

- **The way in:** the last area of column 7 has a stair down, between two braziers, as a boss field's way down. It is open from the start.
- **Why no boss:** the Creditor is the phase's boss. The party's fight in phase 4 is the way through its 5 fight areas, with 3 affixes on every elite.
- **At 10 areas:** columns 2 to 8 are fight areas, column 9 is the Camp, column 10 is the tomb.

## Regalia

The Old King's regalia stays in phases 2, 3 and 4, as [lore](10-lore.md#the-old-king) has it. Each piece now has an encounter it favors.

| Piece | Phase | Where |
|---|---|---|
| The Signet | 2 | An Event, or the elite of a Siege Lines area. |
| The Scepter | 3 | An Event, or the elite of a Barracks area. |
| The Crown | 4 | The elite of a Throne Halls area, or a hidden node. |

## Reading the older docs

Docs 11, 13 and 14 name the old layers. Read them as phases, in order, unless this doc says otherwise.

| Old layer | Read as | Exceptions |
|---|---|---|
| The Marches | Phase 1 | The Abbess is in phase 1. |
| The Rift Road | Phase 2 | The Ossuary Bishop is in phase 2. |
| The Drowned Undercroft | Phase 3 | The Abbess and the Ossuary Bishop are not in phase 3. |
| The Sunken Crown | Phase 4 | The Hollowed Saint, the Usurper and the Faceless Regent are in phase 3. |

- **Elite affixes:** 1, 2, 2 and 3, by phase.
- **Mini-bosses:** each phase uses the four of its old layer. Elite areas field no mini-boss; see [difficulty](18-difficulty.md#elite-areas). Mini-bosses appear only in ordinary areas, as doc 13 says.
- **Ground patches:** the counts of `GROUND` in `src/gen/stage/ground.ts` are the phase defaults. An encounter may set its own, as its row says.

## New in this doc

- **Ruins layout:** a new ground plan for `src/gen/fields.ts`. Loose shells of house walls, two to four tiles a side, each with one or two gaps, on open ground with streets between. Used by 8 encounters: the Burned Village, Tithe Barn, Siege Lines, Plague Pits, Sunken Streets, Hollowed Market, Palace Plazas and Royal Kennels.
- **Encounters:** 32, 8 per phase, as data. 12 are new, 3 a phase.
- **Monsters:** each encounter's pair is in [difficulty](18-difficulty.md#monster-pairs): 64 monsters, 32 of them new. [The bestiary](13-bestiary.md#monsters-for-the-pairs) holds the new ones.

## Open choices

- Is the Abbess right for phase 1? Her Litany and flock are a harder test than the other phase 1 bosses. The other choice is to leave her in phase 3, which then rolls from 5, and give phase 1 a pool of 3.
- Should an encounter's name show on the map and the signpost, or only its look once the party is in it?
- The Necropolis could suit Ritual too, which would open Ritual one phase early.
