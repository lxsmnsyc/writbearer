---
contract: builds
from_version: 5
to_version: 6
requested_by: orchestrator
date: 2026-12-12
---

# Change request: builds v6

From `GOAL.md` "Eighth round" and `docs/design/16-builds.md` "Rarity tiers", both settled by the maintainer on 2026-12-11.

- `Tier` loses `'common'` and `'elite'`; the spell-changing tier is `'covenant'` (covenant-rename).
- New `Rarity`: common, uncommon, rare, epic, legendary, mythical, ancient, primordial. A card is a spell, a rarity and its line ids. Scale per rarity as the doc's table; no number past ×3 its common size (upgrade-rarities).
- Offers roll each card's rarity by weights from the rating; Elite and Labyrinth offers shift up one.
- Affects: covenant-rename, upgrade-rarities, every `<job>-tiers` line table (read only), run-sim `pickUpgrades`.
