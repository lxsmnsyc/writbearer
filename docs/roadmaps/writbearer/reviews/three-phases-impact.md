# Three phases: impact list

This list was applied to the roadmap on 2026-12-01, with the fourth-round changes: the design is settled (so `three-phases-design` is not a node), the Guild House shows 6 recruits (`six-recruits`), the Town has no tavern (`no-hiring`), wages stay, a merc down in the tomb stays down and never fights for the Creditor (`creditor-retune`), rating 7's boss effect also applies to the Creditor (`creditor-retune`), a locked-rating seed link plays at the highest open rating (`rating-ui`), higher ratings pay no more, every fight column opens at least 3 encounters (`encounter-roll-16` test), and the Cleric's Resurrection and Martyr legendaries get replacements (`no-raises`, `cleric-legendaries`). `fit-three` is the rewritten `fit-story`. `four-phases` stays dropped. Area effects: `area-effects` builds all 20, including Enchanted, Multishot, Bound and Teleport. Boss pools are `boss-pools`, not `phases-core-3`. Seven change requests are in `contracts/`. `builds.md` and `job-hooks.md` need no change.

Third draft, 2026-12-01. This lists what the decisions "Road rewards and merc lives" and "Three phases, act 3 style" (`GOAL.md`, Decisions), with their third round, change outside the design docs. The design is in `docs/design/17-phases.md`, `docs/design/18-difficulty.md` and `docs/design/01-overview.md`. No code, brief or contract is changed by this draft. Every number below is a first guess that the fit nodes tune.

The numbers the code needs:

- 3 phases of 5 areas: 4 fight columns, then a boss (phases 1 and 2) or the tomb (phase 3).
- Encounter pools of 8, 8 and 16, opening in fight columns 1 to 4.
- Labyrinth columns: phase 1 columns 2 to 4, phase 2 columns 1 to 4, phase 3 columns 1 to 3.
- Events between columns 1 to 3 and the next column, at 25%, 30% and 25% an area, and a Camp Event always after phase 3's column 4.
- Rewards: Gold, Items, Lives. An Elite area does not double its chest. Starting lives by rating: 4, 3, 3, 2, 2, 1, 1, 1, 0. A merc that stands up is fully healed.
- Levels: `START_LEVEL` 1, and 2 levels for every fight area and boss. 9 at the phase 1 boss, 11 after it, 19 at the phase 2 boss, 21 after it, 29 at the tomb. 28 levels and 28 shards a run.
- Creditor: health 12300, attack 83 to 98, armor 60, accuracy 41, evasion 33. Souls add `60% × (1 − 0.96^souls)`.
- Boss rows: phase 1 health 2800 to 4700, phase 2 health 5600 to 8400. Doc 18 holds the bands.
- 20 area effects: 14 on every enemy, 6 on large monsters only. They are the only monster modifier.
- No endless, no raises, no mid-run hiring, no shortcuts in the story run.

## Code that assumes 8 areas, 4 phases, Camps, Towns, Ambush, level 5 or endless

The greps were `AREAS_PER_LAYER`, `CAMP_FROM`, `TOWN`, `ambush`, `affix`, `REWARDS`, `respite`, `cards`, `materials`, `dead`, `START_LEVEL`, `endless`, `recruit`, `souls` and `raiseCost` in `src`, `e2e`, `test` and `tools`.

