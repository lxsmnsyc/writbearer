# Phases

Design, settled by the maintainer on 2026-12-01. It designs the three phases of the story run. It covers the encounters, the Labyrinth areas, the Events, the road rewards, merc lives and the boss at the end of each phase. It follows the decisions "Road rewards and merc lives" and "Three phases, act 3 style" in `docs/roadmaps/writbearer/GOAL.md`, with their third and fourth rounds (2026-12-01). Where they differ, they replace the earlier drafts of this doc and "Four phases and run length" (2026-11-30).

The seventh round (maintainer, 2026-12-11) makes the Guild House the run's hub and phases 1 and 2 contracts to regions. See [the Guild House](#the-guild-house) and [regions](#regions). Where this doc still describes phases 1 and 2 as steps down the chasm, that is their first region each.

## Summary

| Phase | Setting | Ground | Encounters | Ends at |
|---|---|---|---|---|
| 1 | A contract to a region outside the capital. First region: the outskirts, up to the rim of the Hollow. | Earth | 8 | A boss from Brood Mother, Drowned Reeve, Lantern-Eater, Abbess, Drowned Choir |
| 2 | A contract to a region outside the capital. First region: the chasm walls and the ground outside the city walls. | Rock | 8 | A boss from `Gatekeeper`, Siege Crew, Bridge-Warden, Ossuary Bishop, Usurper |
| 3 | The interior of the capital and the palace: the streets, cellars, cloisters, palace and cathedral over the tomb. | Flagstone | 16 | The Creditor's tomb |

