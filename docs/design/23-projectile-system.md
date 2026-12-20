# Projectile system (draft)

A design for the interface of a projectile system that later spells can build on. It replaces the plain `Projectile` record in `src/sim/projectile.ts` and the two fly functions in `src/sim/sim.ts`. Nothing here is built or decided.

The second half scans Dota 2 for spell archetypes that [doc 20](20-spell-archetypes.md) does not cover yet.

## What exists today

- `Projectile` is a plain record: position, direction, speed, range left, a homing target or none, radius, `pierce`, a `hits` set and one `onHit` callback.
- `Sim.fire` and `Sim.chain` make one. `flyHoming` and `flyStraight` in `src/sim/sim.ts` move it.
- Only two motions exist: homing and straight. Each unit is hit at most once, and nothing can run during flight.
- `SimEvents.CheckProjectile` lets the Warden and zones stop a projectile before it strikes.
- About 15 callers in `src/content` use `sim.fire` or `sim.chain` with `onHit`.

## Goals

1. A projectile is an object made by one call, and it lives in `sim.projectiles` until it ends.
2. A projectile has its own event bus. Behaviors are functions that add listeners to it, so a Frozen Orb is a projectile plus a carrier behavior plus a burst on end.
3. Its motion is a swappable object. A listener can redirect it at any time, which gives out and back, hooks, bounces and steering without special cases.
4. Timers on the projectile give the interval effects asked for: every N seconds, or every N tiles flown.
5. The sim stays deterministic: fixed substeps, a fixed listener order, and only `sim.rng` for randomness.

## The interface

### Creating one

```ts
// src/sim/projectile/index.ts
export function launch(sim: Sim, spec: ProjectileSpec, ...behaviors: Behavior[]): Projectile;

export interface ProjectileSpec {
  owner: Unit;                 // whose side it is on; a reflect changes it
  skill?: string;              // the skill that fired it, or none for a basic attack
  kind: string;                // what the renderer draws
  from: { x: number; z: number };
  motion: Motion;
  speed: number;               // tiles per second
  radius?: number;             // collision radius, default 0.4
  hits?: HitRule;              // default { mode: 'first' }
  filter?: HitFilter;          // default: hostile units the owner may target
  body?: Body;                 // default { kind: 'visual' }
  life?: number;               // seconds before it expires, default none
  options: HitOptions;         // the strike it deals, as today
}

/** A behavior adds listeners and timers to a new projectile. */
export type Behavior = (p: Projectile) => void;
```

`launch` builds the projectile, applies each behavior in order, emits `Launch` on it and `ProjectileLaunched` on the sim, then pushes it to `sim.projectiles`. Behaviors are applied before `Launch`, so they can react to it.

### The projectile

```ts
export class Projectile {
  readonly sim: Sim;
  owner: Unit;
  readonly skill: string | null;
  readonly kind: string;

  // Position on the floor, and height above it for arcs and lobs
  x: number;
  z: number;
  y: number;
  // Unit direction it faces, for drawing and for cones fired from it
  dx: number;
  dz: number;

  speed: number;
  radius: number;
  // Multiplies the strike: a grow behavior raises it with distance
  power: number;

  // Seconds since launch, and tiles flown
  age: number;
  flown: number;

  motion: Motion;
  hits: HitRule;
  filter: HitFilter;
  body: Body;
  options: HitOptions;

  // When each unit was last hit, for the hit rule
  readonly struck: Map<Unit, number>;
  // Free state for behaviors: a hooked unit, collected mana
  readonly data: Map<string, unknown>;

  done: boolean;
  endReason: EndReason | null;

  /** Adds a listener for one of this projectile's events. */
  on<K extends keyof ProjectileEventMap>(type: K, priority: EventPriority, listener: (e: ProjectileEventMap[K][0]) => void): Lifecycle;

  /** Calls `listener` every `seconds` of flight. */
  every(seconds: number, listener: (e: ProjectileTimerEvent) => void): Lifecycle;

  /** Calls `listener` every `tiles` of distance flown. */
  everyTiles(tiles: number, listener: (e: ProjectileTimerEvent) => void): Lifecycle;

  /** Swaps the motion. The new one starts from the current position. */
  redirect(motion: Motion): void;

  /** Strikes one unit now, through the hit rule and the checks. */
  strike(unit: Unit): boolean;

  /** Ends it. Emits End once; later calls do nothing. */
  end(reason: EndReason): void;

  /** Advances it by `dt`, in substeps no longer than SUBSTEP tiles. */
  update(dt: number): void;
}

export type EndReason = 'hit' | 'arrived' | 'range' | 'life' | 'wall' | 'lost' | 'cancelled' | 'destroyed';
```

