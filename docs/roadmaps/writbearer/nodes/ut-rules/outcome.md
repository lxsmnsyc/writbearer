# Outcome: ut-rules

## Built

Contract `builds` v3 is frozen (`docs/roadmaps/writbearer/contracts/builds.md`). All of it is in `src/sim/builds.ts`.

Types:

```ts
export type Tier = 'common' | 'elite' | 'legendary';
export const LEGENDARY_CAP = 3;
export const TIER_CARDS = 3;
export interface Upgrade {
  id: string;
  spell: string; // one of the job's 4 spell ids
  tier?: Tier; // left out: 'elite'
  name: string;
  describe: (rank: number, count?: number) => string; // write `(rank, count = 1) => ...`
  patch?: Partial<Skill> | ((spell: Skill, count: number) => Partial<Skill>);
  effect?: Passive;
  damage?: boolean;
  requires?: string; // id of a legendary on the same spell
}
export interface Held { upgrade: Upgrade; count: number }
// Unit.upgrades: Map<string, string[]>, spell id to ids in pick order, a line repeated once per pick
```

Functions:

- `tierOf(u)`: `u.tier ?? 'elite'`.
- `heldOn(unit, spell): Held[]`: each id once with its count, in fold order. Unknown ids are left out.
- `countOf(unit, id)`: copies held, 0 if none.
- `legendariesOf(unit, spell?)`: legendaries held, on one spell or all.
- `cannotPick(unit, u)` and `pickUpgrade(unit, u)`: the pick for any tier. `pickUpgrade` adds the id, rebuilds the spell in `unit.skills` and restarts `u.effect`.
- `offerTier(unit, tier, rng, n = TIER_CARDS)`: draws from `buildFor(unit.kind).upgrades`, only built upgrades that `cannotPick` allows.
- `restoreUpgrades(unit, spell, ids)`: used by `loadSpells` in `src/game/save.ts`.

How a job declares its lines:

- Common: `{ id, spell, tier: 'common', name, describe: (rank, count = 1) => ..., patch: (spell, count) => ({ cooldown: spell.cooldown * 0.95 ** count }) }`.
- Elite: the same with `tier: 'elite'`, about twice a common's step.
- Legendary: `tier: 'legendary'`, with a `patch` (object or function), an `effect`, or both. Its count is always 1.
- Damage legendary of a no-damage spell: add `damage: true`. A common or elite `damage: true` line on that spell then waits for it.
- A line that grows a number only one legendary has: `requires: '<legendary id>'`.

Patch and count:

- `spellOf` folds commons and elites in first-pick order, then legendaries. Each held id is applied once.
- A function patch gets the spell as the lines before it left it, and its own count. Scale from `count`. Do not expect one call per copy.
- An object patch is applied as is, whatever the count. The 84 old elites use this form.
- Effects: one passive per upgrade id, restarted on each pick and each raise. Read the count inside `setup` with `countOf(unit, upgradeId)`.

Rules:

- Commons and elites stack with no cap. A legendary is held once, at most 3 per spell (`'Already held.'`, `'The spell holds 3 legendaries.'`).
- Pool: when the merc holds a legendary, every common and elite offer has a card for a spell holding one. That spell is drawn first with equal weight among such spells. The rest are drawn at random. Legendary offers have no pull.
- Damage: a spell counts as no-damage when its job has a built (`isBuilt`) `damage: true` legendary for it. There is no flag on `Skill`.
- Gate messages: `Needs <legendary name> first.` for both `damage` and `requires`.

Saves:

- `MercSave.upgrades` is `[spell, string[] | string][]`. New saves write lists. An unknown id in a list is kept and written back.
- An old save's single id loads with count 1 if a build has it for that spell. Otherwise the id is dropped and the merc gets +1 shard. `SAVE_VERSION` stays 3.

Spell panel (`src/ui/spell-panel.tsx`) lists each held line with `×count` when above 1, legendaries in amber, elites in the accent color, commons in gray.

Link legendaries: call `castLinked(unit, spellId, target?)` from `src/sim/builds.ts`.

- It fires `spellOf(unit, base)` with every line the spell holds, at the spell's own rank. Rank comes from the skill's own `rankOf` read.
- It emits only `UnitSkillRelease`, at once. There is no windup and no `UnitSkillWindup`, so no mana is spent and no cooldown starts. The cast in progress (`unit.cast`) is not touched.
- The target is `target`, else the spell's `aim`, else `unit.target`.
- It returns `false` and fires nothing when the unit is dead, the spell is not one of its 4, `aim` found nobody, the rules forbid an enemy target, or the same spell of this unit is already inside a linked release. That last rule stops link loops such as A fires B fires A.
- `isLinkedCast(unit, spellId)` is true during that release. Use it in a listener that must not react to a linked fire.
- Example, Hold the Line: in the Intercept legendary's `effect`, on landing, call `castLinked(unit, 'challenge')`.

## Deviations

- `src/content/jobs/warden/upgrades.ts`, `firstHunter`: one line changed from `=== 'markedForDeath'` to `?.includes('markedForDeath') === true`, because `Unit.upgrades` values are lists now. No other job upgrade module is edited.
- `src/ui/spell-panel.tsx` is not in the brief's owned or shared paths. The brief's steps ask for the panel change.
- `docs/design/16-builds.md`, one table cell (Effect of an upgrade): says the spell folds over every held line, per contract v3.
- Contract refinements from the draft: `tier` optional, `describe`'s count optional, `patch` an object or a function, the damage rule keyed on a damage legendary, `requires` (asked for by the orchestrator for tier-lines), and the names `LEGENDARY_CAP`, `TIER_CARDS`, `tierOf`, `Held`, `heldOn`, `cannotPick`, `pickUpgrade`, `restoreUpgrades`, `castLinked`, `isLinkedCast`.

## Stubs left

- `applyUpgrade`, `cannotUpgrade`, `offerUpgrades` and `upgradeOf` keep the one-per-spell rule for `src/game/mastery.ts`. Their doc blocks say "Deprecated". ut-offers replaces their callers and deletes them.
- `test/support/build.ts` `withUpgrade` still calls `applyUpgrade`, so it fails on a spell that already holds anything. Tests of stacking should call `pickUpgrade`.

## Gotchas

- A JSDoc `@deprecated` tag fails `pnpm lint` (`typescript(no-deprecated)`) at every caller. The doc blocks use plain "Deprecated" text.
- `upgradeOf` returns only the first id a spell holds.
- `offerTier` reads the pool from `JOBS[kind].upgrades` each call. Tests swap `JOBS.vanguard.upgrades` and must put it back.
- The old `cannotUpgrade` refuses any spell that holds a common, so mixing old Mastery offers with new tier picks blocks the old offers on that spell.

## Proposed learnings

- Read held upgrades through `heldOn` or `countOf`, not `unit.upgrades.get(...)` | the value is a list with repeats | `src/content/jobs/` | no

## Verification

- `pnpm vitest run test/sim/builds.test.ts`: 26 passed.
- `pnpm typecheck`: passes.
- `pnpm lint`: passes.
- `pnpm test`: 99 files, 925 passed, 3 skipped.
- `pnpm test:e2e`: not run, left to the orchestrator.

## Size

- Estimated L, actual M. The old elites load through defaults, so no job module needed changes beyond one line.
- Risk estimated medium, measured medium. The save shape changed. Old and new saves are covered by tests, but e2e has not run.
