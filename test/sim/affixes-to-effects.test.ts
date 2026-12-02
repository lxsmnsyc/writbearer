import { describe, expect, it } from 'vitest';
import { effectsOf } from '../../src/content/area-effects/run';
import { MINI_BOSSES, type MiniBossId, spawnMiniBoss } from '../../src/content/minibosses';
import { CLOSED_RANKS, RALLIED, VIGILANT } from '../../src/content/miniboss-skills';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { enterStage } from '../../src/game/stage';
import { PHASES } from '../../src/gen/layers';
import { ENCOUNTERS } from '../../src/gen/encounters';
import { type Stage, generateStage } from '../../src/gen/stage';
import { fieldedPair } from '../../src/gen/stage/waves';
import { monsterSkill } from '../../src/sim/ai/monster';
import { CHILL } from '../../src/sim/statuses';
import { XP_WEIGHT, xpWeight } from '../../src/sim/progress';
import Sim from '../../src/sim/sim';
import { SimEvents } from '../../src/sim/events';
import { DamageFlags, DamageKind, DamagePriority, Rank, Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';
import { updateWarnings } from '../../src/sim/warning';
import { eliteLabel } from '../../src/render/draw/labels';

const DT = 0.05;

function arena(): Sim {
  const sim = new Sim(1);
  sim.setWorld([{ x0: 0, z0: 0, x1: 60, z1: 60 }]);
  return sim;
}

const kill = (u: Unit): void => {
  u.hit(u, { kind: DamageKind.True, fixed: u.derived.maxHp * 9, flags: DamageFlags.Redirected });
};

// Runs the sim for some seconds
function run(sim: Sim, seconds: number): void {
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
    updateWarnings(sim, DT);
  }
}

// The stages of every objective and kind at an index
function stagesAt(seed: number, index: number): Stage[] {
  const out: Stage[] = [];
  const encounters = ENCOUNTERS.flat();
  for (const objective of [undefined, 'horde', 'hunt', 'vault'] as const) {
    for (const kind of ['combat', 'elite'] as const) {
      out.push(
        generateStage(new RNG(seed * 100 + index), index, {
          kind,
          ahead: ['combat'],
          objective,
          encounter: encounters[index % encounters.length].id,
        }),
      );
    }
  }
  return out;
}

describe('no rolled modifier', () => {
  it('leaves every pack, wave and boss of every kind of area without one', () => {
    for (const phase of PHASES) {
      expect(phase).not.toHaveProperty('affixes');
    }
    for (const seed of [1, 2, 3]) {
      for (const index of [0, 4, 7, 10, 14]) {
        for (const stage of stagesAt(seed, index)) {
          for (const pack of stage.packs) {
            expect(pack).not.toHaveProperty('affixes');
          }
          for (const wave of stage.waves ?? []) {
            expect(wave).not.toHaveProperty('affixes');
          }
        }
      }
    }
  });

  it('spawns no monster of a stage holding one a rolled modifier, even from an old save', () => {
    const stage = generateStage(new RNG(3), 10, { kind: 'elite', ahead: ['combat'] });
    // A save from before the change names the old modifiers on its packs
    for (const pack of stage.packs) {
      Reflect.set(pack, 'affixes', ['swift', 'might']);
    }
    const sim = new Sim(1);
    enterStage(sim, stage);
    expect(sim.living(Side.Monster).length).toBeGreaterThan(0);
    for (const u of sim.living(Side.Monster)) {
      expect(effectsOf(sim).of(u)).toEqual([]);
    }
  });
});

