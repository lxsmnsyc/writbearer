# Three phases: impact list

Second draft, 2026-12-01. This lists what the decisions "Road rewards and merc lives" and "Three phases, act 3 style" (`GOAL.md`, Decisions) change outside the design docs. The design is in `docs/design/17-phases.md`, `docs/design/18-difficulty.md` and `docs/design/01-overview.md`. No code, brief or contract is changed by this draft.

The numbers the code needs:

- 3 phases of 5 areas: 4 fight columns, then a boss (phases 1 and 2) or the tomb (phase 3).
- Encounter pools of 8, 8 and 16, opening in fight columns 1 to 4.
- Labyrinth columns: phase 1 columns 2 to 4, phase 2 columns 1 to 4, phase 3 columns 1 to 3.
- Events between columns 1 to 3 and the next column, at 25%, 30% and 25% an area, and a Camp Event always after phase 3's column 4.
- Rewards: Gold, Items, Lives. Starting lives by rating: 4, 3, 3, 2, 2, 1, 1, 1, 0.
- Levels: 9 at the phase 1 boss, 14 at the phase 2 boss, 19 at the tomb. 14 levels a run.
- Creditor: health 9100, attack 61 to 72, armor 60, accuracy 31, evasion 23.
- Endless multipliers for phases 4 to 10: 1.83, 1.65, 1.54, 2.67, 2.30, 2.07, 3.50.

## Code that assumes 8 areas, 4 phases, Camps, Towns or Ambush

The greps were `AREAS_PER_LAYER`, `CAMP_FROM`, `TOWN`, `ambush`, `affix`, `REWARDS`, `respite`, `cards`, `materials` and `dead` in `src` and `test/support/run-sim.ts`.

