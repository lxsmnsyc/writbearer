# Log: difficulty-design

- 2026-11-30: branch `feat/difficulty-design` reset to `batch/writbearer` at cdbffc0.
- Read GOAL.md decisions, the brief, docs 01, 13, 15, 17, fit-final's outcome, and the `gs-mutators` and `gs-phase-modifiers` briefs.
- Code read for numbers: `src/gen/stage/packs.ts` (`THREAT`, `FACTIONS`, `areaBudget`, `AFFIX_COUNT`, `monsterLevel`), `src/sim/progress.ts` (`killXp`, `xpToNext`), `src/game/game/listeners.ts` (`shareXp`), `src/sim/stats.ts`, `src/content/minibosses.ts` (`MINI`), `src/game/game/tomb.ts` (Creditor at monster level + 2), `src/gen/graph.ts` (7 area columns and the boss column, Camp always in column 7).
- Pairs: 20 distinct large monsters. 10 built monsters made large, 3 designed ones (Drowned Wailer, Chain Warden, Rift Vulture), 7 new. Small monsters repeat across phases.
- Levels: typical path is 5 fight areas and the boss a phase. Monster level set 3 under the typical merc level, the director's strength norm.
- Creditor set at 30, typical merc level at the tomb plus 2.
- `check_prose.py` on doc 18: no errors, 1 long-sentence warning (a line of numbers). Docs 13 and 01 have errors only on lines from before this node.
