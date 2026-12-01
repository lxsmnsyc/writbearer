import { describe, expect, it } from 'vitest';
import { BOSSES, POOLS, spawnBoss } from '../../src/content/bosses';
import { reveal } from '../../src/content/creditor';
import { spawnBearer } from '../../src/content/roster';
import Sim from '../../src/sim/sim';
import type Unit from '../../src/sim/unit';

// Doc 18 "Bosses": the band of each phase's boss, and its one accuracy and evasion.
const BANDS = [
  { hp: [2800, 4700], attack: [43, 62], armor: [20, 70], accuracy: 19, evasion: 11 },
  { hp: [5600, 8400], attack: [67, 95], armor: [40, 100], accuracy: 29, evasion: 21 },
] as const;

// A boss has no level, so accuracy and evasion are the written numbers.
const within = (value: number, written: number): boolean => value === written;

const place = (id: string): Unit => spawnBoss(new Sim(1), BOSSES.get(id)!.phase, 5, 5, id);

describe('the built bosses', () => {
  it('spawn inside their phase band', () => {
    // The parked Hollowed Saint is in no pool and has no row.
    for (const def of BOSSES.values()) {
      if (!POOLS.flat().includes(def.id)) {
        continue;
      }
      const band = BANDS[POOLS.findIndex((pool) => pool.includes(def.id))];
      const boss = place(def.id);
      const d = boss.derived;
      expect(d.maxHp, def.id).toBeGreaterThanOrEqual(band.hp[0]);
      expect(d.maxHp, def.id).toBeLessThanOrEqual(band.hp[1]);
      expect(d.atkMin, def.id).toBeGreaterThanOrEqual(band.attack[0]);
      expect(d.atkMax, def.id).toBeLessThanOrEqual(band.attack[1]);
      expect(d.armor, def.id).toBeGreaterThanOrEqual(band.armor[0]);
      expect(d.armor, def.id).toBeLessThanOrEqual(band.armor[1]);
      expect(within(d.accuracy, band.accuracy), `${def.id} accuracy ${d.accuracy}`).toBe(true);
      expect(within(d.evasion, band.evasion), `${def.id} evasion ${d.evasion}`).toBe(true);
      expect(boss.hp).toBe(d.maxHp);
    }
  });

  it('give the flock and the armored bosses the low and high ends', () => {
    expect(place('abbess').derived.maxHp).toBeLessThan(place('broodMother').derived.maxHp);
    expect(place('gatekeeper').derived.armor).toBeGreaterThanOrEqual(90);
    expect(place('gatekeeper').derived.maxHp).toBeLessThanOrEqual(6500);
  });
});

describe('the Creditor', () => {
  it('spawns with doc 18 numbers whatever the tomb is', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 10, 10);
    const c = reveal(sim, bearer, 0).creditor;
    const d = c.derived;
    expect(d.maxHp).toBe(12300);
    expect(d.atkMin).toBe(83);
    expect(d.atkMax).toBe(98);
    expect(d.armor).toBe(60);
    expect(within(d.accuracy, 41)).toBe(true);
    expect(within(d.evasion, 33)).toBe(true);
  });
});
