---
milestones: [starting-jobs, hub-items, combat-core, more-jobs, bestiary, gauntlets-stages, items-economy, story-bearer]
merge:
  mode: auto
  method: merge
  max_size: M
  exclude: [release, hotfix, contract, gate, story]
branches:
---

# Writbearer

## Outcome

The game matches its design notes in `docs/design/`. Every item there is built, or recorded as dropped, in `COVERAGE.md`. The first milestone, starting-jobs, moves mercs to the build model of `docs/design/16-builds.md` (4 spells, 1 innate passive and 12 elite upgrades per job, shards to raise spell ranks) and makes the Guild House offer all seven starting jobs (Vanguard, Ranger and Cleric plus Sellsword, Warden, Duelist and Arcanist), each complete in that model, from five recruits drawn by slot (a guard, a striker, a support and two more).

## Acceptance

- starting-jobs: `pnpm typecheck && pnpm lint && pnpm test && pnpm test:e2e` passes; no spell or upgrade of the seven starting jobs is left "designed, not in the game"; a run offers common, elite and legendary upgrades from cleared levels and bosses (upgrade tiers, 2026-11-29); a boss test wins with a party of new jobs.
- Each later milestone: its outline nodes are refined, built and merged, and `COVERAGE.md` shows none of its items open.

## Milestones

In order. Only starting-jobs is broken into briefs; the rest are outline nodes, refined as they come within two waves (`plan.py refine`).

- starting-jobs: the build model (rules, offers, the seven jobs drawn as spells and upgrades), the four designed jobs, the job registry, CheckTarget, hidden units, recruits by slot.
- hub-items: the 2026-12-10 to 12-11 decisions (sixth to eighth rounds): the pick screen, fork rooms, the boss reward room and the Guild House hub; no gear drops, the Town and crafting removed, items without rolls, the item recipes and merchant; Covenants and the 8 upgrade rarities. Added 2026-12-12.
- combat-core: threat, cast events and interrupts, autocast, element gaps, engine systems for later jobs, merc autonomy.
- more-jobs: the six jobs of doc 12, new jobs beyond docs 09 and 12 (designed in mj-new-jobs-design), the seven outlined jobs, the shard trainer.
- bestiary: monster types, new monsters, mini-bosses, the boss pool and new bosses.
- gauntlets-stages: Hunt and Horde kinds, mutators, Labyrinth, director, node kinds, terrain, phase modifiers, controls.
- items-economy: item model, identification and curses, crafting, cards, bench and contracts, utility items.
- story-bearer: bearer kit, backgrounds, corruption, souls, regalia, clues.

## Priorities

- must: the starting-jobs milestone (done), then hub-items (2026-12-12). Regions stay should until their design is settled.
- should: the rest of the designed game.
- could: tuning, polish and side systems (determinism, final numbers, portraits, caravan, loot fixes).
- later: parked (the seven outlined jobs, the Web Worker).

## Constraints

- The simulation stays plain TypeScript with no DOM (`src/sim`, `src/content`). Rendering stays in `src/render`, UI in `src/ui`.
- Saved runs from before a change must still load (`src/game/save.ts`). One exception: saves from before the item rework (items-v2, item-slots) are no longer valid; item-slots bumps `SAVE_VERSION` once (maintainer, 2026-12-13).
- Numbers are first guesses; balance only has to pass the tests until cc-tuning.
- Figures follow the minimalist rule: one large signature shape per unit, readable at 384×216.

## Non-goals

- Meta progression or unlocks between runs (decided in doc 01).
- Durability (decided in doc 06).

## Verification

- Fast check (safe to run in parallel worktrees): `pnpm typecheck && pnpm lint && pnpm test` (about 10 s).
- Full check (after merging, at checkpoints): `pnpm test:e2e` (a few minutes). It starts a dev server on fixed port 5199, so only one copy can run at a time: nodes that run it carry `exclusive: [e2e-port]`.
- The repo is public. Its only GitHub Actions workflow is `release.yml`, which versions and tags releases. No workflow runs the checks, so run them locally.
- Releases use Changesets (`.changeset/`). Every pull request that changes the game adds a changeset (`pnpm cs:add`); roadmap and design doc changes do not.