The class holds its own `EventEngine<ProjectileEventMap>` from `src/core/event-engine.ts`, so it uses the same listener and priority rules as the sim.

### Events on a projectile

| Event | When | Can cancel | Typical listener |
|---|---|---|---|
| `Launch` | Once, after behaviors are applied | No | Sound, a cast flash, a seeker's first pick |
| `Step` | After each substep moves it | No | Accelerate, grow, drag carried units |
| `Touch` | A unit inside the radius passes the filter and the hit rule | Yes: the unit is not hit | Blocks, shields, "only the first enemy hero" |
| `Hit` | After the strike lands | No | Bounce, hook, split, mark, latch |
| `Wall` | It meets an obstacle, a hole edge or the floor edge | Yes: it flies through | Stop, burst, reflect off the wall, pin |
| `Arrive` | Its motion reports it is finished | Yes: it does not end | Out and back turns around here, a lob bursts here |
| `End` | Once, whatever the reason | No | Burst on end, leave a zone, return a collector's load |

`Touch` also emits the sim's existing `CheckProjectile`, so the Warden and blocking zones keep working unchanged.

When `Arrive` is not cancelled and no listener redirected the projectile, it ends with `arrived`. A behavior that wants to go on calls `redirect` inside `Arrive`. Redirecting there counts as handling it.

Timers (`every`, `everyTiles`) are not events on the bus. Each timer has its own period and only calls its own listener. A timer carries its remainder across substeps, so a long tick fires it the right number of times, in order.

### Motion

```ts
export interface Motion {
  readonly name: string;
  /**
   * Moves `p` by at most `tiles`. Returns the tiles it used and whether the
   * motion is finished. A motion that ends mid-step returns the rest unused.
   */
  advance(p: Projectile, tiles: number): { used: number; finished: boolean };
}
```

The update loop splits each tick into substeps, calls `motion.advance`, then emits `Step`, checks walls, checks units, and runs timers. If a motion finishes with tiles left over and a listener redirected it, the new motion gets the rest of the step.

Motions to start with:

| Motion | What it does | Used by |
|---|---|---|
| `line(dx, dz, distance)` | Flies a fixed direction for a distance. | Skill shots, waves |
| `toPoint(x, z)` | Flies to a point and finishes there. | Lobs, out and back's first leg |
| `homing(unit, turnRate?)` | Follows a unit. With no turn rate it turns at once, as today. Finishes on reaching it; if the unit dies the projectile ends with `lost`. | Bolts, chains |
| `toUnit(unit)` | Flies to where the unit is now, and finishes there even if the unit moved on. | A return to the caster's spot |
| `arc(x, z, height)` | `toPoint` that also sets `y` along a parabola. It ignores walls and units until it lands. | Lobs, leaps, thrown units |
| `revolve(anchor, radius, angularSpeed, duration)` | Circles a unit, or a fixed point, and moves with it. | Orbit spells, Io's Spirits |
| `steer(control, turnRate, distance?)` | Each substep asks `control(p)` for a heading and turns toward it at most `turnRate` per second. | Steered rolls, player or AI aim |
| `path(points)` | Follows waypoints. | Spirals, scripted boss shots |
| `bezier(points, distance?)` | Flies along a Bézier curve on the floor, from its launch spot through the control points. A vector cast gives the points: the caster's spot, the vector's start and its end. Moves at constant speed along the curve (sampled by arc length), and its heading is the curve's tangent. Past the last point it can keep going straight along the end tangent for `distance`. | Puck's Illusory Orb since 7.41 |
| `still(duration)` | Holds its place. | A mine that is a projectile, a pause before a seeker picks |

"Directed" means two things here. A motion can take a control function (`steer`), which is how an AI or a player points it each tick. And any listener can call `redirect`, which is how one motion hands over to the next. Speed is on the projectile, not the motion, so an `accelerate` behavior works with every motion.

### Hit rules and filters

