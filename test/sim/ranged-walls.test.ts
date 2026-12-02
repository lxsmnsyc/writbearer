import { describe, expect, it } from 'vitest';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { inSmoke } from '../../src/content/monsters/p4a/censer-bearer';
import { DUEL, partnerOf } from '../../src/content/jobs/duelist/spells';
import Nav from '../../src/sim/nav';
import Sim from '../../src/sim/sim';
import type Unit from '../../src/sim/unit';

const DT = 0.05;

function world(bx = 55, bz = 35): Sim {
  const sim = new Sim(1);
  sim.setWorld([{ x0: 0, z0: 0, x1: 60, z1: 40 }]);
  spawnBearer(sim, bx, bz);
  return sim;
}

// A solid wall at x = 12.5, from z = 4 up to z = `to`, built into the nav grid as an obstacle, not as shut tiles
function wall(sim: Sim, to: number): void {
  const posts: { x: number; z: number; r: number }[] = [];
  for (let z = 4; z <= to; z += 0.5) {
    posts.push({ x: 12.5, z, r: 0.6 });
  }
  sim.nav = new Nav(60, 40, posts);
}

// Ticks while holding the listed units where they stand
function run(sim: Sim, seconds: number, pinned: Unit[]): void {
  const spots = pinned.map((u) => ({ u, x: u.x, z: u.z }));
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
    for (const s of spots) {
      s.u.x = s.x;
      s.u.z = s.z;
    }
  }
}

describe('ranged attacks and walls', () => {
  it('a monster archer does not hit a merc behind a wall', () => {
    const sim = world();
    const archer = spawnMonster(sim, 'hollowCrossbowman', 10, 10);
    archer.aware = true;
    const merc = spawnMerc(sim, 'vanguard', 1, 14, 10);
    wall(sim, 16);
    const hp = merc.hp;
    run(sim, 6, [archer, merc]);
    expect(merc.hp).toBe(hp);
  });

  it('a monster archer hits the same merc with no wall', () => {
    const sim = world();
    const archer = spawnMonster(sim, 'hollowCrossbowman', 10, 10);
    archer.aware = true;
    const merc = spawnMerc(sim, 'vanguard', 1, 14, 10);
    const hp = merc.hp;
    run(sim, 6, [archer, merc]);
    expect(merc.hp).toBeLessThan(hp);
  });

  it('a monster archer walks round a short wall to get a line', () => {
    const sim = world();
    const archer = spawnMonster(sim, 'hollowCrossbowman', 10, 10);
    archer.aware = true;
    const merc = spawnMerc(sim, 'vanguard', 1, 14, 10);
    wall(sim, 16);
    const hp = merc.hp;
    run(sim, 20, [merc]);
    expect(merc.hp).toBeLessThan(hp);
  });

  it('a merc archer does not hit a monster behind a wall', () => {
    const sim = world(8, 12);
    const archer = spawnMerc(sim, 'ranger', 1, 10, 10);
    const foe = spawnMonster(sim, 'bilgeRat', 14, 10);
    foe.aware = true;
    wall(sim, 16);
    const hp = foe.hp;
    run(sim, 6, [archer, foe]);
    expect(foe.hp).toBe(hp);
  });

  it('a merc archer walks round a short wall and shoots', () => {
    const sim = world(8, 12);
    const archer = spawnMerc(sim, 'ranger', 1, 10, 10);
    const foe = spawnMonster(sim, 'bilgeRat', 14, 10);
    foe.aware = true;
    wall(sim, 16);
    const hp = foe.hp;
    run(sim, 20, [foe]);
    expect(foe.hp).toBeLessThan(hp);
    expect(archer.alive).toBe(true);
  });

  it('a ranger whose only enemy stands in censer smoke walks in and hurts it', () => {
    const sim = world(8, 12);
    const ranger = spawnMerc(sim, 'ranger', 1, 10, 10);
    const censer = spawnMonster(sim, 'censerBearer', 14, 10);
    censer.aware = true;
    censer.kit.moveSpeed = 0;
    const hp = censer.hp;
    run(sim, 12, [censer]);
    expect(inSmoke(sim, ranger)).toBe(true);
    expect(censer.hp).toBeLessThan(hp);
  });

  it('a ranger does not close in on a target a Duel refuses', () => {
    const sim = world(8, 12);
    const ranger = spawnMerc(sim, 'ranger', 1, 10, 10);
    const duelist = spawnMerc(sim, 'duelist', 1, 14, 10.5);
    const elite = spawnMonster(sim, 'hollowSoldier', 15.5, 10, { elite: true });
    elite.aware = true;
    duelist.kit.moveSpeed = 0;
    elite.kit.moveSpeed = 0;
    elite.kit.interval = 99;
    duelist.kit.interval = 99;
    expect(duelist.startCast(DUEL, elite)).toBe(true);
    sim.run(DUEL.windup + 0.1);
    expect(partnerOf(elite)).toBe(duelist);
    const start = ranger.distanceTo(elite);
    run(sim, 3, [duelist, elite]);
    expect(ranger.distanceTo(elite)).toBeGreaterThan(start - 0.5);
  });
});
