import { affinity } from '../elements';
import { SimEvents } from '../events';
import { lightOf } from '../light';
import type Sim from '../sim';
import { SkillMode, Targeting } from '../skill';
import { canShoot } from '../line';
import { allowed, forbids, refusesRange } from '../targeting';
import { Range, Rank, Side } from '../types';
import type Unit from '../unit';
import { MENDING, REFRESHING } from '../statuses';
import { OrderKind, type PartyOrder, formationSpot, orderedMercs } from '../command';
import { engage, flee, nearest } from './common';
import {
  DEFAULT_TOGGLES,
  MANA_AT,
  Priority,
  type Toggles,
  obeyed,
  skillMode,
  withTraits,
} from './orders';

const COWARD_AT = 0.25;
// Mana a merc that heals keeps back for its healing skills.
const HEAL_RESERVE = 25;
// How close past its reach a holding merc lets enemies come before fighting
const HOLD_SLACK = 0.5;

// The enemies that take the most damage from the merc's attack elements, if
// any takes more than normal. CheckAttackElements lets a job add elements.
function weakest(merc: Unit, enemies: Unit[]): Unit[] {
  const check = {
    id: 'CheckAttackElements',
    disabled: false,
    source: merc,
    elements: [merc.attackElement],
  };
  merc.sim.emit(SimEvents.CheckAttackElements, check);
  let best = 100;
  let out: Unit[] = [];
  for (const e of enemies) {
    let score = 0;
    for (const element of check.elements) {
      score = Math.max(score, affinity(element, e.element, e.elementLevel));
    }
    if (score > best) {
      best = score;
      out = [e];
    } else if (score === best && out.length > 0) {
      out.push(e);
    }
  }
  return out;
}

function pick(merc: Unit, toggles: Toggles, bearer: Unit | null, enemies: Unit[]): Unit | null {
  for (const p of toggles.priorities) {
    let pool: Unit[];
    if (p === Priority.AttackingBearer) {
      pool = bearer ? enemies.filter((e) => e.target === bearer) : [];
    } else if (p === Priority.Elites) {
      pool = enemies.filter((e) => e.rank !== Rank.Normal);
    } else if (p === Priority.Casters) {
      pool = enemies.filter((e) => e.skills.length > 0);
    } else if (p === Priority.Heralds) {
      pool = enemies.filter((e) => e.alarm !== null);
    } else if (p === Priority.WeakToElement) {
      pool = weakest(merc, enemies);
    } else {
      pool = enemies;
    }
    if (pool.length === 0) {
      continue;
    }
    if (p === Priority.LowestHealth) {
      return pool.reduce((a, b) => (b.hp < a.hp ? b : a));
    }
    return nearest(merc, pool);
  }
  return nearest(merc, enemies);
}

// Uses the first skill the merc's orders allow and its rule wants.
function useSkill(sim: Sim, u: Unit, toggles: Toggles, target: Unit | null): boolean {
  // A healer keeps mana back for its healing.
  const reserve = u.skills.some((s) => s.mends === true) ? HEAL_RESERVE : 0;
  for (const skill of u.skills) {
    const mode = skillMode(toggles, skill.id);
    if (mode === SkillMode.Off || !u.canCast(skill)) {
      continue;
    }
    if (skill.mends !== true && u.mana - u.skillCost(skill) < reserve) {
      continue;
    }
    const aimed = skill.aim ? skill.aim(u, sim) : target;
    if ((skill.aim && !aimed) || !skill.wants(u, aimed, sim)) {
      continue;
    }
    // A skill's own aim can name a hostile unit the rules forbid. An ally is not asked.
    if (aimed && forbids(u, aimed)) {
      continue;
    }
    // A targeted spell needs a clear line to its hostile target, unless it lands on a spot.
    if (
      u.job.range === Range.Ranged &&
      skill.targeting === Targeting.Enemy &&
      !skill.spot &&
      !skill.closes &&
      aimed &&
      aimed.side !== u.side &&
      !canShoot(u, aimed)
    ) {
      continue;
    }
    if (mode === SkillMode.Elites && !skill.elite(u, aimed, sim)) {
      continue;
    }
    if (u.startCast(skill, aimed)) {
      return true;
    }
  }
  return false;
}

// The enemies a merc may pick from: those it or the bearer sees, within its
// chase distance of the bearer. A holding merc takes only those in its reach.
function candidatesFor(
  sim: Sim,
  u: Unit,
  toggles: Toggles,
  bearer: Unit | null,
  holding: boolean,
): Unit[] {
  // How far the merc may chase, after its orders and traits
  const chaseCheck = { id: 'CheckChase', disabled: false, source: u, value: toggles.chase };
  sim.emit(SimEvents.CheckChase, chaseCheck);
  const chase = chaseCheck.value;
  const out: Unit[] = [];
  for (const e of sim.living(Side.Monster)) {
    if (holding) {
      if (u.distanceTo(e) <= u.kit.reach + HOLD_SLACK && sim.sees(u, e)) {
        out.push(e);
      }
      continue;
    }
    if (bearer && e.distanceTo(bearer) > chase) {
      continue;
    }
    // With no bearer left to keep to, a merc goes after every enemy that is
    // up, as at the end, in the Creditor's tomb.
    if (!bearer) {
      if (e.aware) {
        out.push(e);
      }
      continue;
    }
    // Only what the merc or the bearer can see: nothing behind a wall.
    if (
      (u.distanceTo(e) <= lightOf(u) && sim.sees(u, e)) ||
      (e.distanceTo(bearer) <= lightOf(u) && sim.sees(bearer, e))
    ) {
      out.push(e);
    }
  }
  return out;
}

