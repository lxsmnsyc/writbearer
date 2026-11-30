# Log: sellsword-tiers

- Replaced the 12 old elites in `upgrades.ts` with 12 legendaries and 31 lines (20 common, 11 elite).
- Lines use function patches that wrap `release`. Damage lines scale through a temporary Amplify listener.
- Link legendaries use `castLinked` from `src/sim/links.ts` (builds.ts closes an import cycle).
- Kept `countWeaponUse`, `survivePhase`, `habitOf`, `heldKind` and `phasesSurvived`: the run's listeners still call two of them.
