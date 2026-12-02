---
name: monster-def
version: 4
status: frozen
audience: internal
approved:
defined_by: monster-registry
---

# Contract: monster-def

## Purpose

One module per new monster, registered in one place, so the eight pairs nodes (pairs-p1a to pairs-p4b) and be-deep-moth add 44 monsters at the same time without editing the shared tables. Today a monster is spread over its faction module (`src/content/monsters/*.ts`), `table.ts` (`MONSTERS`), `src/gen/stage/packs.ts` (`THREAT`), `src/content/cards.ts`, `src/content/bestiary.ts`, `src/game/compendium.ts` (`KNOWN_ORDER`), `src/ui/icons.ts`, `src/render/rig.ts` (`Kind`, `KINDS`, `OTHER_HIT`, `OTHER_SIZE`, `paperColor`, per-kind draw branches) and `src/render/effects.ts`. It also fixes how a monster's stats are written now that monsters have no level (doc 18, "Monster strength"). Used by monster-stats, boss-stats, pair-packs, large-monsters, area-xp, the pairs nodes, be-deep-moth and fit-story.

## Interface

monster-registry freezes the exact shapes it builds; the version bumps if they differ from this draft.

```ts
// src/content/monsters/stats.ts (new)
export interface PhaseStats {
  hp: number;
  attack: [number, number]; // per hit, before armor (doc 18 "Attack per hit")
  armor: number;
  accuracy: number;
  evasion: number;
  mana?: number;
}
// A Template whose derived stats equal `s` at any level: no per-level growth,
// no stat points that scale health or accuracy. monster-stats makes spawn
// ignore level for monsters; until then accuracy and evasion still add level.
export function fixedStats(s: PhaseStats, rest: Omit<Template, 'job' | 'base' | 'weapon'> & { name: string; range: Range }): Template;

// src/content/monsters/defs/types.ts (new)
export type Size = 'large' | 'small';
export interface MonsterDef {
  kind: PairKind; // from PAIR_KINDS
  name: string;
  phase: 0 | 1 | 2; // the phase whose band its stats sit in
  size: Size;
  faction: 'blight' | 'drowned' | 'church' | 'guard' | 'hollowed';
  template: Template; // built with fixedStats
  threat: number; // small: 1 swarm kind, 2 the rest, 3 soldier kind; large: 8
  card: ItemBase; // as cards.ts builds them
  bestiary: BestiaryEntry;
  icon: IconName; // an existing icon import is fine
  steps?: readonly SpawnStep[]; // its own template steps, run after SPAWN_STEPS
}

// src/content/monsters/defs/kinds.ts (new): the 44 ids of doc 18 not built today, fixed here
export const PAIR_KINDS = [ /* see the list below */ ] as const;
export type PairKind = (typeof PAIR_KINDS)[number];

// src/content/monsters/defs/index.ts (new): one group file per pairs node, created empty
export const MONSTER_DEFS: ReadonlyMap<PairKind, MonsterDef>; // from p1a.ts ... p4b.ts and moth.ts
export function isBuilt(kind: string): boolean; // in MONSTERS or MONSTER_DEFS

// src/content/monsters/table.ts
export type MonsterKind = keyof typeof MONSTERS | PairKind; // MONSTERS[kind] may be undefined for an unbuilt PairKind
export function templateOf(kind: MonsterKind): Template | undefined;

// src/render/looks/monsters/types.ts (new)
export interface MonsterLook {
  base: Kind; // the built figure it is drawn on (doc 13 "Art for the pairs", "Built on")
  size: number; // drawn size before the large factor
  hitFraction: number;
  paper?: string; // palette key, when not the base's
  draw?: (parts: RigParts, u: RigUnit, time: number) => void; // the one added shape
}
// src/render/looks/monsters/index.ts (new): one group file per pairs node, created empty
export const MONSTER_LOOKS: ReadonlyMap<PairKind, MonsterLook>;
```

PAIR_KINDS, by group file (the node that fills it):

- p1a (pairs-p1a): gibbetKeeper, rotwood, drownedWailer, chainWarden
- p1b (pairs-p1b): graveGorger, carrionMoth, titheBailiff, drownedMiller, weirLeech
- p2a (pairs-p2a): riftVulture, siegeCaptain, hollowPikeman, boneThrall, blightMound, seamGrub
- p2b (pairs-p2b): kilnBrute, emberHusk, beaconKeeper, hollowRunner, pyreMonk, gravedigger
- p3a (pairs-p3a): bilgeRat, chainAcolyte, hollowHalberdier, hollowCrossbowman
- p3b (pairs-p3b): drownedDiver, cisternEel, inquisitor, scribe, hollowedButcher, hollowedUrchin
- p4a (pairs-p4a): hollowedNoble, hollowedCourtier, royalGuardsman, censerBearer, sealZealot, cryptShade
- p4b (pairs-p4b): kennelBeast, hollowedHound, royalArmorer, hollowSquire, reliquaryBearer, chorister
- moth (be-deep-moth): crownMoth

