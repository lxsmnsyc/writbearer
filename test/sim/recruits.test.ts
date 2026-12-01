import { describe, expect, it } from 'vitest';
import {
  FIGHTERS,
  HIREABLE,
  STARTING_OFFERS,
  rollOffer,
  rollStartingOffers,
  wageFor,
} from '../../src/content/recruits';
import { JOBS } from '../../src/content/jobs';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { HEAL, SMITE } from '../../src/content/cleric';
import { TRAIT_BY_ID, rollTraits } from '../../src/content/traits';
import RNG from '../../src/core/rng';
import { START_GOLD } from '../../src/game/game';
import { START_LEVEL } from '../../src/game/stage';
import { RunStreams, Stream } from '../../src/core/seed';
import { generateGuild } from '../../src/gen/stage';
import { DEFAULT_TOGGLES, Priority } from '../../src/sim/ai';
import { SimEvents } from '../../src/sim/events';
import Sim from '../../src/sim/sim';
import { DREAD } from '../../src/sim/statuses';
import { DamageFlags, DamageKind, DamagePriority } from '../../src/sim/types';

describe('offers', () => {
  it('start a run with six recruits by slot: a guard, a striker, a support, six jobs, a fighter', () => {
    for (let i = 0; i < 1000; i++) {
      const seed = `S${i}`;
      const offers = rollStartingOffers(new RunStreams(seed).get(1, Stream.Recruits), START_LEVEL);
      const kinds = offers.map((o) => o.kind);
      expect(offers, seed).toHaveLength(STARTING_OFFERS);
      expect(new Set(kinds).size, seed).toBe(STARTING_OFFERS);
      for (const role of ['guard', 'striker', 'support'] as const) {
        expect(
          kinds.some((k) => JOBS[k].role === role),
          `${seed} ${role}`,
        ).toBe(true);
      }
      expect(
        kinds.some((k) => (FIGHTERS as readonly string[]).includes(k)),
        seed,
      ).toBe(true);
      expect(
        kinds.every((k) => (HIREABLE as readonly string[]).includes(k)),
        seed,
      ).toBe(true);
      expect(new Set(offers.map((o) => o.name)).size, seed).toBe(STARTING_OFFERS);
    }
  });

  it('draw the same recruits for the same seed, and every job over many seeds', () => {
    const roll = (seed: string): string[] =>
      rollStartingOffers(new RunStreams(seed).get(1, Stream.Recruits), START_LEVEL).map(
        (o) => `${o.kind}:${o.name}:${o.traits.join('+')}`,
      );
    const seen = new Set<string>();
    for (const seed of ['ASHEN', 'BRINE', 'COAL', 'DUSK', 'EMBER', 'WRIT']) {
      expect(roll(seed)).toEqual(roll(seed));
    }
    for (let i = 0; i < 50; i++) {
      for (const offer of roll(`S${i}`)) {
        seen.add(offer.split(':')[0]);
      }
    }
    expect(seen).toEqual(new Set(HIREABLE));
  });

  it('draw the Guild House recruits from every hireable job', () => {
    const rng = new RNG(5);
    const seen = new Set<string>();
    for (let i = 0; i < 300; i++) {
      seen.add(rollOffer(rng, START_LEVEL).kind);
    }
    expect(seen).toEqual(new Set(HIREABLE));
  });

  it('start with gold enough to hire three recruits beside the one the Guild pays for', () => {
    expect(START_GOLD).toBeGreaterThanOrEqual(3 * wageFor(START_LEVEL));
  });

  it('never roll traits that exclude each other', () => {
    const rng = new RNG(9);
    for (let i = 0; i < 500; i++) {
      const [a, b] = rollTraits(rng);
      if (b) {
        expect(TRAIT_BY_ID.get(a)!.excludes ?? []).not.toContain(b);
        expect(TRAIT_BY_ID.get(b)!.excludes ?? []).not.toContain(a);
      }
    }
  });

  it('ask a greedy merc for more', () => {
    const rng = new RNG(3);
    const offers = Array.from({ length: 300 }, () => rollOffer(rng, START_LEVEL));
    const greedy = offers.find((o) => o.traits.length === 1 && o.traits[0] === 'greedy')!;
    const plain = offers.find((o) => o.traits.length === 1 && o.traits[0] === 'brave')!;
    expect(greedy.wage).toBeGreaterThan(plain.wage);
  });

  it('wait six at the Guild House, before the road into the first phase', () => {
    const stage = generateGuild(new RNG(1), ['combat']);
    expect(stage.recruits).toHaveLength(STARTING_OFFERS);
    expect(stage.packs).toHaveLength(0);
    expect(stage.town).toBeDefined();
    expect(stage.exits).toHaveLength(1);
  });

  it('stand clear of each other and of the props at the Guild House', () => {
    for (let i = 0; i < 50; i++) {
      const stage = generateGuild(new RNG(i), ['combat']);
      const spots = stage.recruits!;
      const marks = stage.props;
      const room: number[] = [];
      for (const [a, spot] of spots.entries()) {
        for (const other of spots.slice(a + 1)) {
          room.push(Math.hypot(spot.x - other.x, spot.z - other.z) - 1.9);
        }
        for (const mark of marks) {
          room.push(Math.hypot(spot.x - mark.x, spot.z - mark.z) - 1.2);
        }
      }
      expect(Math.min(...room), `${i}`).toBeGreaterThan(0);
    }
  });
});

