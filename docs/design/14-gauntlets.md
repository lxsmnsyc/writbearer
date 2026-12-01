# Gauntlets

Draft. Improvements to the fight areas: the Hunt, the Horde and the Labyrinth, and new kinds beside them. How they work today is in [stages](11-stages.md#in-the-game-so-far).

## What is wrong today

- **The choice of road is blind.** A signpost names the objective, but not what the area pays. Every road looks the same apart from its objective.
- **Every area pays the same way.** A chest and gold appear at the end. Playing well and playing badly pay the same, except the Labyrinth's no-hit bonus.
- **Areas of one kind play alike.** Two Hunts differ only in where the packs stand.
- **The Horde gives no warning.** Waves walk in from the edges with no sign of where or what.
- **Elite areas are harder.** They have more threat, an extra large pack and extra area effects. They give each merc an elite upgrade offer.
- **Elite areas are harder and pay more.** They have more threat and an elite. They pay double the road reward and give each merc an elite upgrade offer.

## Changes to every gauntlet

### Rewards shown on the road

As Hades's doors. Each signpost shows the objective and the reward.

| Reward | What the chest holds |
|---|---|
| Gold | A large pile of gold. |
| Items | An item of Magic quality or better, for a job in the party. |
| Lives | 4 lives, which the player gives to mercs. See [merc lives](17-phases.md#merc-lives). |

Cards, Materials and Respite are not road rewards any more. Cards and Materials still drop from monsters. Respite's place is a healer's. A Lore reward (a piece of the Old King's regalia or an earlier bearer's remains, only where the lore places one) stays open.

- The reward is rolled from the `map` stream, so the map and the signposts agree.
- The phase map shows each area's reward icon beside its objective.
- No two roads from one fork offer the same reward. A Labyrinth area counts as a road with its own reward.
- An Elite area's chest is the same as a Fight area's. It is not doubled. An Elite Lives chest gives 4 lives.
- Every cleared area also gives each living merc an upgrade offer, outside the reward: a common, or an elite in an Elite area and the Labyrinth. See [builds](16-builds.md).

In the game so far (`src/gen/graph.ts`, `Game.spoilsOf`):

- Every chest holds an elite's item, gold and two potions. The reward adds to that.
- Gold: the pile is four times as large.
- Items: two more items, Magic or better, each made for the job of a merc on its feet where a base of the level is.
- Lives: 4 lives go to a pool, and the player gives them out one at a time. See [merc lives](17-phases.md#merc-lives).
- Lore is not in yet. No regalia or remains are placed so far.

### Bonus challenge

As Aghanim's Labyrinth's room grades. Each gauntlet has one bonus challenge, shown in the objective badge from the start.

- Meeting it upgrades the reward: more gold.
- Failing it only loses the upgrade. The objective still opens the exits.
- The Labyrinth's "the bearer takes no hit" becomes one of these.

| Challenge | Met when |
|---|---|
| Untouched | The bearer takes no hit. |
| No losses | No merc dies. |
| Swift | The objective is done within a set time. |
| Thorough | Every pack in the area is dead. |
| Silent | No horn is blown and no bell is rung. |
| In order | The marked monsters of a Hunt die in the order shown. |

In the game so far (`src/game/bonus.ts`):

- Each fight on the map rolls Untouched, No losses, Swift or Thorough from the `map` stream.
- A Horde rolls only Untouched or No losses. Its field starts empty, so Thorough would always be met, and its waves keep their own time.
- Swift is 150 seconds for a Hunt and 120 for a Labyrinth, from when the party enters.
- Thorough counts the living monsters inside the area's rectangle when the objective is done.
- The badge shows the challenge, how it stands, and what it added once met.
- Meeting it doubles the chest's gold and adds nothing else. The old extras (a Rare item, a second card, twice the materials, raising a merc) are gone with the reward kinds they topped up.
- Silent is in, for the Silence. In order is not in yet: it needs the Hunt's order shown.

### Mutators

As Aghanim's Labyrinth's room modifiers. A gauntlet may roll one mutator. An Elite area always rolls one. The mutator shows on the signpost. Area effects are a different system and also show there. See [area effects](18-difficulty.md#area-effects).

| Mutator | What it does |
|---|---|
| Darkness | The party's light is halved. |
| Fog | No one sees past 4 tiles, monsters included. |
| Blood moon | Monsters below half health deal more damage. |
| Restless dead | Bodies not torn apart rise as Husks after 10 seconds, the party's dead too. |
| Volatile | Monsters burst when they die, shown on the ground first. |
| Alarmed | Every pack has a Horn-Bearer, and horn posts stand on the field. |
| Shield wall | Every pack has a Shieldbearer. |
| Plague | No health returns outside a fight, and potions heal less. |
| Frenzy | Monsters move faster but have less health. |
| Rich | Monsters drop twice the gold and materials. The packs are bigger. |

- A mutator raises the area's reward by one step, so a harder road can be chosen on purpose.
- Mutators come from the `map` stream.

In the game so far (`src/game/mutators.ts`):

- Darkness, Blood moon, Volatile, Restless dead and Alarmed are in. The other five are not yet.
- Alarmed: two horn posts stand on the field and every pack but the Church's has a Horn-Bearer. It is rolled only for Hunts, Escorts, Vaults and Collapses, whose packs wait to be woken.
- An ordinary fight has one 30% of the time. An Elite area always has one. Mutators keep their own rolls and are not part of the rating.
- The signpost shows them on a line under the objective. The map shows them in red under the area's name. The badge shows them as chips, with what each does on hover.
- Each mutator adds one elite's item to the chest.
- Darkness halves the party's sight and the bearer's lantern.
- Blood moon: a monster below half health deals 30% more damage to the party.
- Volatile: a dying monster leaves a 1.6 tile warning that strikes the party for 15% of health after 1 second.
- Restless dead: a monster body not torn apart rises as an aware Husk after 10 seconds, and can no longer be raised. A Husk that rose does not rise again. A fallen merc is never raised. Open question: the old text said the party's dead rose too, and a Respite stopped it. Respite is gone, and no doc says what happens to a fallen merc's body under this mutator.

### Mini-bosses

Elite areas field no mini-boss. An ordinary Hunt, Escort, Vault or Collapse has one about one time in four. See [mini-bosses](13-bestiary.md#mini-bosses).

### Elite gauntlets

- No affixes. An Elite area rolls extra area effects and fields an elite large monster. See [Elite areas](18-difficulty.md#elite-areas).
- No mutator rule of its own here: mutators roll as in the table above.
- No mini-boss.
- The chest is the same as a Fight area's. It is not doubled.
- Each living merc picks an elite upgrade on clearing it.

## The Hunt

Today: kill 3 to 5 marked monsters anywhere on the open field.

- **Arrows at the screen's edge** point to each marked monster the party has seen, so the field does not need to be searched blind.
- **Marked monsters react.** A marked monster that drops below half health runs to its nearest pack and wakes it. The Snare and Pin Down skills gain a use.
- In the game so far: the arrows are drawn for marked monsters once any of them has been in sight, and only while they are off the screen. A marked monster runs once, to the nearest monster still unaware, and wakes every monster within 3 tiles of it. If none is unaware, it fights on. A taunt stops the run.
- **Kinds of quarry.** Each Hunt rolls one:
  - **Leaders:** today's Hunt. The leaders of the farthest packs.
  - **Heralds:** the marked are Horn-Bearers. Each one that reaches a horn post calls a pack before it can be killed.
  - **Fugitive:** one marked mini-boss that flees from the party toward an escape at the far edge. If it escapes, the Hunt fails, the exits open, and the chest is empty.
  - **Nests:** the marked are Blight nests that do not move. Each one lays mites until it is destroyed.

## The Horde

Today: 4 to 6 waves from three edges, every 20 seconds, or 2 seconds after the last is beaten.

- **Warnings before each wave.** Its spawn points show on the ground 3 seconds before it arrives, as boss moves do.
- **The next wave shows in the badge**, with icons for its monsters, so the party can set orders before it comes.
- In the game so far: each wave's spawn point shows as a 2 tile circle 3 seconds before it comes. It harms no one, and mercs do not step out of it. A wave called early by the last one being beaten now comes 3 seconds later than before. The badge lists the next wave's monsters by kind, with a count.
- **Hold the light.** The Horde gains a brazier near the middle. While the bearer stands within its light, waves come only from the edges. Away from it, they may come from anywhere.
- **Call it early.** Between waves, the bearer can ring a bell to bring the next wave at once. Each early wave adds gold to the reward.
- **A last wave with a leader.** The last wave is led by an elite in ordinary Hordes, and by a mini-boss in Elite Hordes.
- **Kinds of horde.** Each Horde rolls one:
  - **Siege:** today's waves from the edges.
  - **Breach:** waves come through gaps in a ruined wall. A Vanguard can hold a gap.
  - **Rising:** the dead rise from graves across the field. Consecrate and Pyre stop a grave.

## The Labyrinth

The Labyrinth is its own area on the map, not an objective. It stands beside a fight in the same column, so the choice is optional. See [Labyrinth areas](17-phases.md#labyrinth-areas). It is an obstacle course with a start, an end and on average one path between them, with branches that rejoin it. It has no monsters: its challenge is the traps, which the player times the bearer's moves through. It gives the elite-tier offer, a level, a chest and bonus gold for no merc down and for no trap hit. See [the level director](15-director.md#the-labyrinth-reworked).

- **A key to the hall.** The hall's gate is locked. Its key lies on the way.
- **Levers and gates.** Some corridors are closed by gates. A lever elsewhere opens them.
- **More traps, with patterns.** Each trap keeps a fixed rhythm, so the player can learn its timing.

| Trap | What it does |
|---|---|
| Spike grate | A square that strikes on a rhythm, for the rating's trap damage. |
| Fire vent | A circle of fire on a rhythm, for the rating's trap damage. |
| Arrow slit | Fires a bolt along a corridor, shown as a line first. |
| Swinging blade | Sweeps across a corridor, back and forth. |
| Falling floor | A square of floor that drops away after it is stepped on, shown first. It stays open, which can cut a route. |
| Gas vent | Leaves a Venom cloud that lasts a few seconds. |

More traps to come, after Aghanim's Labyrinth's:

| Trap | What it does |
|---|---|
| Flamethrower | A jet of fire that shuts a stretch of the path for a while, shown first, then goes out. It points one fixed way, or turns in a slow circle, so the way past it opens and closes as it sweeps. |
| Pressure plate | A plate on the floor that does nothing until someone steps on it. After a short delay, shown on the ground, it strikes where it lies, then sets itself again. Unlike the falling floor, it stays. |
| Arrow launcher | A launcher at one end of a path that shoots arrows down it, each a projectile that flies its length. It reaches much farther than an arrow slit, which strikes only its own corridor. |

- In the game so far, reworked as [the level director](15-director.md#the-labyrinth-reworked) asks:
  - No monsters. The Labyrinth area rolls no Thorough bonus, no mutator and no area effect. Its traps follow the rating's trap damage: 25% of max health at rating 0, 40% at 1, 60% from 3 and 100% at 7.
  - The key lies on the way, in a way round or two thirds along the path. The bearer picks it up by walking over it, and the hall's gate opens.
  - One gate across the path, two from the second phase on, each outside every branch so no branch goes round it. Its lever stands on the path before it. The bearer pulls a lever by walking up to it.
  - Arrow slits, swinging blades and falling floors are in. Gas vents are not, since zones need an owner. Phase 1 has spikes, vents and arrow slits. Blades and falling floors come in phase 2 and after.
  - A floor falls in only in a cell the maze stays connected without, so a pit never cuts the only way.
- **Darkness.** The maze's walls block light as they block sight. Lanterns on the walls light parts of it.
- **Its look.** A Labyrinth area takes the look of an encounter of its phase and replaces the layout with the maze. See [Labyrinth areas](17-phases.md#labyrinth-areas).
- Gone: the stalker mini-boss, the packs in dead ends and the kinds of maze (Ruins, Catacomb, Hedge). A Labyrinth area fields no monster and no mini-boss.

## New kinds of gauntlet

| Gauntlet | Objective | Where | Inspired by |
|---|---|---|---|
| Escort | Refugees follow the bearer. Reach the exit with at least half of them alive. | Phases 1 and 2 | The Refugee node in the [overview](01-overview.md#stage-node-types). |
| Vault | A locked vault on the field. Its key is on a mini-boss, and traps guard it. Opening it is the reward. | All | The Treasure node. |
| Silence | Horn posts stand across the field. Destroy every post before its Horn-Bearer reaches it. | None now | The alarms in [stages](11-stages.md#alarms). |
| Ritual | The bearer must stand on three sigils in turn, 15 seconds each. Waves come while it stands. | Phase 3 | Aghanim's Labyrinth's hold-the-point rooms. The bearer breaking the Church's sigils is a clue to the twist. |
| Collapse | The floor falls away from the west. Reach the exit before it does. Packs stand in the way. | Phase 2 | The Bridge-Warden's fight, on a smaller scale. |

- Each new kind keeps the rules above: a reward on the road, a bonus challenge, mutators and mini-bosses.
- In the game so far, the Escort is in (`src/game/objective.ts`, `thinkWard` in `src/sim/ai.ts`):
  - It is rolled as often as the other three in phases 1 and 2, and never in phase 3.
  - Five refugees wait in a ring just inside the entrance, six in an Elite area. They are on a side of their own, so nothing that counts the party's mercs counts them. They are drawn small, hooded and robed in plain cloth, with a pale health bar.
  - A refugee waits until the bearer comes within 6 tiles, then follows it. With an aware monster within 2.5 tiles, it moves to the far side of the bearer from it. It steps out of warnings and never fights.
  - Monsters go for refugees as they go for the party.
  - Done once the bearer is within 4 tiles of an exit with at least half the refugees, rounded up, within 7 tiles of it. The refugees then go on their way.
  - It fails once fewer than half are left alive. The exits open, but there is no chest, no gold and no bonus.
  - It rolls Untouched, No losses or Swift, 150 seconds.
- The Vault is in too:
  - It is rolled in every phase, as often as the others.
  - A stone strongroom stands on the half of the field away from the lair, on cleared ground. Its door faces the way in where it can.
  - Six traps ring it 3.6 tiles out, eight in phase 3: spike grates and fire vents in turn, each on its own beat, so there is a way through.
  - The lair's leader carries the key, shown over its head. It drops where it dies, and the bearer takes it by walking over it.
  - Done once the bearer brings the key to the door. The vault opens, and its chest stands at the door with two more items than the reward would give, and twice the gold.
  - The key is on the area's mini-boss when it has one, or else on the lair's leader.
- The Ritual is in too:
  - It is rolled in phase 3 only, as often as the others.
  - Three blood sigils stand across the open field, one in each third, west to east. The field has no packs.
  - The bearer breaks them in that order by standing within 2.2 tiles of the middle for 15 seconds each. Stepping off pauses the sigil but keeps what was done.
  - A wave comes as the bearer steps onto each sigil, and another halfway through. Each shows on the ground 3 seconds first, from the field's edge, as a Horde's do. The waves share the area's threat budget and rise in strength, the last led by an elite once deep enough.
  - The next sigil has a gold ring that pulses and shows through the dark, filling with flame as it breaks. An arrow at the screen's edge points to it when it is off the screen. A broken sigil is wiped dull.
  - Done once the third sigil breaks. Monsters still standing are left to the party.
  - It rolls Untouched, No losses or Swift, 150 seconds.
- The Collapse is in too:
  - It is rolled in phase 2 only, as often as the others.
  - The open field with its packs. 3 seconds after the bearer walks 6 tiles from the entrance, the floor starts falling away from the entrance's edge toward the exits, half a tile a second, a fifth faster in an Elite area. It falls a whole tile at a time and stops at 68% of the way across, short of every exit.
  - The fallen floor is black whatever the light, with a ragged lip of rock at its edge. The next tile to fall is washed red, with a pulsing crack where it will break.
  - A monster on ground that falls is lost. One of the party is hurt for 20% of its health and scrambles back onto standing ground. A merc that is down is carried along.
  - Done once the bearer is within 4 tiles of an exit. The floor stops falling then.
  - It rolls Untouched, No losses, Swift (90 seconds) or Thorough.
- The Silence is in too (`src/game/alarms.ts`):
  - It is in no encounter's objective list now. See [kinds by phase](#kinds-by-phase).
  - Three horn posts stand across the open field, four in an Elite area, at spawn spots at least 14 tiles from the entrance and 12 from each other. Every pack but the Church's has a Horn-Bearer.
  - A horn post is a still monster: it never acts, the mercs can break it, and it pays and drops nothing.
  - Once its pack wakes, a Horn-Bearer runs for the nearest post still standing, and takes another if that one breaks. If it gets there, it blows the horn once, and a fresh pack, 15% of the area's threat, comes from where the director chooses, shown on the ground for 3 seconds.
  - Done once every post in the area is broken.
  - It rolls Silent, Untouched, No losses or Swift, 150 seconds. Silent fails once a horn is blown, anywhere.
- A phase offers four or five kinds. The Hunt, the Horde and the Labyrinth stay the most common.

## Kinds by phase

| Phase | Gauntlets |
|---|---|
| 1 | Hunt, Horde, Escort, Vault. The Labyrinth in columns 2 to 4. |
| 2 | Hunt, Horde, Vault, Escort, Collapse. The Labyrinth in columns 1 to 4. |
| 3 | Hunt, Horde, Vault, Ritual. The Labyrinth in columns 1 to 3. |

The lists are those of [phases](17-phases.md#encounters): each encounter lists the objectives it takes. Open question: the Silence is built (`src/game/alarms.ts`) but is in no encounter's list, so it never rolls. No doc says whether it stays.

## Order to build in

1. Rewards on the road. It changes how every fork is chosen, and needs only the chest and the signposts. Done: Gold, Items and Lives.
2. The bonus challenge. Most checks already exist, such as the Labyrinth's no-hit check. Done, without Silent and In order.
3. Wave warnings and the next wave in the Horde's badge. Done.
4. Arrows to marked monsters, and marked monsters that run. Done.
5. Mutators, starting with Darkness, Blood moon, Volatile and Restless dead. Those four are done.
6. The Labyrinth as its own area, with a key, gates and new traps. Done, without gas vents.
7. New kinds: Escort and Vault first, then Silence, Ritual and Collapse. All are done. Ambush is gone.
8. The level director, which tunes each gauntlet to how the party is doing, and key points in each layout for it to use. See [the level director](15-director.md).

## Open questions

- Should a failed Fugitive Hunt still pay something, or nothing at all?
- Should the player see a gauntlet's mutator on the map from the start, or only at the signpost?
- Should Ritual's sigils count as feeding the Creditor, as shrines do? It would make the clue a cost.
