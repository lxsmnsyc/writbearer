# Spell audit (draft)

An audit of the 7 starting jobs' spells and upgrades as built on 2026-12-18, read through the vocabulary of [spell archetypes](20-spell-archetypes.md). It names the weak designs and proposes a change for each. Nothing here is decided.

Scope:

- The 28 base spells and their 84 Covenants.
- Common and elite lines are left out. [Doc 16](16-builds.md) keeps lines number-only on purpose, so a line that only grows a number is not a fault.

## Findings across the roster

### 1. Most spells share one archetype

Written in the vocabulary, the roster leans hard on one shape: regular cast, unit target, instant melee hit or homing bolt, damage plus a buildup.

| Archetype | Spells | Count |
|---|---|---|
| Regular, unit target, melee or homing hit | Crush, Aimed Shot, Smite, Hamstring, Execute, Lunge, Flurry, Frost Shard, Firebolt, Heal | 10 |
| Caster body move to a unit | Intercept, Rush, Pursue, Lunge, Shadowstep | 5 |
| No target circle around the caster | Challenge, Frost Nova | 2 |
| Ground zone | Lightning Rod, Sacred Ground | 2 |
| Trap | Snare, Tripwire | 2 |
| Cone | Pocket Sand, Cleave | 2 |
| Stance | Shield Wall, Cover | 2 |
| Bind | Duel | 1 |
| Ally buff | Ward | 1 |
| Bounce | Charged Arrow | 1 |
| Point target area | Fireball | 1 |

Not used by any base spell: channel, toggle, charges, re-cast, a missile skill shot, wave, beam, tether, summon, delayed or sky, hook, vector, orbit. A few Covenants touch them (Railshot, Rift, Collar, Shadow, Standard), but no job is built on one.

Lunge is counted twice: it is both a hit and a gap closer.

### 2. Too many gap closers

Five spells move the caster to a unit. Duelist has two (Shadowstep, Lunge). In play they read as the same thing: a merc blinks or runs to an enemy and hits it. Only Intercept has a different rule (it lands between the bearer and the threat).

### 3. "Casts another spell for free" is the most common Covenant

19 of the 84 Covenants cast a sibling spell for free:

| Job | Covenants |
|---|---|
| Vanguard | Hold the Line, Counterblow |
| Ranger | Live Wire, Rod Bolt, Grounding |
| Cleric | Mending Ward, Bulwark of Faith, Holy Ground |
| Sellsword | Dust Up, Follow-through |
| Warden | Snapline, Death Warrant |
| Duelist | Cut Through, Flurry Step, Vanishing Edge |
| Arcanist | Shard Ring, Twin Bolts, Ember and Rime, Thermal Shock (its Nova) |

They are cheap to build and they tie a kit together. But they add no new behavior: the player sees spells they already know, more often. Three or four in one job (Ranger, Cleric, Duelist, Arcanist) make that job's Covenant offers feel samey.

Proposed rule: at most one free-cast Covenant per spell, and at most two per job.

### 4. "The whole area" Covenants remove positioning

Five Covenants turn a placed effect into one that covers the whole area: Whole Field, Thunderstorm, Hallowed Field, Glacier, Perimeter. Two more fire at everything in sight: Barrage and Storm of Arrows.

The game's choices are about where the bearer walks. A spell that covers everything makes where it lands stop mattering. Glacier earns it, because it feeds Freeze combos. The rest should change shape instead of growing.

### 5. Covenants that only grow a number

A Covenant should change at least one axis of the spell. These grow a number or a target count instead:

| Covenant | What it does | Why it is weak |
|---|---|---|
| Whole Field (Challenge) | Bigger radius, 25% damage cut | Radius and a number |
| Tendon Cut (Hamstring) | The slow lasts the area | Duration |
| Golden Edge (Cleave) | +1% damage per 100 gold | A number. Its economy hook is good, but it sits on the filler and buffs other spells |
| Chain Lightning (Charged Arrow) | More bounces | Bounce count |
| Storm of Arrows (Charged Arrow) | An arrow at every enemy | Target count, a copy of Barrage |
| Barrage (Fireball) | A ball at every pack | Target count, a copy of Storm of Arrows |
| Host Ward (Ward) | Wards everyone at 50% | Target count |
| Hound (Pursue) | Chains through all marked | Target count, close to Headsman |
| Permafrost (Frost Shard) | Freeze never ends while hit | Duration |

