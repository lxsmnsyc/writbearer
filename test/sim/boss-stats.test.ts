import { describe, expect, it } from 'vitest';
import { BOSSES, spawnBoss } from '../../src/content/bosses';
import { reveal } from '../../src/content/creditor';
import { spawnBearer } from '../../src/content/roster';
import Sim from '../../src/sim/sim';
import type Unit from '../../src/sim/unit';

// Doc 18 "Bosses": the band of each phase's boss, and its one accuracy and evasion.
const BANDS = [
  { hp: [3000, 5000], attack: [45, 65], armor: [20, 70], accuracy: 20, evasion: 12 },
  { hp: [5000, 7500], attack: [60, 85], armor: [40, 100], accuracy: 26, evasion: 18 },
  { hp: [7000, 10000], attack: [75, 105], armor: [60, 130], accuracy: 32, evasion: 24 },
] as const;

// A boss has no level, so accuracy and evasion are the written numbers.
const within = (value: number, written: number): boolean => value === written;

const place = (id: string): Unit => spawnBoss(new Sim(1), BOSSES.get(id)!.phase, 5, 5, id);

describe('the built bosses', () => {
  it('spawn inside their phase band', () => {
    for (const def of BOSSES.values()) {
      const band = BANDS[def.phase];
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
    expect(place('gatekeeper').derived.maxHp).toBeLessThanOrEqual(5500);
  });
});

describe('the Creditor', () => {
  it('spawns with doc 18 numbers whatever the tomb is', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 10, 10);
    const c = reveal(sim, bearer, 0).creditor;
    const d = c.derived;
    expect(d.maxHp).toBe(12000);
    expect(d.atkMin).toBe(80);
    expect(d.atkMax).toBe(95);
    expect(d.armor).toBe(60);
    expect(within(d.accuracy, 40)).toBe(true);
    expect(within(d.evasion, 32)).toBe(true);
  });
});
