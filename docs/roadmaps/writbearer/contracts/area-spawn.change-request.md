# Change request: area-spawn v2 to v3

- From node: no-endless
- Status: open

## Problem

The decisions of 2026-12-01 in `GOAL.md` ("Three phases, act 3 style", with its third and fourth rounds) and docs 17 and 18, which are settled. The contract lists the `endless` spawn step and its multiplier, and a moved `affix-roll.ts`. Endless is dropped, and monsters roll no affix after `affixes-to-effects`.

## Proposed change

- Remove `endless` from `AREA_SPAWN_STEPS`, so the order is `large`, `rating`, `effects`, `xp`.
- Remove the Behavior line "The `endless` step multiplies by the monster's own phase" Keep `MonsterOptions.atAreaPhase`: Events and alarms use it to move a monster to the area's phase (`src/content/events.ts`, `src/game/alarms.ts`). no-endless removed only its `repeatOf` call.
- Record that `affix-roll.ts` (`rollAffixes`, `AFFIX_COUNT`) is deleted by `affixes-to-effects`. This node edits only the line in the contract.
- The `effects` step applies the area's effects to every monster, and to the boss and the Creditor.

## Affected nodes

Used by large-monsters, rating-rules, area-effects, area-xp, affixes-to-effects and creditor-retune.

## Workaround in place

None. The node waits for the request to be accepted.

## Decision

<Filled in by the orchestrator: accepted or rejected, and why.>
