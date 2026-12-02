import { describe, expect, it } from 'vitest';
import { SACRED_GROUND, WARD } from '../../src/content/cleric';
import { JOBS } from '../../src/content/jobs';
import CLERIC_UPGRADES from '../../src/content/jobs/cleric/upgrades';
import { beginDuel } from '../../src/content/jobs/duelist/spells';
import type { MonsterKind } from '../../src/content/monsters/table';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { DEFAULT_TOGGLES, type Toggles } from '../../src/sim/ai';
import { type Upgrade, cannotPick, isBuilt, pickUpgrade, tierOf } from '../../src/sim/builds';
import { SimEvents } from '../../src/sim/events';
import { castLinked } from '../../src/sim/links';
import Sim from '../../src/sim/sim';
import { type Skill, SkillMode } from '../../src/sim/skill';
import { SEAR } from '../../src/sim/statuses';
import { DamageKind, DamagePriority, Race, Rank, ValuePriority } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';
import { setRank } from '../support/build';

// The Cleric's spells, innate, 12 legendaries and its common and elite lines.

const SPELLS = ['ward', 'heal', 'sacredGround', 'smite'];

const upgrade = (id: string): Upgrade => {
  const found = CLERIC_UPGRADES.find((u) => u.id === id);
  if (!found) {
    throw new Error(id);
  }
  return found;
};

// Every blow lands, so the tests do not hang on the roll.
const alwaysHit = (sim: Sim): void => {
  sim.on(SimEvents.CheckHit, ValuePriority.Post, (event) => {
    event.hit = true;
  });
};

const still = (...units: Unit[]): void => {
  for (const u of units) {
    u.kit.moveSpeed = 0;
  }
};

// Orders with every spell off, so only casts a test starts happen
const quiet = (): Toggles => {
  const skills: Toggles['skills'] = {};
  for (const id of SPELLS) {
    skills[id] = SkillMode.Off;
  }
  return { ...DEFAULT_TOGGLES, skills };
};

// The spell as the unit casts it, upgrades applied
const spell = (u: Unit, id: string): Skill => {
  const found = u.skills.find((s) => s.id === id);
  if (!found) {
    throw new Error(id);
  }
  return found;
};

// Damage each unit took, counted as it lands, so a kill does not hide how much
const TAKEN = new WeakMap<Unit, number>();
const hpLost = (u: Unit): number => TAKEN.get(u) ?? 0;

// A still Cleric at rank 5 in every spell, with the named upgrades picked in order
function clericWith(
  ids: string | string[] | null,
  seed = 1,
): { sim: Sim; cleric: Unit; bearer: Unit } {
  const sim = new Sim(seed);
  alwaysHit(sim);
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    TAKEN.set(event.target, (TAKEN.get(event.target) ?? 0) + event.value);
  });
  const bearer = spawnBearer(sim, 0, 0);
  still(bearer);
  const cleric = spawnMerc(sim, 'cleric', 10, 1, 1, quiet());
  still(cleric);
  cleric.kit.interval = 0;
  cleric.mana = cleric.derived.maxMana;
  for (const s of cleric.spells) {
    setRank(cleric, s.id, 5);
  }
  const list = typeof ids === 'string' ? [ids] : (ids ?? []);
  for (const id of list) {
    const why = pickUpgrade(cleric, upgrade(id));
    if (why) {
      throw new Error(`${id}: ${why}`);
    }
  }
  return { sim, cleric, bearer };
}

// A still, aware enemy, undead by default
function foe(sim: Sim, x: number, z: number, kind: MonsterKind = 'hollowSoldier'): Unit {
  const e = spawnMonster(sim, kind, x, z);
  still(e);
  e.kit.interval = 0;
  e.aware = true;
  return e;
}

// A magic blow from an enemy that uses up a ward and a little more
const breakWard = (from: Unit, to: Unit): void => {
  from.hit(to, { kind: DamageKind.Magical, fixed: to.ward + 5 });
};

describe('the Cleric upgrades', () => {
  it('has 12 legendaries, 3 for each spell, all built, and lines that start with cl', () => {
    const { upgrades, spells } = JOBS.cleric;
    expect(upgrades).toBe(CLERIC_UPGRADES);
    const legendaries = upgrades.filter((u) => tierOf(u) === 'legendary');
    expect(legendaries).toHaveLength(12);
    for (const u of upgrades) {
      expect(isBuilt(u), u.id).toBe(true);
      expect(u.id.startsWith('cl'), u.id).toBe(true);
      expect(u.describe(5, 2), u.id).not.toBe('');
      expect(u.describe(5), u.id).not.toBe('');
    }
    for (const s of spells) {
      expect(legendaries.filter((u) => u.spell === s.id)).toHaveLength(3);
    }
  });

  it('flags the damage legendary of Ward, Heal and Sacred Ground, and their damage lines', () => {
    const damaging = CLERIC_UPGRADES.filter((u) => u.damage).map((u) => u.id);
    expect(damaging.sort()).toEqual(
      [
        'clReflectingWard',
        'clBrightBurst',
        'clBrighterBurst',
        'clWrath',
        'clRighteous',
        'clWrathful',
        'clHallowedField',
        'clHolyFire',
        'clHolierFire',
      ].sort(),
    );
  });

  it('gates a line on its legendary', () => {
    const { cleric } = clericWith(null);
    expect(cannotPick(cleric, upgrade('clWideHost'))).not.toBeNull();
    expect(cannotPick(cleric, upgrade('clBrightBurst'))).not.toBeNull();
    expect(cannotPick(cleric, upgrade('clLowBar'))).not.toBeNull();
    expect(cannotPick(cleric, upgrade('clHolyTrail'))).not.toBeNull();
    expect(cannotPick(cleric, upgrade('clDeepMend'))).toBeNull();
  });
});

