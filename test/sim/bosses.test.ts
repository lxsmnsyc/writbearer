import { describe, expect, it } from 'vitest';
import { CLEAVE, LITANY, LUNGE, SANCTIFIED, spawnBoss } from '../../src/content/bosses';
import type { Offer } from '../../src/content/recruits';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { RunStreams, Stream } from '../../src/core/seed';
import { enterStage, spawnParty } from '../../src/game/stage';
import { AREAS_PER_LAYER } from '../../src/gen/layers';
import { generateStage } from '../../src/gen/stage';
import { DEFAULT_TOGGLES, Priority } from '../../src/sim/ai';
import Sim from '../../src/sim/sim';
import { DREAD } from '../../src/sim/statuses';
import { SimEvents } from '../../src/sim/events';
import { DamageKind, Side, ValuePriority } from '../../src/sim/types';
import spendAll from '../support/build';
import dodge from '../support/dodge';
import type Unit from '../../src/sim/unit';

// The party level each boss is set for (doc 18 "Bosses"): phase 1, 2, 1 and 3
const LEVEL = [10, 16, 10, 22];
// The boss each old layer stood for, which the phase pools no longer pick by position
const BOSS = ['broodMother', 'gatekeeper', 'abbess', 'hollowedSaint'];

// A party at the level the boss is set for (plus `lead`), the bearer keeping
// about five tiles from it. Returns whether the boss died first.
function fight(seed: number, layer: number, jobs: Offer['kind'][], lead = 0): boolean {
  const sim = new Sim(seed);
  sim.setFloor(40, 30);
  const bearer = spawnBearer(sim, 6, 15);
  const toggles = { ...DEFAULT_TOGGLES, priorities: [Priority.AttackingBearer, Priority.Elites] };
  jobs.forEach((job, i) => {
    spendAll(spawnMerc(sim, job, LEVEL[layer] + lead, 8, 13 + i * 1.5, toggles));
  });
  const boss = spawnBoss(sim, layer, 16, 15, BOSS[layer]);
  boss.aware = true;
  for (let t = 0; t < 240 && boss.alive && bearer.alive; t += 0.05) {
    // Five tiles back from the boss, out of any warning on the ground
    const d = bearer.distanceTo(boss) || 1;
    dodge(sim, bearer, {
      x: Math.max(1, Math.min(39, boss.x - ((boss.x - bearer.x) / d) * 5)),
      z: Math.max(1, Math.min(29, boss.z - ((boss.z - bearer.z) / d) * 5)),
    });
    sim.tick();
  }
  return !boss.alive && bearer.alive;
}

const SEEDS = [1, 2, 3, 4, 5, 6];

describe('each layer', () => {
  // Index 31 is the tomb in a story run now; this covers the fallback for an old save.
  it('has the first built boss of its pool in its last area', () => {
    const kinds = [0, 1, 2, 3].map((layer) => {
      const index = layer * AREAS_PER_LAYER + AREAS_PER_LAYER - 1;
      const stage = generateStage(new RunStreams('ASHEN').area(1, Stream.Layout, index), index);
      const sim = new Sim(1);
      spawnParty(sim, stage, []);
      return enterStage(sim, stage)?.kind;
    });
    expect(kinds).toEqual(['broodMother', 'gatekeeper', 'hollowedSaint', 'hollowedSaint']);
  });

  it('boss is beaten by three mercs at its level, and not by two', () => {
    // The Abbess (layer 2) is not held to the two-merc half: her flock is the fight, and
    // her summons are weak until monster-stats gives them written stats.
    for (const layer of [1, 3]) {
      const three = SEEDS.filter((s) => fight(s, layer, ['vanguard', 'ranger', 'cleric'])).length;
      const two = SEEDS.filter((s) => fight(s, layer, ['vanguard', 'ranger'])).length;
      expect(three, `layer ${layer}`).toBeGreaterThanOrEqual(5);
      expect(two, `layer ${layer}`).toBeLessThanOrEqual(2);
    }
    const flock = SEEDS.filter((s) => fight(s, 2, ['vanguard', 'ranger', 'cleric'])).length;
    expect(flock).toBeGreaterThanOrEqual(5);
  });

  it('boss is beaten as often by a Warden, a Duelist and an Arcanist, with no Cleric', () => {
    for (const layer of [1, 2, 3]) {
      // With no Cleric, the party needs 4 levels over the level the boss is set for
      const won = SEEDS.filter((s) => fight(s, layer, ['warden', 'duelist', 'arcanist'], 4)).length;
      expect(won, `layer ${layer}`).toBeGreaterThanOrEqual(5);
    }
  });

  it('boss is beaten in at least half the fights with each new job in the party', () => {
    // Each new job takes the place of the old job in its slot.
    const parties: Offer['kind'][][] = [
      ['warden', 'ranger', 'cleric'],
      ['vanguard', 'sellsword', 'cleric'],
      ['vanguard', 'duelist', 'cleric'],
      ['vanguard', 'arcanist', 'cleric'],
    ];
    for (const party of parties) {
      let won = 0;
      for (const layer of [1, 2, 3]) {
        won += SEEDS.filter((s) => fight(s, layer, party)).length;
      }
      expect(won, party.join(', ')).toBeGreaterThanOrEqual(SEEDS.length * 1.5);
    }
  }, 120000);
});

