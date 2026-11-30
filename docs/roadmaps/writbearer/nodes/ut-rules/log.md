# Log: ut-rules

- 2026-11-30: fresh start, no prior work. `src/sim/builds.ts` had the v2 one-per-spell rule.
- `Unit.upgrades` became `Map<string, string[]>`. The one outside reader, `src/content/jobs/warden/upgrades.ts` (`firstHunter`), compared the value to a string; changed to `.includes(...)`, one line.
- Old elites load as elites through `tierOf` (`tier ?? 'elite'`) and a `patch` that may be an object. `describe`'s count is optional so the job tests that call `describe(5)` still typecheck. No job upgrade module edited except the Warden line above.
- `@deprecated` JSDoc tags fail lint (`no-deprecated`) at every old caller, so the old helpers say "Deprecated" in plain text instead.
- Damage rule: a no-damage spell is one whose job has a legendary with `damage: true` for it. No new field on Skill.
- Orchestrator asked for `requires?: string` (tier-lines): a line waits for one legendary on its spell. Added to `cannotPick`, so offers skip it too. Test added.
- Fast check passes. Contract frozen at v3.
- Review round: only built damage legendaries gate damage lines. Added `castLinked` and `isLinkedCast` (emit `UnitSkillRelease` directly, no windup, with a per-unit guard against link loops). Fixed one cell in doc 16.