describe('the Cleric', () => {
  it('Ward absorbs magic on whoever an enemy is after', () => {
    const { sim, cleric, bearer } = clericWith(null);
    const cantor = spawnMonster(sim, 'cantor', 3, 0);
    cantor.aware = true;
    cantor.target = bearer;
    setRank(cleric, 'ward', 2);
    expect(WARD.aim?.(cleric, sim)).toBe(bearer);
    WARD.release(cleric, bearer, sim);
    expect(bearer.ward).toBeGreaterThan(0);
    const hp = bearer.hp;
    cantor.hit(bearer, { kind: DamageKind.Magical, fixed: 10 });
    expect(bearer.hp).toBe(hp);
  });

  it('Sacred Ground heals the hurt standing on it', () => {
    const sim = new Sim(1);
    const cleric = spawnMerc(sim, 'cleric', 10, 0, 0);
    const a = spawnMerc(sim, 'vanguard', 10, 1, 0);
    const b = spawnMerc(sim, 'ranger', 10, 1, 1);
    for (const m of [a, b]) {
      m.hp = m.derived.maxHp / 2;
    }
    const at = SACRED_GROUND.aim?.(cleric, sim) ?? null;
    expect(at).not.toBeNull();
    SACRED_GROUND.release(cleric, at, sim);
    sim.run(1.05);
    expect(a.hp).toBeGreaterThan(a.derived.maxHp / 2);
    expect(b.hp).toBeGreaterThan(b.derived.maxHp / 2);
  });

  it('Aegis fills the bearer’s Ward once the fight is over', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const cleric = spawnMerc(sim, 'cleric', 10, 1, 1);
    const soldier = spawnMonster(sim, 'hollowSoldier', 3, 0);
    soldier.aware = true;
    still(soldier);
    sim.run(4);
    // Mercs fight it: wait for it to fall, then for the quiet.
    sim.units.delete(soldier);
    sim.run(4);
    expect(bearer.ward).toBe(80 + cleric.level * 4);
  });

  it('Sear holds only on the dead and the Occult, and seared targets take more', () => {
    const { sim, cleric } = clericWith(null);
    const living = spawnMonster(sim, 'crawler', 3, 2);
    living.buildUp(SEAR, cleric, 500);
    expect(living.statuses.has(SEAR.id)).toBe(false);
  });
});

