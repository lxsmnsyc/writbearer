import type { ComponentProps, JSX } from 'solid-js';
import type { FlightStyle } from '../../sim/flight';
import type { Hunt } from '../../sim/ai';
import type { Upgrade } from '../../sim/builds';
import type { Passive, Skill, StatRow } from '../../sim/skill';
import type { BaseStats, Job, Modifier, Weapon } from '../../sim/stats';
import type { Element, Race, Rank } from '../../sim/types';
import type { Kit } from '../../sim/unit';
import type { JobWeapon } from '../../sim/weapon';

/** What a unit is made from: its job, stats, bare weapon and kit. */
export interface Template {
  job: Job;
  base: BaseStats;
  weapon: Weapon;
  kit: Partial<Kit>;
  modifiers?: Modifier[];
  race?: Race;
  rank?: Rank;
  element?: Element;
  elementLevel?: number;
  attackElement?: Element;
  hunt?: Hunt;
  // Takes an item from the pack and runs for an exit (src/sim/theft.ts)
  thief?: boolean;
  // Flies: out of melee reach while aloft (src/sim/flight.ts)
  flies?: FlightStyle;
  // Grabs a ward and drags it to an exit (src/sim/grab.ts)
  kidnapper?: boolean;
  skills?: Skill[];
}

/** The slot a job fills at the Guild House. */
export type Role = 'guard' | 'striker' | 'support';

/**
 * An icon from game-icons.net, imported as `~icons/game-icons/<name>`. Only
 * the interface draws it: the simulation never calls it, and tests stub
 * every `~icons` import (vitest.config.ts).
 */
export type SpellIcon = (props: ComponentProps<'svg'>) => JSX.Element;

/** A job's innate passive: known from level 1, at rank 1, with no shard to raise it. */
export interface Innate {
  name: string;
  effect: Passive;
  describe: () => string;
  // Its numbers, at rank 1, for the tooltip
  rows: readonly StatRow[];
}

/**
 * Everything that defines a merc job, from docs/design/16-builds.md. One
 * module per job, under src/content/jobs/<kind>, registered in JOBS.
 */
export interface JobDef {
  // The merc kind, such as 'warden'. Also its key in JOBS, LOOKS and ICONS.
  kind: string;
  // Job stats, base stats, bare weapon and kit. `template.job.name` is the
  // name item bases list in `jobs`.
  template: Template;
  // Discipline before levels and traits
  discipline: number;
  role: Role;
  // Can kill what attacks the bearer alone. The first recruit is a fighter.
  fighter: boolean;
  // Offered at the Guild House
  hireable: boolean;
  // One line on the offer card
  blurb: string;
  // The 4 spells, in cast priority order. The last one is the filler.
  spells: readonly [Skill, Skill, Skill, Skill];
  innate: Innate;
  // 12 elite upgrades, 3 per spell
  upgrades: Upgrade[];
  // Its weapon line: the signature shape and 3 tiers, never an item
  weapon: JobWeapon;
  // The potions on its belt
  starterBelt: readonly (readonly [string, number])[];
  // Its own spell icons, by spell id. The spell panel falls back to the
  // shared icons of src/ui/icons.ts, then to a plain one.
  icons: Readonly<Partial<Record<string, SpellIcon>>>;
}
