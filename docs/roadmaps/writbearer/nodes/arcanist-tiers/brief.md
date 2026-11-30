---
id: arcanist-tiers
title: Arcanist: 12 legendaries and its common and elite lines
status: done
priority: must
type: feature
outline: false
milestone: starting-jobs
target:
from:
size: M
spike: false
verify: pnpm vitest run test/sim/arcanist-upgrades.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 513831
owns:
  - src/content/jobs/arcanist/upgrades.ts
  - test/sim/arcanist-upgrades.test.ts
  - docs/roadmaps/writbearer/nodes/arcanist-tiers/
shared:
  - src/content/jobs/arcanist/index.ts
  - test/content/jobs.test.ts
reserves: []
provides: []
depends_on:
  - on: ut-rules
    kind: contract
    via: builds
  - on: tier-lines
    kind: hard
    why: writes the Lines table this node builds
---
# Arcanist: legendaries and tier lines

## Goal

Replace the Arcanist's 12 elite upgrades with its 12 legendaries (3 per spell) and its common and elite lines, as `docs/design/16-builds.md` draws them.

## Context

- Design: `docs/design/16-builds.md`, the Arcanist rows of "Legendaries" and the Arcanist "Lines" table (tier-lines writes it).
- Rules: `contracts/builds.md` version 3. A line or legendary is an `Upgrade` with a `tier`.
- Code: `src/content/jobs/arcanist/upgrades.ts` holds the old upgrades. Spells are in `src/content/jobs/arcanist/` and job code the old upgrades reuse.
- Engine pieces the legendaries need: knockback, stuns, Petrify, ground zones, summons. Find them with `grep -rn` in `src/sim/` before writing new code. If one is missing, build the legendary without it and list it in the outcome.

## Acceptance

- [ ] All 12 legendaries and every line in the Arcanist's Lines table are built.
- [ ] `test/sim/arcanist-upgrades.test.ts` has one test per legendary and one per line kind. Old tests of removed upgrades are deleted.
- [ ] Each link legendary fires its linked spell free, at its own rank, without starting its cooldown.
- [ ] The damage legendary of each no-damage spell has `damage: true`, and its damage lines too.
- [ ] Fast check passes.

## Sizing

12 effects and a table of lines, mostly over spell code that exists. M.

## Notes for the worker

- `test/content/jobs.test.ts` asserts each job's upgrades are all built, one line per job. Change only the Arcanist line.
- Do not edit another job's module or the shared rules in `src/sim/builds.ts`. If the contract lacks something, write `contracts/builds.change-request.md`.
- Read `nodes/tier-lines/outcome.md`. Lines marked with a legendary's name, such as "(Oathbound)", take `requires` (or the name ut-rules chose) set to that legendary. Lines stack with no cap, so cap every share, chance and threshold line at 100%, and every cooldown or mana line above 0.
- Where tier-lines lists a number that exists in no code for this job, add it in the job module as a named constant.
- Import `castLinked`, `isLinkedCast` and `countOf` from `src/sim/links.ts` (contract builds v4). Importing `src/sim/builds.ts` from a job module is an import cycle.
- The shared asserts in `test/content/jobs.test.ts` and `test/sim/builds.test.ts` handle every job on the tiers. Do not edit them beyond your job's line. You may edit `test/sim/spell-impact.test.ts` for this job's cases only.
- Two lines that grow the same number must add, not override each other: read the total in one place (for example `0.5*countOf(u,'a') + countOf(u,'b')`), not one wrapper per line.
- `isLinkedCast(u, spell)` is true for every link into that spell. To mark a legendary's own repeats, use a module-level `WeakSet<Unit>` or a depth counter.
- The engine has ground walls (`Nav.block` in `src/sim/nav.ts`, zones with `blocks: true`) and zone looks in `src/render/zones.ts`. Reuse an existing zone `kind` so a zone is visible.
- Add one test per spell holding all 3 of its legendaries, checking each still acts. Two effects that watch the same event must not consume it from each other.
- Upgrade ids are unique across every job. Prefix each new line and legendary id with `ar` (for example `arKeenEdge`).
