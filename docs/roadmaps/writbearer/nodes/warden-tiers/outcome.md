# Outcome: warden-tiers

## Built

- `src/content/jobs/warden/upgrades.ts`: the Warden's 44 upgrades. 12 legendaries (3 per spell) and 32 lines (5 common, 3 elite per spell), as in the Warden tables of `docs/design/16-builds.md`.
  - Cover: Sanctuary, Body Double, Vendetta (damage, link to Pursue).
  - Execute: Headsman, Regicide, Last Rites (link: readies Pursue).
  - Tripwire: Perimeter, Reversal (damage), Snapline (link to Pursue).
  - Pursue: Hound, Pack Hunt, Death Warrant (link to Execute).
- Link legendaries (Vendetta, Snapline, Death Warrant) fire the linked spell free at its own rank and lines, with no mana and no cooldown, through `castLinked` from `src/sim/links.ts`.
- Damage legendaries `vendetta` and `reversal` have `damage: true`, and so do their lines (Grudge, Blood Grudge, Blast Charge, Stunning Blast). Lines with a legendary name carry `requires`.
- Shares are capped: slow, kill threshold, Hound share and the Death Warrant threshold (Last Breath) at 100%, cooldown and mana lines multiply, so they stay above 0.
- `test/sim/warden-upgrades.test.ts`: 34 tests, one per legendary and per line kind. The old tests of the 12 elites are gone.
- Changeset `.changeset/warden-tiers.md` (minor).

## Deviations

- `castLinked` and `countOf` come from `src/sim/links.ts` (builds v4), not `src/sim/builds.ts`, which would be an import cycle.
- `test/sim/spell-impact.test.ts`: the Warden's Trap Field case is removed, since Trap Field no longer exists.
- Snapline casts Pursue "from any distance" by first moving the Warden to within 5.5 tiles of the enemy. Pursue's 6-tile reach is inside `spells.ts`, which this node does not own.
- Reading of ambiguous legendaries: Headsman strikes every marked enemy within 5 tiles with Execute's ratio and finish; Reversal's blast hits foes within 8 tiles of the springing enemy, each merc hits the nearest of them; Perimeter's ring follows the bearer and ends on an area change; Vendetta leaps once per enemy and Cover.
- Last Rites counts any kill by an Execute release, a Headsman swing or a Death Warrant cast included, not only the base finish.
- Vendetta counts a shot at the bearer or the Warden as an attack, since Cover stops a shot before it deals damage. The Warden closes to 5.5 tiles first, and goes back if the Pursue does not fire. Snapline does the same, at most once a second.
- Reversal fires at most once a second per Warden, so the Perimeter ring does not repeat it for each crosser.
- Never Surprised is removed with the 12 old elites. `seesAmbushes`, `springAmbush` and `ambushersArrive` stay as no-ops because `src/game/game/route.ts` and `src/game/objective.ts` import them.
- Damage lines add their points in one boost on the base blow. Legendary extras (Headsman swings, Hound chain) add the points by hand.
- Shield Wall's 50% and the Warden's other numbers named in tier-lines as missing (bleed, Turncoat) do not apply to this job.

## Stubs left

- `seesAmbushes`, `springAmbush`, `ambushersArrive`: no-ops. A node that edits `src/game/objective.ts` and `route.ts` can delete them.

## Gotchas

- `withUpgrade` in `test/support/build.ts` fails on tiered upgrades; tests use `pickUpgrade`.
- Under load from parallel agents, some heavy tests time out at 5 s. They pass alone.

## Proposed learnings

- A job module must not import values from `src/sim/builds.ts` | `builds` reads `JOBS`, so it is an import cycle that also leaves `JOBS` undefined in tests | `src/content/jobs/` | yes, `pnpm lint` (`import/no-cycle`)

## Verification

- `pnpm vitest run test/sim/warden-upgrades.test.ts`: 34 passed.
- `pnpm typecheck`, `pnpm lint` and `pnpm test`: see the final run in the report.

## Size

- Estimated M, actual L. 44 upgrades and wrapping of base spells whose numbers sit in a file this node does not own.
- Risk estimated medium, measured medium. The legendary effects are tested one by one, but not played in a run.
