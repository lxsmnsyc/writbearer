---
id: gen-timeouts
title: Stage-generation tests time out at 5 s
status: done
priority: must
type: fix
milestone: hub-items
size: S
risk: low
verify: pnpm vitest run test/gen/encounter-looks.test.ts test/gen/pair-packs.test.ts
exclusive: []
added: 2026-12-12
spent: 64000
owns:
  - test/gen/encounter-looks.test.ts
  - test/gen/pair-packs.test.ts
  - test/gen/wave-reach.test.ts
  - test/gen/labyrinth-area.test.ts
  - docs/roadmaps/writbearer/nodes/gen-timeouts/
shared: []
provides: []
depends_on: []
---

# Stage-generation tests time out at 5 s

## Goal

5 tests fail on the batch base by timeout: 3 in `test/gen/encounter-looks.test.ts`, 2 in `test/gen/pair-packs.test.ts`. Run alone with other agents busy, each took 7 to 13 s against the 5 s limit (run-sim-replay log, 2026-12-12). Measure on an idle machine; then make them fit (fewer seeds or stages per test, a shared generated fixture, or a per-test timeout with a reason), or speed up the generator if a profile shows a regression.

The loot-gold-cards worker also saw `test/gen/wave-reach.test.ts` time out, alone too. Include it. `test/gen/labyrinth-area.test.ts` also timed out in a full run (fork-room-stage worker), and passed alone.

## Acceptance

- [ ] The 5 tests pass alone and in the full `pnpm test` run.
- [ ] The outcome gives idle timings before and after, and says whether stage generation got slower and since which commit.

## Sizing

Two test files. S.