## Shared files

`plan.py` warns about files that many detailed nodes edit. The job and upgrade nodes of starting-jobs no longer edit core simulation files. `job-hooks` adds the hooks they need first (`contracts/job-hooks.md`). Each job's spells, passives and statuses live in its own module. Most of the remaining overlap is the terrain and boss nodes of later milestones. They edit `src/gen/stage.ts` (2,251 lines), `src/render/renderer.ts` (2,178 lines) and `src/game/game.ts` (2,651 lines). Four behavior-preserving split nodes run first (maintainer, 2026-11-03): split-job-skills (`src/content/skills.ts`, `passives.ts`), split-game, split-renderer and split-stage-gen. The nodes that edit those files depend on them with `hard` edges. The small shared files (`src/sim/*.ts`, `src/render/zones.ts`, `floor.ts`, `src/game/stage.ts`) are not split: merge in the order `plan.py status` prints. The ai.ts split (split-ai, 2026-11-04) leaves `src/sim/ai/monster.ts` as an ordered list of monster steps: monster-type nodes own their own module under `src/sim/ai/` and append one step there. `src/sim/unit.ts`, `src/sim/events.ts` and `src/content/roster.ts` are split too (maintainer, 2026-11-05): split-unit, split-events and split-roster run in the first combat-core wave, and the nodes that edited those files depend on them with `hard` edges. `SimEvents` stays one enum in `events.ts`, so event nodes still append one line there. The three-phases nodes (`no-endless`, `phases-core-3`, `encounter-roll-16`, `labyrinth-area`, `event-nodes`, `road-rewards`, `merc-lives` and the rest of the 2026-12-01 batch) edit `src/gen/graph.ts`, `src/game/game/run.ts`, `src/game/save.ts` and `test/support/run-sim.ts` in turn. `plan.py check` warns about those files. The dependency edges put the nodes in order, so they do not edit a file at the same time: merge in the order `plan.py status` prints.

The hub-items nodes share `src/game/save.ts`, `test/support/run-sim.ts`, `src/game/game/areas.ts` and `state.ts` (2026-12-12). They are not split: the hub chain (pick-screen, fork-room-stage, fork-room-rewards, boss-reward-room, guild-hub) is ordered by hard edges, and so are the item strips, so at most three hub-items nodes (one per track: hub, items, upgrades) edit them at once. Merge in the order `plan.py status` prints.

## Numbered resources

- `SAVE_VERSION` in `src/game/save.ts` (8 on 2026-12-12). A hub-items node that changes the save shape bumps it by one when it lands, in merge order; prefer mapping old fields in the loader over a bump. No migrations or numbered decision records otherwise.

## Sources

- `docs/design/01` to `15`.

## Coverage

`COVERAGE.md` maps every item of the design notes to a node id, to code already built, to "not code", or to "dropped". It also lists where the notes and the code disagree.

## Decisions

- The run starts with mercenary selection at the Guild House: six recruits, drawn by slot; the player picks the party from them (roster-balance; six from 2026-12-01, was five).
- Superseded in part by the upgrade tiers decision below (2026-11-29). Build model B of `docs/design/16-builds.md` (build-variety, 2026-10-27), as in Aghanim's Labyrinth: each job has 4 spells known from level 1 and 1 innate passive. Each spell holds one elite upgrade, which changes how it works, kept for the run. Shards are the regular upgrades: they stack, 1 per merc level, each raising one spell a rank (1 to 10, capped at 1 + level / 2). Elite upgrades come from the Waystations of phases 2 to 4 and a Mastery road reward. No Auto spend: the player spends by hand. Doc 09's trees become the pool for spells and upgrades; synergies are dropped.
- Road rewards and merc lives (maintainer, 2026-12-01), as Aghanim's Labyrinth.
  - **Rewards:** a fight's chest is Gold, Items or Lives. Cards, Materials and Respite are no longer rewards: players are not drawn to Cards or Materials, and a well-built healer fills Respite's place.
  - **Lives:** at rating 1 every merc starts the run with 3 lives. Higher ratings start with fewer.
  - **Lives reward:** a Lives chest gives 4 lives, and the player chooses which mercs get them.
  - **On death:** a merc with a life spends one and stands up after 10 seconds. A merc with none stays down until the area is cleared.
  - **No permanent merc death:** a merc with no lives stands up when the area is cleared. This replaces "Mercs die permanently" (doc 01). The run still ends when the bearer dies.
  - **Starting lives by rating:** 0 gives 4. 1 and 2 give 3. 3 and 4 give 2. 5 to 7 give 1. 8 gives 0.
