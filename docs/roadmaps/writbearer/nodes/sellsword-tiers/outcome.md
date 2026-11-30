# Outcome: sellsword-tiers

## Built

- `src/content/jobs/sellsword/upgrades.ts`: 12 legendaries (Bloodrush, Collar, Dust Up, Blind Brawl, Turncoat, Grit, Hobble, Tendon Cut, Follow-through, Harvest, Golden Edge, Opening) and every line of the Sellsword Lines table (20 common, 11 elite). The old 12 elites are gone.
- Lines of one number share one wrapper per spell (`family`). The wrapper reads the total of every line of its family with `countOf` and applies it once. The other members of the family pass through. Families: damage (per spell), stun buildup, Rush range, Pocket Sand cone (reach and buildup), Hamstring slow (points and seconds), Cleave arc.
- Damage factors sit on a per-unit stack. Only the innermost applies, and a link legendary casts its spell with a neutral factor, so a linked Cleave inside Cleave gets its own lines once.
- Lines gated with `requires`: Bloodhound (bloodrush), Cheap Coin (turncoat), Wide Hobble (hobble), Gilded (goldenEdge). Coarse Grit, Sharp Grit and the Grit legendary carry `damage: true`.
- Link legendaries (Dust Up, Grit, Follow-through, Harvest) fire through `castLinked` from `src/sim/links.ts`: free, no cooldown.
- `test/sim/sellsword-upgrades.test.ts`: one test per legendary and per line kind, plus pair tests for lines that must add.

## Deviations

- Line id `longSand` (Long Throw) is not `longThrow`: the Ranger's Snare line already uses `longThrow`, and `upgradeById` returns the first match.
- Grit slows and bleeds blinded enemies through its own effect. The slow is Hamstring's at its rank with the Drag lines, under the status id `gritted`, so Hamstring still casts on a gritted enemy. The bleed is 15 + 2r percent of a blow a second, plus Coarse and Sharp Grit. The engine has `BLEED` (a share of max health a second, `src/sim/statuses.ts`). It was not used because the design gives Grit's bleed as a share of a blow, and 15% of max health a second would kill most enemies. Grit also fires Hamstring free on its target through `castLinked`.
- Opening resets Rush's cooldown, as the design text says. It does not call `castLinked`.
- Dust Up throws one Pocket Sand per quarter turn around the landing, each at the enemy nearest the middle of its quarter. `castLinked` needs a unit as target, so the cones can overlap by the offset of that enemy.
- Harvest chains once: a kill inside its own linked Cleave is refused by the link guard.
- Tendon Cut makes Hamstring want a cast whatever the target's slow.
- Long Charge moves the Sellsword to close the gap, since Rush's range sits in `spells.ts` (not owned).
- Named constants added: `TURNCOAT_GOLD` 40, `HOBBLE_ROOT` 1.5, Bloodrush 8 tiles (at most 8 Rushes), `GOLDEN_STEP`.
- Comments in `src/gen/loot.ts` and `src/sim/unit.ts` changed: Pocket Change is gone.

## Stubs left

- None.

## Open

- `Unit.bounty` and the `bounty` argument of `rollGold` are dead plumbing now: nothing sets it above 1 since Pocket Change was removed.
- `countWeaponUse` and `survivePhase` are no-op writers: they still write `habit.*` and `phases` tallies that nothing reads. They stay because `src/game/game/listeners.ts` calls them and is not owned by this node.

## Gotchas

- Lines stack with no cap. Slow is clamped to 95%. Cooldown and mana lines multiply by 0.9 per count and never reach 0.
- Line ids are global across jobs (`upgradeById`): check a new id against every job.
- Collar pulls the target to where the Sellsword started, not the Sellsword back.
- Turncoat picks only Humans `turn()` accepts: normal rank, unnamed, not still, not already turned.
- Blind Brawl uses a 0.4 s taunt renewed each tick, whose source is the nearest other unit, because `MONSTER_STEPS` is core code.

## Proposed learnings

- A job module imports `castLinked` and `countOf` from `src/sim/links.ts`, never from builds.ts | builds.ts closes a cycle through JOBS | src/content/jobs/ | yes, lint
- One wrapper per family of lines, reading the total with `countOf` | one wrapper per line takes the larger or applies twice | src/content/jobs/ | yes, pair tests

## Verification

- `pnpm typecheck` and `pnpm lint`: pass.
- `pnpm vitest run test/sim/sellsword-upgrades.test.ts test/content/jobs.test.ts test/sim/builds.test.ts test/sim/spell-impact.test.ts`: 73 passed.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium. Blind Brawl and Grit lean on engine behavior that is lightly tested.