| File | What it assumes | Change |
|---|---|---|
| `src/gen/layers.ts` | `PHASES` has 4 rows with `affixes`. `AREAS_PER_LAYER = 8`. `TOMB_PHASE = 3`. `typicalLevel` counts 6 levels a phase. | 3 rows, no `affixes` field. `AREAS_PER_LAYER = 5`. `TOMB_PHASE = 2`. `typicalLevel` is `9 + 10 × phase`, so 9, 19 and 29 at the phase 1 boss, the phase 2 boss and the tomb. Column helpers (`areaOf`, `columnOf`, `isBossArea`) change with the new column count. |
| `src/gen/layers.ts` `endlessScale`, `repeatOf` | Endless repeat over 4 phases, with multipliers. | Remove. See the endless rows below. |
| `src/gen/graph.ts` | `generateLayerMap(rng, opening, town, depth, tomb)` makes 8 columns, or 6 with `TOMB_SHORT = 2`. `kindFor` rolls Camp (`CAMP_FROM = 3`, `CAMP_CHANCE`), Event (`EVENT_FROM`, `EVENT_CHANCE`), Elite and Ambush (`'ambush'` kind and objective). `TOWN_COLUMNS` places one Town. `REWARDS` draw skips a taken kind. | 5 columns, the boss or tomb last. Remove the `camp`, `event`, `town` and `ambush` area kinds. Add `labyrinth`. Events become links between columns (see `event-nodes`). The Camp before the tomb is fixed. `opening` is 1 for phase 1 and 2 elsewhere. Reward kinds change (below). Shortcuts leave the map. |
| `src/gen/graph.ts` `Reward`, `REWARDS`, `REWARD_NAME` | `gold`, `arms`, `cards`, `materials`, `respite`, and `mastery` kept for old saves. | `gold`, `items`, `lives`. Old saves with `arms`, `cards`, `materials`, `respite` or `mastery` pay as gold. Rename `arms` to `items`, or keep the id and change the label. An Elite area no longer doubles the reward. |
| `src/gen/map-rolls/encounters.ts`, `src/gen/encounters/phase1.ts` to `phase4.ts`, `src/gen/encounters/index.ts`, `src/gen/stage/looks.ts` | 4 pools of 8. Opening columns for 8 columns. `'ambush'` and `'maze'` in objective lists (phase1.ts:15, phase2.ts:35, 84, and others). | 3 pools: 8, 8 and 16. Merge phase3.ts and phase4.ts. Opening columns from the tables in doc 17. Remove `'ambush'` and `'maze'` from every list. |
| `src/gen/stage/maze.ts`, `src/gen/stage/packs.ts`, `src/game/objective.ts` | The maze is the `maze` objective of an area. | The maze serves the Labyrinth area kind. It takes the look of a rolled encounter. No packs. |
| `src/gen/stage/ambush.ts`, `src/game/objective.ts` (`ambush`), `src/game/game/areas.ts` (`HOLDING`), `src/game/game/route.ts:189`, `src/game/bonus.ts` (`ambush: Infinity`), `src/gen/stage.ts`, `src/render/draw/exits.ts`, `src/ui/icons.ts` | Ambush objective, its field, its bonus and its icon. | Remove the objective. Keep Events' own `ambush` helper in `src/content/events.ts` and `src/content/spawn.ts`. It is an Event scene, not the objective. |
| `src/gen/stage/hazards.ts` | `FIELD_CHANCE = 0.45` in every open fight that is not a Vault. | Roll only in stone encounters: Cliff Terraces, Chasm Bridges, Ember Kilns, Barracks, Armory, Throne Halls, Royal Crypts and Reliquary. The trap damage of the rating covers it. |
| `src/content/bosses/index.ts` | `POOLS` holds 3 pools of 4 by layer. | 2 pools of 5. Phase 1: Brood Mother, Drowned Reeve, Lantern-Eater, Abbess, Drowned Choir. Phase 2: `Gatekeeper`, Siege Crew, Bridge-Warden, Ossuary Bishop, Usurper. The Hollowed Saint and the Faceless Regent leave every pool (parked). |
| `src/content/bosses/shared.ts`, `src/content/bosses/types.ts` | `phase < PHASES.length`, `rescaleToPhase`. | Check length 3. A moved boss takes its new phase's boss stats. |
| `src/game/game/route.ts` | `TOWN_LAYERS = 2`, `generateLayerMap` call with the Town flag, `AREAS_PER_LAYER` stage index maths, `TOMB_PHASE` ending the story. | Town only as an Event in phases 1 and 2. Stage index maths for 5 columns. |
| `src/game/game/run.ts`, `src/game/game/saving.ts`, `src/game/save.ts`, `src/game/game/listeners.ts:40`, `src/game/offers.ts` (`BOSS_LEGENDARY_LAYERS`), `src/game/game/rewards.ts` (`BLESSING_FROM_LAYER`) | `TOMB_INDEX = PHASES.length × AREAS_PER_LAYER − 1`, saves store `stageIndex`, `phase` derived from it. | `TOMB_INDEX` becomes 14. Old saves need a guard or a version bump. Legendary count 3, from the start and bosses 1 and 2. |
| `src/game/game/tomb.ts`, `src/content/creditor.ts`, `src/content/monsters/creditor.ts` | Creditor stats for level 28. `SOUL_SHARE = 6`, a flat 6% a soul. | 12300 health, 83 to 98 attack, 60 armor, accuracy 41, evasion 33. Souls follow the curve in doc 18. |
| `src/game/game/rewards.ts`, `src/game/game/fight.ts` (`REWARDS[g.prize].done`), `src/game/game/areas.ts:84` (`g.sim.spared = g.prize === 'respite'`) | `REWARDS` has gold, arms, cards, materials and respite entries with `fill` and `done`. | Entries for gold, items and lives. A Lives entry opens an assign screen for 4 lives. Remove `respite` and the `spared` flag if nothing else uses it. Cards and materials no longer come from the road. They may still drop. |
| `src/ui/*` (reward icons and names), `src/render/draw/exits.ts` | Icons and labels for the 5 reward kinds. | Gold, Items and Lives. Show the Event symbol on an area with one exit. Show the Labyrinth area kind. |
| `src/game/game/state.ts`, `src/game/game/listeners.ts` | A merc that falls stays dead (`m.alive`). `g.souls++` runs once per party death. | Add `lives` to a merc. A fall with a life stands up after 10 seconds, fully healed. A fall with none stands up fully healed when the area is cleared. Every fall still adds a soul. |
| `src/sim/*` death and corpse code, `src/sim/unit.ts`, `src/sim/mechanics/death.ts`, `src/sim/mechanics/heal.ts` | A dead merc leaves a corpse until raised. Heal can raise it. | Remove the raise path. A fallen merc stands up by lives and the area clear only. |
| `src/game/bonus.ts` | The `noLosses` bonus counts mercs dead. | It counts mercs that went down. The Labyrinth area adds bonus gold: +50% for no merc down, +25% for no trap hit. |
| `src/content/events.ts` | `layers` 0 to 3, `ALL_LAYERS = [0, 1, 2, 3]`. Events are areas. | Layers 0 to 2. `cellar` is `[1, 2]`. Events are links between columns, with Camp and Town as kinds. An Event may follow a Labyrinth area. |
| `src/game/offers.ts` | The Labyrinth objective gives the elite offer. | The Labyrinth area gives it. |
| `test/support/run-sim.ts`, `tools/run-sim.ts` | 4 phases, `AREAS_PER_LAYER` columns, `TOMB_COLUMNS = AREAS_PER_LAYER − 2`, Camps, Respite and Town heals (`notes?: 'respite' \| 'town'`), a Labyrinth counted as cleared without play, level 28 target, mercs that died and rose, `aliveAtBoss`, `START_LEVEL` at line 775. | 3 phases and the new columns. Pick Labyrinth and Event branches. Lives: each merc has the rating's lives, Lives chests go to the merc with the fewest, a merc with none stays down until the area clears. Heal at Camp Events and Town Events. Start at level 1 and play to level 29 at the tomb. Replay a lost seed from the failed area with other choices before it counts as unbeatable. |
| `test/game/ambush.test.ts`, `test/game/hazards.test.ts`, `test/game/flow.test.ts`, `test/game/offers.test.ts`, `test/game/bonus.test.ts`, `test/gen/encounter-roll.test.ts`, `test/gen/encounter-looks.test.ts`, `test/gen/objective.test.ts`, `test/sim/monster-stats.test.ts`, `test/gen/__snapshots__/stage-snapshot.test.ts.snap`, `test/gen/phases.test.ts` and the e2e specs that name phases | Ambush, maze, 4 phases, 8 columns, affixes. | Update to the new contract values. Delete the ambush test. Regenerate the snapshot. |