- Three phases, act 3 style (maintainer, 2026-12-01). Replaces "Four phases and run length" where they differ: four phases made the run too long.
  - **Run length:** 45 to 60 minutes. 5 areas a phase (see below).
  - **Phases:** 1, the outskirts and the approach, ends at a boss from its pool. 2, the exterior of the capital, ends at a boss from its pool. 3, the interior of the capital and the palace, as Aghanim's act 3: a Waystation, fight areas, a Camp, then the Creditor's tomb. The Creditor is phase 3's boss; phase 3's old boss pool loses its place.
  - **Open choices of the draft (maintainer, 2026-12-01):** no shop sells a legendary, so a story run gives 3 (the start and the bosses of phases 1 and 2). The old phase 3 bosses join the pools where they fit, with that phase's stats: the Drowned Choir (Church, island fight) goes to phase 1 and the Usurper (the Old King's crown) to phase 2. The Hollowed Saint and the Faceless Regent are Hollowed, who appear only inside the walls, so they stay endless-only until a phase fits them. Encounter names show on the map and signpost. Left to the orchestrator and taken as: the trap field rolls only in stone encounters; the rating's trap damage covers every trap, the trap field included; Labyrinth bonus gold +50% for no merc down and +25% for no trap hit; the Abbess stays in phase 1; the Necropolis does not take Ritual.
  - **Camps and Towns are Events (maintainer, 2026-12-01):** they stand between columns as Event kinds, not as map areas. The Ambush objective goes: it had no goal of its own.
  - **No elite affixes (maintainer, 2026-12-01):** monsters roll no affixes, as in Aghanim's Labyrinth. An Elite area is harder through its extra area effect and its elite large monster. Rating 6's new change is under "Rating 6".
  - **5 areas a phase (orchestrator, asked to decide, 2026-12-01):** each phase is 4 fight columns and a boss column, as Aghanim's acts (4 depths, then the boss). Phase 3 is 4 fight columns and the tomb. This replaces 8 areas a phase and the phase 3 column layout below. Reason: with Camps, Towns and Events between columns, 8 areas meant 7 fights a phase, about 20 fights and 70 minutes a run. 5 areas gives 12 fights, 2 bosses and the Creditor, about 45 to 55 minutes, and 14 levels a run.
  - **Rest before the end (maintainer, 2026-12-01):** a Camp Event always stands between the last fight column of phase 3 and the tomb. The bosses of phases 1 and 2 come straight after their last fight, as in Aghanim's acts 1 and 2.
  - **Rating 6 (maintainer, 2026-12-01):** Elite areas roll 1 more area effect than Fight areas at the same rating, on top of the Elite's usual extra one.
  - **Second draft answers (maintainer, 2026-12-01):** an Elite area does not double its chest. A merc that stands up (after a life or at the clear) is fully healed. Endless mode is dropped. Shortcuts leave the story run. An elite large monster keeps its elite stat boost. An Event may follow a Labyrinth area. Monster stat bands stay and the sim tunes them. Balance numbers (stats, budgets, chances, multipliers) are first guesses the orchestrator and the fit nodes tune; they are not put to the maintainer for approval.
  - **Third round (maintainer, 2026-12-01):**
    - Mercs start the run at level 1, as in Aghanim's Labyrinth (was `START_LEVEL` 5). Every level-keyed number is retuned to match.
    - One system for monster modifiers: area effects, as Aghanim's room effects (orchestrator's pick, asked to choose). Monster affixes go, mini-boss fixed affixes included; the useful ones join the area effect list. Mini-bosses keep their own skills.
    - Raises go: no Temple raising, no Resurrection item or card. The Cleric's Resurrection and Martyr legendaries need replacements (job design).
  - **Fourth round (maintainer, 2026-12-01):**
    - Job design replaces the Cleric's Resurrection and Martyr legendaries.
    - Mercenary selection: the Guild House shows 6 recruits. The Town loses its tavern.
    - Wages stay. Replaced on 2026-12-10: wages and the paymaster are removed, hiring is free, Debtor's Chain is gone, and nothing replaces wages as a morale source.
    - A merc down in the tomb stays down and the Creditor collects its soul. It never fights for the Creditor.
    - Rating 7's boss area effect applies to the Creditor.
    - A seed link with a locked rating plays at the highest open rating.
    - Higher ratings pay no more.
    - The 32 new monsters and 12 new encounters stay. Every fight column, the boss column excluded, opens at least 3 encounters.
    - Docs 17 and 18 are settled.
  - **Eighth round (maintainer, 2026-12-11):** rarity tiers for upgrade lines. Replaces the common and elite tiers of "Upgrade tiers" (2026-11-29).
    - Spell upgrade lines roll one of 8 rarities, from least to most grand: common, uncommon, rare, epic, legendary, mythical, ancient, primordial. Epic is heroic, legendary is retold for ages, mythical is of gods, ancient and primordial are older than gods (orchestrator's order, asked to sort).
    - The lines stay as written and number-only. Up to rare a rarity scales one line's size. Past rare a card holds more lines of the same spell: 2 at epic and legendary, 3 at mythical, every line of the spell at ancient and primordial. No number on one card grows past ×3 its common size. The table is in `docs/design/16-builds.md`.
    - All 8 rarities can roll at every rating, by weights. Each rarity rolls less often than the one below. A higher rating moves the weights only slightly toward the top, since higher ratings already give more Elite areas. The odds are tuned with the run sim. No floor. (A cap by rating was drafted first and replaced the same day.)
    - Elite becomes a rarity shift: an Elite area's or a Labyrinth area's offer rolls its rarity, then moves it up. Primordial stays primordial.
    - The spell-changing tier, "legendary" until now, is renamed Covenant, to fit cards as debt notes and to free the name for the rarity. Rules unchanged. The design docs use Covenant; the code still says legendary until a rename node.
    - "Higher ratings pay no more" (fourth round) no longer holds for upgrade rarities.
  - **Seventh round (maintainer, 2026-12-11):** the Guild House is the run's hub. Replaces the Waystations and the road from a boss's field into the next phase.
    - Every phase starts at the Guild House. After the bosses of phases 1 and 2 the party returns there. This matches Aghanim's Labyrinth, where every act starts in the same room, and Diablo 2's town, where the party returns when a mission is settled.
    - The Waystation is removed. A shop has no place in the middle of a dungeon.
    - On each return the Guild House offers the vault, the consumables stall, the item merchant and a full rest. It hires no one: recruiting stays once, before phase 1.
    - Phases 1 and 2 are Guild contracts to regions of the world outside the sealed capital, so their levels and monsters are not bound to the Hollow. The player picks the phase's contract from 2 regions at the fork room.
    - The capital is sealed from the outside, and the bearer is trying to get in. The bosses of phases 1 and 2 each give a key. The two keys open the way into the capital for phase 3.
    - Phase 3 stays the capital's interior, the palace and the tomb, with the Camp before the tomb.
    - Map: the Guild House has 3 exits, one for each phase. On a return, the roads of finished phases are closed.
    - Fork rooms: every area has 1 exit, to a fork room, the same safe room each time. It is the rest point after each area, holds the area's rewards (upgrade offers, the chest, lives) and its 2 roads are the choice of the next area. The phase's first fork room, past the Guild House, offers the 2 regions in phases 1 and 2.
    - The boss of phases 1 and 2 leads to a reward room with something to use that returns the party to the Guild House, such as Diablo 2's portal or a resolution screen.
    - Mercenary selection moves to its own screen before the run, as DotA 2's hero pick. The player confirms 4 mercs, and the run begins at the Guild House, where the party sets up and takes phase 1's road. No recruits stand in the Guild House.
    - Open: the regions themselves, what the keys are, and whether a region can serve either phase. Drafted in `docs/design/17-phases.md`, not settled.
  - **Sixth round (maintainer, 2026-12-10 and 2026-12-11):**
    - Wages and the paymaster are removed. Hiring is free. The Debtor's Chain is removed. Nothing replaces wages as a morale source.
    - Lore: the fall of the kingdom, why its people changed, and the 300-year timeline (`docs/design/10-lore.md`). Cards are debt notes.
    - A merc that stands up has full health and full mana, as in Aghanim's Labyrinth.
    - Merc slots shrink to 4 or 5: 1 weapon, 2 armor, 1 or 2 trinkets.
    - No gear drops: monsters drop gold and cards. The Items road reward becomes Cards.
    - The shop opens only at phase starts and builds DotA-style recipes. Lower tiers have more sockets, as in Ragnarok Online. Uniques are the top of the tree. An item with cards cannot go into a recipe. Cards scale by percent.
    - Removed: quality tiers, affixes, refining, materials, salvage, the Bench, pack weight and the Town.
    - Open: the Major Arcana (phase omens, reversal chosen by the player, replacing shrines) and the Event redesign (no monsters, most choices on one merc). Both are drafted, not settled. The drafts are in `docs/design/19-omens-and-events.md` (written down 2026-12-12).
  - **Fifth round (maintainer, 2026-12-02):**
    - Recruits: the six starting recruits stay random. A party without a Warden must be able to win (`fit-parties`: Vanguard, Ranger, Cleric, Arcanist wins every rating 1 seed).
    - Slingers stay as they are. A party with few ranged mercs loses more often, and picking the party is a decision the player must get right.
    - Cleric legendaries: Chain Mend and Triage, chosen to fit the Cleric's other skills (the maintainer left the pick to the designer).
    - The 2 recruits not hired leave. There is no bench.
    - No desertion. Broken morale weakens a merc, but it stays in the party.
    - The blacksmith in town removes curses, for gold.
    - Every job joins the starting recruit pool. No job is unlocked across runs or recruited mid-run.
    - The Medium's skills work with the souls of fallen monsters instead of raising mercs.
    - The Silence objective is dropped: the game is built on skills, so forbidding them is not fun.
    - No monster rises from a merc body. Restless dead rise only from monster bodies.
    - An item's level comes from its fight area's level.
    - Lore is no longer a road reward. Story text moves to Events, where it comes with a choice.
  - **Labyrinth way in (maintainer, 2026-12-01):** as in Aghanim's Labyrinth, the Labyrinth and a fight stand beside one another. A room may show a single exit on the map, as long as that exit leads to the two choices side by side. Every road into a Labyrinth column enters such a pair, so every path meets the choice and the Labyrinth stays optional.
    - Every merc fall still feeds the Creditor a soul; the per-soul scaling is retuned so a run with many falls stays winnable.
    - Mid-run hiring goes: the party picked at the Guild House is the run's party.
    - Level scale as Aghanim's Labyrinth (maintainer, 2026-12-01): heroes there start at 1 and reach about 30 for the final boss, so the party is strong enough for the last act. Here every fight area and boss grants 2 levels instead of 1 (orchestrator's pick): 1 at the start, 9 at the phase 1 boss, 19 at the phase 2 boss, 29 at the tomb. Kills fill the area's 2 levels by weight. About 28 shards a run, close to doc 16's 24. The per-area level count is a tuning knob for the fit nodes.
  - **Phase 3 columns:** the Waystation stands before column 1, as in phase 2, and is not one of the 8 areas. Fight areas in columns 1 to 6, the Camp in column 7, the tomb in column 8 (maintainer, 2026-12-01).
  - **Encounters:** phase 3 rolls from 16 encounters, the old phase 3 and phase 4 pools together. Nothing is cut. The roll never reads pool size.
  - **Labyrinth:** a kind of map area of its own, as Aghanim's Trap rooms, not an objective any encounter rolls. It stands only in dedicated columns of each phase. Every path through a phase can reach one; taking it stays optional. It always gives the elite-tier offer and the area's level.
  - **Events:** as Aghanim's event rooms. In dedicated columns, a fight area may lead into an Event: that area then has one exit, to the Event, and the Event holds the road choice the area would have shown. No Event is guaranteed. Events keep their per-phase lists.
