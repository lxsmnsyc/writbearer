# Phases

Draft for the maintainer's review. The four phases of the story run, the area themes in each, and which boss stands at the end of each phase. It follows the decision "Four phases and run length" in `docs/roadmaps/writbearer/GOAL.md` (2026-11-30). The four-phases node builds it after review.

## Summary

| Phase | Setting | Ground | Themes | Boss pool |
|---|---|---|---|---|
| 1 | The outskirts and the approach: the surface, up to the rim of the Hollow. | Earth | 5 | Brood Mother, Drowned Reeve, Lantern-Eater, Abbess |
| 2 | The exterior of the capital: the chasm walls and the ground outside the city walls. | Rock | 5 | `Gatekeeper`, Siege Crew, Bridge-Warden, Ossuary Bishop |
| 3 | The interior of the capital: the streets and cellars inside the walls. | Flagstone | 5 | Drowned Choir, Hollowed Saint, Usurper, Faceless Regent |
| 4 | The center of the capital: the palace and the cathedral over the tomb. | Flagstone | 5 | None. The phase ends at the Creditor's tomb. |

- **Run length:** 60 to 90 minutes, so 15 to 22 minutes a phase. See [run length](01-overview.md#run-length).
- **Areas:** this doc designs for 8 areas a phase, the layer map's 8 columns. fit-final may set 10. See [at 10 areas](#at-10-areas) and [phase 4 and the tomb](#phase-4-and-the-tomb).
- **Old layers:** the Marches, the Rift Road, the Drowned Undercroft and the Sunken Crown are no longer phases. Their monsters, bosses and looks are the material the area themes draw on.

## How the Labyrinth does it

Aghanim's Labyrinth (Continuum Conundrum) is the model. Only its structure is used here, not its rooms or names.

- Each room is a fixed encounter: an enemy roster, a spawn style and a map. Enemies are placed, come in waves, or are fed by a captain.
- Each depth draws from its own pool of rooms. Some rooms come back at a later depth, harder.
- The act's boss is shown at the start of the act, so the team can prepare.
- A rest room with all shops stands before acts 2 and 3 and before the final boss.

This game maps those parts as follows.

| Labyrinth | This game |
|---|---|
| Room | Area theme: an enemy group, a terrain look and a layout. |
| Act | Phase, with its own pool of themes. |
| Depth bands | A theme may open only from a given column. |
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

## Area themes

Each Fight, Elite or Ambush area has a theme. The theme sets three things:

- **Enemy group:** which packs the area's threat budget buys from. A theme lists monsters by name. `src/gen/stage/packs.ts` keys each `FACTIONS` row by theme instead of by layer. Each monster's depth gate (`from`) stays.
- **Look:** the ground kind, the patch counts and the props.
- **Layout:** a ground plan from `src/gen/fields.ts`. A Labyrinth objective always uses the maze of `src/gen/stage/maze.ts`, with the theme's look.

Monsters marked "not built" are designed in [the bestiary](13-bestiary.md#new-monsters) but not in the game yet. Until a monster is built, the theme leaves it out. Mites, Husks, Crawlers, Hollow soldiers, Penitents, Cantors and the Hollowed are the base monsters of [enemies](07-citizen-npcs-enemies.md#enemies).

Objectives by phase:

| Objective | Phases |
|---|---|
| Hunt, Horde, Vault, Labyrinth, Ambush | All |
| Escort | 1 and 2 |
| Collapse | 2 |
| Ritual | 3 and 4 |

This keeps the old limits: Escort in the Marches and the Rift Road, Collapse on the Rift Road, Ritual from the Undercroft down.

### Phase 1 themes

| Theme | Opens | Enemy group | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Burned Village | Column 2 | Husks in swarms, Husks with Mites, a Hollow soldier with Husks from column 3. | Earth. Burned house walls, rubble, gibbets. 1 water. | Ruins (new) | Hunt, Horde, Escort, Ambush, Labyrinth |
| Blighted Wood | Column 2 | Mites, Crawlers with Mites, Bloats. Carrion Moths (not built). | Earth. Dense dead trees. 2 blossoms. | Grove, dense | Hunt, Horde, Vault, Ambush |
| Drowned Fen | Column 2 | Husks, Bloats with Husks. Drowned Wailers (not built). | Earth. 3 to 4 water, dead reeds as dead trees. | Grove, sparse | Hunt, Escort, Vault |
| Pilgrim Road | Column 2 | Penitents with a Husk, Penitent Slingers, a Cantor with Penitents from column 5. | Earth. Wayside altars, candles, banners, pikes along the road. | Grove, sparse | Hunt, Horde, Escort, Vault, Labyrinth |
| The Rim | Column 4 | Hollow soldiers in threes, Crawlers, Bloats. The Hollowed from column 6. | Earth at the edge of the chasm. Chasm cells, few trees. | Bridges | Hunt, Horde, Ambush |

- **Boss fields:** the Brood Mother and the Lantern-Eater fight in the Blighted Wood's look. The Drowned Reeve fights in the Drowned Fen's. The Abbess fights in the Pilgrim Road's, at a roofless abbey.
- **The Rim** is the first view down into the Hollow, so it opens late in the phase.
- **Pairs:** each theme fields one large and one small monster, in [phase 1 pairs](18-difficulty.md#phase-1-pairs). The Pilgrim Road's pair is the Cantor and the Penitent Slinger. The enemy group above is what the theme fields until its pair is built.

### Phase 2 themes

| Theme | Opens | Enemy group | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Cliff Terraces | Column 2 | Hollow soldiers with Husks, Hollow soldiers with Hollow Archers, Shieldbearers with an Archer. | Rock. Stone pillars. 2 to 3 embers as the guard's watch fires. | Cavern | Hunt, Horde, Escort, Collapse |
| Chasm Bridges | Column 2 | Hollow Archers in pairs, Crawler swarms. Rift Vultures (not built). | Rock islands over the chasm. | Bridges | Hunt, Escort, Collapse |
| Siege Lines | Column 3 | Hollow soldiers in threes, Horn-Bearers with horn posts, Shieldbearers. Chain Wardens (not built). | Rock and earth. Palisades of pikes, horn posts, rubble. | Ruins (new) | Hunt, Horde, Vault, Ambush, Labyrinth, Escort |
| Necropolis | Column 2 | Ossuary Priests with Penitents and a Husk, Husk swarms, Penitents with Hollow soldiers. | Flagstone. Tomb walls in rows, candles, altars. | Halls | Hunt, Horde, Vault, Labyrinth |
| Blight Seam | Column 4 | Crawlers with Mites and Bloats, Mite swarms, Hollow soldiers with Husks. | Rock. Ragged walls, few pillars, 1 ember. | Cavern | Hunt, Horde, Vault, Ambush |

- **Boss fields:** the `Gatekeeper` and the Siege Crew fight in the Siege Lines' look, before the city gate. The Bridge-Warden fights on his bridge, in the Chasm Bridges' look. The Ossuary Bishop fights in the Necropolis.
- **The Signet** of the Old King is found here. See [regalia](#regalia).
- **Pairs:** see [phase 2 pairs](18-difficulty.md#phase-2-pairs).

### Phase 3 themes

| Theme | Opens | Enemy group | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Flooded Cellars | Column 2 | Husk swarms, a Drowned Bell with Husks and Penitents, Cantors with Penitents. | Flagstone. 3 to 4 water. Broken barrels as rubble. | Cavern | Hunt, Horde, Vault, Ritual |
| Cloister | Column 2 | Penitents with Penitent Slingers, Confessors, Flagellants, Tithe-Takers. | Flagstone. Altars on blood sigils, candles, eye banners. | Halls | Hunt, Horde, Ritual, Labyrinth |
| Sunken Streets | Column 2 | Penitents with the Hollowed, Tithe-Takers with Penitents. Skulkers with the Hollowed from column 4. | Flagstone. Broad streets between broken houses. 2 water. | Ruins (new) | Hunt, Horde, Vault, Ambush |
| Barracks | Column 3 | Hollow soldiers with Archers, Shieldbearers, Revenant Knights with Hollow soldiers. | Flagstone. Pillared halls, weapon racks as rubble. | Halls | Hunt, Horde, Vault, Labyrinth |
| Hollowed Warrens | Column 4 | The Hollowed in strong packs, the Hollowed with Husks, Whisperers with the Hollowed. | Flagstone and rubble. Few braziers, so less light. | Cavern | Hunt, Ambush, Ritual |

- **Boss fields:** the Drowned Choir fights on islands in the Flooded Cellars' look. The Hollowed Saint and the Faceless Regent fight in the Hollowed Warrens'. The Usurper fights in the Barracks', in the guard's old hall.
- **The Scepter** of the Old King is found here. See [regalia](#regalia).
- **Pairs:** see [phase 3 pairs](18-difficulty.md#phase-3-pairs).

### Phase 4 themes

| Theme | Opens | Enemy group | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Palace Plazas | Column 2 | Gilded Effigies with Hollow Archers, Hollow soldiers with Archers, the Hollowed with Penitents. | Flagstone. Wide plazas, fallen statues as rubble. 1 to 2 embers. | Ruins (new), open | Hunt, Horde, Vault, Ambush |
| Throne Halls | Column 2 | Revenant Knights with Hollow soldiers, Shieldbearers, Whisperers with the Hollowed. | Flagstone. Pillared halls, banners of the Old King. | Halls | Hunt, Vault, Labyrinth |
| Cathedral of the Seal | Column 2 | Cantors with Hollow soldiers, Ossuary Priests, Flagellants, Penitents with the Hollowed. | Flagstone. Altars, candles, eye banners, blood sigils. | Halls | Hunt, Horde, Ritual |
| Dark Gardens | Column 3 | Skulkers with the Hollowed, the Hollowed with Husks. Crown-Moths (not built). | Flagstone paths, dead trees, 2 water. Few braziers. | Grove | Hunt, Horde, Ambush |
| Royal Crypts | Column 5 | Revenant Knights, Whisperers with the Hollowed, the Hollowed in strong packs. | Flagstone. Tomb walls, sarcophagi as rubble, candles. | Halls | Hunt, Vault, Labyrinth, Ritual |

- **The Royal Crypts** are the way down to the tomb, so they open late.
- **The Crown** of the Old King is found here. See [regalia](#regalia).
- **Pairs:** see [phase 4 pairs](18-difficulty.md#phase-4-pairs).

### Other areas

- **Camps, Events and Towns** take no theme. They use the phase's ground and its plainest look: the phase's first theme with no enemies.
- **Waystations** stand at the top of phases 2 to 4. Phase 1 begins at the Guild House.
- **Towns** stay in phases 1 and 2 only.
- **Events** keep their layer limits, read as phases (layer 1 is phase 1).

## Choosing an area's theme

Themes are rolled with the layer map, from the `map` stream, after its last existing draw (`rollMutators`). The draws before it do not move, so every saved and shared seed keeps its map (`src/gen/CLAUDE.md`).

The objective roll stays where it is. The theme roll comes after it and picks only from the themes that suit the area's objective.

For each column, from the first to the last, and for each Fight, Elite or Ambush room in it:

1. Start from the phase's themes that are open at this column and suit the room's objective.
2. Remove the themes of every room that leads into this one. No road joins two areas of the same theme.
3. Remove the themes already given to other rooms that the same rooms lead into. The two roads out of an area show two different themes, so a fork is a choice.
4. Remove any theme that already shows twice on some path into this room. Each room keeps, per theme, the most times that theme shows on any path into it.
5. Pick one of what is left, each with the same weight.
6. If nothing is left, put back what step 4 removed, then step 3, then step 2, and pick again.

Each objective is suited by at least 2 themes in every phase where it is allowed, so step 2 alone never empties the list. Hunt and Horde are suited by 3 to 5 themes, so most rooms never reach step 6. The map and the signpost show the theme's name next to the objective, as the Labyrinth's outposts show a room's name.

### At 10 areas

- **Count rule:** stays at 2 per path. A 10-column path holds 8 themed areas at most, and 5 themes at 2 each cover 10.
- **Opening columns:** each theme's column moves to round(column × 10 / 8). Column 4 becomes 5, column 5 becomes 6.
- **Monster gates:** the `from` values of `FACTIONS` scale the same way.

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

- **Field look:** each boss field takes the look of the theme named in its phase's section.
- **Built today:** the Brood Mother, the `Gatekeeper`, the Abbess and the Hollowed Saint. `resolveBoss` falls back to the first built boss of a pool. Each phase pool holds at least one built boss: two in phase 1, the `Gatekeeper` in phase 2, the Hollowed Saint in phase 3.
- **Pools in code:** `POOLS` in `src/content/bosses/index.ts` becomes three pools of 4. The order of ids inside a pool decides old seeds' rolls, so four-phases records the change in its outcome.
- **Endless:** rolls from all 12, as now.

## Phase 4 and the tomb

Phase 4 begins at the last Waystation and ends at the tomb. It has no boss, so it gives no legendary. The run's 4 legendaries come from the start and the bosses of phases 1 to 3.

| Column | What stands there |
|---|---|
| 1 | The last Waystation: the paymaster, the vault, the consumables stall. The last chance to pay wages. |
| 2 to 6 | Themed areas: Palace Plazas, Throne Halls, Cathedral of the Seal, Dark Gardens. The Royal Crypts from column 5. |
| 7 | A Camp, as before every boss. The bearer's dreams of the tomb are clearest here. |
| 8 | The Creditor's tomb, the closed chamber of [the final fight](10-lore.md#the-final-fight). |

- **The way in:** the last area of column 7 has a stair down, between two braziers, as a boss field's way down. It is open from the start.
- **Why no boss:** the Creditor is the phase's boss. The party's fight in phase 4 is the way through its 5 themed areas, with 3 affixes on every elite.
- **At 10 areas:** columns 2 to 8 are themed areas, column 9 is the Camp, column 10 is the tomb.

## Regalia

The Old King's regalia stays in phases 2, 3 and 4, as [lore](10-lore.md#the-old-king) has it. Each piece now has a theme it favors.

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
- **Ground patches:** the counts of `GROUND` in `src/gen/stage/ground.ts` are the phase defaults. A theme may set its own, as its row says.

## New in this doc

- **Ruins layout:** a new ground plan for `src/gen/fields.ts`. Loose shells of house walls, two to four tiles a side, each with one or two gaps, on open ground with streets between. Used by the Burned Village, the Siege Lines, the Sunken Streets and the Palace Plazas.
- **Area themes:** 20 themes, 5 per phase, as data.
- **No new monsters.** Every monster and boss named here is in [the bestiary](13-bestiary.md) or the base enemies of doc 07.
- **Pairs (doc 18):** [difficulty](18-difficulty.md#monster-pairs) gives each theme a pair and adds 7 monsters for them. The line above holds for this doc's enemy groups.

## Open choices

- Is the Abbess right for phase 1? Her Litany and flock are a harder test than the other phase 1 bosses. The other choice is to leave her in phase 3, which then rolls from 5, and give phase 1 a pool of 3.
- Should a theme's name show on the map and the signpost, or only its look once the party is in it?
- The Necropolis could suit Ritual too, which would open Ritual one phase early.
