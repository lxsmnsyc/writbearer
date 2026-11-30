# Outcome: difficulty-design

## Built

- `docs/design/18-difficulty.md`: monster pairs for all 32 encounters (64 distinct monsters), 16 area effects (12 on every enemy, 4 on large monsters), the rating table 0 to 8 with opening rules, experience per fight area, and monster strength by stat bands per phase (second fix round, 2026-11-30: no depth scale).
- `docs/design/17-phases.md`: "Area themes" becomes "Encounters". 8 encounters a phase: the 5 approved themes with their names, looks and layouts, and 3 new ones. Each row names its pair. The roll keeps an encounter off a walked path twice and off one column twice, and never counts the pool.
- `docs/design/13-bestiary.md`: "Monsters for the pairs" rewritten: large and small rules, 39 rows in "New monsters" (7 from the first draft, 32 new), each with an art row on an existing rig. The mini-boss line names the base monster's encounter and stats.
- `docs/design/15-director.md`: the strength signal line no longer names the depth scale.

## Decisions taken in doc 18

- **Encounters added:** phase 1 Carrion Field, Tithe Barn, Mill Weir. Phase 2 Ember Kilns, Signal Towers, Plague Pits. Phase 3 Cistern, Scriptorium, Hollowed Market. Phase 4 Royal Kennels, Armory, Reliquary.
- **Pairs:** 20 built monsters, 12 designed in doc 13 and 32 new. The Tithe-Taker moves to phase 1. The Hollow soldier serves only the Rim, the Husk only the Burned Village.
- **Left out:** Horn-Bearer and horn posts (Alarmed mutator, Horn of the Road), bosses, the Creditor, mini-bosses.
- **Stat bands:** health 40 to 220 small and 500 to 900 large in phase 1, times 1.5, 2 and 2.5 in phases 2 to 4. Attack times about 1.35, 1.7 and 2.05. Accuracy and evasion +6 a phase. Armor +20 a phase.
- **Budget:** `areaBudget` takes the column within the phase, 24 to 60. It restarts each phase.
- **Bosses:** health 3000 to 5000, 5000 to 7500 and 7000 to 10000 by phase. The Creditor: 12000 health, attack 80 to 95, 60 armor, accuracy 40, evasion 32.
- **Endless:** phase n repeats phase ((n − 1) mod 4) + 1, times `(L(n) + 9) / (L(r) + 9)` with `L(p) = 4 + 6p`.
- **Mini-bosses:** stand only in the encounter of their base monster (open choice).

## Deviations

- None from the fix round's brief.

## Stubs left

- None. "Open choices" in doc 18 lists 12 choices.

## Gotchas

- `src/game/game/tomb.ts` sets the Creditor at `monsterLevel + 2`. Doc 18 gives it fixed stats.
- `spawnMonster` takes a level today. Doc 18 writes stats per phase and passes only the endless multiplier.
- `src/game/game/smith.ts` reads `monsterLevel` for the craft item level. It needs an item level from phase and column.
- `ELITE_FROM` and `areaBudget` read the global area index today. Doc 18 reads the column within the phase.
- The Ossuary Priest's raise, the Siege Captain's banner, the Blight Mound and the Hollowed Noble change to name their own small monster.
- Boss summons (Brood Mother's mites, `Gatekeeper`'s soldiers) stay as part of the boss.
- Area effects and rating 3's extra Elite draw after the encounter roll in the `map` stream (`src/gen/CLAUDE.md`).

## Proposed learnings

- None.

## Verification

- `check_prose.py docs/design/17-phases.md docs/design/18-difficulty.md`: 0 errors, 10 warnings (long sentences and semicolons; the semicolon on doc 17 line 260 is from before).
- Docs 13 and 15: no errors on lines this round wrote. Doc 13 keeps old errors ("magic", "Gatekeeper").
- No code changed, so no test run.

## Size

- Estimated M, actual M (L for the second fix round alone).
- Risk estimated low, measured low.