- Four phases and run length (maintainer, 2026-11-30). Replaces the 3-phase decision of 2026-11-29.
  - **Run length:** a roguelike run of 60 to 90 minutes, not a Diablo 2 run of days. Endless mode is the long play.
  - **Phases:** 1, the outskirts and the approach. 2, the exterior of the capital. 3, the interior of the capital. 4, the main setting, which ends at the Creditor. The four old layers (the Marches, the Rift Road, the Drowned Undercroft, the Sunken Crown) become material for area themes, not phases.
  - **Legendaries:** a story run gives 4: 1 at the start and 1 each for the bosses of phases 1 to 3, so a build like 3-0-1-0 is possible. This replaces the Story count of 3.
  - **Themes, as Aghanim's Labyrinth:** each area has a theme that decides its enemy group, its terrain look and its layout. Each phase has an overarching theme that its area themes belong to.
  - **Bosses:** all 12 stay. Each goes to the phase it fits, 1 to 3. Phase 4 has only the Creditor.
  - **Fit for the final boss:** a run simulation decides whether the party reaches the Creditor levelled enough to beat it. If not, areas per phase or merc scaling (experience, monster levels) change until it is, within the run length. fit-final measures and proposes; the maintainer picks.
  - **Fit target (maintainer, 2026-11-30):** every run must be beatable with correct decisions. A seed the sim's best picks cannot beat is a bug in the game or the sim, not bad luck.
  - **Bearer in the sim (maintainer, 2026-11-30):** the bearer gets no scaling of its own. A run where the bearer dies means the sim's mercs failed to protect it, and the sim must be fixed. The bearer does not scale because it gains no battle experience; the mercs are the ones who mature (lore). Beating every seed is not the bar for the game's tools: a seed the sim loses must be replayed from the failed area with other choices before it counts as unbeatable (maintainer, 2026-12-01).
  - **Monster pairs (maintainer, 2026-11-30):** each area's theme fields one pair: a large monster (close to a mini-boss) and a small one (summons, the usual spawns), as in Aghanim's Labyrinth.
  - **Pairs are exclusive (maintainer, 2026-11-30):** a theme is an encounter, as in Aghanim's Labyrinth. Each phase has 8 encounters, so 32 encounters and 64 monsters. A monster belongs to exactly one encounter's pair and appears nowhere else. Each monster's stats are written for its phase. There is no depth scale; within a phase only the threat budget rises.
  - **Encounter variety (maintainer, 2026-11-30):** encounters roll per area, so no phase always opens on the same one. The long-term goal is to grow each phase's encounter pool, as Aghanim's Labyrinth does. Design the roll so more encounters can be added without changing it.
  - **Difficulty rating (maintainer, 2026-11-30):** a player-chosen rating from 0 to 8, Rating 1 is the default and is unlocked at the start. Rating 0 is an easy mode. Each rating keeps every change of the ratings below it, and each step must add a change no player can skip (a trap change alone does not count). Rules draw on Aghanim's Labyrinth ascension levels. Design in a new doc before any build.
  - **Experience per area (maintainer, 2026-11-30):** clearing an area grants one level, so an area with only traps still levels the party. Only fight areas grant a level: Camps, Events and Towns do not. The area's level requirement is split over its monsters, with a bigger share for the large ones, so killing every monster also fills exactly one level. A failed Escort keeps this: the refugees' loss costs the chest and the upgrade offers, not experience. Kills in the area keep paying after the failure, and killing every monster the area rolled still fills the level (maintainer, 2026-12-01).
  - **No monster levels (maintainer, 2026-11-30):** monsters have no level. Their strength comes from depth (phase and column) and the rating, and experience never depends on a monster's level. Doc 18's monster level table is replaced.
  - **Traps at rating 7 (maintainer, 2026-11-30):** traps deal 100% of max HP from rating 7. This replaces the 2026-11-29 "40%, no instant kill" rule for ratings 7 and 8 only.
  - **Elite areas without mini-bosses (maintainer, 2026-11-30):** an Elite area fields no mini-boss. Its harder monsters (elite affixes, the extra large pack and area effect) are the challenge.
  - **Saved rating (maintainer, 2026-11-30):** keeping the highest open rating between runs is not meta progression, since it gives no power.