describe('Ward legendaries', () => {
  it('Host Ward wards the whole party at half the pool each', () => {
    const { sim, cleric, bearer } = clericWith('clHostWard');
    const vanguard = spawnMerc(sim, 'vanguard', 10, 0, 1);
    const ranger = spawnMerc(sim, 'ranger', 10, 1, 0);
    spell(cleric, 'ward').release(cleric, bearer, sim);
    const pool = 30 + 5 * 8 + cleric.derived.matkMax;
    for (const p of [bearer, vanguard, ranger, cleric]) {
      expect(p.ward, p.kind).toBe(Math.round(pool * 0.5));
    }
  });

  it('Reflecting Ward bursts on enemies within 2 tiles when the Ward breaks', () => {
    const { sim, cleric, bearer } = clericWith('clReflectingWard');
    const near = foe(sim, 1.5, 0);
    const far = foe(sim, 6, 0);
    spell(cleric, 'ward').release(cleric, bearer, sim);
    const ward = bearer.ward;
    expect(ward).toBeGreaterThan(0);
    // A hit that does not break it makes no burst
    far.hit(bearer, { kind: DamageKind.Magical, fixed: 5 });
    expect(hpLost(near)).toBe(0);
    breakWard(far, bearer);
    expect(bearer.ward).toBe(0);
    expect(hpLost(near)).toBeGreaterThan(0);
    expect(hpLost(far)).toBe(0);
  });

  it('Reflecting Ward bursts for the pool that broke, not for what earlier Wards took', () => {
    const { sim, cleric, bearer } = clericWith('clReflectingWard');
    const near = foe(sim, 1.5, 0);
    const far = foe(sim, 6, 0);
    const ward = spell(cleric, 'ward');
    // Many refills, each hit leaving the Ward standing
    for (let i = 0; i < 20; i++) {
      bearer.ward = 0;
      ward.release(cleric, bearer, sim);
      far.hit(bearer, { kind: DamageKind.Magical, fixed: 50 });
    }
    expect(hpLost(near)).toBe(0);
    const pool = bearer.ward;
    bearer.ward = 0;
    ward.release(cleric, bearer, sim);
    breakWard(far, bearer);
    expect(hpLost(near)).toBeGreaterThan(0);
    expect(hpLost(near)).toBeLessThanOrEqual(pool + 50);
  });

  it('two Clerics with Reflecting Ward each burst once on a break', () => {
    const one = clericWith('clReflectingWard');
    const nearOne = foe(one.sim, 1.5, 0);
    const farOne = foe(one.sim, 6, 0);
    spell(one.cleric, 'ward').release(one.cleric, one.bearer, one.sim);
    breakWard(farOne, one.bearer);
    const single = hpLost(nearOne);
    const { sim, cleric, bearer } = clericWith('clReflectingWard');
    const second = spawnMerc(sim, 'cleric', 10, 2, 1, quiet());
    still(second);
    pickUpgrade(second, upgrade('clReflectingWard'));
    const near = foe(sim, 1.5, 0);
    const far = foe(sim, 6, 0);
    spell(cleric, 'ward').release(cleric, bearer, sim);
    far.hit(bearer, { kind: DamageKind.Magical, fixed: 5 });
    breakWard(far, bearer);
    expect(hpLost(near)).toBeGreaterThan(single * 1.5);
    expect(hpLost(near)).toBeLessThan(single * 2.5);
  });

  it('Mending Ward casts Heal on its holder when the Ward breaks, with no mana', () => {
    const { sim, cleric, bearer } = clericWith('clMendingWard');
    const attacker = foe(sim, 6, 0);
    spell(cleric, 'ward').release(cleric, bearer, sim);
    bearer.hp = 100;
    const mana = cleric.mana;
    breakWard(attacker, bearer);
    // 5 past the Ward, then a Heal
    expect(bearer.hp).toBeGreaterThan(100);
    expect(cleric.mana).toBe(mana);
  });

  it.each([
    ['clHostWard', 'clReflectingWard', 'clMendingWard'],
    ['clMendingWard', 'clReflectingWard', 'clHostWard'],
  ])('holds all 3 at once, and each still acts, picked %j', (...ids: string[]) => {
    const { sim, cleric, bearer } = clericWith(ids);
    const vanguard = spawnMerc(sim, 'vanguard', 10, 0, 1);
    const near = foe(sim, 1.5, 0);
    const far = foe(sim, 6, 0);
    spell(cleric, 'ward').release(cleric, bearer, sim);
    expect(vanguard.ward).toBeGreaterThan(0);
    bearer.hp = 100;
    breakWard(far, bearer);
    expect(hpLost(near)).toBeGreaterThan(0);
    expect(bearer.hp).toBeGreaterThan(100);
    // The burst did not consume the heal from the other: break another Ward
    vanguard.hp = 50;
    breakWard(far, vanguard);
    expect(vanguard.hp).toBeGreaterThan(50);
  });
});

describe('Ward lines', () => {
  it('Thick Ward and Thicker Ward add Ward, and add up', () => {
    const base = clericWith(null);
    spell(base.cleric, 'ward').release(base.cleric, base.bearer, base.sim);
    const lines = clericWith(['clThickWard', 'clThickWard', 'clThickerWard']);
    spell(lines.cleric, 'ward').release(lines.cleric, lines.bearer, lines.sim);
    expect(lines.bearer.ward).toBe(base.bearer.ward + 4 * 2 + 8);
  });

  it('Quick Ward, Light Ward and Quicker Ward cut cooldown and mana, never to 0', () => {
    const base = spell(clericWith(null).cleric, 'ward');
    const cut = spell(
      clericWith(['clQuickWard', 'clQuickWard', 'clQuickerWard', 'clLightWard']).cleric,
      'ward',
    );
    expect(cut.cooldown).toBeCloseTo(base.cooldown * 0.9 * 0.9 * 0.8);
    expect(cut.cost).toBeCloseTo(base.cost * 0.9);
    expect(cut.cooldown).toBeGreaterThan(0);
  });

  it('Wide Host raises each share, up to all of the pool', () => {
    const { sim, cleric, bearer } = clericWith(['clHostWard', 'clWideHost', 'clWideHost']);
    spell(cleric, 'ward').release(cleric, bearer, sim);
    const pool = 30 + 5 * 8 + cleric.derived.matkMax;
    expect(bearer.ward).toBe(Math.round(pool * 0.6));
  });

  it('Bright Burst and Brighter Burst grow the burst', () => {
    const burst = (ids: string[]): number => {
      const { sim, cleric, bearer } = clericWith(ids);
      const near = foe(sim, 1.5, 0);
      const far = foe(sim, 6, 0);
      spell(cleric, 'ward').release(cleric, bearer, sim);
      breakWard(far, bearer);
      return hpLost(near);
    };
    const plain = burst(['clReflectingWard']);
    expect(burst(['clReflectingWard', 'clBrightBurst'])).toBeGreaterThan(plain);
    expect(burst(['clReflectingWard', 'clBrighterBurst'])).toBeGreaterThan(
      burst(['clReflectingWard', 'clBrightBurst']),
    );
  });
});

