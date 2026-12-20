# Spell archetypes (draft)

A vocabulary for describing spells. A spell is built by picking one value on each axis below. When a job is designed or reworked, its spells are written in this vocabulary first, so two jobs do not end up with the same "single target nuke, area nuke, buff" set.

The first part lists the axes the maintainer set (2026-12-18). Later parts extend them with patterns from Dota 2 and Diablo 2, then show known spells written in the vocabulary.

Nothing here is built yet unless it says so. `src/sim/skill.ts` today has three targetings (`Enemy`, `Self`, `Ally`), a windup, a release and a recovery. `src/sim/projectile.ts` has homing and straight projectiles.

## The base axes

### Cast type

- **Regular.** Windup, release, recovery. The effect happens once, on release.
- **Channel.** The caster keeps casting for a time. A stun, a silence or a move order breaks it. A channel takes one of two forms:
  - **Interval.** The effect fires on each tick while the channel lasts. Breaking it early keeps the ticks already done. Black Hole, Blizzard held by hand.
  - **Single.** The effect fires once, when the channel completes. Breaking it early wastes it. A long cast of a big spell, or a revive.

### Cast target

- **Unit target.** Picks one unit.
- **No target.** Needs no pick. It acts around the caster or on fixed units.
- **Point target.** Picks a spot on the ground.

### Projectiles

- **Homing.** Follows a unit and lands on it.
- **Missile.** Flies toward a point, along a line. It can be walked out of.

A projectile can launch from any cast target. A missile that moves by an angle takes one of two forms:

- **Skill shot.** Keeps the same collision size for its whole flight. Meat Hook, Sacred Arrow.
- **Wave.** Its collision widens as it flies, so it covers a cone by the end. Dragon Slave, Breathe Fire.

A projectile also has a motion:

- **Straight.** Flies along a line to its point or its unit. The default.
- **Revolve.** Circles a unit at a fixed distance and hits what it touches. The unit can be the caster or any other unit, ally or enemy, and the projectile moves with it. Io's Spirits.
- **Out and back.** Flies to the target point, then returns. It returns either to the point it left from or to the unit that launched it, following the unit if it moved. It can hit on both ways. Phoenix's Icarus Dive (the caster as the body, along an arc), Troll Warlord's Whirling Axes.

### Hit kinds

- **Hit once.** Stops at the first unit it hits.
- **Hit multiple.** Passes through units and hits each it touches.

### Fan out

- **Spread.** Several projectiles at once, spread across an angle toward the target.
- **Nova.** Several projectiles at once, spread evenly around the caster.

### Body

- **Visual missile.** A thing that flies.
- **The caster.** The caster itself is the projectile: a dash, a leap or a charge.

### Target filters

Point targets, no targets and projectiles can filter whom they affect:

- ally or enemy
- alive or dead
- immune to physical or to magical

### Target priority

When a filter leaves several units and the spell needs fewer, it picks by:

- weakest first
- strongest first
- nearest first
- farthest first
- random

### Bounce

After a hit, the projectile picks its next target with a filter and a priority, and flies on. Bouncing extends projectiles.

### Effect

What the spell does to the units it picks. A spell can have more than one.

- deal damage
- heal
- apply a buff
- apply a debuff

### Cost

- mana
- health

### Original effect

The axes above make the archetype. On top of it, a spell can carry an original effect: a rule of its own that no axis describes. The archetype makes the spell readable, and the original effect makes it memorable.

Example: Spear of Mars (Dota 2).

| Part | Value |
|---|---|
| Cast type | Regular |
| Cast target | Point |
| Projectile | Missile, skill shot |
| Hit kind | Hit multiple, up to 1 or 2 units |
| Filter | Enemy, alive |
| Priority | Random |
| Effect | Damage |
| Original effect | Drags the units it hits along with it. When it meets terrain, the dragged units are pinned there and stunned. |

The original effect is what a player remembers. It also ties the spell to the map: the spell is strong next to walls, which makes positioning matter.

## Extensions

### More cast types