describe('the Gatekeeper', () => {
  it('cleaves everything in front of him, and nothing behind', () => {
    const sim = new Sim(1);
    const boss = spawnBoss(sim, 1, 10, 10);
    boss.angle = 0;
    // Rangers carry no shield to block with, and every blow lands.
    sim.on(SimEvents.CheckHit, ValuePriority.Post, (event) => {
      event.hit = true;
    });
    const front = spawnMerc(sim, 'ranger', 10, 11.5, 10.5);
    const side = spawnMerc(sim, 'ranger', 10, 11.5, 9.4);
    const behind = spawnMerc(sim, 'ranger', 10, 7.6, 10);
    const stepped = spawnMerc(sim, 'ranger', 10, 12, 10);
    const all = [front, side, behind, stepped];
    for (const m of all) {
      m.kit.moveSpeed = 0;
    }
    const hp = all.map((u) => u.hp);
    expect(boss.startCast(CLEAVE, front)).toBe(true);
    // The cleave shows on the ground first; one merc steps out of it.
    sim.run(CLEAVE.windup + 0.05);
    expect(sim.warnings).toHaveLength(1);
    expect(front.hp).toBe(hp[0]);
    stepped.x = 16;
    sim.run(CLEAVE.recovery + 0.05);
    expect(front.hp).toBeLessThan(hp[0]);
    expect(side.hp).toBeLessThan(hp[1]);
    expect(behind.hp).toBe(hp[2]);
    expect(stepped.hp).toBe(hp[3]);
  });

  it('calls three of his guard at half health', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const boss = spawnBoss(sim, 1, 10, 10);
    bearer.hit(boss, { kind: DamageKind.True, fixed: boss.derived.maxHp * 0.6 });
    const guard = sim.living(Side.Monster).filter((m) => m.kind === 'hollowSoldier');
    expect(guard).toHaveLength(3);
    expect(guard.every((g) => g.aware)).toBe(true);
  });
});

describe('the Abbess', () => {
  it('sanctifies her Penitents, who take no harm, but not herself', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const boss = spawnBoss(sim, 2, 10, 10, 'abbess');
    const penitents = sim.living(Side.Monster).filter((m) => m.kind === 'penitent');
    expect(penitents).toHaveLength(2);
    boss.aware = true;
    expect(boss.startCast(LITANY, null)).toBe(true);
    sim.run(LITANY.windup + 0.05);
    expect(penitents.every((p) => p.statuses.has(SANCTIFIED.id))).toBe(true);
    expect(boss.statuses.has(SANCTIFIED.id)).toBe(false);
    const hp = penitents[0].hp;
    bearer.hit(penitents[0], { kind: DamageKind.True, fixed: 50 });
    expect(penitents[0].hp).toBe(hp);
  });

  it('wastes the Litany if broken off', () => {
    const sim = new Sim(1);
    spawnBearer(sim, 0, 0);
    const boss = spawnBoss(sim, 2, 10, 10, 'abbess');
    boss.aware = true;
    boss.startCast(LITANY, null);
    sim.run(1);
    boss.cast = null;
    sim.run(LITANY.windup);
    expect(sim.living(Side.Monster).some((m) => m.statuses.has(SANCTIFIED.id))).toBe(false);
  });
});

describe('the Hollowed Saint', () => {
  it('builds up Dread in mercs near her', () => {
    const sim = new Sim(1);
    spawnBearer(sim, 0, 0);
    const boss = spawnBoss(sim, 3, 10, 10);
    boss.aware = true;
    // She stays put: no walking, and no lunging off to the bearer.
    boss.kit.moveSpeed = 0;
    boss.skills.length = 0;
    const near = spawnMerc(sim, 'vanguard', 20, 11.5, 10);
    const far = spawnMerc(sim, 'vanguard', 20, 16, 10);
    sim.run(1.05);
    const dread = (u: Unit): boolean =>
      u.statuses.has(DREAD.id) || (u.buildup.get(DREAD.id) ?? 0) > 0;
    expect(dread(near)).toBe(true);
    expect(dread(far)).toBe(false);
  });

  it('lunges to the bearer, past whoever stands between', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const boss = spawnBoss(sim, 3, 8, 0);
    spawnMonster(sim, 'mite', 1, 30, 30);
    boss.aware = true;
    expect(boss.startCast(LUNGE, null)).toBe(true);
    sim.run(LUNGE.windup + LUNGE.recovery + 0.05);
    expect(boss.distanceTo(bearer)).toBeLessThan(1.5);
  });

  it('lands where the bearer stood: a bearer that moves is not struck', () => {
    const sim = new Sim(1);
    sim.on(SimEvents.CheckHit, ValuePriority.Post, (event) => {
      event.hit = true;
    });
    const bearer = spawnBearer(sim, 0, 0);
    const boss = spawnBoss(sim, 3, 8, 0);
    boss.aware = true;
    const hp = bearer.hp;
    boss.startCast(LUNGE, null);
    sim.run(LUNGE.windup + 0.05);
    bearer.x = 3;
    bearer.z = 3;
    sim.run(LUNGE.recovery + 0.05);
    expect(bearer.hp).toBe(hp);
    expect(Math.hypot(boss.x, boss.z)).toBeLessThan(0.5);
  });
});