### Start level and levels per area

| File | What it assumes | Change |
|---|---|---|
| `src/game/stage.ts:107`, `:118` | `START_LEVEL = 5`, and `spawnParty` spawns mercs at it. | `START_LEVEL = 1`. |
| `src/game/game/state.ts:29`, `:40` | `START_GOLD = 3 * wageFor(START_LEVEL + 1)`. Wages fall with the level. | Check that the starting gold still pays 3 wages. Tune it as a first guess. |
| `src/game/wages.ts`, `src/content/recruits.ts` (`wageOf`, `wageFor`) | Wages grow with a merc's level, from level 5. | Re-read the wage curve at level 1 to 29. The paymaster is an open choice in doc 17. |
| `src/game/game/run.ts:135` | `rollStartingOffers(…, START_LEVEL)` rolls the Guild House offers at level 5. | The offers roll at level 1. |
| `src/sim/progress.ts` (`killXp`, `topUp`), `src/game/spawn-steps/xp.ts`, `src/game/game/listeners.ts` (`shareXp`), `src/game/game/fight.ts:154` | One level an area. | `LEVELS_PER_AREA = 2`. Kills fill the area's 2 levels by weight, and `topUp` fills the rest on clear. |
| `docs/design/16-builds.md:241`, `:251`, `:688` | About 24 shards a merc, and 36 shards to max 4 spells. | A merc now gets 28 shards. A merc maxes 3 spells, not 2. `doc16-sync` or `docs-sync` updates the count. Flag for the maintainer. |
| `test/gen/balance.test.ts`, `test/support/run-sim.ts:775`, `test/sim/recruits.test.ts:16`, `:78`, `e2e/recruit.spec.ts:28` | Read `START_LEVEL`. | Update to 1. |
| `src/content/monsters/*`, `src/content/spawn.ts` | Monster stats written for levels 5 to 28. | New bands in doc 18. The pair nodes write stats to them. |