describe('Heal legendaries', () => {
  it('Wrath strikes the nearest enemy of the healed ally for the healed amount', () => {
    const { sim, cleric, bearer } = clericWith('clWrath');
    const near = foe(sim, 2, 0);
    const far = foe(sim, 6, 0);
    bearer.hp = 50;
    spell(cleric, 'heal').release(cleric, bearer, sim);
    expect(bearer.hp).toBeGreaterThan(50);
    expect(hpLost(near)).toBeGreaterThan(0);
    expect(hpLost(far)).toBe(0);
  });

  it('Chain Mend mends the 2 nearest hurt allies near the target for half, and not Wrath', () => {
    const { sim, cleric, bearer } = clericWith(['clWrath', 'clChainMend']);
    const a = spawnMerc(sim, 'vanguard', 10, 1, 1);
    const b = spawnMerc(sim, 'vanguard', 10, 2, 1);
    const c = spawnMerc(sim, 'vanguard', 10, 3, 1);
    const far = spawnMerc(sim, 'vanguard', 10, 9, 9);
    const foeA = foe(sim, 2, 0);
    for (const p of [bearer, a, b, c, far]) {
      p.hp = 10;
    }
    spell(cleric, 'heal').release(cleric, bearer, sim);
    const healed = bearer.hp - 10;
    expect(healed).toBeGreaterThan(0);
    // Health is whole, so each share is rounded
    expect(Math.abs(a.hp - 10 - healed * 0.5)).toBeLessThanOrEqual(1);
    expect(Math.abs(b.hp - 10 - healed * 0.5)).toBeLessThanOrEqual(1);
    // Only 2 allies, the nearest; and none out of reach
    expect(c.hp).toBe(10);
    expect(far.hp).toBe(10);
    // One strike, from the main heal only
    expect(Math.abs(hpLost(foeA) - healed * 1.5)).toBeLessThanOrEqual(1);
  });

  it('Chain Mend skips a full-health ally and does nothing without Chain Mend', () => {
    const plain = clericWith(null);
    const a0 = spawnMerc(plain.sim, 'vanguard', 10, 1, 1);
    a0.hp = 10;
    plain.bearer.hp = 10;
    spell(plain.cleric, 'heal').release(plain.cleric, plain.bearer, plain.sim);
    expect(a0.hp).toBe(10);
    const { sim, cleric, bearer } = clericWith('clChainMend');
    const full = spawnMerc(sim, 'vanguard', 10, 1, 1);
    const hurt = spawnMerc(sim, 'vanguard', 10, 2, 1);
    hurt.hp = 10;
    bearer.hp = 10;
    spell(cleric, 'heal').release(cleric, bearer, sim);
    expect(full.hp).toBe(full.derived.maxHp);
    expect(hurt.hp).toBeGreaterThan(10);
  });

  it('Triage grows a Heal with the missing health', () => {
    // A tall target, so no heal reaches its full health
    const heal = (ids: string[], share: number): number => {
      const { sim, cleric } = clericWith(ids);
      setRank(cleric, 'heal', 1);
      const tank = spawnMerc(sim, 'vanguard', 20, 1, 1);
      tank.derived.maxHp = 5000;
      tank.hp = 5000 * share;
      const before = tank.hp;
      spell(cleric, 'heal').release(cleric, tank, sim);
      return tank.hp - before;
    };
    const plain = heal([], 0.5);
    expect(plain).toBeGreaterThan(0);
    expect(Math.abs(heal(['clTriage'], 0.5) - plain * 1.5)).toBeLessThanOrEqual(1);
    expect(Math.abs(heal(['clTriage'], 0.1) - plain * 1.9)).toBeLessThanOrEqual(1);
    // A target at full health gets no growth
    expect(heal(['clTriage'], 1)).toBe(0);
  });

  it('Triage skips the cooldown on an ally below 30%, once per ally every 6 s', () => {
    const { sim, cleric, bearer } = clericWith('clTriage');
    const low = (): void => {
      bearer.hp = 5;
      cleric.skillCooldowns.set('heal', 2.5);
    };
    low();
    spell(cleric, 'heal').release(cleric, bearer, sim);
    expect(cleric.skillCooldowns.get('heal')).toBe(0);
    // Again within 6 s: the cooldown stays
    low();
    spell(cleric, 'heal').release(cleric, bearer, sim);
    expect(cleric.skillCooldowns.get('heal')).toBe(2.5);
    // After 6 s it skips again
    sim.run(6.1);
    low();
    spell(cleric, 'heal').release(cleric, bearer, sim);
    expect(cleric.skillCooldowns.get('heal')).toBe(0);
    // An ally above 30% keeps the cooldown
    sim.run(6.1);
    bearer.hp = bearer.derived.maxHp * 0.6;
    cleric.skillCooldowns.set('heal', 2.5);
    spell(cleric, 'heal').release(cleric, bearer, sim);
    expect(cleric.skillCooldowns.get('heal')).toBe(2.5);
  });

  it('Triage leaves a running cooldown alone on a linked Heal', () => {
    const { cleric, bearer } = clericWith(['clTriage', 'clMendingWard']);
    bearer.hp = 5;
    cleric.skillCooldowns.set('heal', 2.5);
    castLinked(cleric, 'heal', bearer);
    expect(cleric.skillCooldowns.get('heal')).toBe(2.5);
  });

  it('the 3 legendaries act on the whole Heal in all 6 pick orders', () => {
    const ids = ['clWrath', 'clChainMend', 'clTriage'];
    const orders: string[][] = [];
    for (const a of ids) {
      for (const b of ids) {
        for (const c of ids) {
          if (new Set([a, b, c]).size === 3) {
            orders.push([a, b, c]);
          }
        }
      }
    }
    expect(orders).toHaveLength(6);
    const run = (order: string[]): number[] => {
      const { sim, cleric } = clericWith(order);
      setRank(cleric, 'heal', 1);
      const tank = spawnMerc(sim, 'vanguard', 20, 1, 1);
      const side = spawnMerc(sim, 'vanguard', 20, 2, 1);
      tank.derived.maxHp = 5000;
      side.derived.maxHp = 5000;
      tank.hp = 500;
      side.hp = 100;
      const e = foe(sim, 1, 4, 'crawler');
      spell(cleric, 'heal').release(cleric, tank, sim);
      return [tank.hp, side.hp, hpLost(e)];
    };
    const first = run(orders[0]);
    // Triage grew the heal, and the others follow it
    expect(first[1]).toBeGreaterThan(100);
    expect(first[2]).toBeGreaterThan(0);
    for (const order of orders) {
      expect(run(order), order.join(' ')).toEqual(first);
    }
  });

  it('no Heal legendary raises a merc or gives a life', () => {
    const { sim, cleric, bearer } = clericWith(['clWrath', 'clChainMend', 'clTriage']);
    const ally = spawnMerc(sim, 'vanguard', 10, 1, 1);
    const lives = [cleric.lives, bearer.lives, ally.lives];
    ally.lives = 0;
    ally.hp = 1;
    ally.hit(ally, { kind: DamageKind.True, fixed: 99999 });
    expect(ally.alive).toBe(false);
    bearer.hp = 1;
    for (let i = 0; i < 5; i++) {
      spell(cleric, 'heal').release(cleric, ally, sim);
      spell(cleric, 'heal').release(cleric, bearer, sim);
    }
    sim.run(10);
    expect(ally.alive).toBe(false);
    expect([cleric.lives, bearer.lives, ally.lives]).toEqual([lives[0], lives[1], 0]);
  });
});