| Cast type | How it works | Dota 2 | Diablo 2 |
|---|---|---|---|
| Instant | No windup. Can be used during another action. | Blink Dagger, Manta Style | Teleport (near instant) |
| Charge-up channel | Channeled to build power. Releasing early fires a weaker version. | Keeper of the Light's Illuminate | Assassin charge-ups (Tiger Strike) built over several hits |
| Toggle | On or off. Costs mana per second, or changes how the unit works while on. | Pudge's Rot, Medusa's Mana Shield | Druid shapeshift, Paladin auras by switching |
| Attack modifier | Rides on the basic attack. The skill fires whenever the unit attacks. | Drow Ranger's Frost Arrows, Huskar's Burning Spear | Zeal, Multiple Shot, Smite |
| Charges | Holds several uses. Each refills on its own timer. | Sniper's Shrapnel, Ember Spirit's Remnants | Items with spell charges |
| Re-cast | A second use of the same spell does something new, such as detonate or follow. | Puck's Illusory Orb then Ethereal Jaunt, Ember's Remnant activation | Assassin finishers spend the built charges |
| Proc | Fires on its own when something happens: on hit, on being hit, on kill. | Faceless Void's Time Lock | "Chance to cast on striking" items |
| Delayed | Takes effect some time after release, at the spot. Gives the enemy time to leave. | Lina's Light Strike Array, Invoker's Sun Strike | Meteor |
| Sustained input | Keeps acting while the caster keeps casting, with no fixed length. Each tick costs mana. | Sun Ray of Phoenix | Inferno, Arctic Blast |

Rules worth settling per channel:

- What breaks it: stun, silence, move, damage, or only death.
- Whether the caster can turn while channeling (Sun Ray turns slowly).
- Whether part of the effect lands when it breaks (Illuminate fires what it built).

### More cast targets

| Target | What it picks | Examples |
|---|---|---|
| Self | The caster only. | Most shouts and stances |
| Vector | A point and a direction, so a start and an end. A missile can also use the two points as Bézier control points and fly a curve from the caster. | Pangolier's Swashbuckle, Grimstroke's Stroke of Fate, Puck's Illusory Orb (a curve) |
| Corpse | A dead unit's body. | Corpse Explosion, Raise Skeleton (D2) |
| Ally only | A unit on the caster's side, such as the bearer. | Abaddon's Aphotic Shield |
| Global | Every unit that passes the filter, anywhere in the area. | Zeus's Thundergod's Wrath |

The bearer is a target class of its own here. A spell can filter "the bearer only", as a guard's cover spell would.

### Area shapes

A point or no target spell hits an area. The shape is its own axis.

A shape can also pick targets instead of hitting all of them. The spell looks inside the shape, applies its filter, then takes as many units as it needs by its priority. Example: "the 2 weakest enemies in a cone in front of the caster" or "a random ally in a ring around the bearer". The same shapes therefore serve both as the area that is hit and as the area where targets are picked.

| Shape | Notes | Examples |
|---|---|---|
| Circle | The default. | Most area spells |
| Ring | Hits the edge, not the inside. Can be a wall that blocks movement. | Disruptor's Kinetic Field, Mars's Arena of Blood |
| Conic | A circular sector: a radius and an angle, widening away from the caster. Also called a cone. | Dragon Knight's Breathe Fire, Pocket Sand, Cleave |
| Line | A thin rectangle. | Earthshaker's Fissure |
| Wall | A line that stays and blocks or burns. | Fire Wall (D2), Dark Seer's Wall of Replica |
| Expanding wave | A circle that grows from the caster and hits each unit once as it passes. | Frost Nova (D2), Tidehunter's Ravage |
| Implode | Pulls units toward the center. | Enigma's Black Hole, Dark Seer's Vacuum |
| Sweep | An arc swept in front of the caster over a short time. | Whirlwind (D2) as a moving sweep, Mars's Spear arc |

### Delivery

How the effect gets to its targets. Projectile is one of these.

| Delivery | How it works | Examples |
|---|---|---|
| Instant hit | Lands on release. No travel, no dodge. | Lina's Laguna Blade |
| Projectile | Travels. Homing or missile. | Most bolts and arrows |
| Beam | A line from the caster that lasts and follows the aim. | Phoenix's Sun Ray |
| Ground zone | An area that stays and acts each tick on whoever stands in it. | Blizzard (D2), Jakiro's Macropyre |
| Aura | A zone that moves with its owner. | Paladin auras (D2), Necrophos's Heartstopper Aura |
| Ward or totem | A placed object that acts on its own until it dies or expires. | Hydra (D2), Shadow Shaman's Serpent Wards |
| Trap or mine | A placed object that waits for a unit to come near. | Assassin traps (D2), Techies |
| Summon | A unit with its own AI. | Necromancer skeletons, Valkyrie (D2), Lone Druid's Spirit Bear |
| Tether | A link between two units. It acts while both stay in range, and breaks past a distance. | Io's Tether, Razor's Static Link, Lion's Mana Drain |
| Orbit | Objects circle a unit and hit what they touch. See the revolve motion. | Blessed Hammer (D2, a spiral), Io's Spirits |
| Sky | Falls on a spot after a delay. A delayed point area with a warning. | Meteor (D2), Mirana's Starstorm |