### Monster modifiers (affixes become area effects)

| File | What it assumes | Change |
|---|---|---|
| `src/content/affixes.ts` (`AFFIXES`, `AFFIX_NAME`, `SHARED`) | 16 monster modifiers rolled on elites. | Remove the rolls. Move the working code to area effects: Swift to Quick, Stoneskin to Armored, Fire Enchanted to Death Burst, Frost, Storm and Venom Enchanted to Enchanted, Might to Brutal, Mending, Warded, Vampiric, Thorns, Mana Burn and Venomous as they are, Bound, Teleport and Multishot as new effects. The Herald is dropped. |
| `src/content/minibosses.ts` | Mini-bosses carry fixed modifiers. | Replace each fixed modifier with a skill of the mini-boss. |
| `src/game/alarms.ts`, `src/game/game/tick.ts`, `src/game/stage-spawn.ts`, `src/game/objective.ts:463` | Spawn calls `giveAffixes`. The Herald runs for a horn post. | Apply the area's effects at spawn. Horn posts stay with the Alarmed mutator. |
| `src/gen/stage/packs.ts`, `src/gen/stage/waves.ts`, `src/gen/stage/affix-roll.ts`, `src/gen/stage/bosses.ts`, `src/gen/layers.ts`, `src/gen/loot.ts` | Packs, waves and phases roll and store the modifiers. | Remove. The area effects roll with the map. |
| `src/game/save.ts`, `src/render/draw/labels.ts` | Saves and labels carry the modifier names. | Drop the field. Old saves ignore it. Labels show area effects and the elite floor label. |
| `src/content/items.ts`, `src/sim/item.ts` | These mention "affix". | Check. Item affixes are a different system and stay. |

### Temple, raises and the Cleric

| File | What it assumes | Change |
|---|---|---|
| `src/game/town.ts`, `src/ui/town.tsx` | `raiseCost`: the Temple raises a dead merc for gold. | Remove the raise service. The Temple keeps its other services. |
| `src/content/items.ts` | A Resurrection item and a raise card may exist. | Remove both. Check the item and card tables. |
| `src/content/jobs/cleric/upgrades.ts` | `resurrection` (line 274): Heal raises a dead merc. `MARTYR` (line 294): the dead allies rise. | Both legendaries need replacements. Job design writes them, as a legendary changes what the spell does and is not only a number. See the `no-raises` node. |
| `src/sim/mechanics/death.ts`, `src/sim/mechanics/heal.ts`, `src/sim/unit.ts` | Raise code paths. | Remove. |