## Behavior

- `MONSTERS`, `THREAT` lookups, cards, the bestiary, `MONSTER_ORDER` (after the built monsters, in PAIR_KINDS order), icons and the rig read `MONSTER_DEFS` and `MONSTER_LOOKS` for any kind they do not list themselves. A pairs node adds no line outside its own group files.
- A def's stats sit inside its phase's band in doc 18 "Stat bands" for its size. Signature abilities set their own damage in the same share of a merc's health.
- An unbuilt PairKind is never spawned: `pairOf` (encounter contract) gives a stand-in instead.
- Sim code stays plain TypeScript: defs import nothing from `src/render` or `src/ui`; looks import nothing from `src/sim` but types.

## Stub

monster-registry creates the nine empty group files in both registries. Its contract test registers a test-only def and look as the worked example, so a pairs node can copy it.

## Contract tests

`test/content/monster-defs.test.ts`: every def in `MONSTER_DEFS` spawns through `spawnMonster`, has a card, a bestiary entry, a compendium slot and a look; its stats sit in its phase's band for its size; its kind is in PAIR_KINDS.

## Version 2, as shipped

Where this section and the sections above differ, this section holds.

Replaces `contracts/monster-def.md` v1 as shipped. Changes from v1: `isBuilt` lives in `table.ts`; `paper` is `keyof Palette`; `draw` takes `RigParts`; group files default-export arrays; `monsterCard`, `isBuiltKind`, `isPairKind`, `bestiaryOf`, `baseKind` and `monsterLookOf` are new.

```ts
// src/content/monsters/stats.ts
export interface PhaseStats {
  hp: number;
  attack: [number, number]; // per hit, before armor (doc 18 "Attack per hit")
  armor: number;
  accuracy: number;
  evasion: number;
  mana?: number;
}
// Health and attack equal `s` at any level. Armor, accuracy and evasion are flat
// modifiers; accuracy and evasion still add the unit's level, and soft defense
// still grows with it, until monster-stats makes spawn ignore level.
export function fixedStats(
  s: PhaseStats,
  rest: Omit<Template, 'job' | 'base' | 'weapon'> & { name: string; range: Range },
): Template;
export type Band = readonly [number, number];
export interface StatBand { hp: Band; attack: Band; armor: Band; accuracy: Band; evasion: Band }
export const STAT_BANDS: readonly { small: StatBand; large: StatBand }[]; // by phase 0 to 2

// src/content/monsters/defs/types.ts
export type Size = 'large' | 'small';
export interface MonsterDef {
  kind: PairKind;
  name: string;
  phase: 0 | 1 | 2;
  size: Size;
  faction: 'blight' | 'drowned' | 'church' | 'guard' | 'hollowed';
  template: Template; // built with fixedStats
  threat: number; // small: 1 swarm kind, 2 the rest, 3 soldier kind; large: 8
  card: ItemBase; // built with monsterCard
  bestiary: BestiaryEntry;
  icon: IconName;
  steps?: readonly SpawnStep[]; // run after SPAWN_STEPS and AREA_SPAWN_STEPS
}

// src/content/monsters/defs/kinds.ts
export const PAIR_KINDS: readonly [/* the 44 ids, by group, as in v1 */];
export type PairKind = (typeof PAIR_KINDS)[number];
export const isPairKind: (kind: string) => kind is PairKind;

// src/content/monsters/defs/card.ts (default export; `monsterCard` from defs/index)
export default function monsterCard(
  kind: PairKind,
  name: string,
  level: number,
  socket: Socketable,
): ItemBase; // id `${kind}Card`

// src/content/monsters/defs/{p1a,p1b,p2a,p2b,p3a,p3b,p4a,p4b,moth}.ts
//   each: export default DEFS: readonly MonsterDef[]
// src/content/monsters/defs/index.ts
export const MONSTER_DEFS: ReadonlyMap<PairKind, MonsterDef>;

// src/content/monsters/table.ts (re-exported by roster.ts)
export type BuiltKind = keyof typeof MONSTERS;
export type MonsterKind = BuiltKind | PairKind;
export const isBuiltKind: (kind: string) => kind is BuiltKind;
export function isBuilt(kind: string): kind is MonsterKind; // in MONSTERS or MONSTER_DEFS
export function templateOf(kind: MonsterKind): Template | undefined; // undefined for an unbuilt PairKind
// src/content/bestiary.ts
export function bestiaryOf(kind: MonsterKind): BestiaryEntry | undefined;

// src/render/looks/monsters/types.ts
export interface RigParts {
  parts: Part[]; // push the added shape; `depth` places it before the sort
  proj: (p: V3) => Projected;
  sk: Skeleton; // not what a crawler base draws: use proj
  C: Palette;
  color: string; // paper color, white while flashing
  flash: boolean;
}
export interface MonsterLook {
  base: Kind; // a skeleton or crawler figure; not hornPost or drownedBell
  size: number;
  hitFraction: number;
  paper?: keyof Palette; // skeleton bases only
  draw?: (parts: RigParts, u: RigUnit, time: number) => void;
}
// src/render/looks/monsters/{p1a,...,moth}.ts
//   each: export default LOOKS: readonly (readonly [PairKind, MonsterLook])[]
// src/render/looks/monsters/index.ts
export const MONSTER_LOOKS: ReadonlyMap<PairKind, MonsterLook>;

// src/render/rig.ts
export type FigureKind = Kind | PairKind;
export const monsterLookOf: (kind: string) => MonsterLook | undefined;
export const baseKind: (kind: string) => string; // the look's base, or the kind
```