### 6. Conductor has no partner

Conductor (Lightning Rod) arcs an ally's Storm hit through the field. Only the Ranger deals Storm damage today, so in most parties it only works with the Ranger's own arrows. Either the Covenant reads any element, or it is replaced.

## Per job

Each job lists its weakest base spell and Covenants, with a proposal. The proposals use the archetype vocabulary and keep each job's signature shape.

Each base spell marked for rework carries a `Rework` line in its doc comment that links back here: Crush, Shield Wall, Aimed Shot, Snare, Smite, Ward, Lunge, Flurry, Hamstring, Frost Nova, Frost Shard and Firebolt.

### Vanguard

Strong kit. Stone Coffin (the target becomes a wall), Rift, Bulldoze, Standard and Reflect are the roster's best Covenants: they change shape and use terrain.

- **Crush** is a plain melee blow. It is fine as the filler, but it could carry an original effect that uses terrain: it knocks the target back 1 tile, and a target knocked into a wall or a Stone Coffin is stunned. That gives the Vanguard a reason to fight with its back to a wall.
- **Whole Field:** replace with an implode. The roar pulls every enemy within 6 tiles 2 tiles toward the Vanguard. Same theme, now it moves enemies away from the bearer.
- **Shield Wall** is already a stance that roots the caster. Make it a **toggle**: the Vanguard holds it until it is broken or switched off, and it costs mana a second. It becomes the roster's first toggle with no new rules for the player to learn.

### Ranger

The blurb says bow and snares. The innate and two spells say Storm. The identity is split, but the snare and rod kit is good.

- **Aimed Shot** is a long windup for one heavy homing arrow: the most plain spell in the game. Make it a **missile skill shot that grows as it flies** (as Sacred Arrow): damage and Shock buildup rise with distance flown. The AI fires it at a target that cannot dodge: rooted by Snare, taunted, stunned. The Ranger's own Snare then sets up its own shot, and Railshot becomes a pierce on a skill shot, which reads well.
- **Snare** could hold **charges** (2, each on its own timer) instead of one cooldown. Spare Jaws already wants more snares. Charges make the ring of snares a choice and not a Covenant.
- **Chain Lightning:** change the bounce, not the count. The chain bounces between enemies and Lightning Rods, and a rod in the chain strikes everyone around it.
- **Storm of Arrows:** replace with a **fan out**: the arrow splits into a spread of 5 at the first hit. Keeps "many arrows" without "every enemy".
- **Conductor:** read any ally hit, not only Storm, or replace it.
- **Thunderstorm:** instead of the whole area, the rod becomes an **aura** on the bearer for its duration. Enemies that come near the bearer are struck.
- Free casts: keep Live Wire. Change Rod Bolt and Grounding (see finding 3).

### Cleric

Textbook healer. Sanctuary, Triage and Judgement are good. Judgement's filter ("hurt an ally in the last 3 seconds") is the kind of filter the vocabulary wants more of.

- **Smite** is a plain unit hit. Its text already says "called down". Make it **delayed**: a small circle that lands 0.7 s after release. The AI aims at an enemy that will not move: taunted by the Vanguard, rooted, Dueling, petrified. That makes Smite reward the party's control instead of standing alone.
- **Heal** can stay plain. Healing needs to be reliable for an AI the player does not steer.
- **Ward** absorbs only magic, which makes it weak against physical packs. Either it absorbs both, or it grows a clear magic identity in its Covenants.
- **Hallowed Field:** instead of the whole area, the ground follows the ally it was cast on as an **aura**. Positioning matters again: the Cleric picks whom the holy ground walks with.
- **Host Ward:** replace with a **tether**. The Cleric links to one ally; damage the ward would take is split between the Cleric and the ally while the link holds.
- Free casts: three of them (Mending Ward, Bulwark of Faith, Holy Ground). Keep Mending Ward.

### Sellsword

Turncoat (paid conversion) and Collar (drag back) are original. Pocket Sand is the right shape for the job.