### Endless

The grep `endless` finds these. Each loses its endless path.

| File | Change |
|---|---|
| `src/gen/layers.ts` (`endlessScale`, `repeatOf`), `src/gen/graph.ts`, `src/gen/stage.ts`, `src/gen/stage/types.ts`, `src/gen/stage/field.ts`, `src/gen/map-rolls/index.ts`, `src/gen/map-rolls/encounters.ts` | Remove the endless parameters and the phase repeat. |
| `src/game/spawn-steps/endless.ts`, `src/game/spawn-steps/index.ts`, `src/game/stage-spawn.ts`, `src/content/spawn.ts`, `src/content/monsters/place.ts`, `src/content/bosses/shared.ts`, `src/content/bosses/types.ts`, `src/content/bosses/index.ts` | Delete the endless step and the multiplier. Remove the endless-only boss rolls. |
| `src/game/game.ts`, `src/game/game/types.ts`, `src/game/game/state.ts`, `src/game/game/route.ts`, `src/game/game/run.ts`, `src/game/game/saving.ts`, `src/game/save.ts`, `src/game/compendium.ts` | Remove the mode flag, the saved field and the deepest-phase record. Old saves with the flag load as a story run, or the guard rejects them. |
| `src/ui/app.tsx`, `src/ui/offer.tsx`, `src/render/renderer.ts` | Remove the mode choice on the start screen, `?endless` and `&endless` in links. Remove the endless legendary limit in offers. |
| `e2e/endless.spec.ts`, `e2e/seed.spec.ts`, `test/gen/phases.test.ts`, `test/gen/encounter-roll.test.ts`, `test/gen/graph.test.ts`, `test/gen/stage-snapshot.test.ts` and its snapshot, `test/support/run-sim.ts`, `test/sim/duelist.test.ts`, `test/sim/boss-pool.test.ts`, `test/sim/compendium.test.ts`, `test/sim/boss-stats.test.ts`, `test/sim/town.test.ts`, `test/sim/monster-stats.test.ts`, `test/sim/recruits.test.ts` | Delete `e2e/endless.spec.ts`. Remove the endless cases from the rest. |

### Recruits and hiring

| File | What it assumes | Change |
|---|---|---|
| `src/game/game/recruits.ts` | A merc hired mid-run joins at `START_LEVEL + floor(stageIndex / 2)`. | Keep only the Guild House roll. Remove the join logic. |
| `src/game/game/encounter.ts`, `src/game/game/areas.ts`, `src/gen/stage/havens.ts`, `src/gen/stage/field.ts` | Wandering mercs and havens that offer a hire. | Remove the wanderer offer. |
| `src/content/events.ts`, `src/game/town.ts`, `src/ui/town.tsx`, `src/ui/station.tsx`, `src/ui/offer.tsx` | Events and the Town's tavern hire mercs. | Remove mid-run hires. What the tavern offers is an open choice in doc 17. |
| `src/content/recruits.ts`, `src/core/seed.ts` | The `recruits` stream and the roll. | The Guild House uses them. Keep. |
| `test/sim/recruits.test.ts`, `test/sim/town.test.ts`, `e2e/recruit.spec.ts` | Hire flows. | Keep the Guild House cases. Delete the mid-run cases. |

### Souls

| File | What it assumes | Change |
|---|---|---|
| `src/game/game/listeners.ts:112` | `g.souls++` for each party death. | Count each fall, with or without a life. |
| `src/game/game/state.ts:174`, `src/game/game/saving.ts:23`, `src/game/game/run.ts:85`, `:144`, `src/game/save.ts:97` | `souls` is stored and restored. | No change to the field. |
| `src/content/creditor.ts` (`SOUL_SHARE`, `reveal`), `src/game/game/tomb.ts:27` | 6% of health and damage a soul. | `60% × (1 − 0.96^souls)`. A first guess. |
| `docs/design/10-lore.md` (lines 114, 126 to 135, 167 to 171) | Souls count deaths and "resurrect" choices. | `docs-sync` rewrites them for falls and no raises. |

