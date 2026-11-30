# Log: tier-lines

- 2026-11-30: Started on `docs/tier-lines`, reset to `batch/writbearer`. No Lines tables existed (count 0).
- Read rank-1 numbers from `src/content/vanguard.ts`, `ranger.ts`, `cleric.ts` and `src/content/jobs/*/spells.ts`. Code differs from doc 16 for Heal (40 + 20r, not 10r), Crush (10 mana, 6 s) and Charged Arrow (3.5 s). The lines use the code's values.
- Sizing: one common is 10% of the rank-1 value for Vanguard, Warden, Sellsword and Cleric, 8% for Ranger, Duelist and Arcanist. An elite is twice a common. Cooldown and mana lines take a share of what is left, so they never reach 0.
- Added a rule beside (damage): a line marked with a legendary's name grows a number only that legendary has, and is offered only once the spell holds it. Needed so that legendaries with fixed numbers (Oathbound's 6 tiles, Hound's 70%) have a line.
- Wrote 7 `#### Lines` tables. 28 spells, 3 to 5 commons and 2 to 3 elites each.
- check_prose: no errors in the new text. 18 errors remain in older text ("magic", "synergy", "unlocks"), not mine to rewrite.
- Self-review round 1: checked every legendary against a line. Fixed Shield Wall wording ("magic" flagged by the checker, and "from the front" missing on the elite) and two name clashes (Fault, Long Ground). Round 2 not needed.