### More projectile behaviors

- **Seeker.** Flies as a missile, then homes on the first unit that passes the filter. Bone Spirit (D2).
- **Carrier.** Spawns other projectiles while it flies, then bursts at the end. Frozen Orb (D2) throws ice bolts in a nova as it goes.
- **Split on hit.** Breaks into smaller projectiles when it hits. Fire Explosion Arrow, Charged Strike (D2).
- **Returning.** The out and back motion. Pudge's Meat Hook returns with its target.
- **Hook.** Grabs the first unit it hits and pulls it to the caster. Meat Hook.
- **Pierce count.** Passes through N units, then stops. Pierce chance on D2 arrows is a random form of it.
- **Grows as it flies.** Gets stronger with distance. Mirana's Sacred Arrow stuns longer the farther it flew. A wave (see the base axes) also gets wider.
- **Terrain stop.** What it does when it meets a wall: stop, burst, or, for a caster body, stun the target against it. Mars's Spear pins units to walls.

### More caster-body moves

The caster as the projectile has its own forms:

| Move | How it works | Examples |
|---|---|---|
| Dash | A straight line on the ground. Blocked by walls. | Pangolier's Swashbuckle |
| Leap | An arc through the air. Crosses walls and units. | Mirana's Leap, Leap Attack (D2) |
| Charge | Homes on a unit, at growing speed. | Spirit Breaker's Charge of Darkness |
| Blink | Instant reposition. No travel. | Teleport (D2), Anti-Mage's Blink |
| Swap | The caster and a target trade places. | Vengeful Spirit's Nether Swap |
| Drag | The caster carries the units it hits along the path. | Magnus's Skewer, Tusk's Snowball (which carries allies) |
| Roll | Keeps going until it hits a unit or a wall, and can be steered. | Earth Spirit's Rolling Boulder |

### More hit rules

| Rule | Example |
|---|---|
| Hit the first unit, stop | Meat Hook |
| Hit each unit once | Shockwave |
| Hit each unit on an interval while it stands in the area | Blizzard |
| Hit up to N units | Pierce count |
| Hit, then burst in an area | Fireball, Fire Explosion Arrow |
| Damage falls off per hit or per bounce | Luna's Moon Glaives, Chain Lightning variants |
| Damage grows per hit or per bounce | A design option, not common in the references |
| Per-target rehit delay | A unit hit by this cast cannot be hit again for N seconds, as Whirlwind's hit rate |

### More filters

