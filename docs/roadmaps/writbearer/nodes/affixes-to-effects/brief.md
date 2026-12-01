---
id: affixes-to-effects
title: "Monster modifiers become area effects"
status: done
priority: must
type: refactor
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: L
risk: medium
spike: false
verify: pnpm vitest run test/sim/affixes-to-effects.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 281700
owns:
  - src/content/affixes.ts
  - src/content/minibosses.ts
  - src/gen/stage/affix-roll.ts
  - test/sim/affixes-to-effects.test.ts
  - docs/roadmaps/writbearer/nodes/affixes-to-effects/
shared:
  - src/game/alarms.ts
  - src/game/game/tick.ts
  - src/game/stage-spawn.ts
  - src/game/objective.ts
  - src/gen/stage/waves.ts
  - src/gen/stage/bosses.ts
  - src/gen/loot.ts
  - src/render/draw/labels.ts
  - test/sim/monster-stats.test.ts
reserves: []
provides: []
depends_on:
  - on: area-effects
    kind: hard
    why: the 20 effects and their roll must exist before the old modifier rolls are removed
  - on: phases-core-3
    kind: hard
    why: removes the affixes field of Phase in src/gen/layers.ts, which that node rewrites
---

# Monster modifiers become area effects

## Goal

Stop rolling monster modifiers. Area effects are the only modifier system (`GOAL.md`, third round). Give each mini-boss a skill of its own in place of its fixed modifier. Define the elite large monster, which keeps today's elite stat boost and gets a floor label. Replaces `no-affixes`.

## Context

- Source: `reviews/three-phases-impact.md`, section "Monster modifiers (affixes become area effects)"; doc 18 "Mini-bosses", "Elite areas", "Area effects"; doc 13 "Mini-bosses".
- Remove the rolls: `src/gen/stage/packs.ts`, `src/gen/stage/waves.ts`, `src/gen/stage/affix-roll.ts` (delete), `src/gen/stage/bosses.ts`, `src/gen/layers.ts` (the `affixes` field of `Phase`, unused since `phases-core-3`), `src/gen/loot.ts`. Spawn no longer calls `giveAffixes` (`src/game/alarms.ts`, `src/game/game/tick.ts`, `src/game/stage-spawn.ts`, `src/game/objective.ts:463`). Horn posts stay with the Alarmed mutator. The Herald is dropped.
- `src/content/affixes.ts` (`AFFIXES`, `AFFIX_NAME`, `SHARED`): the working code already moved to `area-effects`, which builds all 20 effects, including Enchanted, Multishot, Bound and Teleport. The impact list gave those four to this node. They moved to `area-effects` because its deck holds all 20 from the start. Delete what is left here.
- `src/content/minibosses.ts`: mini-bosses carry fixed modifiers. Replace each with a skill of the mini-boss. The mini-boss keeps its other skills. Area effects act on it like on any monster.
- Elite large monster: the large monster of an Elite area's farthest boss spot, and the lair's large monster from column 3. It has today's elite stat boost, a floor label, and weighs 5 more for experience.
- `src/game/save.ts`, `src/render/draw/labels.ts`: drop the modifier field. Old saves ignore it. Labels show area effects and the elite floor label.
- `src/content/items.ts` and `src/sim/item.ts` mention "affix". Item affixes are another system and stay.
- Contract `area-spawn`: `affix-roll.ts` leaves. `no-endless` records the change in `contracts/area-spawn.change-request.md`.

## Steps

- [ ] Remove the affix rolls and calls.
- [ ] Replace each fixed mini-boss modifier by a skill, one test each.
- [ ] The elite large monster and its label.
- [ ] Drop saved fields. Delete `src/content/affixes.ts` and `src/gen/stage/affix-roll.ts`.
- [ ] Add a changeset (`patch`).

## Acceptance

- [ ] No monster, pack, wave or boss spawns with a rolled modifier at any rating (`test/sim/affixes-to-effects.test.ts`).
- [ ] Every mini-boss has a skill where it had a fixed modifier and still spawns (test).
- [ ] An elite large monster has the elite boost and a floor label, and weighs 5 more (test).
- [ ] `grep -rn "giveAffixes\|AFFIXES" src` finds nothing.
- [ ] A save from before the change loads (test).
- [ ] `pnpm vitest run test/sim/affixes-to-effects.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Many files, mostly removals, plus mini-boss skills. Coupling high. L.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- `be-minibosses` builds the nine missing mini-bosses with skills, not modifiers.