## Briefs that need changes

The terms searched in `nodes/*/brief.md` and `contracts/` were affix, ambush, permanent death, respite, reward kinds, Camp, Town, phase 4, 8 areas, Labyrinth, Temple, dead merc, Event, endless, hire, recruit, resurrect and level 5. Many hits are other uses of a word. These briefs need a change:

| Node | Why |
|---|---|
| `four-phases` | Title, outline and the table of nodes assume 4 phases, 8 areas and 4 legendaries. Rename to `three-phases` and split by the nodes below. |
| `phase-themes` | "Four phases", "Phase 4: what leads to the Creditor's tomb", Camp and Labyrinth lists. |
| `phases-core` | Title, "Phase 4" checklist, 8 columns, "4 legendaries per run". `contracts/phases.md` values change. |
| `pairs-p3a`, `pairs-p3b` | Their pairs join a pool of 16 with new opening columns (1 to 4). Stats take the phase 3 band. |
| `pairs-p4a`, `pairs-p4b` | Phase 4 no longer exists. Their pairs are phase 3 encounters in columns 3 and 4, written to the phase 3 band. |
| `pair-packs` | `areaBudget` is `24 + 12 × index`. Large count per column is 2, 2, 3, 4. Labyrinth is an area kind. Elite packs lose their modifiers. |
| `large-monsters` | Ambush waves, elite modifiers. |
| `encounter-roll`, `encounter-looks` | Pools of 8, 8 and 16, opening columns 1 to 4, no `ambush` or `maze`, the Labyrinth area takes a look, Camps and Towns are Events and take no encounter. |
| `boss-stats` | New boss rows (levels 9 and 19), the Creditor's numbers, pools of 5. No endless-only band. |
| `bb-bishop-usurper`, `bb-bridge-lantern`, `bb-choir-regent`, `bb-reeve-siege` | Each boss's phase and stats. The Drowned Choir and the Usurper move. The Faceless Regent and the Hollowed Saint are parked. |
| `area-effects` | "Labyrinth objective rolls no effects" becomes "Labyrinth area". No Ambush. 20 effects. Elite areas roll more effects at rating 6, and none at ratings 0 and 1. |
| `area-xp` | 2 levels an area, the level table (9, 11, 19, 21, 29), `START_LEVEL` 1, boss weight check, the Labyrinth area, Events and Camps give none. |
| `rating-rules`, `rating-gen`, `rating-ui` | No modifier change at rating 6. Elite areas roll 2 more effects at rating 6. Trap damage covers the trap field. Starting lives by rating. Camps heal half applies to Camp Events. No endless. |
| `difficulty-design`, `fit-final`, `fit-story`, `run-sim`, `sim-fidelity` | Level 22 or 28 targets, 4 phases, `--final` after phase 4, Camps, Respite and Town heals, endless. Lives, level 29 and a lost seed replay. |
| `be-affixes`, `be-minibosses`, `be-corpse-raisers` | Elite modifiers go. Mini-bosses keep their skills with no fixed modifier. Corpse raisers must not raise party mercs. |
| `gs-labyrinth`, `gs-node-kinds`, `gs-world-flow` | The Labyrinth is an area kind. Node kinds lose Camp, Town, Event and Ambush as areas. |
| `split-events`, `ie-party`, `ie-crafting`, `ie-npc-services` | Event layers 0 to 2. Events are nodes between columns. Camp and Town are Event kinds. The Temple no longer raises. No mid-run hiring. |
| `cc-corpses`, `cc-side-switch`, `bp-possess`, `mj-medium`, `ie-identify-curse` | They name dead mercs, Respite, raises or the Temple. Check them against lives and no permanent death. |
| `ut-offers`, `ie-item-roll`, `ie-item-bonuses`, `bp-link` | Mention phases, modifiers, Events, the endless limit or the Labyrinth. Check for stale phase numbers and the 3 legendaries. |
| `cleric-*` tiers and `arcanist-upgrades`-style job nodes for the Cleric | The Resurrection and Martyr legendaries are replaced. See `no-raises`. |
| `doc16-sync` | The shard count is 28 a merc, not 24. |
| `COVERAGE.md` | Entries that target `four-phases` or name phase 4. |

