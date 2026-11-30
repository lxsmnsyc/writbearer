import { describe, expect, it } from 'vitest';
import { BOSSES, spawnBoss } from '../../src/content/bosses';
import { bossScale } from '../../src/content/bosses/shared';
import { reveal } from '../../src/content/creditor';
import { spawnBearer } from '../../src/content/roster';
import { endlessScale } from '../../src/gen/layers';
import Sim from '../../src/sim/sim';
import type Unit from '../../src/sim/unit';

// Doc 18 "Bosses": the band of each phase's boss, and its one accuracy and evasion.
const BANDS = [
  { hp: [3000, 5000], attack: [45, 65], armor: [20, 70], accuracy: 20, evasion: 12 },
  { hp: [5000, 7500], attack: [60, 85], armor: [40, 100], accuracy: 26, evasion: 18 },
  { hp: [7000, 10000], attack: [75, 105], armor: [60, 130], accuracy: 32, evasion: 24 },
] as const;

// Until spawn ignores level, accuracy and evasion add the unit's level.
const within = (value: number, written: number): boolean =>
  value >= written && value <= written + 1;

const place = (id: string, areaPhase?: number): Unit =>
  spawnBoss(new Sim(1), BOSSES.get(id)!.phase, 5, 5, id, areaPhase);

describe('the built bosses', () => {
  it('spawn inside their phase band, wherever they stand in a story run', () => {
    for (const def of BOSSES.values()) {
      const band = BANDS[def.phase];
      // Any column of any story phase gives the same boss
      for (const areaPhase of [0, 1, 2, 3]) {
        const boss = place(def.id, areaPhase);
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
    }
  });

  it('give the flock and the armored bosses the low and high ends', () => {
    expect(place('abbess').derived.maxHp).toBeLessThan(place('broodMother').derived.maxHp);
    expect(place('gatekeeper').derived.armor).toBeGreaterThanOrEqual(90);
    expect(place('gatekeeper').derived.maxHp).toBeLessThanOrEqual(5500);
  });

  it('take their own phase stats times the endless scale', () => {
    // Endless phase 5 is index 4 counted from 0: the Brood Mother's phase repeats
    const base = place('broodMother').derived;
    const boss = place('broodMother', 4);
    const m = endlessScale(4);
    expect(m).toBeCloseTo(2.26, 2);
    expect(boss.derived.maxHp).toBeCloseTo(base.maxHp * m, -1);
    expect(boss.derived.atkMin).toBeCloseTo(base.atkMin * m, -1);
    expect(boss.derived.armor).toBeCloseTo(base.armor * m, -1);
    expect(boss.hp).toBe(boss.derived.maxHp);
  });

  it('scale by their own phase, not the phase the area repeats', () => {
    // Endless phase 6 plays phase 2's ground; a phase 1 boss still scales as phase 1's
    expect(bossScale(5, 0)).toBeCloseTo((34 + 6 + 9) / 19, 5);
    expect(bossScale(5, 1)).toBeCloseTo(endlessScale(5), 5);
    expect(bossScale(2, 0)).toBe(1);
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