// Fights the enemy its priorities pick, with a skill or its weapon. A holding
// merc never steps toward it. Returns whether it found one to fight.
function fight(
  sim: Sim,
  u: Unit,
  toggles: Toggles,
  bearer: Unit | null,
  candidates: Unit[],
  holding: boolean,
  dt: number,
): boolean {
  const target = pick(u, toggles, bearer, allowed(u, candidates));
  if (useSkill(sim, u, toggles, target)) {
    u.target = target;
    return true;
  }
  if (!target) {
    u.target = null;
    return false;
  }
  if (!holding) {
    engage(u, target, dt);
    return true;
  }
  u.target = target;
  if (
    u.distanceTo(target) <= u.kit.reach &&
    (u.job.range !== Range.Ranged || canShoot(u, target))
  ) {
    u.face(target);
    u.startAttack(target);
  }
  return true;
}

// The merc's spot round a point, by its place among the mercs that take orders
function spotOf(sim: Sim, u: Unit, x: number, z: number, angle: number): { x: number; z: number } {
  const slot = Math.max(0, orderedMercs(sim).indexOf(u));
  return formationSpot(x, z, angle, slot, u.traits.includes('loyal'));
}

// Carries out the party's order. Returns false once there is none left to
// follow this tick, so the merc acts on its toggles.
function obey(
  sim: Sim,
  u: Unit,
  order: PartyOrder,
  toggles: Toggles,
  bearer: Unit | null,
  dt: number,
): boolean {
  if (order.kind === OrderKind.Hold) {
    fight(sim, u, toggles, bearer, candidatesFor(sim, u, toggles, bearer, true), true, dt);
    return true;
  }
  if (order.kind === OrderKind.Attack) {
    const target = order.target;
    if (!target.alive || forbids(u, target)) {
      u.command = null;
      return false;
    }
    if (useSkill(sim, u, toggles, target)) {
      u.target = target;
    } else {
      engage(u, target, dt);
    }
    return true;
  }
  // Move and Attack-move: an Attack-move fights what it meets on the way
  if (
    order.kind === OrderKind.AttackMove &&
    fight(sim, u, toggles, bearer, candidatesFor(sim, u, toggles, bearer, false), false, dt)
  ) {
    return true;
  }
  u.target = null;
  const spot = sim.clamp(spotOf(sim, u, order.x, order.z, order.angle));
  if (u.travel(spot.x, spot.z, dt, 0.3)) {
    u.command = null;
  }
  return true;
}

export function thinkMerc(sim: Sim, u: Unit, dt: number): void {
  const toggles = withTraits(u, obeyed(u, u.toggles ?? DEFAULT_TOGGLES));
  const bearer = sim.bearer?.alive ? sim.bearer : null;
  // A coward near death runs from the nearest enemy.
  if (u.traits.includes('cowardly') && u.hp < u.derived.maxHp * COWARD_AT) {
    const threat = nearest(
      u,
      sim.living(Side.Monster).filter((e) => e.aware),
    );
    if (threat && u.distanceTo(threat) <= lightOf(u)) {
      flee(u, threat, dt);
      return;
    }
  }
  // The party's order comes before the merc's own toggles.
  const order = u.command;
  if (order && obey(sim, u, order, toggles, bearer, dt)) {
    return;
  }
  // Idle: the merc fights by its toggles, or keeps its spot by the bearer.
  const candidates = candidatesFor(sim, u, toggles, bearer, false);
  if (fight(sim, u, toggles, bearer, candidates, false, dt)) {
    return;
  }
  // A ranged merc whose enemies are refused by a rule that asks it to close in does so.
  if (u.job.range === Range.Ranged) {
    const open: Unit[] = [];
    for (const e of candidates) {
      if (!e.hidden && refusesRange(u, e)) {
        open.push(e);
      }
    }
    const refused = nearest(u, open);
    if (refused) {
      u.travel(refused.x, refused.z, dt, 0.3);
      return;
    }
  }
  if (!bearer) {
    return;
  }
  const spot = spotOf(sim, u, bearer.x, bearer.z, bearer.angle);
  u.travel(spot.x, spot.z, dt, 0.3);
}

// Drinks from the belt by the merc's rules. Drinking takes no time.
export function drinkFromBelt(u: Unit, toggles: Toggles): void {
  if (u.potionCooldown > 0) {
    return;
  }
  const heal = u.beltPotion('health');
  if (heal && u.hp < u.derived.maxHp * toggles.drinkAt && !u.statuses.has(MENDING.id)) {
    u.drink(heal);
    return;
  }
  const mana = u.beltPotion('mana');
  if (
    mana &&
    u.skills.length > 0 &&
    u.target?.alive === true &&
    u.mana < u.derived.maxMana * MANA_AT &&
    !u.statuses.has(REFRESHING.id)
  ) {
    u.drink(mana);
  }
}