describe('traits', () => {
  it('Brave: dread never takes hold', () => {
    const sim = new Sim(1);
    const brave = spawnMerc(sim, 'vanguard', 5, 0, 0, undefined, { traits: ['brave'] });
    const hollowed = spawnMonster(sim, 'hollowed', 9, 0);
    expect(brave.addStatus(DREAD, hollowed)).toBeNull();
  });

  it('Devout: dread builds up at half the rate', () => {
    const sim = new Sim(1);
    const devout = spawnMerc(sim, 'vanguard', 5, 0, 0, undefined, { traits: ['devout'] });
    const hollowed = spawnMonster(sim, 'hollowed', 9, 0);
    devout.buildUp(DREAD, hollowed, 20);
    expect(devout.buildup.get(DREAD.id)).toBe(10);
  });

  it('Cowardly: runs from the nearest enemy when near death', () => {
    const sim = new Sim(1);
    const coward = spawnMerc(sim, 'vanguard', 5, 0, 0, undefined, { traits: ['cowardly'] });
    const crawler = spawnMonster(sim, 'crawler', 1.5, 0);
    crawler.aware = true;
    crawler.kit.moveSpeed = 0;
    // No potions, or it drinks its way back above the line.
    coward.belt.fill(null);
    coward.hp = coward.derived.maxHp * 0.2;
    const before = coward.distanceTo(crawler);
    sim.run(1);
    expect(coward.distanceTo(crawler)).toBeGreaterThan(before + 1);
  });

  it('Glory-seeker: goes for the elite whatever its orders say', () => {
    const sim = new Sim(1);
    spawnBearer(sim, 0, 0);
    const merc = spawnMerc(
      sim,
      'ranger',
      5,
      0,
      1,
      { ...DEFAULT_TOGGLES, priorities: [Priority.Nearest] },
      { traits: ['gloryseeker'] },
    );
    spawnMonster(sim, 'crawler', 2, 1).aware = true;
    const elite = spawnMonster(sim, 'crawler', 5, 1, { elite: true });
    elite.aware = true;
    sim.tick();
    expect(merc.target).toBe(elite);
  });
});

describe('the Cleric', () => {
  it('heals the bearer first when it is hurt', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const cleric = spawnMerc(sim, 'cleric', 5, 1, 0);
    const vanguard = spawnMerc(sim, 'vanguard', 5, -1, 0);
    vanguard.hp = vanguard.derived.maxHp * 0.3;
    bearer.hp = bearer.derived.maxHp * 0.5;
    expect(HEAL.aim!(cleric, sim)).toBe(bearer);
    expect(cleric.startCast(HEAL, bearer)).toBe(true);
    const hp = bearer.hp;
    sim.run(HEAL.windup + 0.05);
    expect(bearer.hp).toBeGreaterThan(hp + 40);
  });

  it('keeps the dead whole in a Respite area', () => {
    const sim = new Sim(1);
    sim.spared = true;
    const ranger = spawnMerc(sim, 'ranger', 5, 0, 0);
    const crawler = spawnMonster(sim, 'crawler', 20, 0);
    crawler.hit(ranger, { kind: DamageKind.True, fixed: 10000 });
    expect(ranger.alive).toBe(false);
    expect(ranger.torn).toBe(false);
  });

  it('smites the Undead harder', () => {
    const sim = new Sim(1);
    const cleric = spawnMerc(sim, 'cleric', 5, 0, 0);
    const soldier = spawnMonster(sim, 'hollowSoldier', 3, 0);
    const ratios: number[] = [];
    sim.on(SimEvents.UnitDamage, DamagePriority.Initial, (event) => {
      if (event.flags & DamageFlags.Skill) {
        ratios.push(event.ratio);
      }
    });
    cleric.startCast(SMITE, soldier);
    sim.run(SMITE.windup + 0.05);
    expect(ratios[0]).toBe(120 * 1.5);
  });

  it('stand inside the first frame, round the bearer start', () => {
    // The frame is 384 by 216 pixels, centered on the bearer. A tile is 32 by
    // 16, so a floor offset (dx, dz) lands at ((dx - dz) * 16, (dx + dz) * 8)
    // pixels. A figure is up to 40 pixels tall and a label 45 pixels wide each side.
    for (let i = 0; i < 20; i++) {
      const stage = generateGuild(new RNG(i), ['combat']);
      for (const spot of stage.recruits!) {
        const dx = spot.x - stage.entrance.x;
        const dz = spot.z - stage.entrance.z;
        expect(Math.abs((dx - dz) * 16) + 45).toBeLessThanOrEqual(192);
        expect((dx + dz) * 8 - 40).toBeGreaterThanOrEqual(-108);
        expect((dx + dz) * 8).toBeLessThanOrEqual(108 - 12);
      }
    }
  });
});
