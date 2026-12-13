import type { Lifecycle } from '../core/lifecycle';
import type Sim from './sim';
import { allowed } from './targeting';
import { DamageFlags } from './types';
import type Unit from './unit';

/** How a merc may use one of its skills. The player sets it per skill. */
export const enum SkillMode {
  // Uses it whenever its rule says so
  Auto = 0,
  // Only against elites and bosses
  Elites = 1,
  Off = 2,
}

/** Who a skill is aimed at. */
export const enum Targeting {
  // The merc's current target
  Enemy = 0,
  // The merc itself, such as a shout around it
  Self = 1,
  // An ally or the bearer, picked by the skill's `aim`
  Ally = 2,
}

/**
 * One line of a spell's numbers in its tooltip, such as "Damage 140 / 150 %".
 * `value` calls the function or constant the spell's own code uses, so the
 * tooltip cannot drift from the sim.
 */
export interface StatRow {
  label: string;
  // The number at a spell rank. A number that does not grow ignores the rank.
  value: (rank: number) => number;
  // Printed after the number, such as '%' or ' s'
  unit?: string;
  // What the number acts on, such as 'physical' or 'move speed'
  note?: string;
}

/** A row's numbers, one per rank up to `ranks`, or one alone when it does not grow. */
export function listValues(row: StatRow, ranks: number): number[] {
  const values: number[] = [];
  for (let rank = 1; rank <= ranks; rank++) {
    values.push(row.value(rank));
  }
  for (const value of values) {
    if (value !== values[0]) {
      return values;
    }
  }
  return values.slice(0, 1);
}

/**
 * An active skill. Times are in seconds and distances in tiles. The skill
 * costs mana when the windup starts, and takes effect on release.
 */
export interface Skill {
  id: string;
  name: string;
  // What it does at a rank
  describe: (rank: number) => string;
  // Its numbers by rank, for the tooltip. Every merc spell has them.
  rows?: readonly StatRow[];
  cost: number;
  // A cost in a job resource (src/sim/resource.ts), paid beside the mana
  spends?: { resource: string; cost: number };
  cooldown: number;
  windup: number;
  recovery: number;
  targeting: Targeting;
  // Lands on a spot around its target, so a wall between them does not stop it
  spot?: boolean;
  // Closes the gap to its target, so it needs a path and not a line
  closes?: boolean;
  // Heals or raises the party. A merc that has such skills keeps mana back
  // for them, and spends only the rest on others.
  mends?: boolean;
  /**
   * Whether the merc's AI wants to use it now. `target` is whom the merc
   * is fighting, or null. Mana and cooldown are checked elsewhere.
   */
  wants: (unit: Unit, target: Unit | null, sim: Sim) => boolean;
  /**
   * Picks the skill's own target, such as the ally most in need of healing,
   * instead of whom the merc is fighting. Null means nobody needs it.
   */
  aim?: (unit: Unit, sim: Sim) => Unit | null;
  /**
   * Its area hits also reach the caster's own side, as Meteor does. The
   * function form decides per caster. Read it through `areaVictims`.
   */
  friendlyFire?: boolean | ((unit: Unit) => boolean);
  /** Whether a use would reach an elite or a boss, for the Elites mode. */
  elite: (unit: Unit, target: Unit | null, sim: Sim) => boolean;
  /** The effect, on the release frame. */
  release: (unit: Unit, target: Unit | null, sim: Sim) => void;
}

/** A skill being used: windup, release, then recovery. */
export interface Cast {
  skill: Skill;
  target: Unit | null;
  // Seconds since the windup began
  t: number;
}

/**
 * A passive skill. Learning it, or a new rank of it, sets it up again at the
 * new rank: its listeners and bonuses last while the merc has it.
 */
export interface Passive {
  id: string;
  setup: (unit: Unit, rank: number) => Lifecycle;
}

/** One unit an area skill hits, and the damage flags for that hit. */
export interface Victim {
  target: Unit;
  flags: number;
}

/**
 * Whom an area skill hits within `radius` tiles of a point: the foes the
 * caster may target, and, when the skill has `friendlyFire` for this caster,
 * the living units of its own side other than the caster. Their hits carry
 * `AoE`, and `FriendlyFire` for the caster's own side.
 */
export function areaVictims(
  source: Unit,
  skill: Skill,
  at: { x: number; z: number },
  radius: number,
): Victim[] {
  const out: Victim[] = [];
  const near = (u: Unit): boolean => Math.hypot(u.x - at.x, u.z - at.z) <= radius;
  for (const target of allowed(source, source.sim.foes(source.side))) {
    if (near(target)) {
      out.push({ target, flags: DamageFlags.AoE });
    }
  }
  const ff = skill.friendlyFire;
  if (ff === true || (typeof ff === 'function' && ff(source))) {
    for (const target of source.sim.living(source.side)) {
      if (target !== source && near(target)) {
        out.push({ target, flags: DamageFlags.AoE | DamageFlags.FriendlyFire });
      }
    }
  }
  return out;
}
