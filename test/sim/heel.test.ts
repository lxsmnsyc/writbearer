import { describe, expect, it } from 'vitest';
import { spawnBearer, spawnMerc } from '../../src/content/roster';
import Sim from '../../src/sim/sim';

describe('guard mercs out of a fight', () => {
  it('stand still while the bearer takes a short step', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const merc = spawnMerc(sim, 'vanguard', 5, -1, 1);
    sim.run(0.5);
    const at = { x: merc.x, z: merc.z };
    bearer.order = { x: 1, z: 0 };
    sim.run(1);
    expect(Math.hypot(merc.x - at.x, merc.z - at.z)).toBeLessThan(0.01);
  });

  it('follow one at a time once the bearer walks off', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const first = spawnMerc(sim, 'vanguard', 5, -1, 1);
    const last = spawnMerc(sim, 'vanguard', 5, -1, -1);
    sim.run(0.5);
    const lastAt = last.x;
    bearer.order = { x: 12, z: 0 };
    // The first merc reacts before the second one does.
    let firstMoved = -1;
    let lastMoved = -1;
    const startFirst = first.x;
    for (let t = 0; t < 40 && lastMoved < 0; t += 1) {
      sim.run(0.05);
      if (firstMoved < 0 && first.x - startFirst > 0.01) {
        firstMoved = t;
      }
      if (lastMoved < 0 && last.x - lastAt > 0.01) {
        lastMoved = t;
      }
    }
    expect(firstMoved).toBeGreaterThanOrEqual(0);
    expect(lastMoved).toBeGreaterThan(firstMoved);
    sim.run(8);
    expect(first.distanceTo(bearer)).toBeLessThan(2.5);
    expect(last.distanceTo(bearer)).toBeLessThan(2.5);
  });

  it('mill about a bearer that stands still', () => {
    const sim = new Sim(1);
    spawnBearer(sim, 0, 0);
    const merc = spawnMerc(sim, 'vanguard', 5, -1, 1);
    sim.run(1);
    const at = { x: merc.x, z: merc.z };
    sim.run(8);
    expect(Math.hypot(merc.x - at.x, merc.z - at.z)).toBeGreaterThan(0.3);
  });
});
