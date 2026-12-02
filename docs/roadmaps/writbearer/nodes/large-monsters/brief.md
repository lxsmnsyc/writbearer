---
id: large-monsters
title: Large monster rules, waves from the pair, mini-bosses by encounter
status: done
priority: must
type: feature
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: M
risk: medium
spike: false
verify: pnpm vitest run test/game/large-monsters.test.ts test/gen/stage.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 440000
owns:
  - src/game/captains.ts
  - src/gen/stage/waves.ts
  - src/game/spawn-steps/large.ts
  - test/game/large-monsters.test.ts
  - docs/roadmaps/writbearer/nodes/large-monsters/
shared:
  - src/game/game/route.ts
  - src/content/minibosses.ts
  - src/gen/stage/spots.ts
  - src/gen/stage/field.ts
  - src/render/rig.ts
reserves: []
provides: []
depends_on:
  - on: split-spawn
    kind: hard
    why: owns captains.ts with followersOf, which split-spawn moves there, and fills its spawn-steps/large.ts
  - on: encounter-roll
    kind: contract
    via: encounter
  - on: monster-registry
    kind: contract
    via: monster-def
---

# Large monster rules, waves from the pair, mini-bosses by encounter

## Goal

Make every large monster (a def of size large, or a large stand-in) work as doc 18 says: drawn 1.5 times larger, the captain of its pack, calling 2 of its encounter's small monsters every 12 seconds while aware, up to 6 alive at once. Build the area's waves and mobs from its pair. Place mini-bosses only in their base monster's encounter and never in an Elite area, where the farthest boss spot takes an elite large monster instead.

## Context

- Source: doc 18 "Sizes" (large, captain), "How an area forms from its pair" (waves and mobs), "Mini-bosses", "Elite areas"; GOAL.md "Elite areas without mini-bosses" (2026-11-30); doc 13 "Mini-bosses" (the 2026-11-30 line).
- Large flag: the `large` area spawn step (`src/game/spawn-steps/large.ts`, contract area-spawn) marks a unit large when it is `pack.kinds[pack.large]` or its def's size is large. The rig draws a large unit 1.5 times its size (one factor in `sizeOf` in `src/render/rig.ts`).
- Captains: `src/game/captains.ts` holds the call timer and, after split-spawn, `followersOf` (today 3 + layer of the pack's cheapest kinds). For a large monster: 2 small monsters of its encounter every 12 seconds, up to 6 of its calls alive. Calls are `made` spawns (no experience). Export the call so area-effects' Last Call can call 3 at once.
- Waves and mobs: `src/gen/stage/waves.ts`. A Horde's, Ritual's or Ambush's wave is a swarm of the small monster; every second wave is led by a large monster. Hunt and Escort mobs are small monsters only. Crowded adds 25% to each wave (encounter contract).
- Mini-bosses: `pickMiniBoss` in `src/game/game/route.ts` (Elite always, else a quarter of Hunts, Escorts, Vaults and Collapses from layer 1) and `miniBossesOf(layer)` in `src/content/minibosses.ts`. New rule: never in an Elite area; in an ordinary Hunt, Escort, Vault or Collapse a quarter of the time, only a mini-boss whose base monster is the area's encounter's large or small, from phase 1 (the "from phase 2" gate goes, doc 18 default). Met at most once a run, as now.
- Elite areas: their farthest boss spot, where the mini-boss stood, takes an elite large monster of the encounter, so the area ends on its hardest fight. An Elite Hunt's first quarry, an Elite Horde's last wave leader and a Vault's key go to that large monster.

## Acceptance

- [ ] A large monster spawns marked large, is drawn 1.5 times larger, and while aware calls 2 small monsters every 12 seconds, never more than 6 alive (test).
- [ ] Horde waves are swarms of the small monster with every second one led by a large monster; Hunt mobs hold only small monsters (test).
- [ ] No Elite area holds a mini-boss; its farthest boss spot holds an elite large monster; a mini-boss appears only in its base monster's encounter (test over many seeds).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Runtime rules in owned modules plus two small shared edits. M.

## Notes for the worker

- A called or summoned monster gets no large flag, even if its kind is large elsewhere.
- Do not change pack generation in `packs.ts`; that is pair-packs'.
- be-minibosses (outline) builds the nine missing mini-bosses later; keep `miniBossesOf` keyed so a new one lands by its base monster alone.
