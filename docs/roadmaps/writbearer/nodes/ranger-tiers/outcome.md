# Outcome: ranger-tiers

## Built

- `src/content/jobs/ranger/upgrades.ts` holds 12 legendaries and the Ranger's Lines table: 19 common and 11 elite lines. The 12 old elites are gone.
- Each spell has one release that reads what the merc holds with `countOf`, so its legendaries and lines stack and none replaces another. With nothing held it does what the base spell does. Every line of a spell patches in that release; cooldown, windup and mana lines also patch the number with the share taken off what is left.
- Snare: Minefield (damage, ring of 6 snares around the bearer that root and bite for 80 + 6r%), Lure (decoy, roots non-bosses when it ends), Live Wire (link, free Lightning Rod on the snared enemy).
- Lightning Rod: Thunderstorm (whole-area field, random strike every 0.5 s), Conductor (a single-target Storm hit of an ally arcs to every enemy in the field), Grounding (link, free Snare when an enemy dies in the field).
- Aimed Shot: Railshot, Opening Volley, Rod Bolt (link, free Lightning Rod where the shot lands).
- Charged Arrow: Chain Lightning, Storm of Arrows, Overload (blast on a Shocked target that sets off the next Shocked enemy).
- `damage: true`: Minefield, Barbed Jaws, Spare Jaws. `requires`: Loud Lure (lure), Fast Strikes (thunderstorm), Big Bang and Wide Bang (overload).
- Tests: `test/sim/ranger-upgrades.test.ts`, one per legendary and one per line kind.

## Deviations

- `test/sim/flyers.test.ts`: deleted 3 tests of the removed Pin Down and Eagle Eye upgrades, and their helpers.
- Links use `castLinked` from `src/sim/links.ts`. Overload's link is to the innate Static, which is a passive, so it is a blast, not a cast.
- Grounding fires Snare through `castLinked`, so the snare lands in the path of an enemy coming for the bearer, not on the corpse. It does nothing when no enemy is coming.
- Live Wire fires a normal-size Lightning Rod, not a "small" one. Opening Volley and Railshot are read as parts of the cast. Railshot's "walls included" is not modelled: arrows are not stopped by terrain today.
- Rod Bolt plants one rod, at the first enemy a Railshot hits.
- Numbers added as constants: Conductor arcs at the rod's own strike damage (`strikeRatio`, so Hot Rod lines grow it), Lure decoy time 3 + 0.25r seconds (`baitTime`), Overload buildup 40, Overload range for Railshot 40 tiles, Opening Volley sight 12 tiles, Thunderstorm radius 40, Lure draw 10 tiles.

## Open

- Link helpers: the Ranger copy of nothing remains (links.ts is used); the local `count` alias stays.
- Stale leftovers not cleaned: the `spikeField` icon in `src/ui/icons.ts` and zone drawing in `src/render/zones.ts`, and the helpers `pierceArrow`, `PIERCING_ARROW`, `EAGLE_EYE`, `pinTime`, `plantRod` in `src/content/ranger.ts`, now unused by the upgrades.
- Grounding stays as built (see Deviations).

## Stubs left

- None.

## Gotchas

- Minefield damage and Live Wire share the Ranger's trap list: each effect keeps its own handled set, and a sprung trap stays listed one second. The victim is the foe carrying ROOTED from the Ranger nearest the trap. Minefield damage and Live Wire watch the Ranger's own traps through a module `WeakMap` and the `Tick` event, because `sim.springTraps` has no hook. A trap is seen only if laid by the Ranger's own Snare release, so every Snare legendary and line patches that release.
- `lay` and the line patches rely on `unit.skills` holding the folded spell.

## Proposed learnings

- Give a spell with many lines one release that reads `countOf`, not one release per line | patches that replace `release` cancel each other | src/content/jobs | no

## Verification

- `pnpm vitest run test/sim/ranger-upgrades.test.ts test/sim/flyers.test.ts`: 32 passed.
- `pnpm typecheck`, `pnpm lint`: pass.
- `pnpm test`: see the report to the orchestrator.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium. The release rewrite touches every Ranger spell cast; tests cover each but e2e did not run.