| File | What it assumes | Change |
|---|---|---|
| `src/gen/layers.ts` | `PHASES` has 4 rows with `affixes`. `AREAS_PER_LAYER = 8`. `TOMB_PHASE = 3`. `typicalLevel` counts 6 levels a phase. | 3 rows, no `affixes` field. `AREAS_PER_LAYER = 5`. `TOMB_PHASE = 2`. `typicalLevel` is `4 + 5 × phase`. Column helpers (`areaOf`, `columnOf`, `isBossArea`) change with the new column count. |
| `src/gen/layers.ts` `endlessScale`, `repeatOf` | `repeatOf` is `phase % PHASES.length`. Multipliers for 4 phases. | `repeatOf` over 3. Values 1.83, 1.65, 1.54, 2.67, 2.30, 2.07, 3.50. |
| `src/gen/graph.ts` | `generateLayerMap(rng, opening, town, depth, tomb)` makes 8 columns, or 6 with `TOMB_SHORT = 2`. `kindFor` rolls Camp (`CAMP_FROM = 3`, `CAMP_CHANCE`), Event (`EVENT_FROM`, `EVENT_CHANCE`), Elite and Ambush (`'ambush'` kind and objective). `TOWN_COLUMNS` places one Town. `REWARDS` draw skips a taken kind. | 5 columns, the boss or tomb last. Remove the `camp`, `event`, `town` and `ambush` area kinds. Add `labyrinth`. Events become links between columns (see `event-nodes`). The Camp before the tomb is fixed. `opening` is 1 for phase 1 and 2 elsewhere. Reward kinds change (below). |
| `src/gen/graph.ts` `Reward`, `REWARDS`, `REWARD_NAME` | `gold`, `arms`, `cards`, `materials`, `respite`, and `mastery` kept for old saves. | `gold`, `items`, `lives`. Old saves with `arms`, `cards`, `materials`, `respite` or `mastery` pay as gold. Rename `arms` to `items`, or keep the id and change the label. |
| `src/gen/map-rolls/encounters.ts`, `src/gen/encounters/phase1.ts` to `phase4.ts`, `src/gen/encounters/index.ts`, `src/gen/stage/looks.ts` | 4 pools of 8. Opening columns for 8 columns. `'ambush'` and `'maze'` in objective lists (phase1.ts:15, phase2.ts:35, 84, and others). | 3 pools: 8, 8 and 16. Merge phase3.ts and phase4.ts. Opening columns from the tables in doc 17. Remove `'ambush'` and `'maze'` from every list. |
| `src/gen/stage/maze.ts`, `src/gen/stage/packs.ts`, `src/game/objective.ts` | The maze is the `maze` objective of an area. | The maze serves the Labyrinth area kind. It takes the look of a rolled encounter. No packs. |
| `src/gen/stage/ambush.ts`, `src/game/objective.ts` (`ambush`), `src/game/game/areas.ts` (`HOLDING`), `src/game/game/route.ts:189`, `src/game/bonus.ts` (`ambush: Infinity`), `src/gen/stage.ts`, `src/render/draw/exits.ts`, `src/ui/icons.ts` | Ambush objective, its field, its bonus and its icon. | Remove the objective. Keep Events' own `ambush` helper in `src/content/events.ts` and `src/content/spawn.ts`. It is an Event scene, not the objective. |
| `src/gen/stage/hazards.ts` | `FIELD_CHANCE = 0.45` in every open fight that is not a Vault. | Roll only in stone encounters: Cliff Terraces, Chasm Bridges, Ember Kilns, Barracks, Armory, Throne Halls, Royal Crypts and Reliquary. The trap damage of the rating covers it. |
| `src/content/affixes.ts`, `src/content/minibosses.ts`, `src/game/alarms.ts`, `src/game/game/tick.ts`, `src/game/stage-spawn.ts`, `src/game/objective.ts:463`, `src/gen/stage/packs.ts` (`affixes` on packs and waves) | Elite packs and waves roll affixes by phase. Mini-bosses carry fixed affixes. `giveAffixes` is called from spawn. | Stop rolling affixes on elites, packs and waves. Keep `affixes.ts` for mini-bosses if the maintainer keeps their fixed affixes (open choice in doc 17). An elite large monster keeps its stat boost and label. |
| `src/content/bosses/index.ts` | `POOLS` holds 3 pools of 4 by layer. | 2 pools of 5. Phase 1: Brood Mother, Drowned Reeve, Lantern-Eater, Abbess, Drowned Choir. Phase 2: `Gatekeeper`, Siege Crew, Bridge-Warden, Ossuary Bishop, Usurper. The Hollowed Saint and the Faceless Regent are rolled only in endless. |
| `src/content/bosses/shared.ts`, `src/game/spawn-steps/endless.ts`, `src/content/spawn.ts` | `phase < PHASES.length`. `rescaleToPhase(unit, repeatOf(...))`. | Check length 3. A moved boss takes its new phase's boss stats. Endless boss multiplier by `(L(n) + 9) / (L(own) + 9)`. |
| `src/game/game/route.ts` | `TOWN_LAYERS = 2`, `generateLayerMap` call with the Town flag, `AREAS_PER_LAYER` stage index maths, `TOMB_PHASE` ending the story. | Town only as an Event in phases 1 and 2. A phase 3 repeat in endless ends at a boss. Stage index maths for 5 columns. |
| `src/game/game/run.ts`, `src/game/game/saving.ts`, `src/game/save.ts`, `src/game/game/listeners.ts:40`, `src/game/offers.ts` (`BOSS_LEGENDARY_LAYERS`), `src/game/game/rewards.ts` (`BLESSING_FROM_LAYER`) | `TOMB_INDEX = PHASES.length × AREAS_PER_LAYER − 1`, saves store `stageIndex`, `phase` derived from it. | `TOMB_INDEX` becomes 14. Old saves need a guard or a version bump. Legendary count 3, from the start and bosses 1 and 2. |
| `src/game/game/tomb.ts`, `src/content/creditor.ts` | Creditor stats for level 28. | 9100 health, 61 to 72 attack, 60 armor, accuracy 31, evasion 23. |
| `src/game/game/rewards.ts`, `src/game/game/fight.ts` (`REWARDS[g.prize].done`), `src/game/game/areas.ts:84` (`g.sim.spared = g.prize === 'respite'`) | `REWARDS` has gold, arms, cards, materials and respite entries with `fill` and `done`. | Entries for gold, items and lives. A Lives entry opens an assign screen for 4 lives (8 in an Elite area). Remove `respite` and the `spared` flag if nothing else uses it. Cards and materials no longer come from the road. They may still drop. |
| `src/ui/*` (reward icons and names), `src/render/draw/exits.ts` | Icons and labels for the 5 reward kinds. | Gold, Items and Lives. Show the Event symbol on an area with one exit. Show the Labyrinth area kind. |
| `src/game/game/state.ts`, `src/game/game/listeners.ts`, `src/game/game/recruits.ts`, `src/game/town.ts` | A merc that falls stays dead (`m.alive`), "mercs that died over the run" feeds the Creditor, `raiseCost` and the Temple raise a dead merc for gold, a hired merc joins at `START_LEVEL + floor(stageIndex / 2)`. | Add `lives` to a merc. A fall with a life stands up after 10 seconds. A fall with none stands up when the area is cleared. A new merc starts with the rating's lives. Remove the Temple raise. Decide the Creditor's souls (open choice in doc 17). Hired mercs join at the lowest merc's level. |
| `src/sim/*` death and corpse code, `src/content/jobs/cleric/upgrades.ts` | A dead merc leaves a corpse until raised. Resurrection raises it. | Resurrection and raise items stand a fallen merc up at once and refund the life. |
| `src/game/bonus.ts` | The `noLosses` bonus counts mercs dead. | It counts mercs that went down. The Labyrinth area adds bonus gold: +50% for no merc down, +25% for no trap hit. |
| `src/content/events.ts` | `layers` 0 to 3, `ALL_LAYERS = [0, 1, 2, 3]`. Events are areas. | Layers 0 to 2. `cellar` is `[1, 2]`. Events are links between columns, with Camp and Town as kinds. |
| `src/game/offers.ts` | The Labyrinth objective gives the elite offer. | The Labyrinth area gives it. |
| `test/support/run-sim.ts`, `tools/run-sim.ts` | 4 phases, `AREAS_PER_LAYER` columns, `TOMB_COLUMNS = AREAS_PER_LAYER − 2`, Camps, Respite and Town heals (`notes?: 'respite' \| 'town'`), a Labyrinth counted as cleared without play, level 28 target, mercs that died and rose, `aliveAtBoss`. | 3 phases and the new columns. Pick Labyrinth and Event branches. Lives: each merc has the rating's lives, Lives chests go to the merc with the fewest, a merc with none stays down until the area clears. Heal at Camp Events and Town Events. The tomb target is level 19. Replay a lost seed from the failed area with other choices before it counts as unbeatable. |
| `test/game/ambush.test.ts`, `test/game/hazards.test.ts`, `test/game/flow.test.ts`, `test/game/offers.test.ts`, `test/game/bonus.test.ts`, `test/gen/encounter-roll.test.ts`, `test/gen/encounter-looks.test.ts`, `test/gen/objective.test.ts`, `test/sim/monster-stats.test.ts`, `test/gen/__snapshots__/stage-snapshot.test.ts.snap`, `test/gen/phases.test.ts` and the e2e specs that name phases | Ambush, maze, 4 phases, 8 columns, affixes. | Update to the new contract values. Delete the ambush test. Regenerate the snapshot. |