Contracts to check: `contracts/phases.md`, `contracts/encounter.md`, `contracts/rating.md`, `contracts/area-xp.md`, `contracts/area-spawn.md`, `contracts/builds.md` (legendary count, Town and the endless limit), `contracts/job-hooks.md` (Events) and `contracts/monster-def.md` (phase 4).

## Proposed new nodes

| Node | Goal | Depends on |
|---|---|---|
| `three-phases-design` | The maintainer reviews this draft and answers the open choices. | none |
| `no-endless` | Remove endless mode, its multipliers, its endless-only bosses and its saves. | `three-phases-design` |
| `start-level-1` | `START_LEVEL` 1 and `LEVELS_PER_AREA` 2 (`area-xp`), with starting gold, wages and the shard count rechecked. | `three-phases-design` |
| `phases-core-3` | `layers.ts` with 3 phases of 5 areas, `TOMB_PHASE = 2`, pools of 5 bosses, the Waystation before phases 2 and 3, the tomb after a Camp Event. Replaces `phases-core`. | `three-phases-design`, `no-endless` |
| `affixes-to-effects` | Stop rolling monster modifiers, add the Enchanted, Multishot, Bound and Teleport effects, and give mini-bosses skills in place of fixed modifiers. Defines the elite large monster. Replaces `no-affixes`. | `three-phases-design`, `area-effects` |
| `no-raises` | Remove the Temple raise, the Resurrection item and the raise card. Write replacement legendaries for the Cleric's Resurrection and Martyr. | `three-phases-design` |
| `no-hiring` | Remove wanderers, Event hires and the Town tavern's hires. The Guild House party is the run's party. | `three-phases-design` |
| `encounter-roll-16` | Pools of 8, 8 and 16, opening columns 1 to 4, no `ambush` or `maze`, and the old roll rules. | `phases-core-3` |
| `labyrinth-area` | The Labyrinth as a map area: marks, the way-in guarantee, the elite offer, the level, bonus gold and the look of a rolled encounter. | `encounter-roll-16` |
| `event-nodes` | Events as links between columns: chance, one exit, kinds (8 story, Camp, Town), the Camp before the tomb, an Event after a Labyrinth. Removes the Event, Camp, Town and Ambush areas and the shortcuts. | `encounter-roll-16`, `split-events` |
| `road-rewards` | Gold, Items and Lives rewards, the different-at-a-fork rule, no Elite doubling, the Lives chest and its assign screen. Removes Cards, Materials and Respite. | `phases-core-3` |
| `merc-lives` | Lives on a merc, the 10 second stand-up, full healing on stand-up, the stand-up on area clear, starting lives by rating. Removes permanent death. | `road-rewards`, `rating-rules`, `no-raises`, `no-hiring` |
| `trap-field-gate` | The trap field only in stone encounters, and the rating's damage on it. | `encounter-roll-16`, `rating-rules` |
| `boss-pools` | Two pools of 5, the moved bosses' stats, the Hollowed Saint and the Faceless Regent parked. | `three-phases-design` |
| `creditor-retune` | The Creditor at the level 29 numbers, the soul curve and a soul for every fall, with a test. | `phases-core-3`, `merc-lives`, `start-level-1` |
| `docs-sync` | Update docs 02 to 16 to the new rules: three phases, lives, area effects, level scale, souls, no raises, no hiring, no endless. | `three-phases-design` |
| `run-sim-3` | `run-sim` plays 3 phases, Labyrinth and Event branches, lives, the level 29 tomb, and the lost-seed replay. | `phases-core-3`, `labyrinth-area`, `event-nodes`, `merc-lives`, `start-level-1` |
| `fit-three` | Fit the Creditor, the bands, the soul curve, levels per area and the run length of 45 to 60 minutes. | `run-sim-3`, `creditor-retune`, `affixes-to-effects` |

`endless-3` is dropped. `no-affixes` is replaced by `affixes-to-effects`.