- **Unit class:** normal, elite, boss, summon, the bearer.
- **Status:** has a mark, is burning, is slowed, is channeling.
- **Health threshold:** under N% health, for executes. Axe's Culling Blade.
- **Distance band:** farther than a minimum range, or closer than a maximum.
- **Line of sight:** only units the caster can see.
- **Facing:** only units that face away from the caster (Riki's Backstab), or only units that face the caster. Medusa's Stone Gaze picks every enemy within a radius that faces Medusa, so its pickup is a circle with a facing filter, not a conic area.
- **Not yet hit:** skips units this cast already hit. Bounces need it most.
- **Corpse:** the dead, for raise and explode spells.

`src/sim/targeting.ts` (`allowed`, `canTarget`, `hostiles`) is where new filters go, so a Duel and other `CheckTarget` rules still hold.

### More priorities

- lowest health percent, or most missing health (heals)
- highest threat: the unit attacking the bearer, or the one most mercs fight
- most clustered: the point that hits the most units in the spell's radius (best for area spells)
- the caster's current target first
- elite and boss first
- casting or channeling first (for interrupts)
- the one that is not yet affected by this spell's status

### Payloads

Effects beyond damage, heal, buff and debuff, as found in the references. Many of them started as one spell's original effect.

- **Status:** stun, slow, root, silence, disarm, fear, taunt, sleep (breaks on damage), blind.
- **Move:** knockback, pull, swap, throw (Tiny's Toss).
- **Zone:** leaves a ground zone at the spot.
- **Spawn:** splits into projectiles, raises a summon.
- **Mark:** a status that a later hit or a second spell detonates for more effect. Ancient Apparition's Ice Blast shatters units under a health threshold.
- **Steal:** drains health, mana or a stat to the caster. Slark's Essence Shift.
- **Relocate the caster:** the caster blinks to where it landed. Puck's Ethereal Jaunt.
- **Empower the next action:** the caster's next attack or spell is stronger. Kunkka's Tidebringer, D2 charge-ups.
- **Repeat:** the spell has a chance to fire again. Ogre Magi's Multicast.
- **Reflect or copy:** turns an enemy spell back or learns it. Lotus Orb, Rubick.
- **Protect:** shield that absorbs damage, dispel, short invulnerability.

### Costs and timing

- A job resource (`src/sim/resource.ts`), paid beside the mana.
- Health only, with no mana, as Huskar's Burning Spear. Fits a desperate job. Today every skill costs mana, so this would change that rule for the spells that use it.
- Charges, in place of one cooldown.
- Cast point and backswing. Today's `windup` and `recovery`. Whether the backswing can be cancelled by moving is a per-spell choice.

## How mercs use each archetype

Mercs cast on their own, so every archetype needs a `wants` rule and, when it picks its own target, an `aim`. Some archetypes are harder for an AI:

| Archetype | What the AI needs |
|---|---|
| Missile at a point | Lead the target: aim where it will be at arrival. A slow missile against a fast target misses without it. |
| Delayed area | Aim at slow, rooted or stunned units, or at a cluster that will stay. |
| Channel | Start only when no enemy can reach the caster soon, or when a guard holds them. |
| Vector | Pick both the start and the direction, such as along a line of enemies. |
| Toggle | A rule to switch it off: low mana, no enemies, area cleared. |
| Trap, ward | Placement: between the enemies and the bearer, or on a choke point. |
| Dash, leap | A safe landing spot, and no dash away from the bearer it guards. |
| Re-cast | When to use the second part: when enough units are marked, or the first part is about to expire. |
| Charges | Spend down to one and keep one back, or dump all on a boss. |

The cheaper archetypes for the AI are unit target, no target and homing. A job can still carry one hard archetype if its rule is simple.

## Known spells in this vocabulary

Each line reads: cast type, target, delivery, shape or projectile, hit rule, filter and priority, payload.

| Spell | Written in the vocabulary |
|---|---|
| Chain Lightning (D2) | Regular, unit target, instant hit, bounce to N units, filter enemy and not yet hit, priority nearest, damage. |
| Frozen Orb (D2) | Regular, point target, missile carrier, spawns ice bolts in a nova as it flies, then bursts in a nova at the end. Each bolt hits once. Payload slow. |
| Blizzard (D2) | Regular, point target, sky into a ground zone, circle, hit on an interval, filter enemy, damage and slow. |
| Bone Spirit (D2) | Regular, point or unit target, seeker, hit once, filter enemy, priority nearest, damage. |
| Multiple Shot (D2) | Attack modifier, unit target, spread of missiles, each hits once, damage. |
| Blessed Hammer (D2) | Regular, no target, orbit in a spiral, hits each unit once per hammer, damage. |
| Whirlwind (D2) | Sustained input, point target, caster body dash with a sweep, per-target rehit delay, damage. |
| Meat Hook (Dota 2) | Regular, point target, missile, returning hook, hit the first unit and stop, filter any unit, pull and damage. |
| Shockwave (Dota 2) | Regular, point target, missile, hit each unit once, filter enemy, damage. |
| Black Hole (Dota 2) | Channel, point target, ground zone, implode, hit on an interval, filter enemy, pull and stun. |
| Sacred Arrow (Dota 2) | Regular, point target, missile, hit the first unit and stop, grows as it flies, stun. |
| Charge of Darkness (Dota 2) | Regular, unit target, caster body charge, knocks aside units on its path, bash on arrival. |
| Snowball (Dota 2) | Regular, unit target, caster body roll that drags allies along, grows as it flies, stun on arrival. |
| Illusory Orb then Ethereal Jaunt (Dota 2) | Re-cast, vector target, missile along a Bézier curve set by the vector, hits each unit once and pulses its area in flight, second cast blinks the caster to the orb. Straight to a point before patch 7.41. |
| Spear of Mars (Dota 2) | Regular, point target, missile skill shot, hits up to 1 or 2 units, filter enemy and alive, priority random, damage. Original effect: drags the units hit and pins them to terrain with a stun. |
| Ice Blast (Dota 2) | Re-cast, global point target, missile then ground zone, mark that shatters units under a threshold. |

## Using this when designing a job

- Each job keeps one signature shape a player reads at a glance (see the minimalist merc rule). The archetypes give that shape: a hook job, a beam job, a ward job, a nova job.
- Across one job's 4 spells, vary at least two axes beyond damage numbers: for example one channel, one caster-body move, one ground zone, one attack modifier.
- Across the roster, two jobs should not share the same main delivery.
- Prefer a twist that changes positioning over one that changes a number: distance bonuses, terrain stops, pulls, walls and zones make the player's choice of where to walk the bearer matter, which is what this game is about.
- A Covenant is a good place to change one axis of a spell: a missile that becomes a bouncer, a circle that becomes a ring, a regular cast that gains a re-cast.