## Briefs that need changes

The terms searched in `nodes/*/brief.md` and `contracts/` were affix, ambush, permanent death, respite, reward kinds, Camp, Town, phase 4, 8 areas, Labyrinth, Temple and dead merc, and Event. Many hits are other uses of a word. These briefs need a change:

| Node | Why |
|---|---|
| `four-phases` | Title, outline and the table of nodes assume 4 phases, 8 areas and 4 legendaries. Rename to `three-phases` and split by the nodes below. |
| `phase-themes` | "Four phases", "Phase 4: what leads to the Creditor's tomb", Camp and Labyrinth lists. |
| `phases-core` | Title, "Phase 4" checklist, 8 columns, "4 legendaries per run". `contracts/phases.md` values change. |
| `pairs-p3a`, `pairs-p3b` | Their pairs join a pool of 16 with new opening columns (1 to 4). Stats take the phase 3 band. |
| `pairs-p4a`, `pairs-p4b` | Phase 4 no longer exists. Their pairs are phase 3 encounters in columns 3 and 4, written to the phase 3 band. |
| `pair-packs` | `areaBudget` is `24 + 12 × index`. Large count per column is 2, 2, 3, 4. Labyrinth is an area kind. Elite packs lose affixes. |
| `large-monsters` | Ambush waves, elite affixes. |
| `encounter-roll`, `encounter-looks` | Pools of 8, 8 and 16, opening columns 1 to 4, no `ambush` or `maze`, the Labyrinth area takes a look, Camps and Towns are Events and take no encounter. |
| `boss-stats` | New boss rows (level 9 and 14), the Creditor's numbers, pools of 5, the endless-only bosses' band. |
| `bb-bishop-usurper`, `bb-bridge-lantern`, `bb-choir-regent`, `bb-reeve-siege` | Each boss's phase and stats. The Drowned Choir and the Usurper move. The Faceless Regent and the Hollowed Saint are endless only. |
| `area-effects` | "Labyrinth objective rolls no effects" becomes "Labyrinth area". No Ambush. Elite areas roll more effects at rating 6. |
| `area-xp` | Level table (9, 14, 19), `START_LEVEL`, boss weight check, the Labyrinth area, Events and Camps give none. |
| `rating-rules`, `rating-gen`, `rating-ui` | No affix change at rating 6. Elite areas roll 2 more effects at rating 6. Trap damage covers the trap field. Starting lives by rating. Camps heal half applies to Camp Events. |
| `difficulty-design`, `fit-final`, `fit-story`, `run-sim`, `sim-fidelity` | Level 22 or 28 targets, 4 phases, `--final` after phase 4, Camps, Respite and Town heals. Lives and a lost seed replay. |
| `be-affixes`, `be-minibosses` | Elite affixes go. Mini-bosses may keep fixed affixes. |
| `gs-labyrinth`, `gs-node-kinds`, `gs-world-flow` | The Labyrinth is an area kind. Node kinds lose Camp, Town, Event and Ambush as areas. |
| `split-events`, `ie-party`, `ie-crafting`, `ie-npc-services` | Event layers 0 to 2. Events are nodes between columns. Camp and Town are Event kinds. The Temple no longer raises. Hiring mid-run starts with the rating's lives. |
| `cc-corpses`, `cc-side-switch`, `bp-possess`, `mj-medium`, `ie-identify-curse` | They name dead mercs, Respite or the Temple. Check them against lives and no permanent death. |
| `ut-offers`, `ie-item-roll`, `ie-item-bonuses`, `bp-link` | Mention phases, affixes, Events or the Labyrinth. Check for stale phase numbers and the 3 legendaries. |
| `COVERAGE.md` | Entries that target `four-phases` or name phase 4. |

