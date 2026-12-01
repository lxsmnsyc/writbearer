import { describe, expect, it } from 'vitest';
import { spawnMerc } from '../../src/content/roster';
import { type MercSave, loadMerc, saveMerc } from '../../src/game/save';
import { startLives } from '../../src/game/lives';
import { spawnParty } from '../../src/game/stage';
import { type Rating, rulesFor, setRating } from '../../src/game/rating';
import { generateGuild } from '../../src/gen/stage';
import RNG from '../../src/core/rng';
import Sim from '../../src/sim/sim';

const EXPECTED = [4, 3, 3, 2, 2, 1, 1, 1, 0];
const RATINGS: Rating[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];

describe('merc start lives', () => {
  it('follow the rating: 4, 3, 3, 2, 2, 1, 1, 1, 0', () => {
    for (const r of RATINGS) {
      const sim = new Sim(1);
      setRating(sim, r);
      const stage = generateGuild(new RNG(1), ['combat'], []);
      spawnParty(sim, stage, ['vanguard', 'ranger', 'cleric']);
      const mercs = [...sim.units].filter((u) => u !== sim.bearer);
      expect(mercs.length).toBe(3);
      for (const m of mercs) {
        expect(m.lives).toBe(EXPECTED[r]);
      }
      expect(rulesFor(r).lives).toBe(EXPECTED[r]);
      expect(startLives(sim)).toBe(EXPECTED[r]);
    }
  });
});

describe('saves', () => {
  it('keep a merc with no lives at none, and a count as it was', () => {
    const sim = new Sim(1);
    const m = spawnMerc(sim, 'vanguard', 3, 0, 0);
    m.lives = 0;
    expect(saveMerc(m).lives).toBe(0);
    m.lives = 4;
    const back = loadMerc(new Sim(1), saveMerc(m), 0, 0, 2);
    expect(back.lives).toBe(4);
  });

  it('from before this change give each merc the start lives, standing', () => {
    const sim = new Sim(1);
    const m = spawnMerc(sim, 'ranger', 3, 0, 0);
    const old: MercSave = { ...saveMerc(m), alive: false, torn: true, hp: 0 };
    delete old.lives;
    const back = loadMerc(new Sim(1), old, 0, 0, 3);
    expect(back.lives).toBe(3);
    expect(back.alive).toBe(true);
    expect(back.torn).toBe(false);
    expect(back.hp).toBe(back.derived.maxHp);
  });
});