```ts
export interface HitRule {
  // first: hit one unit and end. each: hit each unit once. repeat: hit a
  // unit again after `rehit` seconds
  mode: 'first' | 'each' | 'repeat';
  max?: number;    // stop after this many hits (pierce count)
  rehit?: number;  // seconds, for 'repeat'
}

/** Whether the projectile may touch this unit. Defaults to `canTarget(owner, unit)`. */
export type HitFilter = (p: Projectile, unit: Unit) => boolean;
```

Filters for allies (a heal bolt), the dead (a corpse shot) or both sides (Meat Hook) are plain functions. Hostile filters go through `canTarget` in `src/sim/targeting.ts`, so Duel and the other `CheckTarget` rules still hold. A projectile with `y` above a threshold skips units, so an arc passes over them.

### Body

```ts
export type Body =
  | { kind: 'visual' }
  // A unit rides the projectile: the caster's dash, a thrown ally, a hooked enemy
  | { kind: 'unit'; unit: Unit; release?: 'land' | 'stay' };
```

With a unit body, each substep writes the projectile's position to the unit, the unit cannot act, and on `End` it lands at the last position. This one rule covers dashes, leaps, charges, Tiny's Toss and Snapfire's spit.

### Sim events

Two additions to the sim bus, following `src/sim/events/CLAUDE.md`:

- `ProjectileLaunched`: any projectile was launched. For reflect items, Lotus-style turn-backs, counters of shots fired, and the renderer.
- `ProjectileEnded`: any projectile ended, with its reason. For "when your projectile misses" procs and cleanup.

`CheckProjectile` stays as it is and is emitted from `Touch`.

## Behaviors

Each is a function that returns a `Behavior`. They are listed with the events they use, which is the point of the design: a behavior is only listeners and timers.