Contracts to check: `contracts/phases.md`, `contracts/encounter.md`, `contracts/rating.md`, `contracts/area-xp.md`, `contracts/area-spawn.md`, `contracts/builds.md` (legendary count and Town), `contracts/job-hooks.md` (Events) and `contracts/monster-def.md` (phase 4).

## Proposed new nodes

| Node | Goal | Depends on |
|---|---|---|
| `three-phases-design` | The maintainer reviews this draft and answers the open questions. | none |
| `phases-core-3` | `layers.ts` with 3 phases of 5 areas, `TOMB_PHASE = 2`, pools of 5 bosses, the Waystation before phases 2 and 3, the tomb after a Camp Event. Replaces `phases-core`. | `three-phases-design` |
| `encounter-roll-16` | Pools of 8, 8 and 16, opening columns 1 to 4, no `ambush` or `maze`, and the old roll rules. | `phases-core-3` |
| `labyrinth-area` | The Labyrinth as a map area: marks, the way-in guarantee, the elite offer, the level, bonus gold and the look of a rolled encounter. | `encounter-roll-16` |
| `event-nodes` | Events as links between columns: chance, one exit, kinds (8 story, Camp, Town), the Camp before the tomb. Removes the Event, Camp, Town and Ambush areas. | `encounter-roll-16`, `split-events` |
| `road-rewards` | Gold, Items and Lives rewards, the different-at-a-fork rule, the Lives chest and its assign screen. Removes Cards, Materials and Respite. | `phases-core-3` |
| `merc-lives` | Lives on a merc, the 10 second stand-up, the stand-up on area clear, starting lives by rating, hired mercs, the Temple change, raises and the souls count. Removes permanent death. | `road-rewards`, `rating-rules` |
| `no-affixes` | Stop rolling elite affixes. Define the elite large monster. Rating 6's new Elite effect count. | `area-effects` |
| `trap-field-gate` | The trap field only in stone encounters, and the rating's damage on it. | `encounter-roll-16`, `rating-rules` |
| `boss-pools` | Two pools of 5, the moved bosses' stats, the endless-only bosses. | `three-phases-design` |
| `creditor-retune` | The Creditor at the level 19 numbers, with a test. | `phases-core-3` |
| `endless-3` | Endless repeat over 3, the multipliers, a boss in the fifth column of a phase 3 repeat, a boss from every boss but the Creditor. | `phases-core-3`, `boss-pools` |
| `run-sim-3` | `run-sim` plays 3 phases, Labyrinth and Event branches, lives, the level 19 tomb, and the lost-seed replay. | `phases-core-3`, `labyrinth-area`, `event-nodes`, `merc-lives` |
| `fit-three` | Fit the Creditor, the bands and the run length of 45 to 60 minutes. | `run-sim-3`, `creditor-retune` |
