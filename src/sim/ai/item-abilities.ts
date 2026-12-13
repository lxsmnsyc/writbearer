import { type ItemAbility, abilitiesOf } from '../item';
import { SimEvents } from '../events';
import { SkillMode } from '../skill';
import type Sim from '../sim';
import { Rank, Side } from '../types';
import type Unit from '../unit';
import { DEFAULT_TOGGLES, type Toggles, obeyed, skillMode } from './orders';

// An elite or boss this near wakes an Elites-mode active.
const ELITE_REACH = 8;
// The target of a Target pack rule must be this near.
const PACK_REACH = 6;
// Allies hurt: this many below HURT_SHARE, or one below DEEP_SHARE.
const HURT_COUNT = 2;
const HURT_SHARE = 0.6;
const DEEP_SHARE = 0.35;
// Foes near: this many aware foes, or one elite or boss.
const FOES_COUNT = 3;
// Target pack: this many other foes around the target, or an elite or boss.
const PACK_COUNT = 2;

type Active = Extract<ItemAbility, { kind: 'active' }>;

const isElite = (u: Unit): boolean => u.rank !== Rank.Normal;

const foesOf = (sim: Sim, u: Unit): Unit[] =>
  sim.living(u.side === Side.Monster ? Side.Party : Side.Monster);

// Allies hurt: 2 or more allies in radius below 60% health, or 1 below 35%
function alliesHurt(sim: Sim, u: Unit, radius: number): boolean {
  let hurt = 0;
  for (const ally of sim.living(u.side)) {
    if (u.distanceTo(ally) > radius) {
      continue;
    }
    const share = ally.hp / ally.derived.maxHp;
    if (share < DEEP_SHARE) {
      return true;
    }
    if (share < HURT_SHARE) {
      hurt++;
    }
  }
  return hurt >= HURT_COUNT;
}

// Foes near: 3 or more aware foes in radius of the wearer, or 1 elite or boss
function foesNear(sim: Sim, u: Unit, radius: number): boolean {
  let count = 0;
  for (const foe of foesOf(sim, u)) {
    if (foe.aware && u.distanceTo(foe) <= radius) {
      if (isElite(foe)) {
        return true;
      }
      count++;
    }
  }
  return count >= FOES_COUNT;
}

// Target pack: the target is within 6 tiles and is an elite or boss, or has 2 or more other foes within radius of it
function targetPack(sim: Sim, u: Unit, radius: number): boolean {
  const target = u.target;
  if (!target?.alive || target.side === u.side || u.distanceTo(target) > PACK_REACH) {
    return false;
  }
  if (isElite(target)) {
    return true;
  }
  let others = 0;
  for (const foe of foesOf(sim, u)) {
    if (foe !== target && target.distanceTo(foe) <= radius) {
      others++;
    }
  }
  return others >= PACK_COUNT;
}

/** Whether an active's rule holds for the wearer now. */
export function ruleHolds(sim: Sim, u: Unit, ability: Active): boolean {
  switch (ability.rule) {
    case 'alliesHurt':
      return alliesHurt(sim, u, ability.radius);
    case 'foesNear':
      return foesNear(sim, u, ability.radius);
    default:
      return targetPack(sim, u, ability.radius);
  }
}

/** Whether an aware elite or boss stands within 8 tiles. */
export function eliteNear(sim: Sim, u: Unit): boolean {
  for (const foe of foesOf(sim, u)) {
    if (foe.aware && isElite(foe) && u.distanceTo(foe) <= ELITE_REACH) {
      return true;
    }
  }
  return false;
}

/** Sets every item cooldown to 0, where spell cooldowns are reset. */
export function resetItemCooldowns(u: Unit): void {
  for (const id of u.itemCooldowns.keys()) {
    u.itemCooldowns.set(id, 0);
  }
}

/**
 * Fires the first active the merc's rules allow. Checked every think, even
 * mid-swing, like the potion check. At most one fires per call.
 */
export function useItemAbilities(sim: Sim, u: Unit): boolean {
  const actives = abilitiesOf(u).filter((a): a is Active => a.kind === 'active');
  if (actives.length === 0) {
    return false;
  }
  // A merc too unruly to hold an Elites order treats it as Auto
  const toggles = obeyed(u, u.toggles ?? DEFAULT_TOGGLES);
  for (const ability of actives) {
    const mode = skillMode(toggles, ability.id);
    if (mode === SkillMode.Off || (u.itemCooldowns.get(ability.id) ?? 0) > 0) {
      continue;
    }
    if (mode === SkillMode.Elites && !eliteNear(sim, u)) {
      continue;
    }
    if (!ruleHolds(sim, u, ability)) {
      continue;
    }
    // Cooldown reduction shortens an item's cooldown as it does a spell's
    u.itemCooldowns.set(ability.id, ability.cooldown * (1 - u.derived.cooldownCut / 100));
    ability.use(u, sim);
    sim.emit(SimEvents.UnitItemAbility, {
      id: 'UnitItemAbility',
      disabled: false,
      source: u,
      ability: ability.id,
      target: u.target,
    });
    return true;
  }
  return false;
}

/** One active of a merc as the panel shows it. */
export interface ActiveRow {
  id: string;
  name: string;
  describe: string;
  // Seconds left, and the full cooldown
  left: number;
  cooldown: number;
  mode: SkillMode;
}

/** The merc's actives with each mode under its orders and its cooldown now. */
export function activeRows(u: Unit, toggles: Toggles): ActiveRow[] {
  const rows: ActiveRow[] = [];
  for (const a of abilitiesOf(u)) {
    if (a.kind === 'active') {
      rows.push({
        id: a.id,
        name: a.name,
        describe: a.describe,
        left: u.itemCooldowns.get(a.id) ?? 0,
        cooldown: a.cooldown,
        mode: skillMode(toggles, a.id),
      });
    }
  }
  return rows;
}
