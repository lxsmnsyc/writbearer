# Outcome: monster-registry

## Built

- `src/content/monsters/stats.ts`: `PhaseStats`, `fixedStats(s, rest)`, `STAT_BANDS` (doc 18 table, indexed by phase 0 to 3, `small` and `large`).
- `src/content/monsters/defs/`: `types.ts` (`MonsterDef`, `Size`), `kinds.ts` (`PAIR_KINDS`, `PairKind`, `isPairKind`), `card.ts` (default export `monsterCard(kind, name, level, socket)`), `index.ts` (`MONSTER_DEFS`, re-exports), and the nine empty group files `p1a.ts` to `p4b.ts`, `moth.ts`. Each default-exports `readonly MonsterDef[]`.
- `src/render/looks/monsters/`: `types.ts` (`MonsterLook`, `RigParts`), `index.ts` (`MONSTER_LOOKS`), nine empty group files. Each default-exports `readonly (readonly [PairKind, MonsterLook])[]`.
- `src/content/monsters/table.ts`: `BuiltKind`, `MonsterKind = BuiltKind | PairKind`, `isBuiltKind`, `isBuilt`, `templateOf`. `roster.ts` re-exports them.
- Read paths: `spawnMonster` (throws for an unbuilt kind, runs `def.steps`), `CARDS` and `CARD_OF`, `bestiaryOf`, `MONSTER_ORDER` (new kinds last, in PAIR_KINDS order), `THREAT` (def threat, 0 when unbuilt), `iconOr`, rig (`isKind`, `hitFraction`, size, `paperColor`, `drawUnit`, `emissives`, `isCrawler`, `baseKind`, `monsterLookOf`), `effects.ts` body color and pools.
- `test/content/monster-defs.test.ts`: the contract loop over the real registry, `fixedStats`, `PAIR_KINDS`.
- `test/content/monster-def-example.test.ts`: the worked example, a test-only def and look mocked into the p1a group files.

## Deviations

- `isBuilt` is in `table.ts`, not `defs/index.ts`: `import/no-cycle` forbids the table and the defs index importing each other. See Contract v2.
- `MonsterLook.paper` is `keyof Palette`, a subtype of the contract's `string`.
- `draw` receives `RigParts` (`parts`, `proj`, `sk`, `C`, `color`, `flash`) as its first argument.
- Group files hold arrays and tuples, not maps, since a look has no kind field.
- Edited files outside the brief's lists, for types only: `src/gen/stage/threat.ts` (`THREAT` built from `BUILT_THREAT` plus defs), `src/gen/stage/packs.ts` (`shoots` uses `templateOf`), `src/game/game/fight.ts`, `src/render/sprites.ts`, `src/render/view.ts`, `src/content/roster.ts`.

## Stubs left

- Nine empty group files in both registries. pairs-p1a to p4b and be-deep-moth fill them.

## Gotchas

- Look files import only types from `../../rig`: rig reads `MONSTER_LOOKS` while it loads, so a runtime rig import makes a cycle and crashes at load. Take runtime helpers from `../../draw` or from the `RigParts` argument.
- `paper` applies to skeleton bases only: a crawler body is drawn in `C.monster`.
- A look's base must be a skeleton or crawler figure. `hornPost` and `drownedBell` are drawn apart and cannot be a base. For a crawler base, `sk` is not what is drawn: use `proj`.
- `fixedStats` accuracy and evasion add the unit's level, and soft defense grows with it, until monster-stats. So the band test checks hp, attack and armor only.
- `BESTIARY` and `CARD_BY_MONSTER` stay keyed by built kinds. Use `bestiaryOf(kind)` and `CARD_OF.get(kind)` for any kind.
- A def in a group file needs its `kind` in the same-named look group file, or the figure throws "No figure for unit kind".
- `THREAT` lives in `src/gen/stage/threat.ts` (`BUILT_THREAT` plus `threatTable()`), re-exported by `packs.ts`.
- `pairOf` must give a stand-in for an unbuilt kind: `spawnMonster` throws for one.

## Proposed learnings

- A table that reads a registry cannot also be imported by it | `import/no-cycle` fails | src/content | yes (lint)
- Look modules import only types from the rig | the rig reads the look registry at load, so a runtime import is a cycle | src/render/looks | yes (lint)

## Verification

- `pnpm typecheck` and `rtk proxy pnpm lint`: clean. Brief verify tests plus `test/content`: 5 files, 21 tests pass. Full suite with `--testTimeout 60000`: 105 files, 1073 pass, 1 skipped.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium: the rig and the type widening touched several shared files.

## Contract v2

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
export const STAT_BANDS: readonly { small: StatBand; large: StatBand }[]; // by phase 0 to 3

// src/content/monsters/defs/types.ts
export type Size = 'large' | 'small';
export interface MonsterDef {
  kind: PairKind;
  name: string;
  phase: 0 | 1 | 2 | 3;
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
