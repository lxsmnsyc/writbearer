import { describe, expect, it } from 'vitest';
import { SMOKE_R, inSmoke } from '../../src/content/monsters/p4a/censer-bearer';
import { courtiersFallen, nobleGrowth } from '../../src/content/monsters/p4a/hollowed-noble';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { encounterById, pairOf } from '../../src/gen/encounters';
import { Hunt } from '../../src/sim/ai';
import { affinity } from '../../src/sim/elements';
import { SimEvents } from '../../src/sim/events';
import Sim from '../../src/sim/sim';
import { canTarget } from '../../src/sim/targeting';
import { DamagePriority, Element } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

const DT = 0.05;

function world(): Sim {
  const sim = new Sim(1);
  sim.setWorld([{ x0: 0, z0: 0, x1: 60, z1: 40 }]);
  return sim;
}

function kill(u: Unit): void {
  u.hp = 0;
  u.die(null);
}

function tick(sim: Sim, seconds: number): void {
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
  }
}

describe('the Hollowed Noble', () => {
  it('gains 10% attack for each Courtier that dies within 6 tiles', () => {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const noble = spawnMonster(sim, 'hollowedNoble', 20, 20);
    const a = spawnMonster(sim, 'hollowedCourtier', 23, 20);
    const b = spawnMonster(sim, 'hollowedCourtier', 20, 25);
    expect(nobleGrowth(noble)).toBe(1);
    kill(a);
    expect(courtiersFallen(noble)).toBe(1);
    expect(nobleGrowth(noble)).toBeCloseTo(1.1);
    kill(b);
    expect(nobleGrowth(noble)).toBeCloseTo(1.2);
  });

  it('ignores a Courtier that dies farther than 6 tiles away, and the Hollowed', () => {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const noble = spawnMonster(sim, 'hollowedNoble', 20, 20);
    kill(spawnMonster(sim, 'hollowedCourtier', 30, 20));
    kill(spawnMonster(sim, 'hollowed', 22, 20));
    expect(courtiersFallen(noble)).toBe(0);
  });

  it('hits harder after a Courtier falls, and a dead Noble gains nothing', () => {
    const damage: number[] = [];
    for (const falls of [0, 1]) {
      const sim = world();
      spawnBearer(sim, 55, 35);
      const noble = spawnMonster(sim, 'hollowedNoble', 20, 20);
      const merc = spawnMerc(sim, 'vanguard', 1, 20.8, 20);
      if (falls) {
        kill(spawnMonster(sim, 'hollowedCourtier', 22, 20));
      }
      const hit = { value: 0 };
      sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
        if (event.source === noble && hit.value === 0) {
          hit.value = event.value;
        }
      });
      noble.aware = true;
      for (let t = 0; t < 6 && hit.value === 0; t += DT) {
        sim.tick(DT);
        merc.x = 20.8;
        merc.z = 20;
      }
      damage.push(hit.value);
    }
    expect(damage[0]).toBeGreaterThan(0);
    expect(damage[1]).toBeGreaterThan(damage[0]);

    const sim = world();
    spawnBearer(sim, 55, 35);
    const noble = spawnMonster(sim, 'hollowedNoble', 20, 20);
    kill(noble);
    kill(spawnMonster(sim, 'hollowedCourtier', 22, 20));
    expect(courtiersFallen(noble)).toBe(0);
  });

  it('has no skill: the growth is its only trait', () => {
    expect(spawnMonster(world(), 'hollowedNoble', 10, 10).skills.length).toBe(0);
  });
});

