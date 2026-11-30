# Three phases: impact list

Draft 2026-12-01, for review. This lists what the decision "Three phases, act 3 style" (`GOAL.md`, Decisions) changes outside the design docs. The design is in `docs/design/17-phases.md` and `docs/design/18-difficulty.md`. No code, brief or contract is changed by this draft.

## Code that assumes 4 phases

| File | What it assumes | Change |
|---|---|---|
| `src/gen/layers.ts` | `PHASES` has 4 rows. `TOMB_PHASE = 3`. `repeatOf` is `phase % PHASES.length`. | `PHASES` gets 3 rows (phase 3 merges the old rows 3 and 4, affixes 3, water 1 to 3). `TOMB_PHASE = 2`. |
| `src/gen/layers.ts` `typicalLevel` | `5 + 6 × phase + fights`, with the tomb phase starting its count a column late. | Same formula over 3 phases. The tomb is phase index 2, level 22. Check `FIGHTS_BEFORE = 5`. |
| `src/gen/layers.ts` `endlessScale` | `phase < PHASES.length` is 1, else `(L(p) + 9) / (L(r) + 9)`. | Same formula with `repeatOf` over 3. New values: 1.95, 1.72, 1.58, 2.89, 2.44, 2.16, 3.84 for phases 4 to 10. |
| `src/gen/map-rolls/encounters.ts` | `repeatOf(ctx.phase)` picks the pool. Pools are 8 each. | A pool of 16 for phase 3, with the new opening columns. Roll order must keep old seeds' draws. |
| `src/gen/encounters/index.ts`, `src/gen/stage/looks.ts` | `ENCOUNTERS` by phase, 8 each. | Merge phases 3 and 4. Remove `Labyrinth` from every objective list. |
| `src/gen/graph.ts` | `generateLayerMap` knows boss columns and a tomb phase. | Add Labyrinth marks and Event links, drawn after the encounter roll. |
| `src/gen/stage/maze.ts`, `src/gen/stage/packs.ts`, `src/game/objective.ts` | The Labyrinth is an objective of an area. | It becomes an area kind. The maze takes the look of a rolled encounter. |
| `src/gen/stage/hazards.ts` | `FIELD_CHANCE = 0.45` in every open fight. | Open choice: roll only in some encounters. |
| `src/content/bosses/index.ts` | `POOLS` has 3 pools of 4, picked by layer. `resolveBoss` falls back by pool. | Two pools. The four old phase 3 bosses leave the story pools. Endless needs all 12. |
| `src/content/bosses/shared.ts`, `src/game/spawn-steps/endless.ts` | `phase < PHASES.length`. | Check the new length 3. |
| `src/content/spawn.ts` | `rescaleToPhase(unit, repeatOf(phaseOf(...)))`. | Same, with `repeatOf` over 3. |
| `src/game/game/route.ts` | `TOMB_PHASE` ends the story. `repeatOf` names the HUD phase. | A phase 3 repeat in endless has a boss field in column 8, not a tomb. |
| `src/game/game/run.ts` | `TOMB_INDEX = PHASES.length × AREAS_PER_LAYER − 1`. | Becomes 23. Saves record the index, so old saves need a guard. |
| `src/game/game/tomb.ts`, `src/content/creditor.ts` | Creditor stats for level 28 (12000 health). | Doc 18 numbers: 10000 health, 67 to 80 attack, 34 accuracy, 26 evasion. |
| `src/game/game/fight.ts` | `typicalLevel(g.stageIndex)` for `levelAhead`. | No change in form. |
| `src/content/events.ts` | `layers` 0 to 3, `ALL_LAYERS = [0, 1, 2, 3]`. | Layers 0 to 2. `cellar` is `[1, 2]`. Events become map nodes, not areas. |
| `src/game/game/rewards.ts`, `src/game/offers.ts` | Labyrinth objective gives the elite offer. 4 legendaries in a story run. | The Labyrinth area gives it. Legendary count 3 unless the Waystation gives one. |
| `tools/run-sim.ts` (`pnpm sim:run`) | Plays 4 phases. The `--final` option plays the tomb after phase 4. | 3 phases. Tomb after phase 3. Pick Labyrinth and Event branches. Retune the party's target level 28 to 22. |
| `test/gen/phases.test.ts` and the e2e specs that name phases | Contract values for 4 phases. | Update to the three-phase contract. |

## Briefs that need changes

The grep terms were `phase 4`, `p4a`, `p4b`, `four phases`, `four-phases`, Creditor, Labyrinth and Event. Most hits are other uses of those words. These briefs need a change:

| Node | Why |
|---|---|
| `four-phases` | Title, outline and the 17-to-node table assume 4 phases and 4 legendaries. Rename to three-phases and split by the new nodes below. |
| `phase-themes` | "Four phases", "Phase 4: what leads to the Creditor's tomb", "Phase 4 has only the Creditor". |
| `phases-core` | Title, "Phase 4" checklist, "4 legendaries per run", "phases 1 to 3 end on a boss". Contract `layers.ts` values change. |
| `pairs-p3a`, `pairs-p3b` | Their pairs join a pool of 16 with new opening columns. Stats take the phase 3 band. |
| `pairs-p4a`, `pairs-p4b` | Phase 4 no longer exists. Their pairs are phase 3 encounters, written to the phase 3 band (health 1000 to 1800 for large monsters), not the old phase 4 band. |
| `encounter-roll` | Pool of 16, new opening columns, no Labyrinth objective, Labyrinth areas take a look. |
| `encounter-looks` | The maze takes the look of a rolled encounter. |
| `boss-stats` | The Creditor's numbers, the phase 3 boss band is dropped. `tomb.ts` hook. |
| `pair-packs` | `areaBudget` text names phase 4. Labyrinth: no packs, now an area kind. |
| `area-effects` | "Labyrinth objective rolls no effects" becomes "Labyrinth area". |
| `area-xp` | Level table, `START_LEVEL`, boss fields of phases 1 to 3, the Labyrinth objective. |
| `rating-rules` | Trap damage covers the Labyrinth area. Open choice on the trap field. Elite affix counts 2, 3, 4. |
| `rating-ui`, `difficulty-design` | Mentions of phase counts and the Labyrinth objective. |
| `fit-final`, `fit-story`, `run-sim` | Level 36 and level 28 targets, 4 phases, `--final` after phase 4. |
| `gs-labyrinth` | Leftovers by layer. Its traps now serve an area kind. |
| `split-events` | Event layers 0 to 3. Events become nodes between columns. |
| `bp-possess`, `ut-offers`, `cc-corpses`, `ie-item-roll` | Mention phases, Events or the Labyrinth in their text. Check for stale phase numbers. |
| `COVERAGE.md` | Entries that target `four-phases` or name phase 4. |

Contracts to check: `contracts/builds.md` (legendary count) and any contract for `layers.ts`.

Design docs to check after this draft: `docs/design/16-builds.md` (about 24 shards, 4 legendaries), `docs/design/10-lore.md` (regalia by phase, the Creditor's level), `docs/design/11-stages.md`, `13-bestiary.md` and `14-gauntlets.md` (old layer names), and `15-director.md`.

## Proposed new nodes

| Node | Goal | Depends on |
|---|---|---|
| `three-phases-design` | Maintainer reviews this draft and answers the open questions. | none |
| `phases-core-3` | `layers.ts` with 3 phases, `TOMB_PHASE = 2`, boss pools of 2, the Waystation, 5 fight columns and the tomb in phase 3. Replaces `phases-core`. | `three-phases-design` |
| `encounter-roll-16` | Merge the pools, set the opening columns, remove the Labyrinth objective. | `phases-core-3` |
| `labyrinth-area` | A Labyrinth as a map area: marks, the way-in guarantee, the reward, the look. | `encounter-roll-16` |
| `event-nodes` | Events as nodes between columns, with the chance, one exit and per-phase lists. | `encounter-roll-16`, `split-events` |
| `creditor-retune` | Creditor at the level 22 numbers, with a test. | `phases-core-3` |
| `endless-3` | Endless repeat over 3, new multipliers, a boss in column 8 of a phase 3 repeat. | `phases-core-3`, `boss-pools` |
| `boss-pools` | Two pools of 4, the four parked bosses as endless-only. | `three-phases-design` |
| `trap-field-gate` | Gate the trap field by encounter, if the maintainer agrees. | `three-phases-design`, `encounter-roll-16` |
| `waystation-legendary` | The 4th legendary from the phase 3 Waystation, if the maintainer agrees. | `three-phases-design`, `ut-offers` |
| `run-sim-3` | `run-sim` plays 3 phases, Labyrinth and Event branches, and the level 22 tomb. | `phases-core-3`, `labyrinth-area`, `event-nodes` |
| `fit-three` | Fit the Creditor and the phase 3 pool to run length 45 to 60 minutes. | `run-sim-3`, `creditor-retune` |