- **Hamstring** is a single-target slow with damage: no shape. Replace it with **Caltrops**, a point target ground zone thrown at the enemies coming for the bearer: it slows and bleeds whoever walks on it. Dirty tricks fit the job, and it adds a zone the Sellsword places between enemies and the bearer. Hobble becomes "the second step on Caltrops roots".
- **Tendon Cut:** replace with a **bola**: a missile skill shot that ties the first two enemies it hits together with a tether. If they move more than 3 tiles apart, both are rooted.
- **Golden Edge:** move it off the filler, or change it to spend: "Cleave costs 5 gold and deals double damage while the party carries any". A choice, not a passive number.

### Warden

The most coherent kit: Mark, hunt, Execute. Each spell feeds the Mark, which is the job's signature.

- **Pursue** is the fourth leap in the roster. Keep it, since the Mark makes its target choice unique, but its Covenants overlap: Hound and Headsman both reach every marked enemy, and Death Warrant and Execute both execute. Replace Hound with a **drag**: Pursue carries the marked enemy 3 tiles away from the bearer on landing.
- **Cover** could become a **tether** to the bearer: while linked, the Warden takes the bearer's hits within 6 tiles. Today Interpose already does this near the bearer, so this is optional.
- **Tripwire** is fine. Perimeter is a "whole area" Covenant; a ring is the better form, and it is already a ring, so it only needs a smaller, fixed radius.

### Duelist

Duel, Spectacle and Kingslayer are the roster's most original rules. Lunge and Flurry are generic.

- **Lunge** duplicates Shadowstep as a gap closer. Make it a **vector dash**: the Duelist picks a start and a direction, dashes through a line, and hits each enemy once. Cut Through already does this as a Covenant; promote it to the base and give Cut Through's slot a new Covenant.
- **Flurry** is a fine filler. Blade Storm, a moving spin, is its best form; consider it as a **channel**: the spin lasts while the Duelist channels, and breaks on stun.
- Free casts: three of them (Cut Through, Flurry Step, Vanishing Edge). With Lunge's change, Cut Through goes away.

### Arcanist

The weakest kit in structure: two of its four spells are the same spell.

- **Frost Shard and Firebolt** have the same cost, cooldown, windup and targeting. They differ only in element, and the innate picks between them. Merge them into one filler, **Bolt**, whose element Elemental Sense picks. That frees a slot.
- **The free slot** gets the roster's first **channel**: **Blizzard**, an interval channel on a point that drops Frost on a circle each second while the Arcanist stands still. The AI starts it only when no enemy is within 3 tiles of the Arcanist, or when a guard holds them. It suits a mage that needs its friends to protect it.
- **Frost Nova** centers on the Arcanist, a ranged caster that should not be in melee. Either it becomes a **wave** cone forward (Cone of Cold), or it stays a nova and Frost Armor's "fires around an ally hit in melee" becomes its base rule.
- **Barrage:** replace with a **carrier**: the Fireball drops embers along its path, each a small burning patch, as Frozen Orb does with ice.
- **Meteor** is good: risk to the party gated on Discipline.

## What to change first

Ordered by how much each improves the game for its cost.

1. Merge Frost Shard and Firebolt, and give the Arcanist a channel. Fixes the weakest kit and adds a missing archetype.
2. Aimed Shot as a skill shot that grows with distance. One spell, and it makes Snare and the party's roots pay off.
3. Smite as a delayed circle. One spell, and it makes the party's control pay off.
4. Lunge as a vector dash. Ends the Duelist's overlap.
5. Hamstring as Caltrops. Gives the Sellsword a zone.
6. Covenant pass: apply the free-cast rule (finding 3), replace the copies (Storm of Arrows and Barrage), and change the "whole area" Covenants except Glacier into a shape or an aura.

Most of the engine is there. `src/sim/projectile.ts` already flies straight projectiles that hit each enemy they pass, and `src/sim/warning.ts` already fills a circle, line or cone over a windup and then strikes, which a delayed Smite can reuse with the monsters spared. New pieces: growth with distance flown, vector targets, the channel cast type, and AI aim for each. [Doc 20](20-spell-archetypes.md#how-mercs-use-each-archetype) lists what the AI needs per archetype.