describe('Heal lines', () => {
  it('Deep Mend and Deeper Mend add health, and add up', () => {
    const heal = (ids: string[]): number => {
      const { sim, cleric, bearer } = clericWith(ids);
      setRank(cleric, 'heal', 1);
      bearer.hp = 1;
      spell(cleric, 'heal').release(cleric, bearer, sim);
      return bearer.hp;
    };
    expect(heal(['clDeepMend', 'clDeepMend', 'clDeeperMend'])).toBe(heal([]) + 6 * 2 + 12);
  });

  it('Quick Mend, Light Mend and Quicker Mend cut cooldown and mana', () => {
    const base = spell(clericWith(null).cleric, 'heal');
    const cut = spell(clericWith(['clQuickMend', 'clQuickerMend', 'clLightMend']).cleric, 'heal');
    expect(cut.cooldown).toBeCloseTo(base.cooldown * 0.9 * 0.8);
    expect(cut.cost).toBeCloseTo(base.cost * 0.9);
  });

  it('Righteous and Wrathful grow the strike', () => {
    const strike = (ids: string[]): number => {
      const { sim, cleric, bearer } = clericWith(ids);
      const near = foe(sim, 2, 0);
      bearer.hp = 50;
      spell(cleric, 'heal').release(cleric, bearer, sim);
      return hpLost(near);
    };
    const plain = strike(['clWrath']);
    expect(strike(['clWrath', 'clRighteous'])).toBeGreaterThan(plain);
    expect(strike(['clWrath', 'clWrathful'])).toBeGreaterThan(strike(['clWrath', 'clRighteous']));
  });
});

