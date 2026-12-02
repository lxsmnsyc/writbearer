# Log: large-monsters

- `Unit.large` (sim/unit.ts) and `RigUnit.large` (rig.ts, view.ts) added: the xp step already read a `large` field by Reflect.
- The large step cannot import encounters: spawn.ts imports the steps, so it makes a cycle (oxlint no-cycle). It only sets the flag. Captains.update gives a large unit its calls (2 of the area's small monster, via `areaOf(sim)`, new in area-spawn.ts).
- `Pack.large` does not exist yet (pair-packs adds it); the step, `followersOf` and the Vault key read it with Reflect.get.
- Stage now gets `encounter` and `effects` at creation (field.ts, ambush.ts) so waves and mobs can read them while being built.
- Legacy path kept: a plan with no encounter builds waves, mobs and mini-bosses as before.
