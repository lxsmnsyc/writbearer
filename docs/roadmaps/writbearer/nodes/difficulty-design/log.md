# Log: difficulty-design

- 2026-11-30: branch `feat/difficulty-design` reset to `batch/writbearer` at cdbffc0.
- Read GOAL.md decisions, the brief, docs 01, 13, 15, 17, fit-final's outcome, and the `gs-mutators` and `gs-phase-modifiers` briefs.
- Code read for numbers: `src/gen/stage/packs.ts` (`THREAT`, `FACTIONS`, `areaBudget`, `AFFIX_COUNT`, `monsterLevel`), `src/sim/progress.ts` (`killXp`, `xpToNext`), `src/game/game/listeners.ts` (`shareXp`), `src/sim/stats.ts`, `src/content/minibosses.ts` (`MINI`), `src/game/game/tomb.ts` (Creditor at monster level + 2), `src/gen/graph.ts` (7 area columns and the boss column, Camp always in column 7).
- Pairs: 20 distinct large monsters. 10 built monsters made large, 3 designed ones (Drowned Wailer, Chain Warden, Rift Vulture), 7 new. Small monsters repeat across phases.
- Levels: typical path is 5 fight areas and the boss a phase. Monster level set 3 under the typical merc level, the director's strength norm.
- Creditor set at 30, typical merc level at the tomb plus 2.
- `check_prose.py` on doc 18: no errors, 1 long-sentence warning (a line of numbers). Docs 13 and 01 have errors only on lines from before this node.

## Fix round, 2026-11-30

- Branch `feat/difficulty-design` reset to `batch/writbearer` at 38a1c60. Read the four newest GOAL.md decisions: no monster levels, traps at rating 7, Elite areas without mini-bosses, saved rating.
- Code read: `src/sim/stats.ts` (level raises max HP, accuracy, evasion, soft defense, not attack), `src/content/spawn.ts` (`spawnMonster` takes a level), monster templates (`hpPerLevel` about 9% of `baseHp`), merc jobs (max HP grows about 7% of the level 5 value a level), `src/game/stage.ts`, `src/game/game/smith.ts` and `src/game/game/tomb.ts` (`monsterLevel` callers).
- Monster level table replaced by a depth scale: health `1 + 0.10 × step`, attack `1 + 0.07 × step`, hit and guard (accuracy, evasion, soft defense) `1 + 0.06 × step`. Steps follow the first draft's monster levels less 2, so the matchup with the typical mercs stays.
- Bosses: one fixed scale a phase (steps 6, 12, 18). Tomb monsters step 23. The Creditor step 25, balanced for four level-28 mercs.
- Elite areas: no mini-boss, no champion. The farthest boss spot takes an elite large monster. Mini-boss experience weight removed. A mini-boss in an ordinary fight weighs as an elite large monster, 10.
- Pilgrim Road pair: Cantor and Penitent Slinger. Docs 13 and 17 updated.
- Traps at 100% from rating 7 and the saved rating moved to a new "Settled" section.
- Docs 13 and 15: lines from the first round that named monster levels now name depth. Doc 13 mini-bosses gain one line.
- `check_prose.py` on doc 18: 0 errors, 1 warning on a line from the first round.

## Fix round 2, 2026-11-30

- Branch `feat/difficulty-design` reset to `batch/writbearer` at 372ce92 (the coordinator's GOAL.md update: "Pairs are exclusive" with 8 encounters a phase, "Encounter variety").
- Doc 17: "Area themes" renamed "Encounters". 12 new encounters, 3 a phase. The roll: no encounter twice on any path into a room, none twice in a column, fallback puts back the column rule then the path rule. It never counts the pool.
- Doc 18: 32 pairs, 64 monsters. Every built monster but the Horn-Bearer is used, plus the 12 designed. 32 new.
- Depth scale removed. Stat bands per phase from merc growth: Sellsword health about 24 a level, accuracy and evasion 1 a level, `hitChance = 80 + accuracy − evasion`, armor through `hardDefense` with `ARMOR_SCALE` 4000.
- Budget: `areaBudget` restarts each phase, column-based.
- Endless multiplier `(L(n) + 9) / (L(r) + 9)`, which tracks a merc's health and evasion.
- Doc 13 "Monsters for the pairs" rewritten. Doc 15 strength signal line fixed.
- `check_prose.py` on docs 17 and 18: 0 errors.