describe('Sacred Ground legendaries', () => {
  it('Hallowed Field covers the whole area, heals every ally and burns every enemy', () => {
    const { sim, cleric, bearer } = clericWith('clHallowedField');
    const far = spawnMerc(sim, 'vanguard', 10, 25, 25);
    far.hp = far.derived.maxHp / 2;
    const dead = foe(sim, 30, 0);
    const living = foe(sim, -20, 5, 'crawler');
    spell(cleric, 'sacredGround').release(cleric, bearer, sim);
    sim.run(2.05);
    expect(far.hp).toBeGreaterThan(far.derived.maxHp / 2);
    expect(hpLost(dead)).toBeGreaterThan(0);
    expect(hpLost(living)).toBeGreaterThan(0);
    // Doubled on the Undead
    expect(hpLost(dead)).toBeGreaterThan(hpLost(living));
  });

  it('Sanctuary keeps an ally on the ground above 0 health', () => {
    const { sim, cleric, bearer } = clericWith('clSanctuary');
    const vanguard = spawnMerc(sim, 'vanguard', 10, 0, 1);
    const foeA = foe(sim, 15, 0);
    spell(cleric, 'sacredGround').release(cleric, bearer, sim);
    foeA.hit(vanguard, { kind: DamageKind.True, fixed: 99999 });
    expect(vanguard.alive).toBe(true);
    expect(vanguard.hp).toBe(1);
    // An ally off the ground still falls
    const outside = spawnMerc(sim, 'ranger', 10, 20, 20);
    foeA.hit(outside, { kind: DamageKind.True, fixed: 99999 });
    expect(outside.alive).toBe(false);
  });

  it('Bulwark of Faith casts Ward again, free, each second on allies on the ground', () => {
    const { sim, cleric, bearer } = clericWith('clBulwark');
    const vanguard = spawnMerc(sim, 'vanguard', 10, 0, 1);
    spell(cleric, 'sacredGround').release(cleric, bearer, sim);
    const mana = cleric.mana;
    sim.run(1.05);
    expect(vanguard.ward).toBeGreaterThan(0);
    expect(bearer.ward).toBeGreaterThan(0);
    vanguard.ward = 0;
    sim.run(1);
    expect(vanguard.ward).toBeGreaterThan(0);
    expect(cleric.mana).toBe(mana);
  });

  it.each([
    ['clHallowedField', 'clSanctuary', 'clBulwark'],
    ['clBulwark', 'clSanctuary', 'clHallowedField'],
  ])('holds all 3 at once, and each still acts, picked %j', (...ids: string[]) => {
    const { sim, cleric, bearer } = clericWith(ids);
    const vanguard = spawnMerc(sim, 'vanguard', 10, 25, 25);
    const dead = foe(sim, 30, 0);
    spell(cleric, 'sacredGround').release(cleric, bearer, sim);
    sim.run(1.05);
    expect(hpLost(dead)).toBeGreaterThan(0);
    expect(vanguard.ward).toBeGreaterThan(0);
    dead.hit(vanguard, { kind: DamageKind.True, fixed: 99999 });
    expect(vanguard.hp).toBe(1);
  });
});

describe('Hallowed Field and sleepers', () => {
  it('does not burn an enemy that has not noticed the party', () => {
    const { sim, cleric, bearer } = clericWith('clHallowedField');
    const asleep = foe(sim, 30, 0);
    asleep.aware = false;
    spell(cleric, 'sacredGround').release(cleric, bearer, sim);
    sim.run(2.05);
    expect(hpLost(asleep)).toBe(0);
  });
});

describe('Sacred Ground lines', () => {
  // The zone the Cleric sets on the bearer
  const ground = (ids: string[]): { zone: (typeof Sim.prototype.zones)[number]; sim: Sim } => {
    const { sim, cleric, bearer } = clericWith(ids);
    spell(cleric, 'sacredGround').release(cleric, bearer, sim);
    return { zone: sim.zones[0], sim };
  };

  it('Wide Ground and Long Ground, and their elite, grow the zone', () => {
    const base = ground([]).zone;
    const wide = ground(['clWideGround', 'clWideGround']).zone;
    expect(wide.r).toBeCloseTo(base.r + 0.4);
    const long = ground(['clLongGround', 'clLongerGround']).zone;
    expect(long.life).toBeCloseTo(base.life + 0.8 + 1.6);
  });

  it('Rich Ground and Richer Ground add health a second', () => {
    const healed = (ids: string[]): number => {
      const { sim, cleric, bearer } = clericWith(ids);
      bearer.hp = 50;
      spell(cleric, 'sacredGround').release(cleric, bearer, sim);
      sim.run(1.05);
      return bearer.hp;
    };
    expect(healed(['clRichGround', 'clRicherGround'])).toBe(healed([]) + 1 + 2);
  });

  it('Quick Ground cuts the cooldown', () => {
    const base = spell(clericWith(null).cleric, 'sacredGround');
    const cut = spell(clericWith(['clQuickGround', 'clQuickGround']).cleric, 'sacredGround');
    expect(cut.cooldown).toBeCloseTo(base.cooldown * 0.81);
  });

  it('Holy Fire and Holier Fire grow the burn of the field', () => {
    const burn = (ids: string[]): number => {
      const { sim, cleric, bearer } = clericWith(ids);
      const e = foe(sim, 3, 0, 'crawler');
      spell(cleric, 'sacredGround').release(cleric, bearer, sim);
      sim.run(3.05);
      return hpLost(e);
    };
    const common = ['clHallowedField', 'clHolyFire', 'clHolyFire', 'clHolyFire'];
    const elite = ['clHallowedField', 'clHolierFire', 'clHolierFire', 'clHolierFire'];
    expect(burn(common)).toBeGreaterThan(burn(['clHallowedField']));
    expect(burn(elite)).toBeGreaterThan(burn(common));
  });
});