| Behavior | Listens to | Effect |
|---|---|---|
| `bounce({ count, range, filter, priority })` | `Hit` | Picks the next unit and redirects with `homing`. Resets `End` from `hit`. |
| `returning({ to: 'unit' \| 'origin', hitBack })` | `Arrive` | Cancels the end and redirects with `homing(owner)` or `toPoint(origin)`. Clears `struck` when `hitBack` is set. |
| `hook()` | `Hit`, `Step`, `End` | Stores the first hit unit, turns around, carries it along each step, drops it at the end. |
| `latch()` | `Hit` | The reverse hook: the owner becomes the body and flies to the hit spot. |
| `pulse({ every, radius, filter, effect })` | `every` timer | Hits each unit within `radius` of the projectile on an interval. The interval effect while moving. |
| `carrier({ every, spawn })` | `every` timer | Launches child projectiles from the current position, such as a nova of ice bolts. |
| `trail({ everyTiles, zone })` | `everyTiles` timer | Leaves a ground zone behind it every N tiles. |
| `burst({ radius, effect })` | `End` | Hits an area where it ended. |
| `split({ count, spread })` | `Hit` | Launches smaller projectiles from the hit point. |
| `grow({ radiusPerTile, powerPerTile, max })` | `Step` | Widens it (a wave) and raises `power` with distance flown. |
| `accelerate({ rate, max })` | `Step` | Changes `speed` over time. |
| `seek({ after, filter, priority })` | `Step` or `every` | Flies as a missile, then redirects with `homing` once a unit passes the filter. |
| `drag()` | `Hit`, `Step` | Carries each unit hit along the path (Spear of Mars, Skewer). |
| `pinOnWall({ stun })` | `Wall` | Ends at the wall and stuns the units it drags. |
| `reflectOnWall()` | `Wall` | Cancels the stop and mirrors the heading. |
| `destructible({ hp })` | `Touch` from enemy attacks | Gives it health. Enemy attacks can target it and destroy it (Gyro's Homing Missile). |
| `collect({ what })` | `Hit`, `End` | Takes something from each hit and gives the total to the owner on `End` (Medusa's Mystic Snake). |

## Examples

Frozen Orb: a straight missile that throws bolts as it flies, then bursts.

```ts
launch(sim, {
  owner: u, skill: 'frozen-orb', kind: 'orb',
  from: u, motion: line(dx, dz, 8), speed: 4,
  hits: { mode: 'each' }, options: { ratio: 0.3, element: Element.Water },
},
  carrier({ every: 0.2, spawn: (p, i) => iceBolt(p, i * GOLDEN_ANGLE) }),
  burst({ radius: 0, effect: (p) => nova(p, 12, iceBolt) }),
);
```

Meat Hook: out and back, grabs the first unit of either side.

```ts
launch(sim, {
  owner: u, skill: 'hook', kind: 'hook',
  from: u, motion: toPoint(x, z), speed: 10,
  hits: { mode: 'first' }, filter: anyUnitButOwner,
  options: { ratio: 1 },
},
  hook(),
  returning({ to: 'unit', hitBack: false }),
);
```

A fireball that burns the ground behind it and pulses heat on its way, which is the interval effect while moving:

```ts
launch(sim, spec,
  pulse({ every: 0.5, radius: 1.5, filter: hostile, effect: burn(0.2) }),
  trail({ everyTiles: 1, zone: fireZone(2) }),
  burst({ radius: 2, effect: damage(1) }),
);
```

A steered roll, aimed each tick by the merc's AI:

```ts
launch(sim, { ...spec, body: { kind: 'unit', unit: u }, motion: steer((p) => aimAtCluster(u), Math.PI, 12) },
  reflectOnWall(),
);
```

## Moving the current code over

1. Add the class, the motions and the hit rules in `src/sim/projectile/`. Keep `sim.projectiles` as the list.
2. Rewrite `Sim.fire` and `Sim.chain` as wrappers over `launch`: `homing: true` becomes `homing(target)` with `{ mode: 'first' }`, straight becomes `line(...)` with `first` or `each` from `pierce`, and `onHit` becomes a `Hit` listener. No caller in `src/content` changes.
3. Replace `flyHoming`, `flyStraight`, `stopped` and `refused` with `Projectile.update`. The `passed` WeakMap becomes the filter's own cache on the projectile.
4. The renderer reads `x`, `z`, `y`, `dx`, `dz` and `kind`, as it reads the record now.
5. Then add behaviors one spell at a time.

A test with a fixed seed and a hash of the sim state over a set of stages should match before and after step 3.

## Open questions

- Walls: is a wall an obstacle circle, a closed nav cell, the floor edge, or all three? `Sim.sees` already answers line of sight and could answer this too.
- Should a projectile be targetable as a unit (`destructible`), or is that too rare to build in now?
- Do the dead projectiles of a substep emit `End` before or after the units' turn? Today projectiles move after units act.
- Does a body unit keep its own collisions with other bodies while it rides, or pass through as a leap does?

## Dota 2 archetypes doc 20 does not cover

The tables below are written from memory of the full Dota 2 roster up to 2025 patches (through Kez, Ringmaster and Largo). The section [2026 patches](#2026-patches) after them is from fan sites read on 2026-12-20. Each row was checked against doc 20's axes, extensions and payloads. Rows that the projectile system above makes cheap are marked with a P.

### Delivery and motion

| Archetype | How it works | Dota 2 examples | |
|---|---|---|---|
| Trail | A projectile or a moving caster leaves a zone along its path. | Spectre's Spectral Dagger, Batrider's Firefly, Phoenix's Icarus Dive, Jakiro's Macropyre | P |
| Pulse in flight | Hits an area around a projectile on an interval while it moves. | Death Prophet's Exorcism spirits, Dark Willow's Bedlam wisp | P |
| Barrage | Many small hits on random units or spots around the caster over a time. | Gyrocopter's Rocket Barrage, Leshrac's Diabolic Edict, Mirana's Starstorm, Tinker's March of the Machines | |
| Latch | A hook that pulls the caster to the target instead of the reverse. | Clockwerk's Hookshot | P |
| Thrown unit | Another unit, ally or enemy, is the projectile. | Tiny's Toss, Snapfire's Gobble Up then Spit, Marci's Dispose | P |
| Vault | The caster leaps to a unit, then on to a point past it. | Marci's Rebound | P |
| Collector | Flies out, takes something from each unit it hits, and brings it back to the caster. | Medusa's Mystic Snake, Elder Titan's Astral Spirit | P |
| Destructible projectile | A projectile with health that enemies can attack and kill. | Gyrocopter's Homing Missile | P |
| Accelerating projectile | Starts slow, speeds up, sometimes stuns longer the faster it is. | Gyrocopter's Homing Missile, Spirit Breaker's Charge | P |
| Reflect off walls | Keeps going after a wall, mirrored. | Pangolier's Rolling Thunder | P |
| Rebounce | A bounce that may hit the same unit again, only not twice in a row. | Lich's Chain Frost | P |
| Anchor | A placed object that the caster's other spells act on: kick it, blink to it, detonate it. | Earth Spirit's Stone Remnant, Ember Spirit's Fire Remnant, Void Spirit's Aether Remnant, Kunkka's X Marks the Spot | |
| Rewind | A unit is sent back to where it was some seconds ago, or its state is restored. | Disruptor's Glimpse, Weaver's Time Lapse, Kunkka's X Marks the Spot, Io's Relocate return | |

### Payloads

| Archetype | How it works | Dota 2 examples |
|---|---|---|
| Damage pool | A fixed amount is split among all units inside, so fewer units take more each. | Skywrath Mage's Mystic Flare |
| Deferred damage | Damage and heals taken during a window are stored, then applied at its end, sometimes converted. | Oracle's False Promise, Abaddon's Borrowed Time (damage becomes heal) |
| Cannot die | Health cannot fall below 1 for a time. | Dazzle's Shallow Grave, Oracle's False Promise |
| Return damage | A share of damage taken goes back to the attacker or out in an area. | Spectre's Dispersion, Nyx Assassin's Spiked Carapace, Centaur's Retaliate |
| Banish | The unit leaves play for a time: cannot act, cannot be hit. Works as a save on an ally. | Shadow Demon's Disruption, Outworld Destroyer's Astral Imprisonment, Invoker's Tornado, Eul's Scepter |
| Hex | The unit becomes a harmless critter: no spells, no attacks, slow. | Lion's and Shadow Shaman's Hex |
| Break | Turns off the unit's passives. | Silver Edge, Viper's Nethertoxin |
| Leash | The unit cannot move farther than a radius from a spot. | Slark's Pounce, Puck's Dream Coil |
| Punish movement | Damage for each tile the target walks, or a stun unless it leaves the area. | Bloodseeker's Rupture, Ancient Apparition's Cold Feet |
| Punish casting | Damage or a status each time the target casts. | Pugna's Nether Ward, Silencer's Curse of the Silent (until it casts) |
| Contagious status | A status jumps to whoever touches or attacks its holder. | Bane's Nightmare |
| Shared fate | Two or more enemies are linked; a spell on one hits all. | Grimstroke's Soulbind |
| Swap a stat | Two units trade a share of health or another stat. | Terrorblade's Sunder |
| Convert | An enemy changes side and comes under the caster's control. | Chen's Holy Persuasion, Enchantress's Enchant (`src/sim/` already has possession) |
| Cooldown control | Refresh the caster's cooldowns, or freeze an enemy's. | Tinker's Rearm, Faceless Void's Time Dilation |
| Reveal and hide | Reveal a unit through cover, or make the caster unseen until it acts. | Slardar's Corrosive Haze, Bounty Hunter's Track; Riki, Clinkz, Weaver (`src/sim/concealment.ts` exists) |
| Illusion | Copies of a unit that deal less and die fast. | Naga Siren's Mirror Image, Phantom Lancer, Chaos Knight's Phantasm |
| Split self | The caster becomes several units for a time, each with part of the kit. | Brewmaster's Primal Split |
| Time stop zone | A zone where everything but the caster's side stops. | Faceless Void's Chronosphere |

### Cast and scaling

| Archetype | How it works | Dota 2 examples |
|---|---|---|
| Magnitude source | What a spell's size scales with: target's missing health, current health, missing mana, distance, units nearby, stacks gained. Doc 20 has no axis for it. | Necrophos's Reaper's Scythe, Huskar's Life Break, Anti-Mage's Mana Void, Enchantress's Impetus, Undying's Soul Rip |
| Permanent stacks | A spell grows for the rest of the run from kills or hits. | Pudge's Flesh Heap, Lion's Finger of Death, Silencer's Glaives, Legion Commander's Duel |
| Reset on kill | The cooldown refreshes when the spell kills. | Axe's Culling Blade |
| Proc on own cast | Every spell the caster uses fires a second effect. | Earthshaker's Aftershock, Storm Spirit's Overload |
| Proc on own death | The unit revives, or fires an effect, when it dies. | Wraith King's Reincarnation |
| Stacks on one target | Each hit on the same unit adds more, reset by switching. | Ursa's Fury Swipes, Troll Warlord's Fervor |
| Cost per distance | The cost grows with how far the caster travels. | Storm Spirit's Ball Lightning |
| Transform | For a time the caster's attack, range or spells are swapped for another set. | Troll Warlord's Berserker's Rage, Terrorblade's Metamorphosis, Lone Druid's True Form, Kez's weapon swap |
| Crafted spell | The caster combines reagents, such as elements, to pick which spell it gets. | Invoker's Quas, Wex, Exort and Invoke |
| Geometry check | The spell needs a unit or a wall behind the target to take full effect. | Windranger's Shackleshot, Mars's Spear |

### 2026 patches

What patch 7.41 (March 2026) and the new hero Bex & Bogg (December 2026) add. Patch 7.42 was not read: its notes page refused the fetch. The 7.41 notes were read only in part (heroes Marci to Silencer word for word, Silencer to Weaver as a summary), so heroes from Lina to Marci may hold more. Bex & Bogg's details come from one fan site.

Rows already covered by doc 20 or by the tables above are left out: Shriek of Shuggoth is an interval channel in a cone, The Howling Mass is a transform with a pulse around the caster.

| Archetype | How it works | 2026 source | |
|---|---|---|---|
| Bézier missile with pulse | A vector cast whose missile follows a Bézier curve set by the vector, and damages its area every 0.5 s in flight. The interval effect this doc was started for. | Puck's Illusory Orb (7.41) | P |
| Turn on allies | A buildup that, when full, makes the enemy attack the nearest unit of its own side for a time. `src/sim/berserk.ts` is a different thing (a damage rage). | Bex & Bogg's Madness | |
| Area anchored on an ally | Cast on an ally: enemies around that ally are grabbed and pulled to it after a delay, unless they get far enough away first. Fits a guard and the bearer. | Bex & Bogg's Eldritch Grasp | |
| Swallow and spit | The caster takes enemies inside itself, out of play, then spits them out in a cone along its moving direction. | Bex & Bogg's Engorge | P |
| Spawn per unit hit | Each enemy hit spawns a summon that attacks that enemy first. | Bex & Bogg's Cosmic Horrors | |
| Health counted in hits | A ward whose health is a hit count, with heavier hits removing more. | Bex & Bogg's Tendril from Beyond | |
| Priority by stacks | Picks the enemy with the most of a buildup first. | Bex & Bogg's Tendril from Beyond | |
| Staggered turrets | A cast drops several turrets that switch on one after another and fire dodgeable missiles whose splash spares the unit hit. | Tinker's Deploy Turrets | P |
| Forced walk | A sleeping or charmed unit walks in a chosen direction. | Bane's Nightmare as a vector cast | |
| Decoy swap | The caster swaps into one of its decoys and cannot be told apart from them for a moment. Dodges projectiles. | Monkey King's Changing of the Guard | |
| Ethereal | The target is immune to physical damage, cannot attack and takes more magic damage. A save on an ally or a setup on an enemy. | Muerta's Spectral Slug | |
| Punish attacking | The target takes the first hit again each time it attacks. | Venomancer's Snakebite | |
| Spread on death | A status jumps to nearby units when its holder dies, carrying the caster's other statuses with it. | Venomancer's Noxious Plague | |
| Loot that flies home | A kill drops a pickup that flies toward the caster and gives a lasting bonus when taken. | Tidehunter's Leviathan's Catch | P |
| Hold in range | Staying near a damaged enemy for a time forms a link that slows it and powers the caster. | Weaver's Threads of Fate | |
| Still bonus | Regeneration ramps up while the unit stands still. `src/sim/still.ts` already tracks standing still. | Templar Assassin's Inner Peace | |
| Knockback chain | A unit knocked back into another unit hits it too. | Spirit Breaker's Greater Bash | |
| Moving anchor | A placed remnant that drifts toward a point. | Storm Spirit's Static Remnant | P |
| Damage spill | Spell damage on one enemy also hurts its allies close by. | Conjurer's Catalyst (neutral item) | |
| Dormant latch | A spot that waits, then fixes itself onto the first enemy that comes near, as a debuff. | Essence Distiller's ground cast | |
| Latch to terrain | A hook that grabs a tree or wall and pulls the caster to it. | Harpoon's Draw Forth on trees | P |
| Forced movement modifier | A stat that lengthens or shortens knockbacks and pulls on its holder. | Stonefeather Satchel (neutral item) | |

### The ones that fit this game best

The game is about where the party walks the bearer, so the rows that change positioning are worth the most:

- **Trail** and **pulse in flight**: both come free with the projectile timers and give a mage a ground shape.
- **Punish movement** and **leash**: they make the enemy's position, not only the party's, a choice.
- **Anchor**: a ward job whose other spells use the ward. It gives one job a readable signature shape.
- **Geometry check**: rewards fighting near walls, as Spear of Mars does.
- **Damage pool**: a boss-killer that is weak against packs, which suits a job whose role is single targets.
- **Banish on an ally**: a save for the bearer, which fits the guard role.
- **Area anchored on an ally** and **ethereal**: two more saves built around the bearer.
- **Bézier missile with pulse**: a direct test case for `bezier`, vector targeting and `pulse`.

The rows that need the most AI work are **anchor**, **crafted spell** and **transform**, for the same reasons doc 20 gives for re-casts.

## Heroes of Newerth archetypes not yet covered

Heroes of Newerth (HoN) closed in 2022, so its kit is fixed at its last patches (4.10). This section is written from memory. The HoN wiki on Fandom refused automated fetches on 2026-12-20 and no other text source was found, so every row needs a check against the wiki before a spell is built on it. Rows marked "unsure" are the ones most likely to be wrong in detail.

Most HoN heroes are close to a Dota 2 hero and add nothing here. The rows below are the ones that do, plus three Dota 2 spells the earlier scan missed, which the HoN rows brought up.

### Heroes

| Archetype | How it works | Example | |
|---|---|---|---|
| Damage proxy | A placed unit that passes the damage it takes on to the enemies near it. Hitting it is a way to hit them. | Puppet Master's Voodoo Puppet | |
| Bursting shield | A shield that explodes around its holder when it breaks or runs out. | Accursed's Fire Shield | |
| Combo chain | Casting one spell opens the next spell of a sequence for a short window. | Monkey King's Dash then Vault (unsure) | |
| Team stealth | Makes every ally hero unseen at once, wherever they are. | Valkyrie's Prism | |
| Bomb on a unit | A delayed blast stuck to a unit. It goes off after a time and hurts the units around its holder, so it can be put on an enemy in a crowd or on an ally walking in. | Bombardier's Sticky Bomb | |
| Attach | The caster enters a unit, ally or enemy, and rides inside it out of reach, acting from there. | Parasite's Infest; Lifestealer's Infest (Dota 2) | P |
| Take a monster's skill | The caster eats a monster and gains one of its spells for a time. `src/sim/copy.ts` already copies skills. | Balphagore's Devour (unsure); Doom's Devour (Dota 2) | |
| Terrain as weapon | The caster picks up a piece of the map, such as a tree, and uses it to hit or throw. | Deadwood's Uproot (unsure); Tiny's Tree Grab (Dota 2) | P |
| Polarity | A toggle that flips a spell between push and pull, or between two opposite effects. | Flux's magnet spells (unsure) | |
| Random outcome | A spell rolls its result from a table: which status, how long, or which effect. | Klanx (unsure); Chaos Knight's Chaos Bolt (Dota 2) | |

### Items

| Archetype | How it works | Example | |
|---|---|---|---|
| Lock on damage | An active that cannot be used for a few seconds after its holder takes damage. It stops escapes in a fight, not before one. | Portal Key (blink), as Dota 2's Blink Dagger | |
| Trade-off buff | An active that makes its holder much stronger for a time and also makes it take more damage. | Elder Parasite | |
| Fed by enemy casts | Gains a charge each time an enemy casts a spell nearby. Using it spends the charges for a heal or mana. | Power Supply, Mana Battery; Magic Stick (Dota 2) | |
| Cursed carry | An item that drops on the ground when its holder dies, cannot be sold, and goes to whoever picks it up, enemy included. | Doombringer | |
| Push an ally or an enemy | Moves a unit a fixed distance the way it faces. On an ally it is a save, on an enemy a setup. | Tablet of Command | P |
| Pass through units | Its holder walks through other units for a time. | Ghost Marchers | |
| Stat toggle | Switches which stat the item gives, at any time. | Steamboots; Power Treads (Dota 2) | |
| Item levels | Buying the recipe again raises an item's level and the power of its active. | Codex | |

What fits this game: **damage proxy** and **bomb on a unit** reward where the party stands; **cursed carry** and **item levels** fit a run's loot; **lock on damage** gives the AI a simple rule for when an escape works; **push an ally** is another save for the bearer.