- **Run length:** 45 to 60 minutes, so 15 to 20 minutes a phase. See [run length](01-overview.md#run-length).
- **Areas:** 5 areas a phase. Phases 1 and 2 are 4 fight columns, then the boss. Phase 3 is 4 fight columns, then the tomb. See [the map of a phase](#the-map-of-a-phase).
- **Start of a phase:** every phase begins at the Guild House. The party returns there after the bosses of phases 1 and 2. See [the Guild House](#the-guild-house).
- **Contracts and keys:** phases 1 and 2 are Guild contracts to regions, picked at the Guild House. Each boss gives a key, and the two keys open the capital for phase 3. See [regions](#regions).
- **Labyrinth, Events and rewards:** the Labyrinth is its own map area. Events stand between columns. A fight's chest holds Gold, Items or Lives. See [Labyrinth areas](#labyrinth-areas), [Events](#events) and [road rewards](#road-rewards).
- **Lives:** every merc has lives. A merc is never lost for good. See [merc lives](#merc-lives).
- **Old layers:** the Marches, the Rift Road, the Drowned Undercroft and the Sunken Crown are not phases. Their monsters, bosses and looks are the material the encounters draw on.

## How the Labyrinth does it

Aghanim's Labyrinth (Continuum Conundrum) is the model. Only its structure is used here, not its rooms or names.

- Each room is a fixed encounter: an enemy roster, a spawn style and a map. Enemies are placed, come in waves, or are fed by a captain.
- Each act has 4 depths and then its boss. Each depth draws from the act's pool of rooms. Some rooms come back at a later depth, harder.
- The act's boss is shown at the start of the act, so the team can prepare.
- Every act starts in the same room, with all shops. A rest room also stands before the final boss.

This game maps those parts as follows.

| Labyrinth | This game |
|---|---|
| Room | Encounter: a name, a monster pair, a terrain look and a layout. |
| Act | Phase, with its own pool of encounters. |
| 4 depths and a boss | 4 fight columns and a boss, or the tomb. |
| Depth bands | An encounter may open only from a given column. |
| Boss statue at the act's start | The boss's name on the layer map. |
| Starting room | The Guild House, before every phase. A Camp Event before the tomb. |
| Trap room | A Labyrinth area. See [Labyrinth areas](#labyrinth-areas). |
| Event room | An Event. See [Events](#events). |
| Room rewards | Gold, Items or Lives. See [road rewards](#road-rewards). |
| Lives | Merc lives. See [merc lives](#merc-lives). |

## The map of a phase

A column is a set of areas the party can choose between. Every path crosses every column once. An Event is not an area and has no column. It stands between two columns.

- **Fight columns:** 4 a phase. Each holds 2 or 3 areas, except phase 1's column 1.
- **Phase 1, column 1:** 1 area, a Hunt. The run's first fight has no choice.
- **Boss column:** 1 area, in phases 1 and 2. The boss follows the last fight directly, with no Camp.
- **Tomb:** 1 area, in phase 3, after a Camp Event that always stands there.
- **Fork rooms:** every area has exactly 1 exit, to a fork room. The fork room gives the area's rewards and holds the road choice into the next column: 2 roads, or 1 where the next column has a single area. See [fork rooms](#fork-rooms).
- **Guild House:** the Guild House's road for the phase leads to the phase's first fork room. In phases 1 and 2 its 2 roads are the region choice, and the chosen region's road leads into its column 1. In phase 3 they lead into column 1. See [the Guild House](#the-guild-house).
- **Boss reward room:** the boss field's exit leads to a reward room with the Guild's portal home. See [the boss reward room](#the-boss-reward-room).

### Phase 1

| Step | Areas | Labyrinth | Events may follow |
|---|---|---|---|
| Guild House | Not an area. The run begins here after the pick screen. | No | No |
| Fork room | Not an area. The region choice. | No | No |
| Column 1 | 1, a Hunt. | No | Yes |
| Column 2 | 2 or 3 | Yes | Yes |
| Column 3 | 2 or 3 | Yes | Yes |
| Column 4 | 2 or 3 | Yes | No |
| Column 5 | The boss. | No | No |

### Phase 2

| Step | Areas | Labyrinth | Events may follow |
|---|---|---|---|
| Guild House | Not an area. | No | No |
| Fork room | Not an area. The region choice. | No | No |
| Column 1 | 2 | Yes | Yes |
| Column 2 | 2 or 3 | Yes | Yes |
| Column 3 | 2 or 3 | Yes | Yes |
| Column 4 | 2 or 3 | Yes | No |
| Column 5 | The boss. | No | No |

### Phase 3

| Step | Areas | Labyrinth | Events may follow |
|---|---|---|---|
| Guild House | Not an area. | No | No |
| Fork room | Not an area. The road choice into column 1. | No | No |
| Column 1 | 2 | Yes | Yes |
| Column 2 | 2 or 3 | Yes | Yes |
| Column 3 | 2 or 3 | Yes | Yes |
| Column 4 | 2 or 3 | No | The Camp, always. |
| Camp Event | Not an area. It holds the stair down. | No | Not applicable |
| Column 5 | The Creditor's tomb. | No | No |

- **Labyrinth columns:** 3 in phase 1, 4 in phase 2 and 3 in phase 3. That is 10, as Aghanim's trap depths 1-2 to 1-4, 2-1 to 2-4 and 3-1 to 3-3.
- **Events may follow:** only columns 1 to 3 are source columns of random Events. Column 4 leads to the boss, or in phase 3 to the Camp.
- **Levels:** a party gains exactly 2 levels in every column and for every boss. The tomb gives none. See [levels over a run](18-difficulty.md#levels-over-a-run).

## The Guild House

Settled by the maintainer on 2026-12-11. The Guild House is the run's hub, as Aghanim's Labyrinth starts every act in the same room and as Diablo 2's party returns to town when a quest is settled. It replaces the Waystations: a shop in the middle of a dungeon fits neither the world nor the Labyrinth.

- **Every phase starts here.** The Guild House has 3 exits, one road for each phase.
- **Exits open in order:** the road of phase 1 opens at the start, the road of phase 2 after phase 1's boss, and the road of phase 3 after phase 2's boss, with both keys.
- **Finished phases close:** once the party returns, the road of a finished phase is closed. No phase is played twice.
- **The first fork room:** each phase's road leads first to a fork room. It gives no rewards. Its two roads are the phase's two choices: in phases 1 and 2, the two regions on offer; in phase 3, the two areas of column 1. See [fork rooms](#fork-rooms).
- **Return:** once a boss of phase 1 or 2 falls, the party uses the Guild's portal in [the boss reward room](#the-boss-reward-room) to return here.
- **On each return:** the party vault, the consumables stall and the item merchant open, and every merc rests back to full health and mana.
- **No hiring:** the party is picked on the [pick screen](05-mercenaries.md#the-pick-screen) before the run. Nothing hires here, before phase 1 or on a return.
- **The way into the capital:** phase 3's road leads to the sealed capital, opened by the two keys.
- **Levels:** the Guild House is not an area and gives no level.

## Fork rooms

Settled by the maintainer on 2026-12-11. Every area offers 2 choices for the next, so the choice moves out of the area and into a room of its own, as Aghanim's Labyrinth shows a room's reward and then its two doors.

- **One exit:** every Fight, Elite and Labyrinth area has exactly 1 exit, to its fork room. The area shows no road choice.
- **The same room:** every fork room is the same small safe room, in the phase's ground and its plainest look. It holds no monsters and is not an area. It gives no level of its own.
- **Rest point:** the party pauses here after each area. Nothing attacks, and nothing hurries the player on. It does not heal: Camps, blossoms and potions do.
- **Rewards:** the area's rewards wait here: every living merc's upgrade offer (common, or elite after an Elite or Labyrinth area), the area's chest (by the [road reward](#road-rewards): Gold, Cards or Lives) and a Labyrinth area's bonus gold. The Lives chest's choice of mercs is made here.
- **Roads:** 2 roads, each with the Guild's signpost naming the area ahead, its objective, its encounter and its road reward. 1 road where the next column has a single area: the boss, or phase 3's Camp.
- **Events:** an Event stands in the fork room when one rolls. The party takes the rewards, finishes the Event, then picks a road. See [Events](#events).
- **Phase 3's Camp:** the fork room after column 4 of phase 3 holds the Camp, and its one way on is the stair down to the tomb.
- **Crossing:** the area behind collapses once the bearer is in the fork room, as it does today when the bearer crosses into a new area. See [stages](11-stages.md#layout).

## The boss reward room

The boss field of phases 1 and 2 has 1 exit, to a reward room. It is built as a fork room with no roads.

- **Rewards:** every living merc's Covenant offer and the region's key.
- **The Guild's portal:** in place of roads, a Guild portal, as Diablo 2's town portal. The bearer walks to it and uses it. A short resolution screen says the contract is settled and the party returns to the Guild House, then the party stands in the Guild House.
- **No way on:** the portal is the only way out. Phase 3 has no boss reward room: the tomb ends the run.

## Regions

Settled in outline by the maintainer on 2026-12-11. The regions themselves are open.

Phases 1 and 2 are Guild contracts. Each sends the party to a region outside the sealed capital, ending at the region's boss, who gives a key. A region is not bound to the Hollow, its four factions or the four old layers, so new regions can bring new levels and monsters.

- **The pick:** the fork room after the Guild House offers 2 regions, one on each road. Taking a road picks the phase's contract. See [the Guild House](#the-guild-house).
- **A region sets:** its encounter pool, its boss pool, its ground and its look. The map of the phase, its columns, Labyrinth columns and Events stay as [the map of a phase](#the-map-of-a-phase) says.
- **Keys:** the boss of each contract gives a key. The two keys open the way into the capital for phase 3.
- **First regions:** the outskirts (phase 1 below) and the chasm walls (phase 2 below) are the first region of each phase, with their encounters and boss pools as written.
- **Phase 3:** it has no region pick. It is always the capital's interior, the palace and the tomb.

Decided by the maintainer on 2026-12-13:

- **Not now.** Phases 1 and 2 are not tied to phase 3's capital by place in the lore, so the run needs no region pick yet. Each phase keeps its one pool of encounters and bosses.
- **Keys** are a plain count: each contract's boss gives one, and two open the third road. This is built.
- **When regions come,** a region can serve either phase, with its monsters' stats written per phase.
- **When regions come,** the fork room's signposts show each region's rolled boss.

Still open, for when regions come: which regions exist, with their encounters and bosses. The pick's draws must come after the `map` stream's existing draws, so old seeds keep their maps.

## Phases

### Phase 1: the outskirts and the approach

The bearer leaves the Guild House and walks the old king's road toward the Hollow. The land near the rim is dying. The Blight spreads through the woods, the drowned walk out of the flooded fens, and the Church's first keepers watch the road.

- **Where:** the surface, from the Guild House to the rim of the chasm. Draws on the Marches.
- **Ground:** earth. Blossoms 2. Water 1 to 2. No embers.
- **Factions:** Blight, the drowned, the Church's first keepers. A few Hollow soldiers from column 3.

### Phase 2: the exterior of the capital

The road goes down the chasm walls to the sunken city. The Old King's guard holds every terrace and bridge, and their siege lines face the city gate. Outside the walls lies the capital's necropolis, still kept by the Church.

- **Where:** the chasm walls and the ground outside the city walls. Draws on the Rift Road, with the Church's dead from the Undercroft.
- **Ground:** rock. The Necropolis is flagstone. Embers 2 to 3. Blossoms 1. No water.
- **Factions:** the Old King's guard first. The Blight in the walls. The Church at the necropolis.

### Phase 3: the interior of the capital and the palace

Inside the walls the city is flooded and dark. The Church keeps its seal in the cloisters, the drowned fill the cellars, and the first of the Hollowed hunt in the streets. Deeper in, the palace and the cathedral stand over the Creditor's tomb. The Hollowed rule the ruins, the Old King's statues wake, and the Church makes its last stand at the seal. The phase ends at the tomb, where the seal breaks.

- **Where:** the streets, cellars and cloisters inside the walls, then the palace, the cathedral and the royal crypts. Draws on the Drowned Undercroft and the Sunken Crown.
- **Ground:** flagstone. Water 1 to 3. Embers 0 to 2. Blossoms 1 to 2.
- **Factions:** the Church and the drowned first. The Hollowed from column 2. The Old King's guard in the barracks and the palace. The Church again at the cathedral.

## Encounters

Each Fight or Elite area is an encounter, as each room is in the Labyrinth. An encounter sets four things:

- **Name:** shown on the map and the signpost.
- **Pair:** one large monster and one small one, in [monster pairs](18-difficulty.md#monster-pairs). A monster belongs to one encounter and appears in no other. `src/gen/stage/packs.ts` keys each `FACTIONS` row by encounter instead of by layer. The monsters' own `from` gates go: the encounter's opening column is the only gate.
- **Look:** the ground kind, the patch counts and the props.
- **Layout:** a ground plan from `src/gen/fields.ts`.

Phases 1 and 2 have 8 encounters each. Phase 3 has 16, the old phase 3 and phase 4 pools together. That is 32 encounters in all. Nothing is cut. The roll never reads the pool's size. The first 5 of phases 1 and 2 are the themes approved on 2026-11-30. The rest are new. The pool is meant to grow, as the Labyrinth's does. An encounter whose monsters are not all built fields stand-ins. See [before a pair is built](18-difficulty.md#before-a-pair-is-built).

Opening columns count fight columns, 1 to 4. The first draft counted 8 columns. Each opening column was scaled to 4, and the late openers stayed late.

The Labyrinth is not an objective, so no encounter lists it. A Labyrinth area still takes an encounter's look. See [Labyrinth areas](#labyrinth-areas).

Ambush and Maze are gone as objectives. No encounter lists them. Ambush had no goal of its own, and the Labyrinth area replaces the maze.

Objectives by phase:

| Objective | Phases |
|---|---|
| Hunt, Horde, Vault | All |
| Escort | 1 and 2 |
| Collapse | 2 |
| Ritual | 3 |

This keeps the old limits: Escort in the Marches and the Rift Road, Collapse on the Rift Road, Ritual from the Undercroft down.

The Silence is dropped (maintainer, 2026-12-02). No map rolls it and no encounter lists it.

### Phase 1 encounters

| Encounter | Opens | Pair (large, small) | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Burned Village | Column 1 | Gibbet Keeper, Husk | Earth. Burned house walls, rubble, gibbets. 1 water. | Ruins (new) | Hunt, Horde, Escort |
| Blighted Wood | Column 1 | Rotwood, Mite | Earth. Dense dead trees. 2 blossoms. | Grove, dense | Hunt, Horde, Vault |
| Drowned Fen | Column 1 | Drowned Wailer, Bloat | Earth. 3 to 4 water, dead reeds as dead trees. | Grove, sparse | Hunt, Escort, Vault |
| Pilgrim Road | Column 1 | Cantor, Penitent Slinger | Earth. Wayside altars, candles, banners, pikes along the road. | Grove, sparse | Hunt, Horde, Escort, Vault |
| Carrion Field | Column 1 | Grave Gorger, Carrion Moth | Earth. An old battlefield of the Old King's war: broken carts and pikes as rubble, few dead trees. 1 blossom. | Grove, sparse | Hunt, Horde, Vault |
| Tithe Barn | Column 1 | Tithe Bailiff, Tithe-Taker | Earth. The Church's barns and granaries as house walls, hay as rubble, eye banners. | Ruins (new) | Hunt, Horde, Escort, Vault |
| Mill Weir | Column 2 | Drowned Miller, Weir Leech | Earth. A flooded mill race: 3 water in a line, the mill's walls, dead reeds as dead trees. | Grove, sparse | Hunt, Escort, Vault |
| The Rim | Column 3 | Chain Warden, Hollow soldier | Earth at the edge of the chasm. Chasm cells, few trees. | Bridges | Hunt, Horde |

- **Open by column:** column 1 offers 6 encounters, column 2 offers 7, columns 3 and 4 offer 8.
- **Boss fields:** the Brood Mother and the Lantern-Eater fight in the Blighted Wood's look. The Drowned Reeve fights in the Drowned Fen's. The Drowned Choir fights on an island in the Drowned Fen's look. The Abbess fights in the Pilgrim Road's, at a roofless abbey.
- **The Rim** is the first view down into the Hollow, so it opens in column 3, late in the phase.
- **New:** the Carrion Field gives the Blight a second encounter, the Tithe Barn the Church, and the Mill Weir the drowned.

### Phase 2 encounters

| Encounter | Opens | Pair (large, small) | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Cliff Terraces | Column 1 | Hollow Shieldbearer, Hollow Archer | Rock. Stone pillars. 2 to 3 embers as the guard's watch fires. | Cavern | Hunt, Horde, Escort, Collapse |
| Chasm Bridges | Column 1 | Rift Vulture, Crawler | Rock islands over the chasm. | Bridges | Hunt, Escort, Collapse |
| Necropolis | Column 1 | Ossuary Priest, Bone Thrall | Flagstone. Tomb walls in rows, candles, altars. | Halls | Hunt, Horde, Vault |
| Ember Kilns | Column 1 | Kiln Brute, Ember Husk | Rock. The guard's forges in the chasm wall: 3 to 4 embers, stone pillars, slag as rubble. | Cavern | Hunt, Horde, Vault, Collapse |
| Siege Lines | Column 2 | Siege Captain, Hollow Pikeman | Rock and earth. Palisades of pikes, horn posts, rubble. | Ruins (new) | Hunt, Horde, Vault, Escort |
| Signal Towers | Column 2 | Beacon Keeper, Hollow Runner | Rock ledges with watch towers: braziers on pillars, the guard's banners. 1 ember. | Bridges | Hunt, Escort |
| Plague Pits | Column 2 | Pyre Monk, Gravedigger | Rock and earth outside the walls. Burial pits as chasm cells, altars, candles, 2 embers as pyres. | Ruins (new) | Hunt, Horde, Vault |
| Blight Seam | Column 3 | Blight Mound, Seam Grub | Rock. Ragged walls, few pillars, 1 ember. | Cavern | Hunt, Horde, Vault |

- **Open by column:** column 1 offers 4 encounters, column 2 offers 7, columns 3 and 4 offer 8.
- **Boss fields:** the `Gatekeeper` and the Siege Crew fight in the Siege Lines' look, before the city gate. The Bridge-Warden fights on his bridge, in the Chasm Bridges' look. The Ossuary Bishop fights in the Necropolis. The Usurper fights in the Cliff Terraces' look, on the guard's terraces under the Old King's banner.
- **The Signet** of the Old King is found here. See [regalia](#regalia).
- **New:** the Ember Kilns and the Signal Towers are the guard's. The Plague Pits are the Church's, where the capital burns its dead outside the walls.

### Phase 3 encounters

Phase 3 rolls from 16 encounters. The first 8 are the old phase 3's, the interior of the capital. The last 8 are the old phase 4's, the palace. The interior opens first. The palace opens from column 3, and the cathedral, the reliquary and the way down to the tomb open in column 4.

| Encounter | Opens | Pair (large, small) | Look | Layout | Objectives |
|---|---|---|---|---|---|
| Flooded Cellars | Column 1 | Drowned Bell, Bilge Rat | Flagstone. 3 to 4 water. Broken barrels as rubble. | Cavern | Hunt, Horde, Vault, Ritual |
| Cloister | Column 1 | Flagellant, Penitent | Flagstone. Altars on blood sigils, candles, eye banners. | Halls | Hunt, Horde, Ritual |
| Sunken Streets | Column 1 | Confessor, Chain Acolyte | Flagstone. Broad streets between broken houses. 2 water. | Ruins (new) | Hunt, Horde, Vault |
| Cistern | Column 1 | Drowned Diver, Cistern Eel | Flagstone. 4 to 5 water between rows of pillars. | Halls | Hunt, Vault, Ritual |
| Scriptorium | Column 1 | Inquisitor, Scribe | Flagstone. Desks and shelves as rubble, candles, eye banners. | Halls | Hunt, Horde, Ritual |
| Barracks | Column 2 | Hollow Halberdier, Hollow Crossbowman | Flagstone. Pillared halls, weapon racks as rubble. | Halls | Hunt, Horde, Vault |
| Hollowed Market | Column 2 | Hollowed Butcher, Hollowed Urchin | Flagstone. Stalls as house walls, 1 water. Few braziers. | Ruins (new) | Hunt, Horde, Vault |
| Royal Kennels | Column 2 | Kennel Beast, Hollowed Hound | Flagstone yards. Kennel walls, straw as rubble, dead trees. | Ruins (new) | Hunt, Horde |
| Hollowed Warrens | Column 3 | Whisperer, the Hollowed | Flagstone and rubble. Few braziers, so less light. | Cavern | Hunt, Ritual |
| Palace Plazas | Column 3 | Hollowed Noble, Hollowed Courtier | Flagstone. Wide plazas, fallen statues as rubble. 1 to 2 embers. | Ruins (new), open | Hunt, Horde, Vault |
| Throne Halls | Column 3 | Gilded Effigy, Royal Guardsman | Flagstone. Pillared halls, banners of the Old King. | Halls | Hunt, Vault |
| Dark Gardens | Column 3 | Skulker, Crown-Moth | Flagstone paths, dead trees, 2 water. Few braziers. | Grove | Hunt, Horde |
| Armory | Column 3 | Royal Armorer, Hollow Squire | Flagstone. Pillared halls, weapon racks as rubble, 2 embers as forges. | Halls | Hunt, Horde, Vault |
| Cathedral of the Seal | Column 4 | Censer-Bearer, Seal Zealot | Flagstone. Altars, candles, eye banners, blood sigils. | Halls | Hunt, Horde, Ritual |
| Reliquary | Column 4 | Reliquary Bearer, Chorister | Flagstone. Shelves of relics, altars on blood sigils, candles. | Halls | Hunt, Vault, Ritual |
| Royal Crypts | Column 4 | Revenant Knight, Crypt Shade | Flagstone. Tomb walls, sarcophagi as rubble, candles. | Halls | Hunt, Vault, Ritual |

- **Open by column:** column 1 offers 5 encounters, column 2 offers 8, column 3 offers 13 and column 4 offers 16.
- **Late openers:** the Hollowed Warrens and the palace encounters (Palace Plazas, Throne Halls, Dark Gardens, Armory) open in column 3. The Cathedral of the Seal, the Reliquary and the Royal Crypts open in column 4. The Royal Crypts are the way down to the tomb.
- **Boss fields:** none. The Creditor's tomb is the phase's end.
- **The Scepter and the Crown** of the Old King are found here. See [regalia](#regalia).
- **New:** the Cistern is the drowned's and the Scriptorium the Church's. In the Hollowed Market the Hollowed first hunt the streets, from column 2. The Royal Kennels are the Hollowed's, the Armory the guard's, and the Reliquary the Church's last relics before the seal.

### Places that are not encounters

- **Camps and Towns** are Events. They take no encounter and are not areas. See [Events](#events). Their scene uses the phase's ground and its plainest look: the look of the phase's first encounter, with no enemies.
- **The Guild House and the fork room** stand before column 1 of every phase. Neither is an area.

## Choosing an area's encounter

Encounters are rolled with the layer map, from the `map` stream, after its last existing draw (`rollMutators`). The draws before it do not move, so every saved and shared seed keeps its map (`src/gen/CLAUDE.md`).

An area's objective follows its encounter's theme: the encounter is chosen first, and the objective comes from its list. The map draws before the encounter roll stay as they are, so the objective the map rolled is kept when the encounter lists it.

For each column, from the first to the last, and for each Fight or Elite area in it:

1. Start from the phase's pool: every encounter open at this column.
2. Remove every encounter already given to an area on any path into this one. No walked path meets an encounter twice.
3. Remove every encounter already given to another area of this column. A column's choices never show the same encounter twice.
4. Pick one of what is left, each with the same weight.
5. If nothing is left, put back what step 3 removed and pick again. If still nothing is left, put back what step 2 removed, the encounter seen longest ago on the path first.
6. Fit the objective to the encounter. If the encounter lists the area's objective, keep it. Otherwise pick one of the encounter's objectives that the depth allows (`objectivesFor`), each with the same weight. Then roll the area's challenge again and drop the mutators the new objective does not allow, picking replacements from what it allows. Every encounter lists Hunt, so a fit always exists. The opening Hunt of the run stays a Hunt.

- **The objective follows the encounter:** step 6 is the rule of 2026-12-01. The encounter is rolled first.
- **Twice on a map:** an encounter may stand twice on one phase's map, in two columns no path joins.
- **Openers:** area rolls in column 1 and 2 roll like any other, so no phase always opens on the same encounter.
- **A growing pool:** the rule never counts the pool. A new encounter is one more entry in its phase's list, with an opening column and its objectives. A larger pool only makes step 5 rarer.
- **A pool of 8 and 4 columns:** a path crosses 4 fight areas, so it meets at most 4 encounters and 4 columns cannot exhaust a pool of 8. Step 2 counts every area on any path into a room, which is more than one path. Column 4 of phase 1 is the widest case: up to 7 earlier areas and 2 others in its column can be removed from 8. Step 5 stays as the fallback. The roll's test must count how often it fires.
- **At least 3 per column:** every fight column, the boss column excluded, opens at least 3 encounters, so each column's areas can differ (maintainer, 2026-12-01). The pools above open 4 or more in column 1. The roll's test checks the minimum for every phase and column.
- **A pool of 16:** phase 3 crosses 4 fight areas. Column 1 opens 5 encounters for 2 areas. Steps 2 and 3 never empty it.
- **Labyrinth areas:** they roll an encounter by steps 1 to 4, skipping the objective fit. See [Labyrinth areas](#labyrinth-areas).
- **Seeds:** a new encounter changes the rolls of seeds made before it. three-phases records the pool's order in its outcome, as it does for boss pools.

The map and the signpost show the encounter's name next to the objective, as the Labyrinth's outposts show a room's name.

## Bosses

Each of phases 1 and 2 rolls its boss from a pool of 5, from the `map` stream. The layer map shows its name from the start. Phase 3 has no pool: its last column is the Creditor's tomb. With two pools of 5, a run has 25 boss orders.

| Boss | Phase | Why it fits |
|---|---|---|
| The Brood Mother | 1 | A Blight boss of the woods, and the simplest test: target priorities. |
| The Drowned Reeve | 1 | A drowned magistrate of the flooded fens on the surface. |
| The Lantern-Eater | 1 | A Blight moth. It teaches the lantern early, before the dark phases. |
| The Abbess | 1 | The Church's first keepers watch the road. She is their abbess, at a roofless abbey on the pilgrim road. |
| The Drowned Choir | 1 | A Church boss on an island fight, in the flooded fens. It moves from the old phase 3. |
| The `Gatekeeper` | 2 | Holds the city gate, the end of the exterior. |
| The Siege Crew | 2 | The guard's ballista on the siege lines before the gate. |
| The Bridge-Warden | 2 | His field is a bridge over the chasm, the middle of the Rift Road. |
| The Ossuary Bishop | 2 | The capital's dead lie outside its walls, in the necropolis he keeps. |
| The Usurper | 2 | He holds the Old King's crown, and the guard's terraces are his. It moves from the old phase 3. |

- **Parked:** the Hollowed Saint and the Faceless Regent are Hollowed, who appear only inside the walls. No phase fits them, so they leave the pools until a phase does. The bestiary notes them as parked.
- **Stats:** a moved boss takes its new phase's boss stats. See [bosses](18-difficulty.md#bosses).
- **Covenants:** a story run gives 3: the start and the bosses of phases 1 and 2. Nothing sells a Covenant, and the Creditor gives none.
- **Field look:** each boss field takes the look of the encounter named in its phase's section.
- **Built today:** the Brood Mother, the `Gatekeeper`, the Abbess and the Hollowed Saint. `resolveBoss` falls back to the first built boss of a pool. Check which of the moved bosses are built.
- **Pools in code:** `POOLS` in `src/content/bosses/index.ts` becomes two pools of 5. The order of ids inside a pool decides old seeds' rolls, so three-phases records the change in its outcome.

## Phase 3 and the tomb

Phase 3 begins at the Guild House and ends at the tomb. It has no boss and gives no Covenant.

- **The way in:** the road from the Guild House to the capital, opened by the keys of phases 1 and 2.
- **Fight columns:** columns 1 to 4, each area rolled from phase 3's 16 encounters by the [opening columns](#phase-3-encounters).
- **The Camp:** every area of column 4 has one exit, to a Camp Event. The Camp is not an area and holds the stair down to the tomb, between two braziers. The bearer's dreams of the tomb are clearest there.
- **The tomb:** the closed chamber of [the final fight](10-lore.md#the-final-fight). It is the phase's only area after column 4.
- **Why no boss:** the Creditor is the phase's boss. The party's fight in phase 3 is the way through its 4 fight columns.

## Labyrinth areas

A Labyrinth area is its own map area, as a Trap room is in Aghanim's Labyrinth. It is not an objective, and no encounter rolls it. Its floor is the maze of `src/gen/stage/maze.ts`, with traps and no enemies. It is optional: the other choice at the same branch is a fight.

### Aghanim's rule

- Trap rooms are offered at depths 1-2 to 1-4, 2-1 to 2-4 and 3-1 to 3-3. Never at the run's first depth.
- Each depth offers 2 rooms. One may be a Trap room, so the other is a fight.
- A Trap room always gives the elite reward, with chests on the course and bonus gold for no deaths and for no damage.

### Columns

| Phase | Labyrinth columns | Aghanim's depths |
|---|---|---|
| 1 | 2 to 4 | 1-2 to 1-4 |
| 2 | 1 to 4 | 2-1 to 2-4 |
| 3 | 1 to 3 | 3-1 to 3-3 |

- **Count:** 10 Labyrinth columns in a run (3, 4 and 3), the same as Aghanim's trap depths.
- **Never first:** phase 1's column 1 is the run's first depth and holds only a Hunt.
- **Areas:** a Labyrinth column holds at most 1 Labyrinth area for every 2 areas. A column of 2 or 3 areas holds 1.

### The map guarantees a way in

- **Pair:** in each Labyrinth column the Labyrinth area stands beside a fight area, in neighbouring rows, as Aghanim's two doors stand side by side. The two share their roads in: every road into one also enters the other. Every road into a Labyrinth column enters such a pair, so a path always meets the choice. Taking the fight does not force the Labyrinth, so the Labyrinth stays optional.
- **Roads:** every area before the column, and the fork room, has an exit to both rooms of the pair. A room that had one exit on the plan gets a second. The second road may lead to a room that is not beside it on the plan. Such a road takes an edge no other road of the room uses.
- **No fight to pair with:** the roll adds a fight area beside the Labyrinth, up to 3 rooms in the column. Camps, Towns and Events are not areas, so a column of two or more areas always holds two fights in neighbouring rows.
- **Draw order:** the Labyrinth marks draw from the `map` stream before the encounter roll, because they add roads and the encounter roll must read every road into a room. The draws of the layer map do not move. The encounter roll gives the Labyrinth its encounter by steps 1 to 4.

### Reward

- **Offer:** the elite-tier offer, as an Elite area gives. Every living merc picks 1 of 3 cards.
- **Level:** the area's level. A Labyrinth area gives one. See [experience per area](18-difficulty.md#experience-per-area).
- **Chest:** the area's chest, in its fork room. It holds Gold, Cards or Lives, by the [road reward](#road-rewards) the map showed.
- **Bonus gold:** +50% of the road gold for no merc going down, and +25% for no trap hit on the party. A merc goes down when it falls, with or without a life.
- **No effects:** it rolls no area effects and no mutators. It fields no monsters.

### Its look

- **Pick:** a Labyrinth area picks an encounter of its phase by the roll's steps 1 to 4: open at its column, not on a path into it, not in its column, picked at random.
- **Take:** only the encounter's look: ground kind, patch counts and props. The maze replaces its layout. The pair is not fielded and no monster spawns.
- **Count as seen:** the encounter counts as given to this area in later steps, so a path does not see the same look twice.
- **Boss and mini-boss:** none stand here.

## Events

A redesign of the Events (no monsters, most choices on one merc) is drafted in [omens and Events](19-omens-and-events.md#events-redesign), not settled. This section is the game as built until it settles.

An Event follows Aghanim's event rooms. It stands between two columns, and the player cannot pick it. It appears at random, and its list is gated by phase. No Event is guaranteed, except the Camp before the tomb.

### Where an Event stands

- **In the fork room:** every area already has 1 exit, to its fork room (2026-12-11). An Event stands in that fork room.
- **The Event holds the choice:** the fork room's roads open after the party finishes the Event.
- **Where it belongs:** the Event belongs to the area before it (`MapNode.event`) and the map draws it as a small room between the two columns, on the roads that leave that area.
- **No column, no level:** an Event is not an area. It replaces no fight and gives no level.
- **Signpost:** the signpost into the area shows an Event symbol, so the player knows an Event waits in its fork room.
- **Labyrinth guarantee:** an Event keeps [the rule above](#the-map-guarantees-a-way-in). When it leads into a Labyrinth column, one of its exits is a Labyrinth area and another is a fight.
- **Removed from the map:** Event areas, Camp areas, Town areas and Ambush leave the map. Events, Camps and Towns exist only as these nodes.

### Kinds

| Kind | What it is | Phases |
|---|---|---|
| The 8 story events | The text choices of `src/content/events.ts`, listed below. | By list |
| Camp | Rest and heal, drill, and the bearer's dreams. | 1 to 3 |
| Town | Removed (maintainer, 2026-12-11): the shop opens at every phase start. See [the item rework](06-items-inventory.md#item-rework-maintainer-2026-12-10-and-2026-12-11). | None |

- **Kind weights:** a story Event weighs 1, a Camp 2 and a Town 2. A phase 3 Event can be a story Event or a Camp.
- **The Camp:** it heals every merc and the bearer. It does not give lives. See [merc lives](#merc-lives).
- **The dreams:** the Camp is where the bearer's dreams of the Writ and the tomb play, as the lore asks.

### Source columns and chances

| Phase | Source columns | Chance per area | Expected random Events on a path |
|---|---|---|---|
| 1 | 1 to 3 | 25% | 0.75 |
| 2 | 1 to 3 | 30% | 0.90 |
| 3 | 1 to 3 | 25% | 0.75 |

- **Source column:** any area in a source column may lead into an Event, a Labyrinth area included. Column 4 never does: it leads to the boss, or in phase 3 to the Camp.
- **Total:** a path meets 2.4 random Events on average, and 3.4 Events with phase 3's Camp. 6% of runs meet no random Event, so they meet only that Camp.
- **Per phase:** 58% of phase 1 paths meet at least 1 random Event, 66% of phase 2 paths and 58% of phase 3 paths.
- **Camps and Towns among them:** by the weights, a random Event is a Camp or a Town 36% of the time in phase 1 and 33% in phase 2. In phase 3 it is a Camp 25% of the time.
- **Draw order:** the chance rolls in `MAP_ROLLS` after the Labyrinth marks and the encounter roll, and before the rating's Elite and the area effects, from the `map` stream, so a seed's Events are the same at every rating. `generateLayerMap` no longer draws for Camps, Events and Towns, so every seed's map changes.
- **In the code:** an Event is `MapNode.event` (`camp`, `event` or `town`) on the area before it, and the party's place is `node.inEvent` while it is in the Event. The area's exits are `next` and are shown by the Event.

### The Camp before the tomb

- **Always:** every area of phase 3's column 4 leads to a Camp Event, and the Camp leads to the tomb.
- **Not random:** this Camp does not use the chance table.

### Story event lists by phase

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

- **Counts:** 7 story Events in phase 1, 8 in phase 2 and 6 in phase 3.
- **Code:** `layers` become 0 to 2. `ALL_LAYERS` is `[0, 1, 2]`. `cellar` is `[1, 2]`. Nothing else in an Event changes.
- **Event fights:** `deadBearer` and others may start a fight with a helper named `ambush` in `events.ts`. That is an Event's own scene, not the Ambush objective.

## Road rewards

A fight's chest holds one of three things: Gold, Items or Lives. The signpost and the map show the kind before the party picks a road.

| Reward | What it gives |
|---|---|
| Gold | Gold for the road, plus the bonus for the area's challenge. |
| Cards | The area's card drops, guaranteed. It replaces the Items reward (maintainer, 2026-12-11), since monsters no longer drop gear. |
| Lives | 4 lives, which the player assigns to mercs. See [merc lives](#merc-lives). |

- **Not rewards any more:** Cards, Materials and Respite. Players are not drawn to Cards or Materials, and a well-built healer fills Respite's place. Cards and Materials still drop from monsters as items do today. Only the road reward kind goes.
- **Different at a fork:** two roads from one fork never show the same reward. A fork has at most 3 exits and 3 kinds, so the rule always holds. A Labyrinth area counts as a road with its own kind.
- **Elite areas:** an Elite area gives an elite offer instead of a common. Its chest is the same as a Fight area's and is not doubled. An Elite Lives chest gives 4 lives.
- **Stream:** the reward rolls from the `map` stream, so the map and the signposts agree.

## Merc lives

Every merc has lives, as in Aghanim's Labyrinth. The bearer has none: its death ends the run.

### Starting lives

| Rating | Lives per merc |
|---|---|
| 0 | 4 |
| 1 and 2 | 3 |
| 3 and 4 | 2 |
| 5 to 7 | 1 |
| 8 | 0 |

### What a fall does

- **With a life:** the merc spends 1 life and stands up after 10 seconds.
- **With none:** the merc stays down until the area is cleared. Then it stands up.
- **No permanent death:** no merc is lost for good. This replaces "Mercs die permanently" in doc 01.
- **The bearer:** when the bearer dies, the run ends.
- **An area never fails by lost mercs:** an area ends when its objective is done, or when the bearer dies.

### Getting lives

- **A Lives chest:** it gives 4 lives. The player assigns them, one at a time, to any mercs, in the pause menu or at the chest.
- **No cap:** a merc may hold any number of lives.
- **Nothing sells lives:** no shop, Camp or Temple gives one.
- **Rewards:** Lives is one of three road rewards. See [road rewards](#road-rewards).

### Standing up

- **After 10 seconds:** a merc that spent a life stands up with full health and mana, as in Aghanim's Labyrinth (maintainer, 2026-12-10).
- **After the area:** a merc with no life stands up with full health and mana when the area is cleared.
- **Camp healing:** a Camp heals every merc and the bearer to full health and mana, or half the missing amount at rating 7. No merc is down at a Camp, since the area before it was cleared and stood every merc up. A Camp gives no lives.

### No hiring

- **The party:** the run starts with the mercenary pick screen: 6 recruits, and the player picks the party of 4 from them. That party is the run's party. No Town, Camp, wanderer or Event hires a merc.
- **Lives:** every merc holds its own lives from the start, and none leaves the run.
- **No bench:** the 2 recruits not picked are gone once the pick is confirmed (maintainer, 2026-12-02; the pick screen 2026-12-11).
- **No desertion:** a merc whose morale breaks stays in the party. Broken morale keeps half of its Discipline in a fight (maintainer, 2026-12-02). See [morale](05-mercenaries.md#morale).

### Other places lives touch

- **No tavern:** the Town has no tavern, since no one is hired after the Guild House.
- **No raising:** the Temple does not raise a merc, since none stays down. The Resurrection item and the raise card are gone with it. The Temple keeps its other services.
- **Creditor's souls:** every fall feeds one soul, with a life or without. See [souls](18-difficulty.md#souls).
- **No losses bonus:** it means no merc went down, in any area.

## Regalia

The Old King's regalia stays in phases 2 and 3, as [lore](10-lore.md#the-old-king) has it. The Crown moves from phase 4 to phase 3. Each piece has an encounter it favors.

| Piece | Phase | Where |
|---|---|---|
| The Signet | 2 | An Event, or the elite of a Siege Lines area (columns 2 to 4). |
| The Scepter | 3 | An Event, or the elite of a Barracks area (columns 2 to 4). |
| The Crown | 3 | The elite of a Throne Halls area (columns 3 and 4), or a hidden node. |

- **Both in phase 3:** the Barracks open at column 2 and the Throne Halls at column 3, so the Scepter can come first. The two cannot drop from the same area.

## Reading the older docs

Docs 11, 13 and 14 name the old layers. Read them as phases, in order, unless this doc says otherwise.

| Old layer | Read as | Exceptions |
|---|---|---|
| The Marches | Phase 1 | The Abbess is in phase 1. |
| The Rift Road | Phase 2 | The Ossuary Bishop is in phase 2. |
| The Drowned Undercroft | Phase 3 | The Abbess and the Ossuary Bishop are not in phase 3. The Drowned Choir is a phase 1 boss. |
| The Sunken Crown | Phase 3 | Its monsters join the Drowned Undercroft's. The Usurper is a phase 2 boss. The Hollowed Saint and the Faceless Regent are parked. |

- **Mini-bosses:** phases 1 and 2 use the four of their old layer. Phase 3 uses those of the Drowned Undercroft and the Sunken Crown. Elite areas field no mini-boss. Mini-bosses appear only in ordinary areas, as doc 13 says. They keep their own skills and carry no other modifier.
- **Ground patches:** the counts of `GROUND` in `src/gen/stage/ground.ts` are the phase defaults. An encounter may set its own, as its row says.

## New in this doc

- **Ruins layout:** a new ground plan for `src/gen/fields.ts`. Loose shells of house walls, two to four tiles a side, each with one or two gaps, on open ground with streets between. Used by 8 encounters: the Burned Village, Tithe Barn, Siege Lines, Plague Pits, Sunken Streets, Hollowed Market, Palace Plazas and Royal Kennels.
- **Encounters:** 32 as data: 8, 8 and 16. 12 are new, 3 in each of phases 1 and 2 and 6 in phase 3.
- **Monsters:** each encounter's pair is in [difficulty](18-difficulty.md#monster-pairs): 64 monsters, 32 of them new. [The bestiary](13-bestiary.md#monsters-for-the-pairs) holds the new ones.

## First guesses (tuned by fit nodes)

The maintainer does not approve these. The fit nodes and the run sim tune them.

- **Stand-up:** a merc with a life stands up after 10 seconds.
- **Lives chest:** 4 lives, in an Elite area as well.
- **Events:** the chance per area in [source columns](#source-columns-and-chances), and the kind weights.
- **Labyrinth bonus gold:** +50% for no merc down and +25% for no trap hit.
- **Trap field:** 45% of fights in stone encounters.
- **Camp at rating 7:** heals half of the missing amount.
- **Roll step 5:** the roll's test reports how often it fires. Phase 1 gets a ninth encounter if it fires in more than 1% of maps.

## Settled

- **Open choices of the first draft:** answered by the maintainer on 2026-12-01. 3 Covenants, with nothing selling one. The Drowned Choir goes to phase 1 and the Usurper to phase 2. The Hollowed Saint and the Faceless Regent are parked. Encounter names show on the map and the signpost. The trap field rolls only in stone encounters. The rating's trap damage covers every trap. The Labyrinth bonus gold is +50% and +25%. The Abbess stays in phase 1. The Necropolis does not take Ritual.
- **Trap field:** pressure plates and pits roll in stone encounters only: the Cliff Terraces, Chasm Bridges, Ember Kilns, Barracks, Armory, Throne Halls, Royal Crypts and Reliquary (`FIELD_CHANCE` in `src/gen/stage/hazards.ts`). The Vault's ring and the Labyrinth area's traps are the other traps. See [the rating](18-difficulty.md#the-rating).
- **Camps and Towns:** they are Events, not areas. Ambush is no longer an objective.
- **One modifier system:** area effects. Monsters carry no modifier of their own. See [area effects](18-difficulty.md#area-effects).
- **No raises, no hiring, no endless:** decided on 2026-12-01.
- **Level scale:** mercs start at level 1 and gain 2 levels per fight area and boss.
- **Second draft answers:** an Elite area does not double its chest. A merc that stands up is fully healed. Shortcuts leave the story run. An elite large monster keeps its stat boost. An Event may follow a Labyrinth area. Monster stat bands stay and the sim tunes them.
- **Fourth round (maintainer, 2026-12-01):** job design replaces the Cleric's Resurrection and Martyr Covenants. The Guild House offers 6 recruits and the Town loses its tavern. Wages stay. A merc down in the tomb stays down, and the Creditor collects its soul. Every fight column opens at least 3 encounters. The 32 new monsters and 12 new encounters stay.
- **Wages removed (maintainer, 2026-12-10):** no wages and no paymaster. Hiring is free. Debtor's Chain is gone. Nothing replaces wages as a morale source. This replaces "Wages stay" of the fourth round.
- **Items and shop (maintainer, 2026-12-10 and 2026-12-11):** no gear drops; monsters drop gold and cards. The shop opens only at phase starts and builds DotA-style recipes, whose lower tiers have more sockets. Quality tiers, affixes, refining, materials and the Town are removed. The Items road reward becomes Cards. A merc that stands up has full mana. See [the item rework](06-items-inventory.md#item-rework-maintainer-2026-12-10-and-2026-12-11).
- **Fifth round (maintainer, 2026-12-02):** no bench and no desertion. The Silence is dropped. Restless dead rise only from monster bodies. An item's level comes from its fight area. Lore is not a road reward: story text goes in Events, with a choice.
- **Areas per phase:** 5, decided by the orchestrator and kept here. The maintainer keeps the Camp before the tomb.