- Upgrade tiers (maintainer, 2026-11-29), as Aghanim's Labyrinth's Scepter Shards. Replaces the elite upgrades, their sources and the one-upgrade-per-spell rule of build model B. Spells, innates and shards stay.
  - **Level:** each merc level gives 1 shard, +1 rank to a spell the player picks, as now.
  - **Common:** a small scaling line on one spell, such as more damage or a shorter cooldown.
  - **Elite:** a scaling line about twice a common.
  - **Legendary:** changes what the spell does. It raises the spell's own idea to the size of the area, the party or a system that fires by itself, or links the spell to the merc's other spells. A legendary that is only a number is not allowed. The Labyrinth removed its number-only legendaries (Quick Slide, Reverse Polarity Radius).
  - **Sources:** clearing a level opens the choice by itself, then the level's chest drops. A Fight area, the Vault objective included, gives a common. An Elite area and the Labyrinth objective give an elite. The Labyrinth objective counts as the trap level because it is the only level with no enemies. Clearing a boss gives a legendary. Waystations and the Mastery road reward no longer give elite upgrades.
  - **Picks:** every living merc picks its own, at every tier. Each offer is 3 cards, pick 1.
  - **Pool:** every common and elite offer holds at least 1 card for a spell that has a legendary. Each spell with a legendary pulls equally. Legendaries stack on one spell, and building one spell is the intended play. Spreading them weakens the pool's pull.
  - **Scaling:** commons and elites stack with no cap.
  - **Story count:** superseded by "Four phases and run length": 4 legendaries, from the start and the bosses of phases 1 to 3.
  - **Labyrinth objective:** its traps deal 40% of max health, up from 12% and 22%, so two hits put down a merc or the bearer. The warnings stay, so the trap level is a test of reading them. Not an instant kill, as in the Labyrinth: a merc's death is permanent and the bearer's ends the run (orchestrator's call, 2026-11-29).
  - **Waystation:** it is the Labyrinth's Rest room, not an event room. It keeps the party vault (the paymaster is gone, 2026-12-10), and gains a consumables stall and maybe an item seller. It offers no upgrades (2026-11-29).
  - **Road rewards:** they match the Labyrinth's room rewards (Gold, Items, Life), which are separate from the shard. The Mastery road reward is dropped, since the Labyrinth's room rewards hold no upgrade. Signposts still show each area's objective and reward. An Elite area doubles its road reward and gives an elite instead of a common, as the Labyrinth's Elite Challenge rooms do (2026-11-29).
  - **Balance:** a naive run simulation (a whole run headless, picks made automatically, wins and deaths per phase over many seeds) gauges difficulty first. Per-rank gains and tier sizes are tuned from it.
  - **Legendaries approved (2026-11-30):** 3 per spell, in `docs/design/16-builds.md#covenants`. The base spells stay as doc 16 has them. Each no-damage spell has one damage legendary. The maintainer judges the rest in play.
  - **Nodes (2026-11-30):** ut-rules (the rules, `contracts/builds.md` v3), ut-offers (offers on clear, boss and run start; Mastery and Waystation offers removed), trap-damage, ws-stall, tier-lines (the common and elite lines in doc 16), one `<job>-tiers` node per job, and four-phases (outline; renamed from three-phases on 2026-11-30). run-sim's `pickUpgrades` switches to `offerTier` once ut-rules lands.
  - **Lines unreviewed:** the maintainer does not review the common and elite lines before play (2026-11-30). They judge them in a run.
  - **Gate reopened:** the seven jobs' skill sets did not pass the maintainer's review. builds-design reopens. The legendaries are redrawn and the maintainer reviews the skills again before more job work.
- builds-design gate approved (2026-10-27): the seven jobs of doc 16, with mana costs, cooldowns and 20 new upgrades. Hazard Pay, Paid in Full, Haggler, Backstab and Night Eyes are dropped. If the Arcanist's element choice proves hard, split Fire and Frost into separate jobs or rework the elemental damage calculation.
- Arcanist shape (debate, 2026-11-03, `debate/debate.md`): keep one Arcanist with Fire and Frost and Elemental Sense. The split into one-element jobs stays the fallback only if the Elemental Sense test fails; later one-element jobs come through mj-new-jobs-design with their own spells.
- Clearing groups (2026-10-27): every job can help clear a pack, but for the Duelist and the Warden only through an elite upgrade. Doc 16 gives every spell a mana cost and a cooldown, and roster-balance measures what each job's spells add over basic attacks.
- Wave-2 readings (designer, 2026-11-04): Living Shield makes the Warden take 40% of a shared hit, the bearer's share unchanged, the Warden's part becomes Ward capped at 50% of max health. Retaliate answers only foes in melee reach. Thunderhead is a Charged Arrow patch that bolts only Shocked enemies. The Mastery chest is always 3 cards and its bonus is +1 shard to the merc picked. Waystations offer in phases 2 to 4 only.
- Balance (designer, 2026-11-04): the 1.5x spell impact limit for the Ranger and the Arcanist stays. Heal, Crush, Charged Arrow, Interpose and the Storm chain keep the game's numbers over doc 16's; doc16-sync updates the doc.
- More jobs: since a job is cheaper to make in this model, design new jobs beyond docs 09 and 12 (mj-new-jobs-design).

## Open questions

- Areas per phase: 5, superseding 8 (see "5 areas a phase", 2026-12-01).
- Shards per merc level, or a party pool? Per merc level for now. Revisit if levels move to stage clears (one level per cleared stage). Blocks nothing.

## Gates

- builds-design: the user approves the seven jobs' spells and upgrades before job-registry starts. Reopened 2026-11-29: the maintainer reviews the skills again under the upgrade tiers. Passed 2026-11-30 for the legendaries; the lines are judged in play.
- job-registry: review the job-def contract before the job nodes fan out.
- roster-balance: play a run with the new offers before closing starting-jobs.
- mj-new-jobs-design: the user picks which new jobs enter the plan.
- phase-themes: approved by the maintainer as written (2026-11-30), `docs/design/17-phases.md`. Its two open choices stay open: theme names on the map and signposts, and Ritual in the Necropolis.
- difficulty-design: approved by the maintainer as written (2026-11-30), `docs/design/18-difficulty.md` with the revised `docs/design/17-phases.md`. Open choices take the doc's defaults: the threat budget restarts each phase, and mini-bosses stand only in their base monster's encounter. Stats and new monsters are first guesses for the sim to tune.
- Wave start (maintainer, 2026-11-30, "begin"): the encounter and rating contracts are approved with their readings (encounters open from column 2 or earlier are open from column 1; Silence rooms pick from every encounter open at their column; trap damage below 40% scales by `trapShare / 0.4`). Areas per phase stay 8. The map and signpost show the encounter name, as doc 18 says.
- fit-final: the maintainer picks areas per phase or a scaling change from its report before four-phases is refined.
- Every milestone end: review the refined briefs of the next milestone before its first wave.