describe('mini-bosses', () => {
  it('each have one skill of their own and still spawn with their escort', () => {
    for (const def of Object.values(MINI_BOSSES)) {
      const sim = arena();
      const { boss, escort } = spawnMiniBoss(sim, def, 30, 30);
      expect(boss.named).toBe(true);
      expect(boss.skills).toContain(def.skill);
      expect(escort).toHaveLength(def.escort.length);
      expect(def).not.toHaveProperty('affixes');
    }
  });

  const skillOf = (sim: Sim, id: MiniBossId): { boss: Unit; escort: Unit[] } =>
    spawnMiniBoss(sim, MINI_BOSSES[id], 30, 30);

  it('Toll wakes the nearest sleeping pack', () => {
    const sim = arena();
    const { boss, escort } = skillOf(sim, 'bellRinger');
    for (const e of escort) {
      e.aware = true;
    }
    const sleeper = spawnMonster(sim, 'husk', 40, 30);
    sleeper.aware = false;
    expect(boss.skills.at(-1)!.wants(boss, null, sim)).toBe(true);
    boss.skills.at(-1)!.release(boss, null, sim);
    // The ring shows first, and the pack wakes once it has filled
    expect(sim.warnings).toHaveLength(1);
    expect(sleeper.aware).toBe(false);
    run(sim, 1);
    expect(sleeper.aware).toBe(true);
  });

  it('Keeper’s Vigil mends the First Keeper only while a Cantor lives', () => {
    const sim = arena();
    const { boss, escort } = skillOf(sim, 'firstKeeper');
    const vigil = boss.skills.at(-1)!;
    boss.hp = boss.derived.maxHp * 0.5;
    expect(vigil.wants(boss, null, sim)).toBe(true);
    vigil.release(boss, null, sim);
    expect(sim.warnings).toHaveLength(1);
    run(sim, 1);
    expect(boss.statuses.has(VIGILANT.id)).toBe(true);
    expect(boss.hp).toBeGreaterThan(boss.derived.maxHp * 0.6);
    for (const c of escort) {
      if (c.kind === 'cantor') {
        kill(c);
      }
    }
    boss.hp = boss.derived.maxHp * 0.5;
    expect(vigil.wants(boss, null, sim)).toBe(false);
  });

  it('Close Ranks gives the Shield-Oath and its pack armor', () => {
    const sim = arena();
    const { boss, escort } = skillOf(sim, 'shieldOath');
    const before = escort[0].derived.armor;
    boss.skills.at(-1)!.release(boss, null, sim);
    expect(sim.warnings).toHaveLength(1);
    run(sim, 1);
    expect(boss.statuses.has(CLOSED_RANKS.id)).toBe(true);
    expect(escort[0].derived.armor).toBeGreaterThan(before);
  });

  it('Volley shows three arrows on the ground, then hits whoever stands in them', () => {
    const sim = arena();
    spawnBearer(sim, 50, 50);
    const merc = spawnMerc(sim, 'vanguard', 5, 37, 30);
    merc.still = true;
    const { boss } = skillOf(sim, 'boneQuartermaster');
    const volley = boss.skills.at(-1)!;
    expect(volley.wants(boss, merc, sim)).toBe(true);
    let hits = 0;
    sim.on(SimEvents.UnitDamage, DamagePriority.Post, (e) => {
      if (e.source === boss && e.target === merc) {
        hits++;
      }
    });
    volley.release(boss, merc, sim);
    expect(sim.warnings).toHaveLength(3);
    // Nothing lands before the windup is over
    updateWarnings(sim, 0.1);
    expect(hits).toBe(0);
    updateWarnings(sim, 2);
    expect(hits).toBe(1);
  });

  it('Volley arrows overlap: a target inside two circles takes both', () => {
    const sim = arena();
    spawnBearer(sim, 50, 50);
    const aimed = spawnMerc(sim, 'vanguard', 5, 37, 30);
    // Between the middle arrow and the next, inside both
    const between = spawnMerc(sim, 'vanguard', 5, 37, 30.8);
    aimed.still = true;
    between.still = true;
    const { boss } = skillOf(sim, 'boneQuartermaster');
    let hits = 0;
    sim.on(SimEvents.UnitDamage, DamagePriority.Post, (e) => {
      if (e.source === boss && e.target === between) {
        hits++;
      }
    });
    boss.skills.at(-1)!.release(boss, aimed, sim);
    updateWarnings(sim, 2);
    expect(hits).toBe(2);
  });

  it('Horn Blink lands the Horn of the Road beside the bearer', () => {
    const sim = arena();
    const bearer = spawnBearer(sim, 10, 10);
    const { boss } = skillOf(sim, 'hornOfTheRoad');
    const blink = boss.skills.at(-1)!;
    expect(blink.wants(boss, null, sim)).toBe(true);
    blink.release(boss, null, sim);
    run(sim, 1.5);
    expect(boss.distanceTo(bearer)).toBeLessThan(3);
    expect(blink.wants(boss, null, sim)).toBe(false);
  });

  it('Cold Tide chills whoever stands near the Drowned Cantor', () => {
    const sim = arena();
    const merc = spawnMerc(sim, 'vanguard', 5, 31, 30);
    const { boss } = skillOf(sim, 'drownedCantor');
    merc.still = true;
    boss.skills.at(-1)!.release(boss, null, sim);
    run(sim, 2);
    expect((merc.buildup.get(CHILL.id) ?? 0) > 0 || merc.statuses.has(CHILL.id)).toBe(true);
  });

  it('Rally Cry raises the attack of the Last Herald’s pack', () => {
    const sim = arena();
    const { boss, escort } = skillOf(sim, 'lastHerald');
    const before = escort[0].derived.atkMax;
    boss.skills.at(-1)!.release(boss, null, sim);
    expect(sim.warnings).toHaveLength(1);
    run(sim, 1);
    expect(escort[0].statuses.has(RALLIED.id)).toBe(true);
    expect(escort[0].derived.atkMax).toBeGreaterThan(before);
  });
});

