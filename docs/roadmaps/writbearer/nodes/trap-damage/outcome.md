# Outcome: trap-damage

## Built

- `SPIKES.share` and `VENT.share` in `src/game/hazards.ts` are 0.4.
- `test/game/hazards.test.ts`: for spikes and vents, a full-health bearer survives one hit at 60% and is down after the second.
- `docs/design/14-gauntlets.md` trap table gives 40% for both.
- Changeset `.changeset/trap-damage.md` (patch).

## Deviations

- Edited `test/gen/objective.test.ts` (not in `owns`): its spike test asserted 12%; now 40%.

## Stubs left

- None.

## Gotchas

- Arrows (10%), blade (14%) and falling floor (10%) keep their shares; the brief names only spikes and vents.

## Proposed learnings

- None.

## Verification

- `pnpm typecheck`, `pnpm lint`, `pnpm test` (100 files, 913 passed): pass.

## Size

- Estimated S, actual S.
- Risk estimated low, measured low.