describe('the Censer-Bearer', () => {
  function smokeFight(): { sim: Sim; bearer: Unit; inside: Unit; ranger: Unit; vanguard: Unit } {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const bearer = spawnMonster(sim, 'censerBearer', 20, 20);
    const inside = spawnMonster(sim, 'sealZealot', 21.5, 20);
    const ranger = spawnMerc(sim, 'ranger', 1, 30, 20);
    const vanguard = spawnMerc(sim, 'vanguard', 1, 30, 22);
    return { sim, bearer, inside, ranger, vanguard };
  }

  it('fills 3 tiles around the bearer', () => {
    const { sim, bearer } = smokeFight();
    expect(sim.zones.some((z) => z.owner === bearer && z.r === SMOKE_R)).toBe(true);
    expect(inSmoke(sim, { x: 22.5, z: 20 })).toBe(true);
    expect(inSmoke(sim, { x: 24, z: 20 })).toBe(false);
  });

  it('keeps ranged mercs outside the smoke from targeting what stands in it', () => {
    const { bearer, inside, ranger } = smokeFight();
    expect(canTarget(ranger, bearer)).toBe(false);
    expect(canTarget(ranger, inside)).toBe(false);
  });

  it('lets a ranged merc inside the smoke target', () => {
    const { bearer, ranger } = smokeFight();
    ranger.x = 22;
    ranger.z = 20;
    expect(canTarget(ranger, bearer)).toBe(true);
  });

  it('lets melee mercs target into the smoke, so they can walk in', () => {
    const { bearer, inside, vanguard } = smokeFight();
    expect(canTarget(vanguard, bearer)).toBe(true);
    expect(canTarget(vanguard, inside)).toBe(true);
  });

  it('does not hide what stands outside the smoke', () => {
    const { sim, ranger } = smokeFight();
    const outside = spawnMonster(sim, 'sealZealot', 28, 20);
    expect(canTarget(ranger, outside)).toBe(true);
  });

  it('moves with the bearer', () => {
    const { sim, bearer, ranger } = smokeFight();
    const left = spawnMonster(sim, 'sealZealot', 20, 20.5);
    bearer.x = 35;
    bearer.z = 10;
    tick(sim, 0.2);
    // The old spot is clear, the new one is smoked
    expect(inSmoke(sim, { x: 20, z: 20 })).toBe(false);
    expect(inSmoke(sim, { x: 36, z: 10 })).toBe(true);
    expect(canTarget(ranger, left)).toBe(true);
  });

  it('lifts when the bearer falls', () => {
    const { sim, bearer, inside, ranger } = smokeFight();
    kill(bearer);
    tick(sim, 0.2);
    expect(sim.zones.some((z) => z.owner === bearer)).toBe(false);
    expect(canTarget(ranger, inside)).toBe(true);
  });
});

describe('the small monsters', () => {
  it('Hollowed Courtier, Royal Guardsman and Seal Zealot only attack', () => {
    for (const kind of ['hollowedCourtier', 'royalGuardsman', 'sealZealot'] as const) {
      expect(spawnMonster(world(), kind, 10, 10).skills.length).toBe(0);
    }
  });

  it('the Seal Zealot reaches the bearer 6 tiles away, past a nearer merc beside its path', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 16, 20);
    const zealot = spawnMonster(sim, 'sealZealot', 10, 20);
    const merc = spawnMerc(sim, 'vanguard', 1, 12.5, 21.2);
    zealot.aware = true;
    expect(zealot.hunt).toBe(Hunt.Assassin);
    // A fixed number of ticks: 120 ticks is 6 seconds
    for (let tickNo = 0; tickNo < 120; tickNo++) {
      sim.tick(DT);
      merc.x = 12.5;
      merc.z = 21.2;
    }
    expect(zealot.distanceTo(bearer)).toBeLessThan(2);
  });

  it('the Crypt Shade is Spectral: a neutral hit loses about a third', () => {
    const shade = spawnMonster(world(), 'cryptShade', 10, 10);
    expect(shade.element).toBe(Element.Spectral);
    expect(affinity(Element.Neutral, shade.element, shade.elementLevel)).toBe(70);
    // An elemental hit is not cut
    expect(affinity(Element.Radiant, shade.element, shade.elementLevel)).toBeGreaterThanOrEqual(80);
  });
});

describe('the stand-ins of the palace encounters', () => {
  it('pairOf gives each encounter its own two monsters', () => {
    const cases = [
      ['palacePlazas', 'hollowedNoble', 'hollowedCourtier'],
      ['throneHalls', 'gildedEffigy', 'royalGuardsman'],
      ['cathedral', 'censerBearer', 'sealZealot'],
      ['royalCrypts', 'revenantKnight', 'cryptShade'],
    ] as const;
    for (const [id, large, small] of cases) {
      const pair = pairOf(encounterById(id));
      expect(pair.large).toBe(large);
      expect(pair.small).toBe(small);
      expect(pair.largeStandsIn).toBe(false);
      expect(pair.smallStandsIn).toBe(false);
    }
  });

  it('the Gilded Effigy and the Revenant Knight no longer share stats', () => {
    const sim = world();
    const effigy = spawnMonster(sim, 'gildedEffigy', 10, 10);
    const knight = spawnMonster(sim, 'revenantKnight', 20, 10);
    expect(effigy.derived.maxHp).not.toBe(knight.derived.maxHp);
  });
});