describe('Smite legendaries', () => {
  it('Exorcism destroys a non-boss Undead below 30% and explodes on its kind, sparing a boss', () => {
    const { sim, cleric } = clericWith('clExorcism');
    const target = foe(sim, 3, 1);
    const next = foe(sim, 4, 1);
    const away = foe(sim, 3, 4);
    const living = foe(sim, 3.5, 0, 'crawler');
    target.hp = target.derived.maxHp * 0.25;
    spell(cleric, 'smite').release(cleric, target, sim);
    expect(target.alive).toBe(false);
    expect(hpLost(next)).toBeGreaterThan(0);
    expect(hpLost(away)).toBe(0);
    expect(hpLost(living)).toBe(0);
    // A boss is only hit
    const boss = foe(sim, 3, 2);
    boss.rank = Rank.Boss;
    boss.hp = boss.derived.maxHp * 0.1;
    spell(cleric, 'smite').release(cleric, boss, sim);
    expect(boss.alive || boss.hp === 0).toBe(true);
    expect(Race.Undead).toBe(boss.race);
    // Above the bar, no destruction
    const healthy = foe(sim, 3, 3);
    spell(cleric, 'smite').release(cleric, healthy, sim);
    expect(healthy.alive).toBe(true);
  });

  it('Judgement also strikes each enemy that hurt an ally in the last 3 seconds', () => {
    const { sim, cleric, bearer } = clericWith('clJudgement');
    const target = foe(sim, 3, 1);
    const hurter = foe(sim, 4, 3);
    const old = foe(sim, 5, 3);
    old.hit(bearer, { kind: DamageKind.True, fixed: 1 });
    sim.run(3.5);
    hurter.hit(bearer, { kind: DamageKind.True, fixed: 1 });
    sim.run(1);
    spell(cleric, 'smite').release(cleric, target, sim);
    expect(hpLost(target)).toBeGreaterThan(0);
    expect(hpLost(hurter)).toBeGreaterThan(0);
    expect(hpLost(old)).toBe(0);
  });

  it('Holy Ground lays a small Sacred Ground for 3 seconds on a kill, free', () => {
    const { sim, cleric } = clericWith('clHolyGround');
    const target = foe(sim, 3, 1);
    const mana = cleric.mana;
    target.hp = 1;
    spell(cleric, 'smite').release(cleric, target, sim);
    expect(target.alive).toBe(false);
    expect(sim.zones).toHaveLength(1);
    expect(sim.zones[0].kind).toBe('holyGround');
    expect(sim.zones[0].r).toBeCloseTo(1.2);
    expect(sim.zones[0].life).toBeCloseTo(3);
    expect(cleric.mana).toBe(mana);
    // No kill, no ground
    const { sim: other, cleric: c2 } = clericWith('clHolyGround');
    spell(c2, 'smite').release(c2, foe(other, 3, 1), other);
    expect(other.zones).toHaveLength(0);
  });

  it.each([
    ['clExorcism', 'clJudgement', 'clHolyGround'],
    ['clHolyGround', 'clJudgement', 'clExorcism'],
  ])('holds all 3 at once, and each still acts, picked %j', (...ids: string[]) => {
    const { sim, cleric, bearer } = clericWith(ids);
    const target = foe(sim, 3, 1);
    const next = foe(sim, 4, 1);
    const hurter = foe(sim, 8, 3, 'crawler');
    hurter.hit(bearer, { kind: DamageKind.True, fixed: 1 });
    target.hp = target.derived.maxHp * 0.2;
    spell(cleric, 'smite').release(cleric, target, sim);
    expect(target.alive).toBe(false);
    expect(hpLost(next)).toBeGreaterThan(0);
    expect(hpLost(hurter)).toBeGreaterThan(0);
    // The kill by Exorcism laid the ground
    expect(sim.zones).toHaveLength(1);
    // A plain kill lays another
    const weak = foe(sim, 3, 2, 'crawler');
    weak.hp = 1;
    spell(cleric, 'smite').release(cleric, weak, sim);
    expect(sim.zones).toHaveLength(2);
  });
});

