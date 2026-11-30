# Wave report: upgrade tiers (2026-11-30)

Landed in PR #37: trap-damage, tier-lines, ut-rules, run-sim, ut-offers, the seven `<job>-tiers` nodes and run-sim-tiers.

## What changed in the plan
- builds contract went to v4 (link helpers moved to `src/sim/links.ts`, change request from vanguard-tiers) and v5 (v2 helpers deleted).
- run-sim-tiers was added mid-wave to switch the simulation to the tiers and collect dead code left by the job nodes.

## Lessons for job nodes
- Lines on the same number must be summed in one wrapper per spell. Four of seven job reviews found max-or-double readings.
- Legendaries fold in pick order; every wrapper calls the inner `release`. Test all 3 legendaries in more than one order.
- Upgrade ids are global across jobs. Prefix them by job.
- `isLinkedCast` is true for every link into a spell; it cannot mark one legendary's own repeats.

## Results
- run-sim-tiers: mercs reach each boss 2 to 4 levels below it; no run reaches the final boss at 6, 8 or 10 areas per phase. Areas per phase for three-phases cannot be read from this until levels or monster scaling change.

## Open for the maintainer
- Base Duel binds bosses; doc 16 says only Kingslayer does.
- Opening resets Rush's cooldown instead of firing Rush.
- Grounding lays its snare in an enemy's path, not where the kill was.
- Wrath strikes for the healed amount instead of casting Smite.
