import { describe, expect, it } from 'vitest';
import { CARDS } from '../../src/content/cards';
import { BASE_BY_ID } from '../../src/content/items';
import { JOBS } from '../../src/content/jobs';
import CLERIC_UPGRADES from '../../src/content/jobs/cleric/upgrades';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { loadMerc, saveMerc } from '../../src/game/save';
import * as town from '../../src/game/town';
import { Hunt } from '../../src/sim/ai';
import { markRaiser } from '../../src/sim/ai/raiser';
import { cannotPick, heldOn, offerTier, pickUpgrade, tierOf } from '../../src/sim/builds';
import { raisableNear, raise } from '../../src/sim/raise';
import Sim from '../../src/sim/sim';
import { DamageKind, Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

const REMOVED = ['clResurrection', 'clMartyr', 'clStrongRise'];
const TIERS = ['common', 'elite', 'legendary'] as const;

// A merc down by a plain blow, so its body is whole
function fall(sim: Sim, kind: 'vanguard' | 'cleric', x: number, z: number): Unit {
  const merc = spawnMerc(sim, kind, 10, x, z);
  merc.hp = 1;
  const mite = spawnMonster(sim, 'mite', 40, 30);
  mite.hit(merc, { kind: DamageKind.True, fixed: 5 });
  return merc;
}

function makeThrall(sim: Sim, x: number, z: number): Unit {
  return spawnMonster(sim, 'hollowSoldier', x, z);
}

describe('no raises', () => {
  it('the Temple has no raise service', () => {
    expect('raise' in town).toBe(false);
    expect('raiseCost' in town).toBe(false);
  });

  it('no item or card in the tables raises a merc', () => {
    for (const base of [...BASE_BY_ID.values(), ...CARDS]) {
      expect(`${base.id} ${base.name}`, base.id).not.toMatch(/resurrect|raise|revive/i);
    }
  });

  it('Heal on a fallen merc does nothing', () => {
    const sim = new Sim(1);
    sim.setWorld([{ x0: 0, z0: 0, x1: 60, z1: 40 }]);
    spawnBearer(sim, 3, 3);
    const cleric = spawnMerc(sim, 'cleric', 10, 1, 1);
    const down = fall(sim, 'vanguard', 2, 2);
    expect(down.alive).toBe(false);
    const heal = cleric.skills.find((s) => s.id === 'heal');
    heal?.release(cleric, down, sim);
    cleric.heal(down, 100);
    expect(down.alive).toBe(false);
    expect(down.hp).toBe(0);
  });

  it('no monster raiser makes a Bone Thrall from a merc', () => {
    const sim = new Sim(1);
    sim.setWorld([{ x0: 0, z0: 0, x1: 60, z1: 40 }]);
    spawnBearer(sim, 50, 30);
    const raiser = spawnMonster(sim, 'cantor', 10, 10);
    raiser.aware = true;
    raiser.hunt = Hunt.Support;
    markRaiser(raiser, { make: makeThrall });
    const down = fall(sim, 'vanguard', 12, 10);
    expect(down.alive).toBe(false);
    expect(raisableNear(sim, down, 20)).toEqual([]);
    expect(raise(raiser, down, { make: makeThrall })).toBeNull();
    for (let t = 0; t < 15; t += 0.05) {
      sim.tick(0.05);
    }
    expect(down.alive).toBe(false);
    expect(sim.units.has(down)).toBe(true);
    let thralls = 0;
    for (const u of sim.units) {
      if (u.side === Side.Monster && u.kind === 'hollowSoldier') {
        thralls++;
      }
    }
    expect(thralls).toBe(0);
  });

  it('Unit.revive still stands a merc up, for merc lives', () => {
    const sim = new Sim(1);
    const down = fall(sim, 'vanguard', 2, 2);
    expect(down.revive(0.5)).toBe(true);
    expect(down.alive).toBe(true);
  });

  it('the Cleric holds neither raise legendary nor a line that needs one', () => {
    const ids: string[] = [];
    for (const u of CLERIC_UPGRADES) {
      ids.push(u.id);
      expect(REMOVED).not.toContain(u.requires ?? '');
    }
    for (const id of REMOVED) {
      expect(ids).not.toContain(id);
    }
    expect(JOBS.cleric.upgrades).toBe(CLERIC_UPGRADES);
  });

  it('no Cleric offer holds them over 1000 seeds', () => {
    const cleric = spawnMerc(new Sim(1), 'cleric', 10, 0, 0);
    for (let seed = 0; seed < 1000; seed++) {
      for (const tier of TIERS) {
        for (const u of offerTier(cleric, tier, new RNG(seed), 30)) {
          expect(REMOVED, `${tier} ${seed}`).not.toContain(u.id);
          expect(REMOVED).not.toContain(u.requires ?? '');
        }
      }
    }
  });

  it('a save holding a removed upgrade loads without it', () => {
    for (const held of ['clResurrection', 'clMartyr', 'clStrongRise']) {
      const cleric = spawnMerc(new Sim(1), 'cleric', 10, 0, 0);
      const saved = structuredClone(saveMerc(cleric));
      saved.upgrades = [['heal', ['clDeepMend', held]]];
      const back = loadMerc(new Sim(1), saved, 0, 0);
      const ids: string[] = [];
      for (const line of heldOn(back, 'heal')) {
        ids.push(line.upgrade.id);
      }
      expect(ids).toEqual(['clDeepMend']);
      // It plays on: Heal still casts and Wrath can still be picked
      expect(back.skills.some((s) => s.id === 'heal')).toBe(true);
      const wrath = CLERIC_UPGRADES.find((u) => u.id === 'clWrath');
      expect(wrath && tierOf(wrath)).toBe('legendary');
      expect(wrath && cannotPick(back, wrath)).toBeNull();
      expect(wrath && pickUpgrade(back, wrath)).toBeNull();
    }
  });
});
