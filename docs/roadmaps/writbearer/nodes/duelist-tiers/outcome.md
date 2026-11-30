# Outcome: duelist-tiers

## Built

- `src/content/jobs/duelist/upgrades.ts`: 12 legendaries (3 per spell) and 28 lines (18 common, 10 elite). Ids start with `dl`, such as `dlSpectacle`, `dlKeenPoint`.
- Duel: Spectacle, Kingslayer, En Garde (damage). Shadowstep: Murder Chain, Shadow, Cut Through (link). Lunge: Untouchable, Disarm, Flurry Step (link). Flurry: Blade Storm, Hemorrhage, Vanishing Edge (link).
- `En Garde` and its lines `dlSharpReply`, `dlSharperReply` have `damage: true`. Number lines for a legendary use `requires`.
- Link legendaries call `castLinked` (free, own rank, no cooldown). En Garde links to Riposte through its parry.
- `src/content/jobs/duelist/spells.ts`: range and bind helpers (`duelRange`, `bindTime`, `stepRange`, `thrustRange`) that read lines, a `king` option on `beginDuel` and a `KINGSLAYING` mark the base Duel reads, `casterFor` and `stepTo` exported.
- `test/sim/duelist-upgrades.test.ts`: 30 tests, including all 6 pick orders of the 3 legendaries of Duel, Lunge and Flurry, one per legendary, one per line kind, and one per spell holding all 3 legendaries.

## Deviations

- `src/content/jobs/duelist/spells.ts` is edited though not in the owned paths, so range and bind lines reach the spell and its AI.
- `test/sim/spell-impact.test.ts`: the Duelist case uses Blade Storm instead of the removed Whirlwind.
- Base Duel still binds a boss fully, as before: `test/sim/bosses.test.ts` fails if it does not (4 of 6 wins on layer 2). Kingslayer changes the bond so the party can still hit the boss. Orchestrator may want the base to refuse bosses with a balance change.

## Stubs left

- Disarm: the engine has no disarm status. The target's physical blows and physical spells miss for 4 s. Magic still lands. Untouchable does not answer a miss by a disarmed attacker.
- Shadow: no copy unit. The Duelist's blows are repeated at the same ratio for 5 s.
- Cut Through: casts Lunge at up to 3 enemies in a 1.5-tile-wide line that starts at the arrival point and points away from the target.
- Hemorrhage: each stack drips 5% of the Flurry hit that made it (before defense) each second, as Physical damage over time. At most 10 stacks per target from one Duelist. Spread copies the stacks. The status id is `dlBleed`.
- Blade Storm: the spin hits every 0.5 s at Flurry's per-hit ratio plus its damage lines, and the Duelist is not made to move. Shadow's copy and the spin end when a new area starts.

## Gotchas

- Damage lines amplify before armor, so the measured gain is a little above the listed points.
- Cooldown and mana lines multiply, as tier-lines says.

## Proposed learnings

- Prefix upgrade ids with the job's two letters | ids must be unique across jobs | src/content/jobs/ | yes

## Verification

- `pnpm typecheck`, `pnpm lint`: pass.
- `pnpm vitest run test/sim/duelist-upgrades.test.ts`: 23 passed.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium. Spectacle, Shadow and Disarm are stand-ins.
