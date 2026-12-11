# Builds

How a merc grows during a run. Option B, four spells with upgrades, is chosen (build-variety, 2026-10-27). The comparison with real trees stays below as the record. The seven starting jobs are drawn under option B: [Vanguard](#the-vanguard-under-option-b) and [the other six](#the-other-six-starting-jobs-under-option-b).

## Decisions

These match `docs/roadmaps/writbearer/GOAL.md`. Where a later section disagrees, this section wins.

**Upgrade tiers (2026-11-29).** The maintainer replaced the elite upgrades of this doc with four tiers, as Aghanim's Labyrinth's Scepter Shards: level (shards), common, elite and Covenant. The full decision is in `docs/roadmaps/writbearer/GOAL.md` under "Upgrade tiers". Where this doc disagrees with it, GOAL.md wins: the elite upgrade tables in the job sections, the "one upgrade per spell" rule and the Waystation and Mastery sources are out of date. [Covenants](#Covenants) replaces the upgrade tables.

- Each job has 4 spells, known from level 1, and 1 innate passive with no rank and no choice.
- Spells are listed in cast order. The AI casts the first spell whose rule wants to fire. The last spell is the always-ready filler.
- A spell holds upgrade lines of three tiers, kept for the run: commons and elites stack, and up to 3 Covenants change how the spell works.
- Shards are the regular upgrades. They stack. A merc gets 1 shard per level past the first, and each shard raises one spell by one rank. Ranks run from 1 to 10, capped at 1 + floor(level / 2).
- Upgrades come from clearing: a cleared Fight area gives each living merc a common offer, an Elite area and the Labyrinth an elite one, the run's start and the bosses of phases 1 and 2 a Covenant one. Waystations and the Mastery road reward give none.
- There is no Auto spend. The player spends shards by hand.
- Doc 09's trees are the pool for spells and upgrades. Synergies are dropped.
- Per-rank gains are half of today's, so rank 10 is about today's rank 5.

**Rarity tiers (2026-12-11).** The eighth round in `docs/roadmaps/writbearer/GOAL.md` replaces the common and elite tiers with rarities and renames the spell-changing legendaries to Covenants. Where this doc says common or elite for a line, read the rarities below. Legendary is now only a rarity.

- **Rarities:** an upgrade line rolls one of 8, from least to most grand: common, uncommon, rare, epic, legendary, mythical, ancient, primordial.
- **What a rarity gives:** past rare, a card grows wider, not bigger. It holds more lines of the same spell instead of one huge number (maintainer, 2026-12-11). Sizes are first guesses for the run sim to tune; the shape is the rule.

  | Rarity | The card gives | On Crush |
  |---|---|---|
  | Common | 1 line at ×1 | Heavy Blow: +15% damage |
  | Uncommon | 1 line at ×1.5 | +22% damage |
  | Rare | 1 line at ×2, the old elite | +30% damage |
  | Epic | 2 different lines of the spell, ×2 each | +30% damage, −20% cooldown |
  | Legendary | 2 lines, ×3 each | +45% damage, +12 Earth buildup |
  | Mythical | 3 lines, ×3 each | damage, buildup and cooldown |
  | Ancient | every line of the spell, ×1.5 each | all of Crush's lines |
  | Primordial | every line of the spell, ×3 each | all of Crush's lines |

  - ×1 is a line's common size today. No single number on one card grows past ×3, so cooldown and mana lines need no curve of their own.
  - Lines stay number-only. A card combines lines that already exist, so no job needs new lines.
  - Every card stays on one spell, so building one spell still pays most.
  - "The spell's lines" are the lines offered for it now: a (damage) line or a Covenant's line counts only once the spell holds that Covenant.
  - The lines on a multi-line card are picked at random from the spell's lines, with no line twice.
- **Weights by rating:** all 8 rarities can roll at every rating. Each rarity rolls less often than the one below. A higher rating moves the weights only slightly toward the top, since higher ratings already give more Elite areas. No floor. See [ratings](18-difficulty.md#ratings).
- **Elite:** an Elite or Labyrinth offer rolls its rarity, then shifts it up. Primordial stays primordial.
- **Covenants:** the old spell-changing legendaries, renamed, rules unchanged: up to 3 a spell, from the run's start and the bosses of phases 1 and 2.
- **Each card:** a card in an offer rolls its own rarity, so one offer can show several.

## Covenants

Approved by the maintainer on 2026-11-30. They replace the elite upgrade tables in the job sections below. The base spells, innates, mana costs and cooldowns in those sections stay. The tier rules are in `docs/roadmaps/writbearer/GOAL.md` under "Upgrade tiers".

Rules every Covenant follows:

- **Stacking:** a spell can hold all 3 of its Covenants, so the 3 never cancel each other.
- **Link:** each spell has a Covenant that ties it to another of the merc's spells or to its innate. A linked spell fires free, at its own rank, and does not start its cooldown.
- **Own numbers:** effects use the spell's own numbers, so its commons and elites keep growing them. `r` is the spell's rank.
- **Damage:** each spell that deals no damage has one damage Covenant, marked (damage) below. A merc that builds one spell always ends with damage. A no-damage spell is offered no damage lines until it holds that Covenant.
- **No number-only Covenant.** A plain number belongs in the common and elite pools.

Rules every common and elite line follows (first guesses, judged in play, 2026-11-30):

- **Only a number:** a line adds to one number the spell or one of its Covenants already has. It never adds an effect.
- **Size:** one common adds a share of the number's rank-1 value. The share is 10% for the Vanguard, Warden, Sellsword and Cleric. It is 8% for the Ranger, Duelist and Arcanist, whose damage already leads. An elite adds twice a common. Each job's Lines table repeats its share.
- **Percent points:** a damage, slow or threshold line adds points. "+15% damage" turns 150% into 165%.
- **Cooldown and mana:** these lines take their share off what is left, so "-10% cooldown" twice gives 81% of the cooldown. Stacking never reaches 0.
- **(damage):** the line grows the number of a no-damage spell's damage Covenant. It is offered only once the spell holds that Covenant.
- **Covenant name:** a line marked with a Covenant's name, such as (Oathbound), grows a number only that Covenant has. It is offered only once the spell holds it, as a (damage) line is.
- **Links:** a spell cast by a link Covenant uses its own lines. Hold the Line's Challenge grows with Challenge's lines, not Intercept's.
- **Rank-1 values** come from the code where it differs from this doc. These are Heal 60 health (40 + 20r), Crush 10 mana and 6 s, and Charged Arrow 3.5 s.

### Vanguard

| Spell | Covenants |
|---|---|
| Intercept | **Oathbound:** when an enemy within 6 tiles starts an attack on the bearer, the Vanguard Intercepts it by itself, once per enemy every 4 s. **Bulldoze** (damage): the dash hits every enemy in its path for 120 + 10r%, knocks each 3 tiles away from the bearer and stuns it 1 s. **Hold the Line** (link): the landing casts Challenge. |
| Challenge | **Whole Field:** taunts every enemy within 10 tiles. Taunted enemies deal 25% less damage. **Standard:** also plants a banner 3 tiles from the bearer, toward the largest group of enemies within 10 tiles. It has the Vanguard's health and armor. Enemies within 4 tiles of it stay taunted to it until it breaks. **Broken Ranks** (damage, link): every taunted enemy gets all 5 Sunder stacks and takes 80 + 6r% Earth damage. |
| Shield Wall | **Phalanx:** every ally within 4 tiles gets the cover, and the formation can advance at half speed. **Reflect** (damage): blocked blows and projectiles go back at their sender for their own damage plus 50 + 5r%. **Counterblow** (link): each blocked melee blow casts Crush on the attacker, once per enemy per wall. |
| Crush | **Rift:** splits the ground in a 10-tile line, a chasm nothing crosses for 6 s. Enemies on it are Petrified. **Stone Coffin:** a target Crush Petrifies becomes a wall for 8 s, then bursts for 300% of Crush's damage. **Tremor** (link): each Crush repeats on every stunned, rooted or Petrified enemy within 8 tiles. |

#### Lines

One common: about 10% of the rank-1 value. An elite: twice that.

| Spell | Common lines | Elite lines |
|---|---|---|
| Intercept | Long Stride: +0.5 tiles of reach. Quick Guard: -10% cooldown. Light Step: -10% mana. Ram: +13% Bulldoze damage (damage). Watchful: +0.6 tiles to the 6-tile watch (Oathbound). | Longer Stride: +1 tile of reach. Quicker Guard: -20% cooldown. Battering Ram: +26% Bulldoze damage (damage). |
| Challenge | Long Roar: +0.3 s of taunt. Loud Roar: +0.3 tiles of radius. Quick Roar: -10% cooldown. Rank Breaker: +9% Broken Ranks damage (damage). Cowed: +3% to the 25% damage cut (Whole Field). | Longer Roar: +0.6 s of taunt. Louder Roar: +0.6 tiles of radius. Rally Point: +0.8 tiles to the banner's 4-tile hold (Standard). |
| Shield Wall | Firm Stance: +0.25 s of wall. Warded Face: +5% of non-physical damage stopped from the front, past the half (to 100% at most). Quick Brace: -10% cooldown. Rebound: +6% Reflect damage (damage). Wide Line: +0.4 tiles to the 4-tile cover (Phalanx). | Firmer Stance: +0.5 s of wall. Sealed Face: +10% of non-physical damage stopped from the front. Hard Rebound: +11% Reflect damage (damage). |
| Crush | Heavy Blow: +15% damage. Stone Weight: +4 Earth buildup. Quick Blow: -10% cooldown. Cheap Blow: -10% mana. Deep Rift: +0.6 s of chasm (Rift). | Heavier Blow: +30% damage. Stone Mass: +8 Earth buildup. Tomb Burst: +60% to the 300% burst (Stone Coffin). |

### Warden

| Spell | Covenants |
|---|---|
| Cover | **Sanctuary:** also covers every ally within 4 tiles, for twice as long. **Body Double:** for the duration, monsters take the Warden for the bearer and cannot target the bearer. **Vendetta** (damage, link): every enemy that attacks the bearer or the Warden during Cover is marked. The Warden leaps to each in turn and strikes it for 100 + 8r%. |
| Execute | **Headsman:** one swing executes every marked enemy within 5 tiles. **Regicide:** the threshold rises to 35%. On a boss, each hit takes 10% of its missing health. **Last Rites** (link): an execution marks every enemy within 4 tiles and resets Pursue. |
| Tripwire | **Perimeter:** a 6-tile ring around the party that lasts the whole area. **Reversal** (damage): a triggered trap blasts the whole pack for 120 + 10r%, stuns it 1.5 s, and gives every merc a free hit on it. **Snapline** (link): a triggered trap casts Pursue on that enemy, from any distance. |
| Pursue | **Hound:** chains through every marked enemy on the field, at 70% damage each. **Pack Hunt:** every melee merc leaps in with the Warden. **Death Warrant** (link): landing on a marked enemy below 20% casts Execute. |

#### Lines

One common: about 10% of the rank-1 value. An elite: twice that.

| Spell | Common lines | Elite lines |
|---|---|---|
| Cover | Long Watch: +0.3 s of cover. Quick Cover: -10% cooldown. Light Cover: -10% mana. Grudge: +11% Vendetta damage (damage). Wide Watch: +0.4 tiles to the 4-tile cover (Sanctuary). | Longer Watch: +0.6 s of cover. Quicker Cover: -20% cooldown. Blood Grudge: +22% Vendetta damage (damage). |
| Execute | Keen Edge: +13% damage. Low Bar: +2% to the kill threshold, Regicide's 35% too. Quick Edge: -10% cooldown. Long Swing: +0.5 tiles to the 5-tile swing (Headsman). Crown Bite: +1% of missing health on a boss (Regicide). | Keener Edge: +26% damage. Lower Bar: +4% to the kill threshold. Wide Rites: +0.8 tiles to the 4-tile mark (Last Rites). |
| Tripwire | Tight Wire: +3% slow. Long Snag: +0.4 s of slow. Quick Set: -10% cooldown. Blast Charge: +13% Reversal damage (damage). Wide Ring: +0.6 tiles to the 6-tile ring (Perimeter). | Tighter Wire: +6% slow. Longer Snag: +0.8 s of slow. Stunning Blast: +0.3 s to Reversal's stun (damage). |
| Pursue | Hard Landing: +11% damage. Jarring Leap: +2 stun buildup. Long Leap: +0.6 tiles of reach. Quick Leap: -10% cooldown. Long Scent: +7% to Hound's 70% (Hound). | Harder Landing: +22% damage. Stunning Leap: +4 stun buildup. Last Breath: +4% to the 20% that casts Execute (Death Warrant). |

### Ranger

| Spell | Covenants |
|---|---|
| Snare | **Minefield** (damage): lays 6 snares in a ring around the bearer, renewed on each cast. Each roots and bites for 80 + 6r%. **Lure:** also drops a decoy that draws every non-boss within 10 tiles, and roots them all when it ends. **Live Wire** (link): a snared enemy acts as a small Lightning Rod while rooted. |
| Lightning Rod | **Thunderstorm:** the field covers the whole area and strikes a random enemy every 0.5 s. **Conductor:** any ally's Storm hit inside the field arcs to every enemy in it. **Grounding** (link): enemies that die in the field leave a snare. |
| Aimed Shot | **Railshot:** pierces everything in a line to the edge of the screen, walls included. **Opening Volley:** before the party is noticed, fires at every elite and captain in sight. **Rod Bolt** (link): plants a Lightning Rod where the shot ends. |
| Charged Arrow | **Chain Lightning:** the chain keeps jumping while a new target is within 4 tiles. **Storm of Arrows:** fires one arrow at every enemy in reach. **Overload** (link, Static): a Shocked target explodes for 200% damage and Shock buildup within 3 tiles, which can set off the next Shocked enemy. |

#### Lines

One common: about 8% of the rank-1 value. An elite: twice that.

| Spell | Common lines | Elite lines |
|---|---|---|
| Snare | Tight Jaws: +0.15 s of root. Quick Set: -8% cooldown. Long Throw: +0.6 tiles of reach. Barbed Jaws: +7% Minefield damage (damage). Loud Lure: +0.8 tiles to the 10-tile draw (Lure). | Tighter Jaws: +0.3 s of root. Quicker Set: -16% cooldown. Spare Jaws: +1 snare in the ring (damage). |
| Lightning Rod | Hot Rod: +3% strike damage a second. Long Storm: +0.5 s of field. Wide Rod: +0.2 tiles of radius. Quick Rod: -8% cooldown. Fast Strikes: -8% of the 0.5 s between strikes (Thunderstorm). | Hotter Rod: +6% strike damage a second. Longer Storm: +1 s of field. Wider Rod: +0.4 tiles of radius. |
| Aimed Shot | True Aim: +17% damage. Steady Hands: -8% windup. Quick Nock: -8% cooldown. Light Draw: -8% mana. | Truer Aim: +34% damage. Steadier Hands: -16% windup. |
| Charged Arrow | High Charge: +8% damage. Long Arc: +0.25 tiles of chain reach, Chain Lightning's 4 too. Strong Leap: +12% to the chain's 150% share. Quick Draw: -8% cooldown. Big Bang: +16% to the 200% blast (Overload). | Higher Charge: +16% damage. Longer Arc: +0.5 tiles of chain reach. Wide Bang: +0.5 tiles to the 3-tile blast (Overload). |

### Sellsword

| Spell | Covenants |
|---|---|
| Rush | **Bloodrush:** after landing, Rushes the next enemy attacking any ally, until none is left within 8 tiles. **Collar:** drags the target back to where the Sellsword started. **Dust Up** (link): the landing throws Pocket Sand in a ring. |
| Pocket Sand | **Blind Brawl:** blinded enemies attack the nearest unit, friend or foe. **Turncoat:** pay gold, and the Human it hit with the most health fights for the party for the rest of the area. **Grit** (damage, link): blinded enemies get Hamstring's slow and bleed 15 + 2r% a second while blinded. |
| Hamstring | **Hobble:** slows every enemy within 3 tiles, and a second slow roots. **Tendon Cut:** the slow lasts the rest of the area. **Follow-through** (link): casts Cleave on the target and its neighbors. |
| Cleave | **Harvest:** a kill casts Cleave again at once. **Golden Edge:** each 100 gold the party carries adds 1% damage to all Sellsword spells. **Opening** (link): a hit on a blinded enemy resets Rush. |

#### Lines

One common: about 10% of the rank-1 value. An elite: twice that.

| Spell | Common lines | Elite lines |
|---|---|---|
| Rush | Hard Charge: +10% damage. Shoulder: +4 stun buildup. Long Charge: +0.6 tiles of range. Quick Charge: -10% cooldown. Bloodhound: +0.8 tiles to the 8-tile hunt (Bloodrush). | Harder Charge: +20% damage. Full Shoulder: +9 stun buildup. Longer Charge: +1.2 tiles of range. |
| Pocket Sand | Fine Grit: +5 blind buildup. Long Throw: +0.3 tiles of cone. Quick Hand: -10% cooldown. Coarse Grit: +2% Grit bleed a second (damage). Cheap Coin: -10% Turncoat price (Turncoat). | Finer Grit: +9 blind buildup. Longer Throw: +0.6 tiles of cone. Sharp Grit: +4% Grit bleed a second (damage). |
| Hamstring | Deep Cut: +12% damage. Drag: +3% slow. Long Limp: +0.3 s of slow. Quick Cut: -10% cooldown. Wide Hobble: +0.3 tiles to the 3-tile reach (Hobble). | Deeper Cut: +24% damage. Heavy Drag: +6% slow. Longer Limp: +0.6 s of slow. |
| Cleave | Broad Swing: +11% damage. Wide Arc: +12 degrees of arc. Quick Swing: -10% cooldown. Light Swing: -10% mana. Gilded: +0.1% to Golden Edge's 1% per 100 gold (Golden Edge). | Broader Swing: +22% damage. Wider Arc: +24 degrees of arc. |

### Duelist

| Spell | Covenants |
|---|---|
| Duel | **Spectacle:** every non-elite within 8 tiles stops to watch, and they flee when the elite falls. **Kingslayer:** works on bosses. The party can still hit the boss, but it can attack only the Duelist. **En Garde** (damage, link, Riposte): Riposte's parry chance doubles during the Duel, and each parry counters for 120 + 10r%. |
| Shadowstep | **Murder Chain:** a kill steps to the next caster or healer, with no limit. **Shadow:** leaves a copy that repeats the Duelist's attacks for 5 s. **Cut Through** (link): the arrival Lunges through the line behind the target. |
| Lunge | **Untouchable:** every evade or parry fires Lunge as a critical. **Disarm:** the target cannot attack for 4 s. **Flurry Step** (link): casts Flurry on arrival. |
| Flurry | **Blade Storm:** 3 s of spinning on the move, hitting everything within 2 tiles. **Hemorrhage:** bleed stacks with no limit and spreads when the bleeding enemy dies. **Vanishing Edge** (link): the last hit Shadowsteps to the next caster or healer. |

#### Lines

One common: about 8% of the rank-1 value. An elite: twice that.

| Spell | Common lines | Elite lines |
|---|---|---|
| Duel | Long Duel: +0.4 s of bind. Long Call: +0.2 tiles of cast range. Quick Challenge: -8% cooldown. Sharp Reply: +10% En Garde counter damage (damage). Big Crowd: +0.6 tiles to the 8-tile watch (Spectacle). | Longer Duel: +0.7 s of bind. Quicker Challenge: -16% cooldown. Sharper Reply: +21% En Garde counter damage (damage). |
| Shadowstep | Backstab: +11% damage. Far Step: +0.6 tiles of range. Quick Step: -8% cooldown. Long Shadow: +0.4 s of the copy (Shadow). | Deep Backstab: +22% damage. Farther Step: +1.3 tiles of range. Quicker Step: -16% cooldown. |
| Lunge | Keen Point: +10% damage. Long Reach: +0.3 tiles of range. Quick Thrust: -8% cooldown. Long Disarm: +0.3 s of disarm (Disarm). | Keener Point: +21% damage. Longer Reach: +0.6 tiles of range. |
| Flurry | Quick Blades: +4% damage per hit. Fast Hands: -8% cooldown. Light Hands: -8% mana. Wide Spin: +0.2 tiles to the 2-tile spin (Blade Storm). Long Spin: +0.25 s to the 3 s spin (Blade Storm). | Quicker Blades: +7% damage per hit. Faster Hands: -16% cooldown. |

### Arcanist

| Spell | Covenants |
|---|---|
| Frost Nova | **Glacier:** the whole area's ground freezes for 8 s. Enemies move 50% slower and Freeze lasts twice as long. **Frost Armor:** a Nova fires around any ally hit in melee, once per ally every 8 s. **Shard Ring** (link): fires a Frost Shard at every enemy outside the ring, within 8 tiles. |
| Fireball | **Meteor:** a 5-tile hit for 300% that sets the ground alight. Friendly fire unless the Arcanist's effective Discipline is 60 or more. **Barrage:** one ball at every pack in sight. **Thermal Shock** (link): a Frozen enemy takes triple damage, and its Freeze ends in a Frost Nova. |
| Frost Shard | **Shatter:** a Frozen non-boss it hits dies, and 6 shards fly out with Freeze buildup. **Permafrost:** Freeze never wears off while the target keeps being hit. **Twin Bolts** (link): each Frost Shard also fires a Firebolt. |
| Firebolt | **Contagion:** Burn spreads every second, and burning enemies explode when they die. **Font:** each hit gives 2 mana to every ally. **Ember and Rime** (link): a kill casts Frost Nova around the corpse. |

#### Lines

One common: about 8% of the rank-1 value. An elite: twice that.

| Spell | Common lines | Elite lines |
|---|---|---|
| Frost Nova | Bitter Ring: +8% damage. Deep Chill: +3 Chill buildup. Wide Ring: +0.2 tiles of radius. Quick Ring: -8% cooldown. Long Winter: +0.6 s to the 8 s freeze (Glacier). | Bitterer Ring: +16% damage. Deeper Chill: +5 Chill buildup. Ready Armor: -16% of the 8 s wait (Frost Armor). |
| Fireball | Hot Core: +11% damage. Wide Blast: +0.15 tiles of radius. Quick Cast: -8% cooldown. Thin Cast: -8% mana. Big Rock: +24% to the 300% hit (Meteor). | Hotter Core: +23% damage. Wider Blast: +0.3 tiles of radius. |
| Frost Shard | Sharp Ice: +9% damage. Quick Shard: -8% cooldown. Thin Shard: -8% mana. Cold Splinters: +3 Chill buildup on each of the 6 shards (Shatter). | Sharper Ice: +17% damage. Quicker Shard: -16% cooldown. |
| Firebolt | Hot Bolt: +9% damage. Kindling: +2 Burn buildup. Quick Bolt: -8% cooldown. Thin Bolt: -8% mana. | Hotter Bolt: +17% damage. Tinder: +4 Burn buildup. |

### Cleric

| Spell | Covenants |
|---|---|
| Ward | **Host Ward:** Wards the whole party, at 50% of the pool each. **Reflecting Ward** (damage): a Ward that breaks bursts on enemies within 2 tiles for the damage it absorbed. **Mending Ward** (link): a Ward that breaks casts Heal on its holder. |
| Heal | **Wrath** (damage, link): each Heal also strikes the nearest enemy of the healed ally for the healed amount as Radiant damage, with Smite's bonus against Undead and Occult. **Chain Mend:** each Heal also mends the 2 hurt allies nearest the target, within 4 tiles of it, for 50% of the healed amount each. **Triage:** a Heal grows by 1% for each 1% of health the target is missing. A Heal on an ally below 30% health starts no cooldown, once per ally every 6 s, if it restored health. Chain Mend and Wrath follow the whole Heal, Triage included, in any pick order. The extra mends do not trigger Wrath. |
| Sacred Ground | **Hallowed Field** (damage): covers the whole area, heals every ally, and burns every enemy for 20 + 2r% Radiant damage a second, doubled on Undead and Occult. **Sanctuary:** no ally inside can drop below 1 health. **Bulwark of Faith** (link): the Wards of allies inside refill every second. |
| Smite | **Exorcism:** destroys any non-boss Undead or Occult below 30%, and it explodes against others of its kind. **Judgement:** also strikes every enemy that hurt an ally in the last 3 s. **Holy Ground** (link): a kill lays a small Sacred Ground for 3 s. |

**Alternates (Cleric, Heal).** Not built: the two first picks were chosen by the designer. The maintainer left the pick to the designer (2026-12-02). All numbers are first guesses.

- **Overflow** (for Chain Mend): healing past full health goes to the hurt ally with the lowest share of health within 6 tiles, instead of being lost. It spreads a big heal with no extra targets. It suits a high-rank Heal on a party that is mostly healthy.
- **Benediction** (for Triage): a healed ally deals 20% more damage and moves 15% faster for 5 s. The buff rides on the Heal the AI already casts. It opens a damage-support Cleric.

#### Lines

One common: about 10% of the rank-1 value. An elite: twice that.

| Spell | Common lines | Elite lines |
|---|---|---|
| Ward | Thick Ward: +4 Ward. Quick Ward: -10% cooldown. Light Ward: -10% mana. Bright Burst: +10% of the absorbed damage to the burst (damage). Wide Host: +5% to each 50% share (Host Ward). | Thicker Ward: +8 Ward. Quicker Ward: -20% cooldown. Brighter Burst: +20% of the absorbed damage to the burst (damage). |
| Heal | Deep Mend: +6 health. Quick Mend: -10% cooldown. Light Mend: -10% mana. Righteous: +10% of the healed amount to the strike (damage). | Deeper Mend: +12 health. Quicker Mend: -20% cooldown. Wrathful: +20% of the healed amount to the strike (damage). |
| Sacred Ground | Rich Ground: +1 health a second. Wide Ground: +0.2 tiles of radius. Long Ground: +0.8 s of ground. Quick Ground: -10% cooldown. Holy Fire: +2% Hallowed Field burn a second (damage). | Richer Ground: +2 health a second. Longer Ground: +1.6 s of ground. Holier Fire: +4% Hallowed Field burn a second (damage). |
| Smite | Bright Strike: +12% damage. Bane: +5% to the half again on the Undead and Occult. Long Reach: +0.5 tiles of reach. Quick Strike: -10% cooldown. Low Bar: +3% to the 30% that destroys (Exorcism). | Brighter Strike: +24% damage. Greater Bane: +10% to the bonus on the Undead and Occult. Holy Trail: +0.6 s to the 3 s ground (Holy Ground). |

## What is wrong today

- **Every merc of a job ends with every skill.** A tree has 15 nodes. A node needs only 1 rank in the node before it (`cannotLearn` in `src/content/trees.ts`). 15 points open all 15 nodes at rank 1. A merc has 15 points at level 16, the level the capstones open. From there, points only add ranks.
- **Nothing crosses branches.** Each branch is a chain of 5. No node needs a node of another branch.
- **Synergies are not built.** Doc 09 names them. The only one in the code is Fault Line, whose Earth buildup grows with Crush's rank (`faultEarth` in `src/content/vanguard.ts`).
- **The only cap is the point budget.** About 28 points by level 29, against 63 ranks per job. No rank cap ties a skill to merc level past the tier level (`TIER_LEVEL`).
- **Learn order is a hidden priority list.** `useSkill` in `src/sim/ai.ts` casts the first skill in `unit.skills`, in the order learned, that its rule wants. A Vanguard can have 8 actives. The player never sees this order.
- **Many small choices.** 4 mercs gain 28 levels each in a run, from level 1 to level 29 (2 levels per fight area and boss, doc 18 "Levels over a run"). That is about 112 skill points to spend, and 3 stat points per level besides (`STAT_POINTS` in `src/sim/progress.ts`).

## How the reference games do it

### Diablo 2

- 1 skill point per character level. 30 skills in 3 trees of 10.
- A skill has up to 20 ranks.
- Each skill has a required character level (1, 6, 12, 18, 24 or 30). A skill's rank cannot pass the character level minus its required level, plus 1.
- A skill needs 1 point in each of its prerequisites, which can be in other rows of its tree.
- Synergies: each rank in a named skill raises another skill's effect by a fixed percent. A build puts 20 in a main skill and 20 in each of its synergies.
- Two characters of one class differ because the budget forces 4 or 5 maxed skills out of 30.

### rAthena

- 1 skill point per job level. A first job has up to 49 points, a second job up to 69.
- A skill has up to 10 levels.
- A skill needs other skills at set levels, often 5 or 10, and these often come from the first job.
- Points left from the first job must be spent before the job change.
- Two characters of one job differ because high prerequisites eat most of the budget.

### Aghanim's Labyrinth

Dota 2's 2020 event, Continuum Conundrum.

- A hero keeps its own 4 abilities for the whole run.
- Each room's outpost shows its reward before the party enters.
- Clearing a room offers a pick of 1 shard from a few.
- Normal rooms give minor buffs. Elite and trap rooms give moderate ones. Boss rooms give heavy ones that change how an ability works, such as Winter Wyvern's Arctic Burn hitting more targets.
- Two runs of one hero differ because the offers are random.

The game already borrows the Labyrinth's room grades and reward signposts. See [rewards on the road](14-gauntlets.md#rewards-shown-on-the-road).

## Options

### A. Real trees

Keep 3 branches of 5 nodes and 1 point per level. Add rAthena prerequisites, Diablo 2 rank caps and synergies.

| Rule | Today | Option A |
|---|---|---|
| Points | 1 per level | Same |
| Ranks | 5, capstone 1 | Same |
| Same-branch prerequisite | 1 rank in the node before | 3 ranks in the node before |
| Cross-branch prerequisite | None | 1 or 2 per job, at rank 3 |
| Rank cap | Tier level only | Rank ≤ merc level − tier level + 1 |
| Synergies | Fault Line only | 3 to 5 per job, each +a fixed amount per rank of the source |
| Branch cap | None | None needed. See below. |

- A branch to its capstone costs 3 + 3 + 3 + 3 + 1 = 13 points. Two capstones cost 26, a little less than the 28 a merc has by level 29. So a merc takes one capstone and part of a second branch.
- A merc at level 1 has 0 points, and at level 5 it has 4. It can reach tier 2 only by putting 3 in one tier 1 skill.
- Choices happen at each level up: 28 per merc, 112 per party.

### B. Four spells with upgrades

Throw the trees out. Each job has 4 fixed spells, known from level 1.

- **Shards.** Each level gives the merc 1 shard. A shard raises one spell by one rank. Ranks run from 1 to 10, with a cap tied to merc level.
- **Upgrades.** Each spell has 3 upgrades. Each upgrade changes how the spell works, not only its numbers. A spell holds 1 upgrade, kept for the run.
- **Offers.** Upgrades come as a pick of 1 from 3 cards, at set places in the run.
- **Innate passive.** Each job has 1 passive with no choice. It keeps the job's identity, such as the Vanguard's Sunder.
- Choices happen at each level up (shards, 28 per merc) and at each offer (about 4 to 6 per merc).

### C. Four spells plus a small passive tree

Option B's spells and shards, plus a tree of 6 to 9 passives bought with a second kind of point.

- Two currencies, two screens and two sets of rules per merc.
- It keeps more of doc 09's passives as choices.
- It doubles the choices at each level up, which is the chore option B tries to cut.
- Not recommended. It is listed because the brief asked for mixes. Its cost is option B's plus a tree screen.

## Comparison

| Topic | A. Real trees | B. Four spells with upgrades |
|---|---|---|
| Two mercs of one job | Differ if the player builds them differently. Across runs, a player can repeat the best build. | Differ because each merc gets its own random offers. |
| Choices per run | About 112 point spends, each read off a tree of 15. | About 112 shard spends on 4 rows, and 16 to 24 upgrade picks. |
| Size of a choice | Small: one rank. The big choice is which branch, made once, early. | Shards are small. An upgrade is large and changes how the merc plays. |
| Early game | At level 5 a merc has 1 or 2 skills. | At level 5 a merc has all 4 spells. |
| AI | Up to 8 actives. Learn order decides priority. | 4 actives in a fixed order. An upgrade may replace the spell's `wants`. |
| Per-skill orders (Auto, Elites, Off) | Up to 8 rows per merc. | 4 rows per merc. |
| Job identity | 15 nodes, 3 themes. | 4 spells and 1 passive. The themes move into the upgrades. |
| Reuse of doc 09 | Keeps every node and all 12 job briefs. | Every node becomes a spell, the innate passive or an upgrade. The 4 new jobs need a design pass. |

### Cost to build

| Part | A. Real trees | B. Four spells with upgrades |
|---|---|---|
| Rules | `TreeNode` gains `requires` and `synergies`. `cannotLearn` checks them and the rank cap (`src/content/trees.ts`). | New `Spell` and `Upgrade` types. `Unit` gains `upgrades` and `shards` (`src/sim/unit.ts`). `rankOf` in `src/content/skills.ts` stays. |
| Effect of an upgrade | Not needed. | An upgrade is a patch over the spell: new `describe`, `wants`, `release`, or a `Passive` it starts. The spell folds over every held line: commons and elites by count, then Covenants (`contracts/builds.md` v3). |
| Synergy | A helper that each skill's formula calls, as `faultEarth` does now. | Not needed. Upgrades take this role. |
| UI | `src/ui/skill-tree.tsx` (267 lines) adds cross-branch lines or tooltips, and shows the cap. | `skill-tree.tsx` is replaced by a 4-row panel: rank, cap, +, the upgrade, the order. A new offer screen for 3 cards. |
| Rewards | None. | None. Offers come on cleared areas, bosses and the run start (`src/game/offers.ts`). |
| Saves | None. `ranks: [id, rank][]` is unchanged (`src/game/save.ts`). | An optional `upgrades: string[]` and `shards` per merc. Ranks of nodes that are no longer spells are refunded as shards on load. `SAVE_VERSION` stays 3. |
| Recruits | Unchanged: `skillPoints = level − 1` in `spawnMerc` (`src/content/roster.ts`). | Shards = level − 1, unspent. No upgrades, and no hiring after the Guild House. |
| Trainer | Resets every point for gold. Still to build (mj-trainer-synergies). | Resets shards for gold. Upgrades stay. Simpler to build. |
| The 3 built jobs | Add prerequisite and synergy data. Skill code changes only where a synergy is read. | Reshape 45 nodes into 12 spells, 3 passives and 36 upgrades. About 30 of the 36 reuse code that exists. Each needs a patch and a test. |
| The 4 new jobs | 60 nodes, as the 12 briefs say now. | 4 × (4 spells + 1 passive + 12 upgrades) = 68 pieces. Doc 09's trees need a design pass first. |
| Tests | `test/sim/tree-skills.test.ts` (48 cases) mostly stands. `test/support/build.ts` follows the new rules. | Most of `tree-skills.test.ts` moves to spells and upgrades. `test/support/build.ts` is rewritten. |

- Option A is about one S to M node before job-registry, plus small data in each job brief.
- Option B is about two M nodes before job-registry: one for rules and saves, one for the UI and offers. It also needs a design pass for the 4 new jobs and a rewrite of the 12 job briefs into 8.

## The Vanguard under option A

Today's 15 nodes, with the new rules.

| Branch | Tier | Node | Needs | Synergy |
|---|---|---|---|---|
| Bulwark | 1 | Challenge (A) | | +0.3 s taunt per rank of Intercept |
| Bulwark | 2 | Shield Wall (A) | Challenge 3 | +0.2 s per rank of Bastion |
| Bulwark | 3 | Bastion (P) | Shield Wall 3 | |
| Bulwark | 4 | Rampart (A) | Bastion 3 | |
| Bulwark | 5 | Immovable (P) | Rampart 3, Vow 3 | |
| Breaker | 1 | Sunder (P) | | |
| Breaker | 2 | Crush (A) | Sunder 3 | +2 Earth buildup per rank of Sunder |
| Breaker | 3 | Shield Bash (A) | Crush 3 | |
| Breaker | 4 | Fault Line (A) | Shield Bash 3 | Earth buildup from Crush, as now. +5% damage per rank of Crush. |
| Breaker | 5 | Earthshaker (P) | Fault Line 3 | |
| Oathkeeper | 1 | Vow (P) | | |
| Oathkeeper | 2 | Intercept (A) | Vow 3 | |
| Oathkeeper | 3 | Shared Burden (P) | Intercept 3 | |
| Oathkeeper | 4 | Banner (A) | Shared Burden 3 | +1 s per rank of Vow |
| Oathkeeper | 5 | Last Line (P) | Banner 3, Challenge 3 | |

Two Vanguards at level 25, with 24 points each:

- **Breaker:** Sunder 3, Crush 5, Shield Bash 3, Fault Line 5, Earthshaker 1, Challenge 3, Shield Wall 3, Bastion 1. It has no Intercept and no Banner.
- **Oathkeeper:** Vow 3, Intercept 3, Shared Burden 3, Banner 5, Challenge 3, Last Line 1, Sunder 3, Crush 3. It has no Shield Wall and no Fault Line.

## The Vanguard under option B

4 spells, 1 innate passive and 12 upgrades. Ranks run 1 to 10, so each per-rank gain is half of today's.

**Cast order:** Intercept, Challenge, Shield Wall, Crush. Crush is the filler.

**Innate: Sunder.** Melee hits lower the target's armor by 4 per stack, up to 5 stacks.

**Mana and cooldown** (first guesses):

| Spell | Mana | Cooldown | Note |
|---|---|---|---|
| Intercept | 8 | 8 s | Today 8 and 8. |
| Challenge | 12 | 9 s | Today 12 and 9. |
| Shield Wall | 12 | 12 s | Today 12 and 12. |
| Crush | 10 | 6 s | The game keeps 10 and 6. Doc 16 first had 8 and 3 s, which failed the boss test (`test/sim/bosses.test.ts`). |

| Spell | At rank r | Upgrade | What it changes | From doc 09 |
|---|---|---|---|---|
| Intercept | Dashes up to 4 + 0.5r tiles between the bearer and the nearest threat | Vow | On arrival, the Vanguard and the bearer gain +20 armor for 6 s. | Vow |
| | | Shared Burden | For 5 s after the dash, the Vanguard takes 30% of every hit on the bearer. | Shared Burden |
| | | Charge | Each enemy the dash passes through gets 40 stun buildup and is pushed aside. | New |
| Challenge | Taunts every enemy within 3 tiles for 3 + 0.25r s | Last Line | Also fires by itself, once an area, when the bearer drops below 30% health. It taunts within 5 tiles of the bearer. | Last Line |
| | | Banner | Also plants a banner for 10 s. Allies within 4 tiles gain morale and take half the dread buildup. | Banner |
| | | Shield Bash | Becomes a shove on one enemy: 100% damage, 50 + 5r stun buildup, interrupts casts. It taunts only that enemy. | Shield Bash |
| Shield Wall | For 2 + 0.25r s, stops physical blows from the front and halves magic from it. Cannot move. | Immovable | No stun, Petrify or Dread during it. Lasts 1 s longer. | Immovable |
| | | Rampart | Plants a wall toward the nearest archer for 4 + 0.5r s instead. The Vanguard can move. Projectiles that fly into the wall stop. | Rampart |
| | | Bastion | Allies within 2 tiles behind it get the same cover from the front. | Bastion |
| Crush | 140 + 10r% damage, 30 + 5r Earth buildup | Fault Line | Becomes a 5-tile shockwave in a line. Every enemy in it takes 80% of Crush's damage and buildup. | Fault Line |
| | | Earthshaker | When the target is Petrified, every enemy within 3 tiles of it gets 40 Earth buildup. | Earthshaker |
| | | Sundering Blow | Puts all 5 Sunder stacks on the target at once. | New |

- All 15 of today's nodes are used. Two upgrades are new.
- Pushing aside needs knockback, which doc 12 lists for the Arbalist and Sapper. Charge waits for it, or drops the push.

Two Vanguards at the end of a run:

- **Wall:** Challenge with Banner, Shield Wall with Immovable, Crush with Sundering Blow, Intercept with Vow. Shards in Shield Wall and Challenge.
- **Breaker:** Challenge with Shield Bash, Shield Wall with Rampart, Crush with Fault Line, Intercept with Charge. Shards in Crush.

The first holds a crowd in place. The second stuns, breaks lines and lets the archers through to its wall.

## The other six starting jobs under option B

Same form as the Vanguard. Each per-rank gain is half of today's, so rank 10 is about today's rank 5. Where today's game has no number, the number is a first guess.

- Spells are listed in cast order. The AI casts the first spell in the list whose rule wants to fire (`useSkill` in `src/sim/ai.ts`). The last spell is always ready, so the merc never stands idle.
- "From doc 09" names the skill an upgrade comes from. "New" means doc 09 has no such skill.
- An upgrade that needs a system the engine lacks has a **Needs** line under the table.
- Each job is drawn so that its 4 spells and its innate passive already play its role with no upgrade.
- Each job has a **Mana and cooldown** table. Costs and cooldowns are first guesses on the scale of today's skills: mana 6 to 18 (30 for a resurrection), cooldown 2 to 16 s. A basic attack does 100% damage every 1.0 to 1.2 s. The last spell in cast order is the filler. It has a 2 to 4 s cooldown and the lowest mana cost. The merc casts it every few seconds and makes basic attacks only while it recharges.
- Impact against basic attacks, over one cooldown, at rank 1: an area spell on a pack of 4 about doubles the merc's damage. Fireball does 4 × 142% against about 5.5 basic attacks in 6 s. The gap grows with rank. A single-target damage spell adds about half. Aimed Shot does 215% against about 4.5 basic attacks in 5 s. A control spell (Snare, Hamstring, Frost Nova) trades damage for its effect. Fillers are about even with a basic attack and add status buildup or a second target.

### Ranger

Striker. Storm, bows. It kills from behind the guard and punishes groups.

The 4 spells alone: Snare holds the nearest threat, Lightning Rod and Charged Arrow work the crowd, Aimed Shot picks off the one that matters.

**Cast order:** Snare, Lightning Rod, Aimed Shot, Charged Arrow.

**Innate: Static.** Storm hits add 25% more Shock buildup.

**Mana and cooldown** (first guesses):

| Spell | Mana | Cooldown | Note |
|---|---|---|---|
| Snare | 8 | 7 s | Today 8 and 7. |
| Lightning Rod | 18 | 15 s | Today 18 and 15. |
| Aimed Shot | 10 | 5 s | Today 10 and 5. |
| Charged Arrow | 9 | 3.5 s | The game keeps 3.5 s. Doc 16 first had 2.5 s, which failed the boss test. |

| Spell | At rank r | Upgrade | What it changes | From doc 09 |
|---|---|---|---|---|
| Snare | Roots the nearest enemy close to the bearer for 1.5 + 0.25r s | Rearguard | Also lays a snare on the tile the bearer stood on 5 s ago. In a fight, it lays one by itself every 7 s. Two at a time. | Rearguard |
| | | Bait | Becomes a decoy placed past the nearest threat for 3 + 0.25r s. Monsters within 5 tiles go to it. Bosses ignore it. | Bait |
| | | Spike Field | Becomes a 2-tile field for 6 s. It slows by half and bleeds 1% of max health a second. It does not root. | Spike Field |
| Lightning Rod | A 2.5-tile Storm field for 5 + 0.5r s. It strikes each enemy in it for 35 + 5r% damage a second. | Killing Ground | When the bearer shouts Hold, the rod is planted on the Hold point at once and ringed with 6 snares. | Killing Ground |
| | | Storm Cell | Each strike adds 20 Shock buildup. An enemy that becomes Shocked in the field is stunned for 1 s. | New |
| | | Overcharge | When the field ends it bursts for 150% damage and 40 Shock buildup on every enemy inside. | New |
| Aimed Shot | A long windup, then 200 + 15r% damage | Pin Down | Also roots the target for 1 + 0.25r s. It grounds a flyer once flyers exist. | Pin Down |
| | | Eagle Eye | +3 tiles of reach. It never misses a flyer, once flyers exist. | Eagle Eye |
| | | Killshot | A shot at an enemy that had not noticed the party is a critical at double damage and needs no windup. | Killshot |
| Charged Arrow | 90 + 8r% damage, chains once, the chain at 1.5 times the arrow's ratio (`CHAIN_SHARE` in `src/content/ranger.ts`) | Arc Volley | Fires 3 arrows at different enemies, 70% damage each. Each chains once, at 1.5 times the arrow's ratio. | Arc Volley |
| | | Thunderhead | A Charged Arrow patch. When the arrow hits a Shocked target, a bolt goes to every other Shocked enemy within 6 tiles for 60% Storm damage. | Thunderhead |
| | | Piercing Arrow | Does not chain. Hits every enemy in a line for 150 + 8r% damage. | Piercing Arrow |

- All 15 of today's nodes are used: 4 spells, Static and 10 upgrades. Two upgrades are new.
- **Needs:** flyers, for the flyer clauses of Pin Down and Eagle Eye. Rooting and reach work now. Everything else is in the game today.

Two Rangers at the end of a run:

- **Sniper:** Aimed Shot with Killshot, Charged Arrow with Piercing Arrow, Snare with Rearguard, Lightning Rod with Overcharge. Shards in Aimed Shot.
- **Stormcaller:** Charged Arrow with Thunderhead, Lightning Rod with Storm Cell, Aimed Shot with Pin Down, Snare with Spike Field. Shards in Charged Arrow and Lightning Rod.

The first picks one target at a time and guards the bearer's back with traps. The second shocks whole groups and does not care which one it aims at.

### Cleric

Support. Radiant. It keeps the party and the bearer alive and fights the dead.

The 4 spells alone: Ward before the blow, Heal after it, Sacred Ground for a long fight, Smite when nobody needs help.

**Cast order:** Ward, Heal, Sacred Ground, Smite. Today's rule stays: a healer keeps 25 mana back for Heal and Sacred Ground.

**Innate: Aegis.** 3 s out of a fight, the bearer's Ward fills to 80 + 4 per Cleric level. It costs no cast.

**Mana and cooldown** (first guesses):

| Spell | Mana | Cooldown | Note |
|---|---|---|---|
| Ward | 10 | 4 s | Today 10 and 4. |
| Heal | 10 | 2.5 s | Today 10 and 2.5. |
| Sacred Ground | 18 | 14 s | Today 18 and 14. Veil changes it to 18 mana and 15 s. |
| Smite | 8 | 3 s | Today 8 and 3. The filler. |

| Spell | At rank r | Upgrade | What it changes | From doc 09 |
|---|---|---|---|---|
| Ward | A Ward of 30 + 8r, plus magic attack, on whoever an enemy is after. It absorbs magic damage. | Cleanse | Also removes harmful statuses and clears their buildup from the target. | Cleanse |
| | | Wall of Faith | Also puts a barrier on the target's tile that stops the next 2 + 0.5r melee blows on anyone in it. | Wall of Faith |
| | | Twin Ward | Casts on the two allies in most danger. Each gets 60% of the pool. | New |
| Heal | 40 + 20r health, plus magic attack, on one ally or the bearer | Renew | Becomes a heal over time: 8 + 3r health a second for 6 s. 12 mana, 5 s cooldown. | Renew |
| | | Chain Mend | Each Heal also mends the 2 hurt allies nearest the target, within 4 tiles of it, for 50% of the healed amount each. The extra mends do not trigger Wrath. | New |
| | | Triage | A Heal grows by 1% for each 1% of health the target is missing. A Heal on an ally below 30% health starts no cooldown, once per ally every 6 s. | New |
| Sacred Ground | 2.2 tiles for 8 s, healing 6 + 2.5r a second, plus a quarter of magic attack | Veil | Becomes a 2.5-tile veil around the bearer for 4 + 0.5r s. It stops ranged physical hits inside. It does not heal. 18 mana, 15 s cooldown. | Veil |
| | | Consecrate | The ground also burns enemies inside for 40 + 5r% Radiant magic damage a second. | Consecrate |
| | | Pilgrim's Rest | Allies inside also regain 2 mana a second and 0.5 morale a second. | New |
| Smite | 110 + 10r% magic damage, half again on the Undead and Occult | Turn Undead | Also a 15 + 2r% chance, plus up to 30% as the target is hurt, to destroy a non-boss Undead. | Turn Undead |
| | | Purge | Marks an Occult target for 8 s. The party deals 25% more damage to it. | Purge |
| | | Holy Light | Doubles the Sear buildup, and half of it spreads to enemies within 2 tiles of the target. | Holy Light |

- All 15 of today's nodes are used: 4 spells, Aegis and 10 upgrades. Two upgrades are new.
- **Needs:** Consecrate's "corpses inside cannot be raised" waits for corpse raising. Purge's phase-start corruption removal is dropped here and returns with the corruption system (story-bearer). Veil has nothing to stop until archers exist.

Two Clerics at the end of a run:

- **Medic:** Heal with Resurrection, Ward with Cleanse, Sacred Ground with Pilgrim's Rest, Smite with Holy Light. Shards in Heal and Sacred Ground.
- **Inquisitor:** Smite with Turn Undead, Sacred Ground with Consecrate, Ward with Wall of Faith, Heal with Renew. Shards in Smite and Sacred Ground.

The first can raise a merc that fell. The second fights the dead and the Occult from inside its own fire.

### Sellsword

Striker. Neutral. A cheap generalist that wins by wearing enemies down and by not dying.

The 4 spells alone: Rush answers a threat to the bearer, Pocket Sand and Hamstring soften the rest, Cleave kills whoever stays close.

**Cast order:** Rush, Pocket Sand, Hamstring, Cleave. Cleave is the filler. With one enemy near, it is a plain attack.

**Innate: Second Wind.** Once per stage, at 30% health, it heals 20% of max health.

**Mana and cooldown** (first guesses):

| Spell | Mana | Cooldown | Note |
|---|---|---|---|
| Rush | 8 | 8 s | New. Same scale as Intercept. |
| Pocket Sand | 8 | 10 s | New. |
| Hamstring | 8 | 6 s | New. Same scale as Crush before the change. |
| Cleave | 6 | 2 s | New. The filler. |

| Spell | At rank r | Upgrade | What it changes | From doc 09 |
|---|---|---|---|---|
| Rush | Charges an enemy that is attacking the bearer, with 40 + 4r stun buildup | Shield Rush | After it arrives, the Sellsword taunts that enemy for 3 s. | New |
| | | Chain Rush | If the target dies within 2 s, it rushes the next enemy attacking the bearer, free. | New |
| | | Knock Aside | The target is pushed 2 tiles away from the bearer. | New |
| Pocket Sand | A cone that adds 40 + 5r blind buildup | Bribe | Becomes a bribe. It costs gold and 12 mana, and a non-elite Human enemy leaves the fight. | Bribe |
| | | Play Dead | The first time the Sellsword would die in a stage, it throws sand, lies still for 3 s and gets up with 20% health. Monsters ignore it while it lies still. | Play Dead |
| | | Salt the Wound | Blinded enemies take 15% more damage from every merc. | New |
| Hamstring | 110 + 8r% damage, slows the target by 30 + 2r% for 3 s | Low Blow | +25% crit rate against blinded or slowed targets. | Low Blow |
| | | Cutpurse | Each hit has a 15% chance to steal one buff from the target and keep it. | Cutpurse |
| | | Cripple | Hamstring on an already slowed target roots it for 1.5 s. | New |
| Cleave | 100 + 8r% damage to up to 3 enemies in the front arc | Weapon Habit | +20% attack speed with the weapon type the Sellsword has used longest this run. | Weapon Habit |
| | | Veteran of Many Wars | Cleave counts as 1 rank higher for each phase the Sellsword survives, up to +3. Shards still add to it. | Veteran of Many Wars |
| | | Pocket Change | Enemies killed by Cleave drop 50% more gold. | Pocket Change |

- 12 of today's 15 nodes are used: 4 spells, Second Wind and 7 upgrades. Five upgrades are new, because three nodes are dropped.
- **Dropped:** Hazard Pay and Paid in Full need wages, which were removed (2026-12-10). Haggler is a town discount, which is not a way a spell works. If the user wants overpay, it is a new system and these return as upgrades.
- **Needs:** Knock Aside needs knockback. Cutpurse needs taking enemy buffs (doc 12, Sage). Bribe needs the sim to spend gold. Weapon Habit needs a count of use per weapon type. Pocket Change needs a gold multiplier on a kill.

Two Sellswords at the end of a run:

- **Veteran:** Cleave with Veteran of Many Wars, Rush with Chain Rush, Hamstring with Low Blow, Pocket Sand with Play Dead. Shards in Cleave.
- **Dirty Fighter:** Cleave with Pocket Change, Rush with Shield Rush, Hamstring with Cutpurse, Pocket Sand with Bribe. Shards in Pocket Sand and Hamstring.

The first is a bruiser that grows with each phase. The second trades blows for gold and steals from what it fights.

### Warden

Guard. Neutral. The bodyguard: it stands by the bearer and punishes anyone who touches them.

The 4 spells alone: Cover shields the bearer, Tripwire marks what comes near, Execute and Pursue finish the marked. None of them hits a pack. Interpose, the innate, does the guarding.

**Cast order:** Cover, Execute, Tripwire, Pursue. Execute comes before Pursue so that a marked enemy at low health dies where it stands. Tripwire is set only when no enemy is close, so it never blocks Pursue in a fight. Pursue is the filler.

**Innate: Interpose.** Within 3 tiles of the bearer, the Warden takes hits aimed at the bearer at 80% of their damage, and chases nothing farther than 4 tiles from the bearer. The constants are `INTERPOSE_REACH`, `INTERPOSE_SHARE` and `INTERPOSE_CHASE` in `src/content/jobs/warden/spells.ts`. Doc 16 first had 2 tiles and 70%. With those, a party with no Cleric lost every boss fight. An enemy that damages the bearer is marked for 6 s. This is the mark doc 09 gives Marked for Death. Its damage bonus is an upgrade.

**Mana and cooldown** (first guesses):

| Spell | Mana | Cooldown | Note |
|---|---|---|---|
| Cover | 12 | 12 s | New. Same scale as Shield Wall. |
| Execute | 12 | 8 s | New. |
| Tripwire | 10 | 12 s | New. Set between fights. |
| Pursue | 6 | 4 s | New. The filler. It needs a mark, which Interpose and Tripwire give. |

| Spell | At rank r | Upgrade | What it changes | From doc 09 |
|---|---|---|---|---|
| Cover | Pulls the bearer behind the Warden. For 3 + 0.25r s, projectiles from the front cannot reach the bearer. | Living Shield | During Cover, the Warden takes 40% of a shared hit instead of 80%. The bearer's share does not change. What the Warden takes becomes a Ward on it, capped at 50% of its max health. | Living Shield |
| | | Tether | The Warden dashes to the bearer's side on cast. For the rest of Cover it follows the bearer at +30% speed, never more than 3 tiles away. | Tether |
| | | Retaliate | During Cover, anyone who damages the bearer takes a free attack from the Warden, if the foe is within the Warden's reach + 0.5 (melee). | Retaliate |
| Execute | 120 + 12r% damage. It kills a marked non-boss enemy below 20% health. | Blood Debt | A kill heals the bearer for 10% of the enemy's max health. | Blood Debt |
| | | Hangman's Reach | The Warden first leaps up to 3 tiles to the target. | New |
| | | Last Rites | A kill resets Pursue and marks the nearest enemy. | New |
| Tripwire | An alarm trap. The enemy that triggers it is marked and slowed by 30 + 2r% for 4 s. | Sentry | While the trap stands, it reveals hidden and invisible enemies within 6 tiles of it. | Sentry |
| | | Trap Field | The trap is a 2.5-tile field. Every enemy that enters it is marked and slowed. A pack that walks in is marked whole. | New |
| | | Never Surprised | In an ambush, a Tripwire is already set at the entrance, and ambushers start stunned for 1 s. Ambush nodes also show on the map. | Never Surprised |
| Pursue | Leaps to a marked enemy, 100 + 8r% damage and 20 + 2r stun buildup | Marked for Death | Every merc deals 10% more damage to marked enemies. | Marked for Death |
| | | Debt Collector | +25% crit rate against marked enemies. | Debt Collector |
| | | Read the Room | Can leap to a hidden or disguised enemy and reveals it. It also reveals disguised enemies at the start of a stage. | Read the Room |

- 14 of today's 15 nodes are used: 4 spells, Interpose (with the mark of Marked for Death) and 9 upgrades. Three upgrades are new. **Dropped: Night Eyes**. It replaced nothing in a fight (it only removes a night penalty and widens light), so it is the weakest of Tripwire's three. Trap Field takes its place as the Warden's pack upgrade. Night Eyes can return with the Lamplighter or Scout, which are built around light (doc 12).
- **Needs:** hidden units (planned in this milestone) for Sentry and Read the Room. Never Surprised needs an ambush marker on the map. If it is missing when the Warden is built, that upgrade waits. Retaliate and Last Rites need a free attack outside the normal attack timer.
- Pursue and Execute do nothing without a mark. Interpose and Tripwire give marks, so the Warden has a target in any fight that reaches the bearer.

Two Wardens at the end of a run:

- **Shadow:** Cover with Living Shield, Pursue with Marked for Death, Execute with Blood Debt, Tripwire with Sentry. Shards in Cover.
- **Hunter:** Cover with Retaliate, Pursue with Debt Collector, Execute with Last Rites, Tripwire with Never Surprised. Shards in Pursue and Execute.

The first soaks blows and keeps the bearer alive. The second picks the weakest enemy that came near the bearer and removes it.

### Duelist

Striker. Neutral. Daggers and swords: fast hits on one target, and a duel with the elite.

The 4 spells alone: Duel takes an elite out of the fight, Shadowstep removes a caster, Lunge closes the gap, Flurry kills the one in front. Riposte, the innate, covers defense.

**Cast order:** Duel, Shadowstep, Lunge, Flurry. Flurry is the filler.

**Innate: Riposte.** A 15% chance to parry a melee hit. A parry triggers a free counter.

**Mana and cooldown** (first guesses):

| Spell | Mana | Cooldown | Note |
|---|---|---|---|
| Duel | 14 | 16 s | New. At the top of today's range, as it removes an elite. |
| Shadowstep | 10 | 10 s | New. |
| Lunge | 8 | 6 s | New. |
| Flurry | 8 | 3 s | New. The filler. |

| Spell | At rank r | Upgrade | What it changes | From doc 09 |
|---|---|---|---|---|
| Duel | Binds the Duelist and one elite for 4 + 0.5r s. Neither can target or be targeted by anyone else. | Grand Duel | Lasts until one of them dies. The Duelist gets +50% crit rate during it. | Grand Duel |
| | | Crowd Pleaser | During the Duel, the party's morale rises by 1 a second. | Crowd Pleaser |
| | | Taunt the Proud | Can be cast on an elite up to 6 tiles away. It walks to the Duelist and the Duel begins. | Taunt the Proud |
| Shadowstep | Teleports behind a caster or healer, then hits it for 130 + 10r% damage with the back bonus | Flourish | A kill with it restores 15 mana and 1 morale, and resets its cooldown. | Flourish |
| | | Smoke Step | Leaves a cloud on the start tile. Enemies lose track of the Duelist for 3 s. | New |
| | | Assassin's Mark | The target takes 20% more damage from the Duelist's next 3 hits. | New |
| Lunge | A thrust that closes the gap, 120 + 10r% damage | Feint | The thrust cannot be blocked. | Feint |
| | | Sidestep | Ends with a sidestep: +30% evasion for 3 s. | Sidestep |
| | | Untouchable | Fires by itself right after an evade, as a critical. It needs Lunge off cooldown and starts it. | Untouchable |
| Flurry | Four quick hits, 40 + 4r% damage each, each through the full damage pipeline | Bleed Out | Crits add bleed, which deals True damage over time. | Bleed Out |
| | | Thousand Cuts | Each hit in a row on the same target adds 3% damage, up to 20 blows (+60%). Switching targets resets it. | Thousand Cuts |
| | | Whirlwind | The four hits strike every enemy within 2 tiles of the Duelist, one hit each in turn, instead of one target. | New |

- 14 of today's 15 nodes are used: 4 spells, Riposte and 9 upgrades. Three upgrades are new. **Dropped: Backstab**. Shadowstep already hits from behind with the back bonus, so the upgrade was a copy of a spell's base. Whirlwind takes its place on Flurry as the Duelist's pack upgrade. Thousand Cuts stays: it is the single-target choice, opposite to Whirlwind.
- **Needs:** Duel needs a bind between two units that blocks other targeting. Facing exists (`src/sim/unit.ts`), so Shadowstep needs no new system.

Two Duelists at the end of a run:

- **Bleeder:** Flurry with Bleed Out, Lunge with Feint, Duel with Grand Duel, Shadowstep with Flourish. Shards in Flurry and Duel.
- **Dancer:** Lunge with Untouchable, Flurry with Whirlwind, Duel with Crowd Pleaser, Shadowstep with Smoke Step. Shards in Lunge and Shadowstep.

The first picks one elite and does not leave it. The second never stands where it is hit, strikes from behind and cuts through a pack.

### Arcanist

Striker. Fire and Frost. Area magic: the highest damage of the seven, with its strongest spell able to hurt allies.

The 4 spells alone: Frost Nova answers anything that reaches the Arcanist, Fireball clears a crowd, Frost Shard and Firebolt are the two single-target bolts.

**Cast order:** Frost Nova, Fireball, Frost Shard, Firebolt. The two bolts swap by target (see the innate).

**Innate: Elemental Sense.** For each target, the Arcanist casts the bolt of the element the target is weaker to. If neither is better, Firebolt. This works with the "weak to my element" toggle.

**Mana and cooldown** (first guesses):

| Spell | Mana | Cooldown | Note |
|---|---|---|---|
| Frost Nova | 14 | 7 s | New. Area, so a longer cooldown. |
| Fireball | 16 | 6 s | New. Area, at the scale of Arc Volley. |
| Frost Shard | 7 | 2.5 s | New. A filler. |
| Firebolt | 7 | 2.5 s | New. A filler. |

| Spell | At rank r | Upgrade | What it changes | From doc 09 |
|---|---|---|---|---|
| Frost Nova | A ring of Frost around the Arcanist, 2.5 tiles, 90 + 8r% damage, 30 + 3r Freeze buildup | Glacial Wall | Becomes a wall of ice between the bearer and the enemies for 4 + 0.5r s. It blocks the path. | Glacial Wall |
| | | Rimefield | The ring leaves a frost field for 5 s. Enemies in it are slowed by 40%. | New |
| | | Cold Snap | Also fires by itself when an enemy first touches the Arcanist, once every 12 s, free. | New |
| Fireball | A Fire area, 2 tiles, 130 + 12r% damage. No friendly fire. | Volcano | Leaves a Fire field for 4 s. Allies inside deal 20% more Fire damage. | Volcano |
| | | Inferno | A 4-tile area, 200 + 15r% damage. It costs 32 mana and has a 12 s cooldown. It has friendly fire, unless the Arcanist's effective Discipline is 60 or more. | Inferno, Controlled Burn |
| | | Echo | A 25% chance to cast it again for free. | Echo |
| Frost Shard | A Frost bolt, 100 + 8r% damage | Chill | Also slows the target by 30% for 3 s and adds chill buildup. | Chill |
| | | Shatterpoint | An enemy killed while Frozen shatters for Frost damage to enemies within 2 tiles. It leaves no corpse. | Shatterpoint |
| | | Overchannel | When mana is below the spell's cost, it costs 5% of max health instead. | Overchannel |
| Firebolt | A Fire bolt, 100 + 8r% damage, 20 + 2r Burn buildup | Ignite | Burn buildup is doubled. A burning enemy that dies spreads Burn to enemies within 2 tiles. | Ignite |
| | | Mana Flow | Each hit returns 3 mana. | Mana Flow |
| | | Piercing Bolt | Passes through up to 3 enemies in a line. | New |

- All 15 of today's nodes are used: 4 spells, Elemental Sense and 9 upgrades. Controlled Burn merges into Inferno, so the friendly fire rule lives with the spell that causes it. Three upgrades are new.
- **Needs:** a spell cost paid in health, for Overchannel. Echo needs the last spell kept on the unit. Glacial Wall can reuse the wall of Rampart. Shatterpoint needs a flag that leaves no corpse.

Two Arcanists at the end of a run:

- **Pyre:** Fireball with Inferno, Firebolt with Ignite, Frost Nova with Cold Snap, Frost Shard with Overchannel. Shards in Fireball and Firebolt.
- **Winter:** Frost Shard with Shatterpoint, Frost Nova with Glacial Wall, Fireball with Echo, Firebolt with Mana Flow. Shards in Frost Shard and Frost Nova.

The first burns a wide area and risks its allies. The second freezes, shatters and walls off the bearer.

### How the seven fit together

- The four strikers differ in shape: Ranger by reach and chains, Sellsword by wearing down, Duelist by one target, Arcanist by area.
- The two guards differ: the Vanguard holds a crowd and breaks it, the Warden protects the bearer and kills the marked.
- The Duelist and the Warden have no group damage in their base spells. Each gets one pack upgrade, so a build must choose it.
- The Cleric is the only support among the seven. A recruit slot for a support draws from the Cleric alone until more-jobs adds more.
- Clearing a pack, per job:
  - Vanguard: Crush with Fault Line or Earthshaker, and Intercept with Charge. Challenge pulls a pack but does not damage it.
  - Ranger: Lightning Rod and Charged Arrow with Arc Volley, Thunderhead or Piercing Arrow.
  - Cleric: Sacred Ground with Consecrate, and Smite with Holy Light.
  - Sellsword: Cleave hits 3 enemies and Pocket Sand blinds a cone in the base kit.
  - Arcanist: Fireball and Frost Nova in the base kit, plus Volcano, Inferno and Piercing Bolt.
  - Duelist: only Flurry with Whirlwind. No base spell hits a pack.
  - Warden: only Tripwire with Trap Field. No base spell hits a pack.
- Every job has at least one upgrade or innate that cares about the bearer, as the design notes of doc 09 require.
- The seven jobs hold 84 elite upgrades, 12 each. 20 are new and 64 come from doc 09. Doc 09's 105 starting nodes become 28 spells, 7 innates, 64 upgrades, 5 dropped (Hazard Pay, Paid in Full, Haggler, Backstab, Night Eyes) and 1 merged (Controlled Burn, into Inferno).

## Choosing for four mercs

The player builds 4 mercs at once. Each rule below keeps that from becoming a chore. Most apply to both options.

- **No Auto spend** (decided). The player spends shards by hand. Shards still show on the party card.
- **One offer, one pick.** An offer shows 3 cards for one merc. The player picks 1 card, and the next living merc's offer follows.
- **Offers at a clear.** The offers come while the game is paused, right after an area is cleared and before its chest drops.
- **Fewer rows.** 4 spells give 4 per-skill orders instead of up to 8.
- Stat points (3 per level) are not part of this decision. They add 240 choices per party per run.

## Recommendation

Option B, with an innate passive per job and doc 09's nodes as the upgrade pool.

- It answers the complaint directly. Two mercs of one job differ because their offers differ, and an upgrade changes how a merc plays, not only its numbers.
- It fits a roguelite with no unlocks between runs. Variety comes from the run, not from the player's plan.
- It makes the AI easier to read and test: 4 actives in a fixed order.
- It costs more than option A: two engine nodes, a design pass for the 4 new jobs, and a rewrite of the job briefs. Job-registry waits for all of that.
- It loses breadth. A merc never has 8 actives, and a passive that is not innate exists only as an upgrade.

If the cost is too high now, option A with the numbers above fixes the "every merc gets everything" math for one small node. It does not add variety between runs.

### Numbers to start from (option B)

| Item | Value |
|---|---|
| Spells per job | 4, known from level 1 at rank 1 |
| Innate passives per job | 1, no rank |
| Shards | 1 per level past the first. A merc starts at level 1 with 0 and has 28 at level 29, the tomb. A party of 4 has 112. |
| Spell ranks | 1 to 10 |
| Rank cap | 1 + floor(level / 2): 3 at level 5, 6 at level 10, 10 at level 18 |
| Shards to max all 4 spells | 36 (9 a spell, rank 1 to 10). A merc has 28, so it maxes 3 spells (27 shards) with 1 left over, or spreads. |
| Gain per rank | Half of today's per-rank gain, so rank 10 is about today's rank 5 |
| Upgrades per spell | 3 |
| Upgrades a spell holds | 1, for the rest of the run |
| Offer | 3 cards, pick 1 |
| Clear offer | On a cleared area, the boss of phases 1 and 2 and the run's start: each living merc picks 1 of 3 from its own spells (common, elite or Covenant by source). |
| Mastery reward | Dropped. An Elite area does not double its chest (GOAL.md, second draft answers). |
| Full slots | A merc with 4 upgrades gets a card for +2 shards instead. |
| Trainer | Resets shards for gold. Upgrades are not reset. The price is to tune, since wages are gone (2026-12-10). |
| Recruits | Shards = level − 1, unspent. Mid-run hiring and endless mode are gone: the party picked at the Guild House is the run's party. |

Every cleared area gives every living merc a pick, so builds grow with the run and not with the choice of road.

## What it replaces in doc 09

Under option B:

- The Rules section: points, ranks, tiers, `TIER_LEVEL`, prerequisites, synergies and the trainer. This doc's numbers replace them.
- The "In the game so far" table stays as the record of what each skill does. Its per-rank column is halved.
- The starting job trees become source lists. Each job is redrawn as 4 spells, 1 innate passive and 12 upgrades, as the Vanguard is above.
- "Other jobs" outlines stay outlines. They are written as spells and upgrades when refined.

Under option A:

- The Rules section changes: prerequisites need 3 ranks, the rank cap, cross-branch prerequisites and the synergy list are added.
- Each tree gains a "Needs" and a "Synergy" note per node, as the Vanguard table above.

## Questions and their answers

- A, B or C? B (see Decisions).
- Can a spell hold 2 upgrades? No, 1.
- Shards per merc level, or a party pool? Per merc level. Revisit if levels move to stage clears (GOAL.md, open questions).
- One innate passive per job? Yes.
- Upgrade sources? Cleared areas, the bosses of phases 1 and 2 and the run's start (upgrade tiers).
- Auto spend? None.
