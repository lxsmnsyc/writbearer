# Mercenaries

## Party size

- Up to 4 mercs. There is no bench (maintainer, 2026-12-02).
- Four keeps the AI readable and the screen clear. It still leaves room for a tank, a damage dealer, a support and one flexible slot.
- The run starts at the mercenary pick screen with 6 recruits rolled from the seed, drawn by slot. The player picks 4 of them as the party and confirms, and the run begins at the Guild House.

### Recruiting

Mercs are recruited once, on the mercenary pick screen, before the run begins. The player picks the party from the 6 recruits.

### The pick screen

Settled by the maintainer on 2026-12-11, after DotA 2's hero pick.

- It is a screen of its own, not a field. It shows the 6 recruits with their jobs, traits and portraits.
- The player picks 4 and confirms. The run then begins at the Guild House, where the party sets up (stall, merchant, vault) and takes phase 1's road.
- The rule that the party needs a fighter, any job but the Cleric, is checked on confirm.
- No recruit stands in the Guild House.

- No tavern, wandering merc, Camp, Town or Event offers a recruit in any phase.
- A merc never leaves for good by falling, so nothing needs replacing. See [lives and falling](#lives-and-falling).
- The lore gives the reason: below the rim, no one is left to hire.
- The run has no endless mode, so no mode offers recruits in every phase.
- The 2 recruits not picked are gone once the pick is confirmed.

### In the game so far

- Replaced by [the pick screen](#the-pick-screen) (2026-12-11); the field below is how the game does it today. A run begins at the Guild House at the rim, before the first phase: a small, lit, safe field where six recruits wait, rolled from the `recruits` stream. The same seed gives the same recruits. They are drawn by slot: a guard, a striker, a support and three more of any job, six different jobs, each under a different name (see [starting offers](12-new-jobs.md#starting-offers)). Clicking one walks the bearer over to talk to it. The player hires up to four; the other two stay at the Guild House and are gone once the party leaves it. Hiring is free. A quartermaster's stall sells potions. The road east into the first phase opens once a fighter has joined, any job but the Cleric: a Cleric alone cannot kill what attacks the bearer. Mercs start at level 1.
- All seven starting jobs are offered: Vanguard and Warden (guards), Ranger, Sellsword, Duelist and Arcanist (strikers), and Cleric (support). Each offer has a name and 1 or 2 traits.
- In the story, no one is hired after the Guild House: no wandering mercs by fires, and none at Camps, Towns or Events. There is no tavern, and no Temple to make good a loss. No merc is lost for good, so none needs replacing. The party holds 4 mercs at most.
- Traits in the game: Brave (dread never takes hold), Cowardly (runs from the nearest enemy below 25% health), Greedy (less disciplined), Loyal (stays closer, chases 2 tiles less), Glory-seeker (goes for elites first), Veteran (one more target priority), Bloodthirsty (chases 3 tiles further) and Devout (dread builds up at half the rate). Drunkard and Hates a job wait for morale.
- The Cleric's Mercy branch is in the game, and Smite opens Inquisition. The Cleric has no resurrection. Sanctuary waits for Ward to have magical damage to absorb.
- For tests, `?party=vanguard,ranger` skips the pick, `?seed=` fixes the run and `?area=8` starts in that area, and `?station` starts at the Waystation before it. The Waystation is removed (2026-12-11): `?station` will start at the Guild House before that phase.

## No wages

The maintainer removed wages and the paymaster on 2026-12-10. They added nothing to the game.

- Hiring on the pick screen is free. The party size cap of 4 is the only limit.
- No merc asks for pay at the Guild House. On each return it keeps the vault, the consumables stall and the item merchant, and rests the party. It hires no one after phase 1 begins.
- Traits no longer change a price. Greedy, Loyal and Veteran keep their Discipline and morale effects.
- Gold buys potions, consumables and the Guild House merchant's items.
- Nothing replaces wages as a morale source. Morale moves with fights, Camps, traits and Events.

## Morale

Removed (maintainer, 2026-12-18), with Discipline: see [party orders](22-party-orders.md#what-is-removed). The text below is how it worked.

Morale is how a merc feels about the job, from 0 to 100. Every merc starts at 60; a Loyal one at 75.

| Morale | From | Discipline kept in a fight |
|---|---|---|
| High | 75 | 100% |
| Normal | 40 | 90% |
| Low | 15 | 70% |
| Broken | 0 | 50% |

| Event | Morale |
|---|---|
| Rest at a Camp | +10 |
| An elite slain | +4 |
| A boss slain | +15 |
| A fellow merc falls | -10 |
| Dread takes hold | -8 |

- A Loyal merc loses half as much.
- A merc whose morale is Broken stays in the party. It keeps half of its Discipline in a fight, so it follows fewer of the player's target priorities.
- The party bar shows Low and Broken morale under a merc's name. The merc sheet shows its morale and Discipline.

## Stats

The player raises stats with points on level up.

| Stat | Effect |
|---|---|
| STR | Melee attack. Carry limit for equipment. |
| AGI | Attack speed. Evasion. A little move speed. |
| VIT | Max health. Physical soft defense. Resists stun and bleed. |
| INT | Magic attack. Max mana. Element buildup. |
| DEX | Accuracy. Ranged attack. Crit rate. Shorter cast time. |
| WIL | Mana regeneration. Magical soft defense. Resists fear, silence and curse. Morale. |

The first five follow rAthena. WIL replaces LUK, since mercs do not loot and luck-based drops belong to the citizen.

### Discipline

Removed (maintainer, 2026-12-18), with Discipline: see [party orders](22-party-orders.md#what-is-removed). The text below is how it worked.

Discipline is how well a merc follows the player's toggles. It turns control into a resource. A strong but undisciplined merc hits hard and ignores orders. A disciplined merc does what it is told.

#### Value

- Discipline goes from 0 to 100.
- A new recruit starts between 10 and 40, set by its job and traits.
- It is not raised with stat points.

It goes up through:

- Levels: +1 per level.
- Drill at a Camp: +5. This uses the Camp action, so the merc does not rest.
- Bard skills.
- Items and cards.
- The Veteran trait: +10.

It goes down through:

- Some events, such as a failed bribe or a betrayal in the party.

#### Effective Discipline

Morale scales Discipline in combat.

```
effective = discipline * moraleFactor
```

| Morale | Factor |
|---|---|
| High | 100% |
| Normal | 90% |
| Low | 70% |
| Broken | 50% |

Occult Dread lowers morale, so it also lowers effective Discipline for a while.

#### Effect 1: how many toggles the merc follows

| Effective Discipline | Target priorities | Behavior flags | "Save for elites" on skills |
|---|---|---|---|
| 0 to 19 | 1 | 1 | No |
| 20 to 39 | 2 | 2 | Yes |
| 40 to 59 | 2 | 3 | Yes |
| 60 to 79 | 3 | 4 | Yes |
| 80 to 100 | 3 | All | Yes |

- Toggles beyond the limit show as greyed out in the UI. The player picks which ones stay active.
- **In the game so far:** target priorities and "Save for elites" follow this table: 1 priority below 20 effective Discipline, 2 below 60 and 3 from 60, one more for a Veteran. Behavior flags wait for the toggles that use them. Priorities past the limit show greyed out as "ignored". A merc starts with its job's Discipline (Vanguard 40, Ranger 35, Cleric 45), plus its level, plus its traits: Veteran +10, Loyal and Devout +5, Greedy -5, Cowardly and Bloodthirsty -10. It gains 1 per level. Effect 3, the shout response delay, is in the game. Effect 2 waits for more trait conflicts.

#### Effect 2: traits against toggles

- A trait sometimes wants an action that a toggle forbids. Example: a Cowardly merc at 25% health, with "Retreat when health is low" turned off.
- Each time this happens, the trait wins with a chance of `(100 - effective) / 2` percent.
- At 0 Discipline the chance is 50%. At 60 it is 20%. At 100 the trait never wins.
- The roll uses the pseudo-random distribution from `prd.ts`, so long streaks are rare.
- The UI shows this chance on the merc sheet.

#### Effect 3: shout response

- Mercs react to the citizen's shouts after a delay of `0.2 + (100 - effective) * 0.01` seconds.
- At 0 Discipline the delay is 1.2 seconds. At 100 it is 0.2 seconds.

#### Why

- Cheap mercs with bad traits are cheap for a reason.
- The Bard has a clear job.
- Some skills check Discipline, such as the Arcanist's Controlled Burn. See [skill trees](09-skill-trees.md).

### Derived values

- Health, mana, accuracy, evasion, crit rate, attack speed, cast speed, armor, resistance, move speed, threat.
- Computed in full from job, level, stats, passives and equipment. See [tech stack](02-tech-stack.md#stats).

### Requirements

- Items have STR and DEX requirements, as in Diablo 2.
- Heavy armor slows a merc whose STR is below its requirement.
- This ties stat allocation to gear choices.

## Skill trees

- In the game, each job has 4 spells, 1 innate passive and 12 elite upgrades, raised with shards ([builds](16-builds.md)). The trees of [skill trees](09-skill-trees.md) are the pool they came from.
- Skills are active or passive. Both use the same `setup` shape. See [combat engine](03-combat-engine.md#skill-definition).

## Autonomy

Each merc's behavior has three layers.

### 1. Stance

The player picks one:

- Guard citizen: stays within a few tiles of the citizen.
- Hold line: holds a position the citizen marks.
- Advance: pushes ahead and clears the path.
- Skirmish: flanks and chases.

### 2. Toggles

Target priority. The player checks up to 3, in order:

- Enemies attacking the citizen.
- Casters and healers. In the game: monsters that have skills.
- Heralds running to an alarm bell. See [stages](11-stages.md#alarms).
- Lowest health.
- Elites.
- Weak to my element.
- Marked by the citizen.
- Nearest.

Per skill:

- Auto.
- Save for elites and bosses.
- Off.

Behavior flags:

- Do not use friendly fire skills near allies or the citizen.
- Do not chase beyond N tiles.
- Retreat when health is low.
- Pick up loot. A Greedy merc may pick up loot even when this is off. See [Discipline](#discipline).

Belt use:

- Drink potions at 50%, at 30%, or only in emergencies.

### 3. Personality traits

Rolled when the merc is recruited. They cannot be changed.

| Trait | Effect |
|---|---|
| Brave | Never retreats. |
| Cowardly | Flees below 25% health. |
| Greedy | Wants to run for loot during combat. |
| Loyal | Morale bonus. Guards the citizen more often. |
| Glory-seeker | Prefers elites. |
| Drunkard | Random buffs and penalties. |
| Bloodthirsty | Chases kills. Ignores retreat. |
| Veteran | One extra toggle slot. |
| Hates a job | Morale penalty when that job is in the party. |
| Devout | Resists Occult. Refuses to work with a Necromancer. |

### Movement

- Toggles choose what to do. A utility score chooses where to stand.
- The score weighs safety, distance to the citizen, distance to the target and flanking angle.

## Lives and falling

Every merc has lives. The rules are in [merc lives](17-phases.md#merc-lives) and [difficulty](18-difficulty.md#lives). This section keeps the merc's side of them.

- At 0 health a merc falls. Its body stays where it fell.
- With a life, the merc spends 1 and stands up after 10 seconds, fully healed.
- With none, the merc stays down until the area is cleared, then stands up fully healed.
- No merc is lost for good, and nothing raises one. There is no resurrection skill, item or Temple service.
- A merc that is down when the party leaves an area stands up at the clear, so every merc comes along.
- Starting lives follow the rating: 4 at rating 0, 3 at 1 and 2, 2 at 3 and 4, 1 at 5 to 7 and 0 at 8. A Lives road reward gives 4 lives, which the player assigns.
- If every merc is down, the citizen goes on alone until the area is cleared or the citizen dies. The area never fails because the mercs fell.
- Every fall feeds the Creditor one soul. See [souls](18-difficulty.md#souls).
- Open question: a torn body (a killing blow of 30% of max health or more, or a critical one) could not be resurrected. No doc says whether a torn merc stands up. `merc-lives` settles it.
- Open question: injuries came from resurrection, and a Temple treated them. The Temple is gone. No doc says whether injuries stay.

## Jobs are permanent

- As in Inotia, a merc keeps its job for life. There are no job changes.
- The party is the one the player picked on the pick screen. Nothing recruits a replacement, so dismissing a merc shrinks the party for good.
- A dismissed merc leaves with what it has equipped. The player can unequip it first at a Camp.
- A dismissed merc does not come back in the same run.

## Jobs

| Job | Role | Element | Hook |
|---|---|---|---|
| Sellsword | Generalist | Neutral | Good first pick. |
| Vanguard | Tank | Earth | Taunts, shield wall, intercepts. |
| Warden | Bodyguard | Neutral | Stays by the citizen. Counters anyone who hits the citizen. |
| Duelist | Melee damage | Neutral | Parries. Single-target executes. Daggers and swords. |
| Ranger | Ranged damage | Storm | Prefers flyers. Sets traps. |
| Arcanist | Area magic | Fire, Frost | High damage. Its strongest spells have friendly fire. |
| Cleric | Healer | Radiant | Heals, cleanses, Ward barriers. |
| Bard | Support | Neutral | Auras. Restores morale. Raises Discipline of others. |
| Alchemist | Utility | Venom, Fire | Uses belt items at double strength. Crafts potions at camp. |
| Sapper | Control | Fire, Earth | Bombs. Breaks walls. |
| Beastmaster | Pet | Earth | The pet takes half a party slot. |
| Scout | Recon | Neutral | Reveals hidden map nodes. Disarms traps. |
| Hexblade | Debuff | Occult | Curses. Lifesteal. |
| Necromancer | Summons | Occult | Raises dead enemies. Morale penalty with Clerics. |

- Every job is available from the first run.
- The 6 recruits at the start of a run come from the simpler jobs: Sellsword, Vanguard, Warden, Duelist, Ranger, Arcanist and Cleric.
- The other jobs have no way into a run now that nothing hires after the Guild House. Open question: where they are offered, or whether they wait for a later milestone.
