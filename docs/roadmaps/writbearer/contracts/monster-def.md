---
name: monster-def
version: 1
status: draft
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
  phase: 0 | 1 | 2 | 3; // the phase whose band its stats sit in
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

## Changes

- v1: initial.
