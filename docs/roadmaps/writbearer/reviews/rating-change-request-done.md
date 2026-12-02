# Change request: rating v1 to v2

- From node: rating-rules
- Status: done (applied in rating v2 by rating-rules)

## Problem

The decisions of 2026-12-01 in `GOAL.md` ("Three phases, act 3 style", with its third and fourth rounds) and docs 17 and 18, which are settled. This contract is still a draft. It lists 16 area effects, `extraAffix`, no lives, a `parseRating` rule for a locked rating and an endless unlock rule. Doc 18 now has 20 effects, lives by rating, an extra effect on Elite areas at rating 6 and a locked-link rule.

## Proposed change

- `AreaEffectId` has 20 ids. Add `enchanted`, `multishot` (every enemy) and `bound`, `teleport` (large monsters only). The every-enemy list is 14 ids and the large-only list is 6.
- Replace `extraAffix` by `extraEffects: number`: 0 below rating 6, 1 from 6 (Elite areas roll 1 more area effect than Fight areas, on top of the Elite's usual extra one). Replace "extraAffix" in the Purpose and in rating-gen's use.
- `fightEffects` is per Fight area. There is no Ambush area.
- Add `lives: number`: 4, 3, 3, 2, 2, 1, 1, 1 and 0 for ratings 0 to 8 (`merc-lives` reads it).
- `bossEffect` from rating 7 covers the Creditor (`creditor-retune` applies it in `reveal`).
- `campHeal` is read by the Camp Event (`event-nodes`).
- Unlocks: remove "endless opens nothing". A seed link whose rating is not open plays at the highest open rating (`rating-ui`).
- `trapShare` covers the Labyrinth area's traps, the Vault's ring and the trap field (`trap-field-gate`).
- Contract test: `lives` for every rating.

## Affected nodes

Used by area-effects, rating-gen, rating-ui, merc-lives, creditor-retune, trap-field-gate, event-nodes and fit-story.

## Workaround in place

None. `rating-rules` applies it while the contract is still a draft, before it freezes the contract.

## Decision

<Filled in by the orchestrator: accepted or rejected, and why.>
