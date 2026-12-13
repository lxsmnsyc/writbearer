---
id: run-sim-replay
title: Run-sim replay test fails on the batch base
status: done
priority: must
type: fix
milestone: hub-items
size: S
risk: low
verify: pnpm vitest run test/sim/run-sim.test.ts
exclusive: []
added: 2026-12-12
spent: 90000
owns:
  - test/sim/run-sim.test.ts
  - docs/roadmaps/writbearer/nodes/run-sim-replay/
shared:
  - test/support/run-sim.ts
provides: []
depends_on: []
---

# Run-sim replay test fails on the batch base

## Goal

`test/sim/run-sim.test.ts` "replays a lost seed and reports the choice that won it" fails on `batch/writbearer` at 53d0e84 (same as main 2b4eeb8). Find why and fix it, in the test or in `test/support/run-sim.ts`, without changing game code unless the cause is there.

## Context

- Evidence: the covenant-rename worker saw the failure on its branch and on a clean worktree of `batch/writbearer` (2026-12-12). Not yet captured as a command and output: prove it first.
- Also seen: 5 timeouts at the 5 s limit in `pair-packs` and `encounter-looks` tests on a loaded machine; one in each file still timed out alone. Record whether they reproduce on an idle run; do not fix them here unless the cause is the same.

## Acceptance

- [ ] The failure is reproduced on the base and the cause is named in the outcome.
- [ ] `pnpm vitest run test/sim/run-sim.test.ts` passes.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

One failing test. S.
