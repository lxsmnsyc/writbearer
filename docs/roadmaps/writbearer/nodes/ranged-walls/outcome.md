# Outcome: ranged-walls

## Done

- `src/sim/line.ts` (new) holds `lineEnd`, `seesAcross`, `lineEndAtWall` and a new `canShoot`. `src/content/monsters/aim.ts` re-exports the first three.
- `engage` (`src/sim/ai/common.ts`): a ranged unit in reach with no clear line travels toward its target, by the existing route logic, instead of standing.
- `advanceSwing` (`src/sim/sim.ts`): a ranged basic attack looses no arrow at a target, or at a volley extra, without a clear line.
- Merc skills (`src/sim/ai/merc.ts`): a skill with `Targeting.Enemy` is skipped without a clear line to a hostile target, unless it has `spot: true`. `Skill.spot` is new and optional. Fireball is the only skill marked. Frost Nova and the like target the merc itself and are unchanged.
- Monster skills are unchanged: their `wants` already check the line where it matters (Crossbowman, Butcher, Kennel Beast).
- Refused targets (`thinkMerc`): the enemy list is built before `allowed`. A ranged merc that has no allowed enemy but has refused ones in sight (hidden units aside) travels toward the nearest one, until a `CheckTarget` listener lets one through.
- Tests: `test/sim/ranged-walls.test.ts` (monster archer and merc archer behind a wall, walking round a short wall, a stub `CheckTarget` listener refusing the archer beyond 2 tiles).

## Shifts

- `test/sim/duelist.test.ts` "lasts 4 + 0.5 a rank seconds": the ranger there is refused the dueling elite, so it now walks up and shoves it out of the duel. The test holds the ranger still (`moveSpeed = 0`). Side effect to know: a ranged merc also closes in on a target a Duel refuses.
- No boss or balance test shifted.

## Checks

typecheck, lint, `pnpm vitest run test/sim/ranged-walls.test.ts`, full vitest (1 test touched above) and e2e (24) pass.
`test/sim/bosses.test.ts` time: about 1.76 s before, 1.3 to 1.6 s after (noise). The line check is `nav.clear` at 0.2-tile steps, skipped when the target is within 0.6 tiles.

## Notes

- The nav-grid line is the one used for bolts. Walls made of `nav.block` (shut tiles) stop the unit's own walking around them; real stage walls are fine.
- Area spells like Fireball keep firing through walls by design (`spot`).
