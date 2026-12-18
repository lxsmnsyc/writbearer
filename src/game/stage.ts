import { type Stage, floorOf, holesOf, rectOf, solidsOf } from '../gen/stage';
import { type Rect, inRect } from '../sim/nav';
import { freeControlled } from '../sim/control';
import { forgetArea } from '../sim/progress';
import type Sim from '../sim/sim';
import { Side } from '../sim/types';
import type Unit from '../sim/unit';
import { type MercKind, spawnBearer, spawnMerc } from '../content/roster';
import { setArea } from './area-spawn';
import { startLives } from './lives';
import { spawnStage } from './stage-spawn';

export { assassinAmong } from './stage-spawn';

/**
 * Lays a stage's floor and obstacles into the simulation, and spawns its
 * packs and its boss. Returns the boss, if the stage has one.
 */
export function enterStage(sim: Sim, stage: Stage): Unit | null {
  // A record from an area that was never cleared must not cut this area's levels
  for (const u of sim.units) {
    if (u.side === Side.Party) {
      forgetArea(u);
    }
  }
  sim.area++;
  sim.obstacles.length = 0;
  sim.obstacles.push(...solidsOf(stage));
  sim.holes.length = 0;
  sim.holes.push(...holesOf(stage));
  sim.setWorld([floorOf(stage)]);
  setArea(sim, stage);
  return spawnStage(sim, stage);
}

/**
 * Joins a stage to the world beside the one the party is in: its obstacles
 * join theirs, the floor becomes both, and its packs and boss wait in it.
 * Returns the boss, if it has one.
 */
export function joinStage(sim: Sim, stage: Stage, floor: readonly Rect[]): Unit | null {
  sim.obstacles.push(...solidsOf(stage));
  sim.holes.push(...holesOf(stage));
  sim.setWorld(floor);
  setArea(sim, stage);
  return spawnStage(sim, stage);
}

/**
 * Drops an area the party has left: what stands in it is gone, and the
 * party's own, living or dead, are brought to `to`. The floor and obstacles
 * become those of `kept`.
 */
export function dropStage(
  sim: Sim,
  gone: Stage,
  kept: readonly Stage[],
  to: { x: number; z: number },
): void {
  const r = rectOf(gone);
  const elsewhere = (p: { x: number; z: number }): boolean =>
    kept.some((k) => inRect(rectOf(k), p));
  const left = (p: { x: number; z: number }): boolean => inRect(r, p) && !elsewhere(p);
  let n = 0;
  for (const u of sim.units) {
    if (!left(u)) {
      continue;
    }
    if (u.side === Side.Party) {
      // Round the spot, so they do not land on each other
      const a = n++ * 2.4;
      u.x = to.x + Math.cos(a) * 0.8;
      u.z = to.z + Math.sin(a) * 0.8;
      u.order = null;
      u.command = null;
    } else {
      sim.units.delete(u);
    }
  }
  for (const list of [sim.projectiles, sim.traps, sim.zones, sim.warnings]) {
    for (let i = list.length - 1; i >= 0; i--) {
      if (left(list[i])) {
        list.splice(i, 1);
      }
    }
  }
  sim.obstacles.length = 0;
  sim.holes.length = 0;
  for (const k of kept) {
    sim.obstacles.push(...solidsOf(k));
    sim.holes.push(...holesOf(k));
  }
  sim.setWorld(kept.map(floorOf));
}

// How near the bearer comes before a boss wakes. A blow wakes it sooner.
const WAKE_REACH = 13;

/**
 * Wakes a boss once the bearer comes near it. Returns whether it woke now.
 * There is no way back out of a boss's field, so the fight is on.
 */
export function wakeBoss(sim: Sim, boss: Unit | null): boolean {
  const bearer = sim.bearer;
  if (!boss?.alive || boss.aware || !bearer?.alive) {
    return false;
  }
  if (boss.distanceTo(bearer) > WAKE_REACH) {
    return false;
  }
  boss.aware = true;
  return true;
}

/** The level mercs start a run at. */
export const START_LEVEL = 1;

/** The bearer at a stage's entrance, with any mercs it starts with. */
export function spawnParty(
  sim: Sim,
  stage: Stage,
  mercs: readonly Exclude<MercKind, 'bearer'>[] = ['vanguard', 'ranger'],
  level = START_LEVEL,
): Unit {
  const { x, z } = stage.entrance;
  const bearer = spawnBearer(sim, x, z);
  mercs.forEach((kind, i) => {
    const merc = spawnMerc(sim, kind, level, x + 1 - i * 0.6, z - 1 + i);
    merc.lives = startLives(sim);
  });
  return bearer;
}

/**
 * Moves the party onto a new stage's entrance: the living and the dead
 * alike, since dead mercs come along. Monsters of the old stage stay behind.
 */
export function carryParty(sim: Sim, stage: Stage): void {
  freeControlled(sim);
  const party = [...sim.units].filter((u) => u.side === Side.Party);
  for (const u of sim.units) {
    if (!party.includes(u)) {
      sim.units.delete(u);
    }
  }
  sim.projectiles.length = 0;
  sim.warnings.length = 0;
  const { x, z } = stage.entrance;
  party.forEach((u, i) => {
    const a = (i / party.length) * Math.PI * 2;
    const r = u === sim.bearer ? 0 : 1.1;
    u.x = x + 0.5 + Math.cos(a) * r;
    u.z = z + Math.sin(a) * r;
    u.order = null;
    u.command = null;
    u.target = null;
    u.swing = -1;
    u.cast = null;
  });
}
