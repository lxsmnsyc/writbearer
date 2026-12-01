# Open questions

## Still open

- Lore details. The twist is decided. See [lore](10-lore.md#open-choices).
- Stage questions. See [stages](11-stages.md).
- Final numbers for the element table, Discipline thresholds and refine rates.
- Open questions of the three-phase plan: the bench, desertion without hiring, injuries, torn bodies, the Priest NPC, curse removal, how item level is set without monster levels, and where the jobs beyond the first seven are offered. Each sits in the doc that raises it, as an "Open question" line.

## Answered

### Combat

| Question | Answer |
|---|---|
| Reactions between statuses? | No. Elements work as in rAthena and Diablo 2: status changes the defense element, element fields, and Shatter. See [elements](04-elements.md#interactions). |
| Spectral element in the first version? | Yes. |
| Mana on hit for physical jobs? | Only from items and cards, as in rAthena and Diablo 2. See [combat engine](03-combat-engine.md#mana). |
| How long before a downed merc dies? | No merc dies for good. A merc with a life stands up after 10 seconds. A merc with none stands up when the area is cleared. See [mercenaries](05-mercenaries.md#lives-and-falling). |
| Friendly fire? | Off, except for skills that declare it. |
| Do mercs shatter when killed while Frozen? | No. Too punishing, since the player cannot steer mercs away from Frost. Only monsters shatter. |
| Size in damage? | Removed. |

### Items

| Question | Answer |
|---|---|
| Sockets per item? | 4 at most. Fewer for higher qualities: Normal 4, Rare 1. See [quality](06-items-inventory.md#quality). |
| Card design depth? | Full rAthena card families, including autocast. See [cards](06-items-inventory.md#cards). |
| Refine failures? | The item breaks with its cards. A rare material turns one failure into a loss of one level. |
| Vault? | Yes, as storage for the current run. It opens only at the Waystation at the start of each phase. |
| Crafting? | Yes, based on Inotia 3's synthesis. See [crafting](06-items-inventory.md#crafting). |
| Recipe Book size? | Unlimited. |
| Card drop rate? | 5% for normal monsters. Elites 25%. Bosses always. |
| Anything kept between runs? | Only the compendium of mercs met, monsters beaten and items acquired. It unlocks nothing. |
| Unlocks? | None. Every job and background is available from the first run. |
| Squad sets? | Yes, after uniques are tested. |
| Compendium hides unknown details? | Yes. Monsters, bosses, cards and uniques show "?" until discovered once. Only the UI hides them. |
| Suspend and resume? | Yes. One slot, written on entering a node, deleted when the run ends. |

### Mercenaries

| Question | Answer |
|---|---|
| Discipline? | Explained in [mercenaries](05-mercenaries.md#discipline). Not raised with stat points. |
| Job changes? | No. As in Inotia, a merc keeps its job. Dismissal only shrinks the party, since nothing hires after the Guild House. |
| Hiring after the Guild House? | No. The Guild House offers 6 recruits and the player picks the party. No tavern, wandering merc or Event hires. |
| Raising a fallen merc? | Nothing raises one. Mercs have lives, and none is lost for good. See [merc lives](17-phases.md#merc-lives). |
| Monster modifiers? | Area effects only. Monsters roll no affixes. See [difficulty](18-difficulty.md#area-effects). |
| Difficulty? | A rating from 0 to 8. See [difficulty](18-difficulty.md#the-rating). |
| Skill trees? | 3 branches of 5 skills per job. See [skill trees](09-skill-trees.md). |

### Structure

| Question | Answer |
|---|---|
| Phases per run? | 3 phases of 5 areas, for a run of 45 to 60 minutes. See [overview](01-overview.md#run-length) and [phases](17-phases.md). |
| Endless mode? | Dropped. The run has no endless mode. |
| Shortcuts and the Ambush objective? | Dropped from the story run. |
| Camps and Towns? | Events between columns, not map areas. See [Events](17-phases.md#events). |
| Time limit per stage? | No. |

### Tech

| Question | Answer |
|---|---|
| Who makes the art? | Claude, in code. Cut-paper figures on a 3D skeleton, drawn with Canvas 2D as pixel art. See [art](02-tech-stack.md#art). |
| Visual tone? | Greyscale, mature, with color used only for information. See [visual tone](02-tech-stack.md#visual-tone). |
