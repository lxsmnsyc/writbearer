# Writbearer: design notes

This folder holds the game design while it is still being brainstormed. Nothing here is final. Each file covers one area.

## Pitch

A real-time isometric roguelite where the player is a citizen who cannot fight. Autonomous mercenaries escort the citizen across procedurally generated phases. The player wins through preparation, positioning and party management, not through attacking.

## Files

The work still to build from these notes is planned in [roadmaps](../roadmaps/README.md).

Docs 17 and 18 hold the settled rules of the three phases. Where an older doc disagrees with them, they win.

1. [Overview and run structure](01-overview.md)
2. [Tech stack and architecture](02-tech-stack.md)
3. [Combat engine and damage](03-combat-engine.md)
4. [Elements](04-elements.md)
5. [Mercenaries](05-mercenaries.md)
6. [Items, equipment and inventory](06-items-inventory.md)
7. [Citizen, NPCs and enemies](07-citizen-npcs-enemies.md)
8. [Open questions](08-open-questions.md)
9. [Skill trees](09-skill-trees.md)
10. [Lore](10-lore.md) (draft)
11. [Stages](11-stages.md) (draft)
12. [New jobs](12-new-jobs.md) (draft)
13. [Bestiary: monsters, mini-bosses and bosses](13-bestiary.md) (draft)
14. [Gauntlets](14-gauntlets.md) (draft)
15. [The level director](15-director.md) (draft)
16. [Builds: skill trees or fixed spells with upgrades](16-builds.md) (draft)
17. [Phases: encounters, Labyrinth areas, Events, road rewards and merc lives](17-phases.md)
18. [Difficulty: monster pairs, area effects, the rating, levels and monster strength](18-difficulty.md)
19. [Omens and Events: the Major Arcana and the Event redesign](19-omens-and-events.md) (draft)
20. [Spell archetypes: the axes a spell is built from](20-spell-archetypes.md) (draft)
21. [Spell audit: weak spells and Covenants, and how to change them](21-spell-audit.md) (draft)
22. [Party orders: move, attack, hold and stop for the whole party](22-party-orders.md)
23. [Projectile system: interface, motions, behaviors, and Dota 2 archetypes not yet covered](23-projectile-system.md) (draft)

## Decisions so far

| Topic | Decision |
|---|---|
| Title | Writbearer. |
| Combat timing | Real-time, on a fixed simulation tick. |
| View | Isometric, with an orthographic camera. |
| Platform | Desktop first, running in the browser. |
| Language | TypeScript. |
| Citizen | Never deals damage. |
| Merc control | Orders for the whole party (move, attack, hold, stop), and toggles when idle. See [party orders](22-party-orders.md). |
| Tone | Adult. |
| Skill cost | Mana for every skill. Basic attacks are free. |
| Damage model | Physical and magical split, resolved through an event engine with before, current and after steps. |
| Damage formulas | Based on rAthena's order of steps, without size. |
| Friendly fire | Off. Only skills that declare it hurt their own side. |
| Elements | As in rAthena and Diablo 2. Spectral is included. No custom status reactions. |
| Mana gain | Regeneration, items, cards and potions, as in rAthena and Diablo 2. |
| Death | No merc is lost for good. Mercs have lives. A merc with a life stands up after 10 seconds. A merc with none stands up when the area is cleared. The bearer has none, and its death ends the run. Nothing raises a merc. |
| Jobs | Permanent, as in Inotia. |
| Sockets | Up to 4. Fewer on higher qualities. |
| Refine failure | Breaks the item and its cards. |
| Vault | Storage for the current run. Opens only at the start of each phase. |
| Crafting | Recipes and materials, based on Inotia 3. Unlimited Recipe Book. |
| Card drops | 3% normal, 25% elite, 100% boss. |
| Between runs | Only the compendium and one suspended run are stored. No unlocks. |
| Compendium | Hides monster, boss, card and unique details until discovered once. Only the UI hides them. |
| Squad sets | Added after uniques are tested. |
| Stages | Open fields, as in Diablo 2, joined seamlessly. Paths collapse behind the party. Bosses fight in closed arenas. |
| Recruiting | Only on the mercenary pick screen, before the run begins. No tavern, wandering merc, Camp, Town or Event hires. |
| Starting recruits | Six on the pick screen, drawn by slot: a guard, a striker, a support and three more, six jobs. The player picks four and confirms. Mercs start at level 1. |
| Builds | Model B of doc 16: 4 spells, 1 innate and 12 elite upgrades per job; shards raise spell ranks. |
| Shortcuts | None. They leave the story run. |
| Endless mode | None. Dropped. |
| Camps and Towns | Camps are Events between columns, not map areas. The Town is removed. |
| Guild House | The run's hub. Every phase starts there, and the party returns after the bosses of phases 1 and 2 for the vault, the stall, the merchant and a full rest. |
| Labyrinth | Its own map area, beside a fight. It has traps and no monsters. |
| Road rewards | Gold, Items or Lives. |
| Monster modifiers | Area effects only. Monsters roll no affixes. |
| Difficulty | A rating from 0 to 8, chosen before the run. Ratings 0 and 1 start open. |
| Levels | Mercs start at level 1 and gain 2 levels per fight area and boss: level 9 at the phase 1 boss, 19 at the phase 2 boss, 29 at the tomb. |
| Creditor's souls | Every merc fall feeds one soul, on a curve capped at 60%. |
| Controls | Click-to-move and WASD both work. Every key can be rebound. |
| Pause | Menus pause the game. |
| Story twist | The citizen is the final boss. At the end the player loses control, and the hired mercs must beat the citizen. |
| Run length | 3 phases of 5 areas, 45 to 60 minutes. No stage time limit. |
| Figure design | Cut paper: flat angular shapes, tapered limbs, no face, on a 3D skeleton that faces any angle. Claude builds the art in code. |
| Visual tone | Greyscale and mature, with the Church's blood rites and gore. Color is information: red for blood and danger, gold for light and the bearer, teal for the dead and magic. |
| Pixel art | Drawn at 384×216, snapped to the palette, scaled up 3×. The lantern lights hard rings. |
| Rendering | Canvas 2D. A move to Three.js is to be weighed later. |
| Party sprites | As Ragnarok Online's: one shared body with its actions in 8 facings, and attachments for gear. Each look is baked once into a sheet and copied whole each frame. See `src/render/sprites.ts`. Monsters are still cut from paper each frame. |
| Item stats | Randomized per copy, in the style of Diablo 2. |
| Equipment and inventory | Based on rAthena: slots, refine, sockets for monster cards, weight limits. |

## References

- `../the-fighting-game/src/core/event-engine.ts`: the event engine this game reuses.
- `../rathena/src/map/battle.cpp`: the order of damage steps.
- `../rathena/db/re/attr_fix.yml`, `refine.yml`, `item_randomopt_db.yml`: element, refine and random option data.
- `../wathena/docs/decisions/0009-stats-as-totals-of-modifiers.md`: stats as a pure function of the character.
- `../wathena/docs/decisions/0014-rolled-items.md`: rolled item values and random options.
- `../wathena/docs/decisions/0023-storage-cart-trade.md`: storage, cart and weight rules.
