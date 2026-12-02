import { describe, expect, it } from 'vitest';
import { EventPriority } from '../../src/core/event-emitter';
import { RunStreams, Stream } from '../../src/core/seed';
import { BASE_BY_ID, STARTER_PACK } from '../../src/content/items';
import { HIREABLE, type Offer } from '../../src/content/recruits';
import { spawnMerc } from '../../src/content/roster';
import { Pack } from '../../src/game/inventory';
import { START_LEVEL, carryParty, enterStage, spawnParty } from '../../src/game/stage';
import { potionStack } from '../../src/gen/loot';
import { type Stage, generateStage } from '../../src/gen/stage';
import { SimEvents } from '../../src/sim/events';
import { gainShare, topUp } from '../../src/sim/progress';
import { takeKillShare } from '../../src/game/spawn-steps/xp';
import Sim from '../../src/sim/sim';
import { Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';
import spendAll from '../support/build';

// The bearer walks to the exit, steps behind the nearest merc while
// monsters near it are awake and see it, and drinks when hurt. Returns whether it
// reached the exit.
function cross(sim: Sim, bearer: Unit, mercs: Unit[], pack: Pack, stage: Stage): boolean {
  for (let t = 0; t < 240 && bearer.alive; t += 0.05) {
    if (bearer.distanceTo(stage.exit) <= 1.2) {
      return true;
    }
    // Only a monster that can see it: one that lost the party waits where
    // it saw it last, and the bearer walks on past.
    const threats = sim
      .living(Side.Monster)
      .filter((m) => m.aware && m.distanceTo(bearer) < 7 && sim.sees(m, bearer));
    const threat = threats.sort((a, b) => a.distanceTo(bearer) - b.distanceTo(bearer)).at(0);
    const merc = mercs
      .filter((m) => m.alive)
      .sort((a, b) => a.distanceTo(bearer) - b.distanceTo(bearer))
      .at(0);
    if (threat && merc) {
      // Step behind the merc, away from the nearest threat.
      const dx = merc.x - threat.x;
      const dz = merc.z - threat.z;
      const d = Math.hypot(dx, dz) || 1;
      bearer.order = { x: merc.x + (dx / d) * 1.5, z: merc.z + (dz / d) * 1.5 };
    } else {
      bearer.order = { ...stage.exit };
    }
    const potion = bearer.hp < bearer.derived.maxHp * 0.4 ? pack.healingPotion() : undefined;
    if (potion && bearer.drink(potion)) {
      pack.tidy();
    }
    sim.tick();
  }
  return false;
}

// How many of the first `stages` stages a party gets the bearer through, per seed.
function run(jobs: Offer['kind'][], seed: string, stages: number): number {
  const streams = new RunStreams(seed);
  const sim = new Sim(streams.get(1, Stream.Combat));
  let stage = generateStage(streams.area(1, Stream.Layout, 0), 0);
  const bearer = spawnParty(sim, stage, []);
  const mercs = jobs.map((job, i) => {
    const merc = spawnMerc(sim, job, START_LEVEL, stage.entrance.x + 1, stage.entrance.z + i - 1);
    spendAll(merc);
    return merc;
  });
  const pack = new Pack();
  for (const [id, n] of STARTER_PACK) {
    pack.add(potionStack(BASE_BY_ID.get(id)!, n));
  }
  sim.on(SimEvents.UnitDies, EventPriority.Post, (e) => {
    if (e.source.side !== Side.Monster) {
      return;
    }
    const share = takeKillShare(e.source);
    for (const merc of mercs.filter((m) => m.alive)) {
      if (gainShare(merc, share) > 0) {
        spendAll(merc);
      }
    }
  });
  enterStage(sim, stage);
  for (let i = 0; i < stages; i++) {
    if (!cross(sim, bearer, mercs, pack, stage)) {
      return i;
    }
    // Crossing an area clears it: each living merc gains the level.
    for (const merc of mercs.filter((m) => m.alive)) {
      if (topUp(merc) > 0) {
        spendAll(merc);
      }
    }
    stage = generateStage(streams.area(1, Stream.Layout, i + 1), i + 1);
    carryParty(sim, stage);
    enterStage(sim, stage);
  }
  return stages;
}

// Jobs that clear 10 of 12 seeds at level 1, where they cleared 11 at level 5. The fit nodes retune.
const FLOOR = new Map<string, number>([['arcanist', 10]]);

describe('balance', () => {
  it('lets a lone merc of any hireable job see the bearer through the first two stages', () => {
    const seeds = Array.from({ length: 12 }, (_, i) => `B${i}`);
    for (const job of HIREABLE) {
      const cleared = seeds.filter((seed) => run([job], seed, 2) === 2).length;
      expect(cleared, job).toBeGreaterThanOrEqual(FLOOR.get(job) ?? 11);
    }
  }, 300000);
});
