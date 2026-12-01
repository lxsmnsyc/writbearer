---
id: trap-field-gate
title: "The trap field only in stone encounters"
status: done
priority: must
type: feature
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: S
risk: low
spike: false
verify: pnpm vitest run test/gen/trap-field.test.ts test/game/hazards.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 82236
owns:
  - src/gen/stage/hazards.ts
  - test/gen/trap-field.test.ts
  - docs/roadmaps/writbearer/nodes/trap-field-gate/
shared:
  - test/game/hazards.test.ts
  - test/gen/__snapshots__/stage-snapshot.test.ts.snap
reserves: []
provides: []
depends_on:
  - on: encounter-roll-16
    kind: contract
    via: encounter
  - on: rating-rules
    kind: contract
    via: rating
---

# The trap field only in stone encounters

## Goal

Roll the trap field (pressure plates and pits) only in stone encounters. The rating's trap damage covers its traps.

## Context

- Source: doc 17 "Settled", "Trap field"; doc 18 "The rating", "Details" (Traps); `reviews/three-phases-impact.md`, the `src/gen/stage/hazards.ts` row.
- `src/gen/stage/hazards.ts`: `FIELD_CHANCE = 0.45` applies to every open fight that is not a Vault. Roll it only in the Cliff Terraces, Chasm Bridges, Ember Kilns, Barracks, Armory, Throne Halls, Royal Crypts and Reliquary, at 45%. The stage carries its encounter (`Stage.encounter`).
- Trap damage: `rating-rules` scales the shares in `src/game/hazards.ts`. This node checks that the field's plates and pits use them, and changes nothing there if they do.
- The Vault's ring and the Labyrinth area's traps are the other traps and follow the same shares.

## Steps

- [ ] Gate the roll by the encounter's id.
- [ ] Check the trap shares reach plates and pits.
- [ ] Update the stage snapshot.
- [ ] Add a changeset (`patch`).

## Acceptance

- [ ] In the 8 stone encounters about 45% of fights hold a trap field; in every other encounter none does (`test/gen/trap-field.test.ts`, over many seeds).
- [ ] A pressure plate takes 40% of max health at rating 1 and 100% at rating 7 (test).
- [ ] `pnpm vitest run test/gen/trap-field.test.ts test/game/hazards.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

One gate in one file and its test. S.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