Behavior:

- `MONSTERS` keeps its keys and order. `templateOf`, `THREAT` (`src/gen/stage/threat.ts`), `CARDS` and `CARD_OF`, `bestiaryOf`, `MONSTER_ORDER` (new kinds last, in PAIR_KINDS order), `iconOr`, and the rig and effects read `MONSTER_DEFS` and `MONSTER_LOOKS` for kinds they do not list. A pairs node adds no line outside its own group files.
- An unbuilt PairKind has no template, `isBuilt` is false, `spawnMonster` throws for it, and `THREAT` gives 0. `pairOf` gives a stand-in.
- A def with no look under the same kind throws "No figure for unit kind" when drawn.
- A look is drawn as its base figure at the look's size, then `draw` runs before the pieces are sorted.
- Defs import nothing from `src/render`; look files import only types from `../../rig`.

Contract tests: `test/content/monster-defs.test.ts` (every def spawns, has a card, bestiary entry, compendium slot and look, sits in its band for hp, attack and armor) and `test/content/monster-def-example.test.ts` (the worked example).

## Changes

- v1: initial.
- v2 (2026-11-30, monster-registry): `isBuilt` lives in `table.ts`; group files are arrays and look tuples; `MonsterLook.paper` is `keyof Palette`; `draw` takes `RigParts`; `monsterCard` added; looks import only types from the rig.
- v3 (2026-11-30, monster-stats): monsters have no level. See "Version 3 changes" below.
- v4 (2026-12-01, phases-core-3): 3 phases. `MonsterDef.phase` and `Place.phase` are `0 | 1 | 2`; `STAT_BANDS` has 3 rows (doc 18 "Stat bands"); `resistLevel` gives 13, 26 and 40; the `endless` step is gone (`no-endless`); a monster of the old phase 4 encounters has `phase: 2`; `rescaleToPhase` holds each stat inside the new band. `MonsterOptions.atAreaPhase` stays, since Events and alarms use it.

## Version 3 changes

From monster-stats' outcome. Where this differs from the text above, this holds.

For the orchestrator to fold into the contracts. Nothing was edited there.

### monster-def

- `spawnMonster(sim, kind, x, z, options?: MonsterOptions)`: no level. `MonsterOptions = { elite?, rank?, name?, modifiers?, atAreaPhase? }`. `modifiers` apply to every spawn. Every monster spawns at level 0.
- `fixedStats`: every stat is exact at spawn (level 0). The "accuracy and evasion still add the unit's level" note is gone.
- New in `src/content/monsters/place.ts` (re-exported by `roster.ts`): `Place { phase; size }`, `placeOf(kind)`, `bandOf(kind, size?)`, `scaleWritten(unit, factors)`, `StatFactors`, `rescaleToPhase(unit, phase)`. A def's `phase` and `size` feed `placeOf`.
- `Unit.phase: number | null`: the phase a monster's written stats are for; null for mercs, the bearer, wards and bosses.
- `resistLevel(u)` (`src/sim/resist.ts`, default export): buildup thresholds read it in place of `u.level`; 13, 26, 40 by phase for a monster (v4).
- `spawnMiniBoss(sim, def, x, z)`, `spawnDisguisedAssassin(sim, x, z)`, `spawnBroodMother(sim, x, z)`; `RaiseOptions.make(sim, x, z)`, no `level` option.

### area-spawn

- `level.ts: monsterLevel` is deleted, with its re-exports in `packs.ts` and `src/gen/stage.ts`.
- `ObjectiveRun.update(sim, dt, pace)`, `Alarms.update(sim, dt, pack, pace)`, `new MutatorRun(sim)`: no level.
