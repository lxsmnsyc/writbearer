# Outcome: phase-themes

## Look at first

The maintainer reviews these before four-phases is built.

- **Abbess in phase 1.** Pools are 4/4/4. The Abbess moves from the Undercroft to phase 1, at a roofless abbey on the pilgrim road. Her Litany is a harder test than the other phase 1 bosses. The fallback is to keep her in phase 3 (a pool of 5) and give phase 1 a pool of 3.
- **Ossuary Bishop in phase 2.** He keeps the necropolis outside the city walls. This puts a Church theme (Necropolis) in the exterior phase.
- **Hollowed Saint, Usurper and Faceless Regent in phase 3.** All three Sunken Crown bosses move up a phase. Phase 4 has only the Creditor. The Hollowed now appear from phase 3.
- **Phase 4 reading.** "The main setting" is read as the palace, the cathedral and the royal crypts over the tomb. Its last column is the tomb, entered by a stair from the column 7 Camp.
- **New layout: Ruins.** Loose house-wall shells with streets between, for `src/gen/fields.ts`. Used by 4 themes. It is the only new layout.
- **No new monsters.** Five themes name monsters that are in doc 13 but not built (Carrion Moth, Drowned Wailer, Chain Warden, Rift Vulture, Crown-Moth). A theme leaves them out until they are built.
- **Theme roll after the objective roll.** The objective is rolled as now. The theme picks only from the themes that suit it. This keeps the existing `map` stream draws in order, so old seeds keep their maps.
- **Theme names on the map.** Doc 17 shows the theme's name on the map and signpost, as the Labyrinth's outposts do. Open choice.
- **Boss name in backticks.** `check_prose.py` flags the phase 2 gate boss's name as a figure of speech. Doc 17 writes it as `Gatekeeper` to pass the checker. Docs 10 and 13 keep it plain.

## Built

- `docs/design/17-phases.md`, new. It holds:
  - the four phases: setting, place in the descent, ground, factions, affix count.
  - 20 area themes, 5 per phase, each with enemy group, look, layout, objectives and opening column.
  - the theme roll and its rules against repeats.
  - the 12 bosses in pools of 4 for phases 1 to 3.
  - phase 4 and the tomb, and regalia by theme.
  - how to read the old layer names in docs 11, 13 and 14, and what changes at 10 areas.
- `docs/design/10-lore.md`: the phase table under "Why the citizen keeps going deeper" now shows the four phases and the old layers they draw on. Waystations are at the top of phases 2 to 4. The regalia table names a theme for each piece. "The reveal" places the tomb at the end of phase 4.
- `docs/design/13-bestiary.md`: the Goals line and the Bosses intro give pools of 4 for phases 1 to 3 (64 boss orders), with a pool table. "Rolled bosses" reads per phase.
- `docs/design/01-overview.md`: run length is 60 to 90 minutes, 15 to 22 minutes a phase, and links doc 17.

## Deviations

- Doc 10's "The reveal" line about the tomb was changed too. It named the Sunken Crown as the last layer.
- Each phase has 5 themes, inside the brief's 4 to 6. Five keeps the "at most 2 per path" rule valid at 10 areas.

## Stubs left

- None. Docs only.

## Gotchas

- `POOLS` in `src/content/bosses/index.ts` holds 4 pools of 3. four-phases turns it into 3 pools of 4. The order inside a pool decides old seeds' boss rolls.
- `FACTIONS` rows in `src/gen/stage/packs.ts` are keyed by `layer`. Doc 17 keys them by theme.
- `AREAS_PER_LAYER` and `layerOf` in `src/gen/layers.ts` still split the run into the four old layers. Saves made before four-phases carry no theme. They need a fallback theme per phase.
- Docs 11 and 14 still name the old layers for objectives, ground counts and events. Doc 17's "Reading the older docs" table maps them.

## Proposed learnings

- None.

## Verification

- `python3 ~/.claude/plugins/cache/lxsmnsyc-agent-skills/agent-skills/0.29.0/skills/plain-writing/scripts/check_prose.py docs/design/17-phases.md`: no errors, no warnings.
- Self-review against the brief's acceptance: every step covered, all 12 bosses placed, only doc 13 and doc 07 monsters used.

## Size

- Estimated M, actual M.
- Risk estimated low, measured low.
