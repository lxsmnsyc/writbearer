import { describe, expect, it } from 'vitest';
import { spawnMerc } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { START_LEVEL, spawnParty } from '../../src/game/stage';
import { AREAS_PER_LAYER } from '../../src/gen/layers';
import { generateStage } from '../../src/gen/stage';
import { LEVELS_PER_AREA, topUp } from '../../src/sim/progress';
import Sim from '../../src/sim/sim';

// Fight areas before a phase's boss: the boss column is the last one of its phase
const FIGHTS_PER_PHASE = AREAS_PER_LAYER - 1;

// A merc's level after it clears this many areas, each a fight area or a boss field
function levelAfter(areas: number): number {
  const sim = new Sim(1);
  const merc = spawnMerc(sim, 'vanguard', START_LEVEL, 0, 0);
  for (let i = 0; i < areas; i++) {
    topUp(merc);
  }
  return merc.level;
}

describe('the start level', () => {
  it('is 1, and the party spawns there', () => {
    expect(START_LEVEL).toBe(1);
    const sim = new Sim(1);
    const stage = generateStage(new RNG(2), 0);
    spawnParty(sim, stage, ['vanguard', 'ranger']);
    let mercs = 0;
    for (const u of sim.units) {
      if (u.kind === 'vanguard' || u.kind === 'ranger') {
        mercs++;
        expect(u.level).toBe(1);
      }
    }
    expect(mercs).toBe(2);
  });

  it('gives 2 levels an area', () => {
    expect(LEVELS_PER_AREA).toBe(2);
  });

  it('reaches level 9 at the phase 1 boss, 19 at the phase 2 boss and 29 at the tomb', () => {
    // 4 fight areas a phase, then the boss
    expect(levelAfter(4)).toBe(9);
    expect(levelAfter(4 + 1 + 4)).toBe(19);
    expect(levelAfter(4 + 1 + 4 + 1 + 4)).toBe(29);
  });

  it('counts a phase’s fight areas from the layer module', () => {
    expect(levelAfter(FIGHTS_PER_PHASE)).toBe(START_LEVEL + LEVELS_PER_AREA * FIGHTS_PER_PHASE);
  });
});

describe('shards', () => {
  it('give a merc 28 from level 1 to level 29', () => {
    const sim = new Sim(1);
    const merc = spawnMerc(sim, 'vanguard', START_LEVEL, 0, 0);
    const before = merc.shards;
    for (let i = 0; i < 14; i++) {
      topUp(merc);
    }
    expect(merc.level).toBe(29);
    expect(merc.shards - before).toBe(28);
  });
});