// Each mini-boss in a sim with the party in reach: what must hold for its skill to want a cast
const AI_SETUP: Record<MiniBossId, (sim: Sim, boss: Unit, escort: Unit[]) => Unit> = {
  bellRinger: (sim, _boss, escort) => {
    for (const e of escort) {
      e.aware = true;
    }
    spawnMonster(sim, 'husk', 50, 30).aware = false;
    return partyAt(sim, 33, 30);
  },
  firstKeeper: (sim, boss) => {
    boss.hp = boss.derived.maxHp * 0.5;
    return partyAt(sim, 33, 30);
  },
  shieldOath: (sim) => partyAt(sim, 33, 30),
  boneQuartermaster: (sim) => partyAt(sim, 36, 30),
  hornOfTheRoad: (sim) => {
    spawnBearer(sim, 55, 55);
    return partyAt(sim, 33, 30);
  },
  drownedCantor: (sim) => partyAt(sim, 32, 30),
  lastHerald: (sim) => partyAt(sim, 33, 30),
};

// A merc that stands still, for a mini-boss at (30, 30) to fight
function partyAt(sim: Sim, x: number, z: number): Unit {
  const merc = spawnMerc(sim, 'vanguard', 5, x, z);
  merc.still = true;
  return merc;
}

describe('mini-boss skills in the AI', () => {
  for (const def of Object.values(MINI_BOSSES)) {
    it(`${def.skill.name} is cast by the ${def.name}, then held by its cooldown`, () => {
      const sim = arena();
      const { boss, escort } = spawnMiniBoss(sim, def, 30, 30);
      const target = AI_SETUP[def.id](sim, boss, escort);
      boss.aware = true;
      boss.target = target;
      const skill = def.skill;
      expect(monsterSkill(sim, boss, target)).toBe(true);
      expect(boss.cast?.skill).toBe(skill);
      // Mid-cast, nothing starts again
      expect(monsterSkill(sim, boss, target)).toBe(false);
      // Once it is over, the cooldown holds it
      let t = 0;
      while (boss.cast && t < 10) {
        sim.tick(DT);
        updateWarnings(sim, DT);
        t += DT;
      }
      expect(boss.cast).toBeFalsy();
      // The skill's own cooldown holds it, whatever the attack timer says
      boss.cooldown = 0;
      expect(boss.skillCooldowns.get(skill.id) ?? 0).toBeGreaterThan(0);
      expect(monsterSkill(sim, boss, target)).toBe(false);
      // It runs down with time
      const left = boss.skillCooldowns.get(skill.id) ?? 0;
      for (let w = 0; w < 1; w += DT) {
        sim.tick(DT);
      }
      expect(boss.skillCooldowns.get(skill.id) ?? 0).toBeLessThan(left);
    });
  }
});

describe('an elite large monster', () => {
  it('has the elite boost, a floor label and 5 more weight than a large monster', () => {
    const stage = generateStage(new RNG(3), 10, {
      kind: 'elite',
      ahead: ['combat'],
      encounter: 'siegeLines',
    });
    const pack = stage.packs.find((p) => p.large === 0 && p.elite === 0 && p.captain === 0);
    expect(pack).toBeDefined();
    const sim = new Sim(1);
    enterStage(sim, stage);
    const u = sim
      .living(Side.Monster)
      .find((m) => m.rank === Rank.Elite && m.x === pack!.x && m.z === pack!.z)!;
    expect(u.large).toBe(true);
    const plain = spawnMonster(new Sim(1), fieldedPair('siegeLines').large, 0, 0);
    expect(u.derived.maxHp).toBeGreaterThan(plain.derived.maxHp);
    expect(xpWeight(u)).toBe(XP_WEIGHT.large + XP_WEIGHT.elite);
    expect(eliteLabel(u, [])).toBe(`Elite ${u.name}`);
    expect(eliteLabel(u, ['brutal'])).toBe(`Elite ${u.name} · Brutal`);
  });

  it('shows a mini-boss by its title and skill', () => {
    const { boss } = spawnMiniBoss(arena(), MINI_BOSSES.bellRinger, 10, 10);
    expect(eliteLabel(boss, [])).toBe('The Bell-Ringer · Toll');
    expect(eliteLabel(boss, ['quick', 'warded'])).toBe('The Bell-Ringer · Toll · Quick · Warded');
  });
});
