# Log: fit-final

- 2026-11-30: started. Branch feat/fit-final reset to batch/writbearer. Read the run-sim-tiers outcome from git (7e80138), its folder is archived.
- Plan: --final plays the tomb as the last phase's boss area, Creditor at monsterLevel(phases x 8) + 2 under the growth curve (36 for 4 phases, 28 for 3). Levers as sim-only overrides: xp scale, curve exponent, monster growth (re-level spawned monsters after enterStage), areas.
- Built --final (playFinal: tomb, walk to the sarcophagus, reveal with run souls, Creditor drinks the pack below 40%), levers xp/curve/growth/creditor, 4-merc parties (--parties four). Tests: 8 pass.
- Orchestrator: 4 phases is the main case (GOAL "Four phases and run length", 60 to 90 min). 3 phases kept as a comparison row only.
- Wave 1 started: 4 baseline sets (3 and 4 phases, both picks, all 11 parties) and 8 single-lever sets (4 phases, focus, 4-merc parties).
- Wave 1 done (12 sets). No single lever in the brief's range brings a 4-merc focus party to the Creditor in a third of runs: best is xp x2 (1 of 128 runs reached, lost at the 300 s cap, mercs L29 vs 36). Phase 2 areas are the wall (66% enter, under 10% reach its boss). Bearer stays L1 199 hp all run; a third of losses are the bearer.
- growth also lowers XP (kill XP is per monster level), and the threat budget (areaBudget) still rises with index, so flatter levels barely help.
- Wave 2 started: stronger singles (xp 3, 4; curve 1.2, 1.0; growth 0.25), pairs, and 3 phases with the Creditor at 36.
- Phase 2 wipes come from attrition: the sim heals only at Camps, has no Life road rewards, loot or potions, and the Waystation does not heal (src/game/game/station.ts heals only at Camps). Even at --threat 0 parties wipe in phase 2.
- Added sim-only levers --threat (director scale on the budget growth) and --rest (full heal before every area, an upper bound). Trace now names the aware monsters left on a wipe.
- Wave 2 and 3 done. Strong singles (xp 3, 4; curve 1.0; growth 0.25) reach the Creditor in 2 to 4% of 4-merc runs, and beat it in most that reach it. --threat hurts (fewer kills, less XP) and never passes. --rest is the biggest single change (5% reach); rest + xp 2 reaches 16% and beats 15 of 20.
- Wave 4 started: rest with xp 3, 4, xp 2 + growth 0.75, xp 2 + curve 1.3, growth 0.5, areas 10, curve 1.3.
- Waves 4 and 5 done. Passing: rest + xp 4 (36%, 46 of 46), rest + xp 3 + curve 1.4 (37%), rest + xp 3 + curve 1.3 (49%). Near: rest + xp 3 + growth 0.75 (42 of 128, 1 short).
- Fast check: typecheck and lint pass; pnpm test 3 timeouts under load 11 from other processes, pass alone with --testTimeout 60000. Outcome written.