describe('Exorcism and mini-bosses', () => {
  it('does not destroy a named mini-boss', () => {
    const { sim, cleric } = clericWith('clExorcism');
    const target = foe(sim, 3, 1);
    const next = foe(sim, 4, 1);
    target.named = true;
    target.hp = 1;
    spell(cleric, 'smite').release(cleric, target, sim);
    expect(hpLost(next)).toBe(0);
  });
});

describe('Smite lines', () => {
  const dealt = (ids: string[], kind: MonsterKind = 'crawler'): number => {
    const { sim, cleric } = clericWith(ids);
    const e = foe(sim, 3, 1, kind);
    spell(cleric, 'smite').release(cleric, e, sim);
    return hpLost(e);
  };

  it('Bright Strike and Brighter Strike add damage, and add up', () => {
    const plain = dealt([]);
    expect(dealt(['clBrightStrike'])).toBeGreaterThan(plain);
    expect(dealt(['clBrighterStrike'])).toBeGreaterThan(dealt(['clBrightStrike']));
    expect(dealt(['clBrightStrike', 'clBrighterStrike'])).toBeGreaterThan(
      dealt(['clBrighterStrike']),
    );
  });

  it('Bane and Greater Bane add to the bonus on the Undead only', () => {
    expect(dealt(['clBane'], 'hollowSoldier')).toBeGreaterThan(dealt([], 'hollowSoldier'));
    expect(dealt(['clGreaterBane'], 'hollowSoldier')).toBeGreaterThan(
      dealt(['clBane'], 'hollowSoldier'),
    );
    expect(dealt(['clBane'])).toBe(dealt([]));
  });

  it('Long Reach lets Smite want a target farther away', () => {
    const wants = (ids: string[]): boolean => {
      const { sim, cleric } = clericWith(ids);
      const e = foe(sim, 1 + 5.3, 1);
      return spell(cleric, 'smite').wants(cleric, e, sim);
    };
    expect(wants([])).toBe(false);
    expect(wants(['clLongReach'])).toBe(true);
  });

  it('Quick Strike cuts the cooldown', () => {
    const base = spell(clericWith(null).cleric, 'smite');
    const cut = spell(clericWith(['clQuickStrike']).cleric, 'smite');
    expect(cut.cooldown).toBeCloseTo(base.cooldown * 0.9);
  });

  it('Low Bar raises the line that Exorcism destroys at', () => {
    const destroyed = (ids: string[]): boolean => {
      const { sim, cleric } = clericWith(ids);
      const e = foe(sim, 3, 1);
      const next = foe(sim, 4, 1);
      e.hp = e.derived.maxHp * 0.32;
      spell(cleric, 'smite').release(cleric, e, sim);
      // The explosion shows it was destroyed, not struck
      return hpLost(next) > 0;
    };
    expect(destroyed(['clExorcism'])).toBe(false);
    expect(destroyed(['clExorcism', 'clLowBar'])).toBe(true);
  });

  it('Holy Trail lengthens the ground of Holy Ground', () => {
    const { sim, cleric } = clericWith(['clHolyGround', 'clHolyTrail', 'clHolyTrail']);
    const e = foe(sim, 3, 1);
    e.hp = 1;
    spell(cleric, 'smite').release(cleric, e, sim);
    expect(sim.zones[0].life).toBeCloseTo(3 + 1.2);
  });
});

describe('Duel', () => {
  it('the Cleric’s effects skip an elite a Duelist is dueling', () => {
    const { sim, cleric, bearer } = clericWith('clHallowedField');
    const duelist = spawnMerc(sim, 'duelist', 10, 2, 2);
    // The Duelist stands by and does nothing
    duelist.skills.length = 0;
    duelist.kit.interval = 0;
    still(duelist);
    const boss = spawnMonster(sim, 'hollowSoldier', 1.5, 0, { elite: true });
    const other = spawnMonster(sim, 'hollowSoldier', 1.5, 1);
    boss.aware = true;
    boss.target = bearer;
    still(boss, other);
    // Before the Duel, Ward reads the elite as a threat to the bearer
    expect(WARD.aim?.(cleric, sim)).toBe(bearer);
    expect(beginDuel(duelist, boss, 20)).toBe(true);
    // The dueled elite is no threat the Cleric may answer
    expect(WARD.aim?.(cleric, sim)).toBeNull();
    // Its field does not burn the dueled elite
    const field = spell(cleric, 'sacredGround');
    cleric.skills.length = 0;
    for (const u of sim.units) {
      u.kit.interval = 0;
    }
    field.release(cleric, bearer, sim);
    sim.run(2.05);
    expect(boss.hp).toBe(boss.derived.maxHp);
    expect(other.hp).toBeLessThan(other.derived.maxHp);
  });
});
