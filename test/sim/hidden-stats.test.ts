import { describe, expect, it } from 'vitest';
import { SimEvents } from '../../src/sim/events';
import { type Skill, Targeting } from '../../src/sim/skill';
import Sim from '../../src/sim/sim';
import type { BaseStats, DerivedStat, Job, Modifier } from '../../src/sim/stats';
import { Category, deriveStats } from '../../src/sim/stats';
import { CHILL, DREAD, ROOTED, STUN } from '../../src/sim/statuses';
import {
  DamageFlags,
  DamageKind,
  DamagePriority,
  HealPriority,
  Range,
  Side,
  ValuePriority,
} from '../../src/sim/types';
import { CRITICAL_MULTIPLIER } from '../../src/sim/mechanics/damage';
import Unit, { type UnitSpec } from '../../src/sim/unit';

const JOB: Job = {
  name: 'Test',
  baseHp: 1000,
  hpPerLevel: 0,
  baseMana: 100,
  manaPerLevel: 0,
  range: Range.Melee,
};
const ZERO: BaseStats = { str: 0, agi: 0, vit: 0, int: 0, dex: 0, wil: 0 };

function unit(sim: Sim, spec: Partial<UnitSpec> = {}): Unit {
  return sim.add(
    new Unit(sim, {
      name: 'Unit',
      side: Side.Party,
      job: JOB,
      level: 1,
      base: ZERO,
      weapon: { min: 100, max: 100, matk: 0 },
      kit: { reach: 3 },
      ...spec,
    }),
  );
}

// Overrides the hit and crit rolls, after the mechanic made them.
function force(sim: Sim, hit: boolean, critical = false): void {
  sim.on(SimEvents.CheckHit, ValuePriority.Post, (event) => {
    event.hit = hit;
    event.critical = critical;
  });
}

function setup(mods: Modifier[] = [], targetMods: Modifier[] = []): { sim: Sim; a: Unit; b: Unit } {
  const sim = new Sim(1);
  force(sim, true);
  return {
    sim,
    a: unit(sim, { modifiers: mods }),
    b: unit(sim, {
      side: Side.Monster,
      modifiers: [{ stat: 'maxHp', add: 100_000 }, ...targetMods],
    }),
  };
}

function derive(modifiers: Modifier[]): ReturnType<typeof deriveStats> {
  return deriveStats({
    job: JOB,
    level: 1,
    base: ZERO,
    weapon: { min: 0, max: 0, matk: 0 },
    modifiers,
  });
}

const NEW_STATS: DerivedStat[] = [
  'attackSpeed',
  'hpRegen',
  'hpRegenAmp',
  'lifesteal',
  'critDamage',
  'cooldownCut',
  'manaCostCut',
];

describe('new Derived stats', () => {
  it('are 0 without a modifier and raised by { stat, add }', () => {
    const bare = derive([]).derived;
    for (const stat of NEW_STATS) {
      expect(bare[stat]).toBe(0);
      const raised = derive([{ stat, add: 7 }]).derived;
      expect(raised[stat]).toBeCloseTo(7, 9);
    }
  });
});

describe('attack speed', () => {
  // The tick the first blow of the party unit lands on, from the swing's start
  function blowTime(attackSpeed: number): { time: number; cooldown: number } {
    const { sim, a, b } = setup([{ stat: 'attackSpeed', add: attackSpeed }]);
    a.kit.interval = 2;
    a.kit.hitAt = 1;
    // Keep the AI out of it: only this swing counts
    const landed: number[] = [];
    const start = sim.time;
    sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      if (event.source === a && landed.length === 0) {
        landed.push(sim.time - start);
      }
    });
    a.startAttack(b);
    const cooldown = a.cooldown;
    for (let i = 0; i < 200 && landed.length === 0; i++) {
      sim.tick();
    }
    return { time: landed[0] ?? -1, cooldown };
  }

  it('halves the interval and keeps the blow at the same share of the swing', () => {
    const slow = blowTime(0);
    const fast = blowTime(100);
    expect(slow.cooldown).toBe(2);
    expect(fast.cooldown).toBe(1);
    expect(fast.time).toBeCloseTo(slow.time / 2, 1);
  });

  it('caps at +100%', () => {
    expect(derive([{ stat: 'attackSpeed', add: 150 }]).derived.attackSpeed).toBe(100);
    expect(blowTime(150).cooldown).toBe(1);
  });

  it('adds across sources before the cap', () => {
    expect(
      derive([
        { stat: 'attackSpeed', add: 15 },
        { stat: 'attackSpeed', add: 15 },
      ]).derived.attackSpeed,
    ).toBe(30);
  });
});

describe('health regeneration', () => {
  function regen(mods: Modifier[], fighting: boolean, seconds: number): number {
    const sim = new Sim(1);
    const a = unit(sim, { modifiers: mods, kit: { moveSpeed: 0, sight: 0 } });
    let foe: Unit | null = null;
    if (fighting) {
      foe = unit(sim, {
        side: Side.Monster,
        weapon: { min: 0, max: 0, matk: 0 },
        kit: { moveSpeed: 0, sight: 0, interval: 99 },
      });
    }
    let heals = 0;
    sim.on(SimEvents.UnitHeal, HealPriority.Post, () => {
      heals++;
    });
    a.hp = 100;
    for (let i = 0; i < seconds * 20; i++) {
      a.target = foe;
      sim.tick();
    }
    expect(heals).toBe(0);
    return a.hp - 100;
  }

  it('heals per second, with no UnitHeal', () => {
    expect(regen([{ stat: 'hpRegen', add: 5 }], true, 2)).toBeCloseTo(10, 3);
  });

  it('is faster out of a fight', () => {
    expect(regen([{ stat: 'hpRegen', add: 5 }], false, 2)).toBeCloseTo(20, 3);
  });

  it('is scaled by hpRegenAmp', () => {
    const mods: Modifier[] = [
      { stat: 'hpRegen', add: 5 },
      { stat: 'hpRegenAmp', add: 200 },
    ];
    expect(regen(mods, true, 2)).toBeCloseTo(30, 3);
  });

  it('does not heal past max health', () => {
    const sim = new Sim(1);
    const a = unit(sim, { modifiers: [{ stat: 'hpRegen', add: 500 }] });
    a.hp = 999;
    sim.tick();
    expect(a.hp).toBe(1000);
  });
});

describe('dead units', () => {
  it('do not regenerate', () => {
    const sim = new Sim(1);
    const a = unit(sim, { modifiers: [{ stat: 'hpRegen', add: 50 }] });
    a.hp = 0;
    a.die(null);
    sim.tick();
    expect(a.hp).toBe(0);
  });
});

describe('lifesteal', () => {
  it('heals the wearer for its share of a basic attack', () => {
    const { a, b } = setup([{ stat: 'lifesteal', add: 10 }]);
    a.hp = 500;
    a.hit(b, { flags: DamageFlags.BasicAttack });
    expect(a.hp).toBe(510);
  });

  it('applies heals received', () => {
    const { a, b } = setup([
      { stat: 'lifesteal', add: 10 },
      { heal: 'taken', percent: 100 },
    ]);
    a.hp = 500;
    a.hit(b, { flags: DamageFlags.BasicAttack });
    expect(a.hp).toBe(520);
  });

  it('never fires on a Reflected hit, and not on a spell', () => {
    const { a, b } = setup([{ stat: 'lifesteal', add: 10 }]);
    a.hp = 500;
    a.hit(b, { flags: DamageFlags.BasicAttack | DamageFlags.Reflected });
    a.hit(b, { kind: DamageKind.Magical, fixed: 100 });
    expect(a.hp).toBe(500);
  });
});

describe('crit', () => {
  it('multiplies by 1.4 plus critDamage', () => {
    const { sim, a, b } = setup([{ stat: 'critDamage', add: 40 }]);
    force(sim, true, true);
    // 100 * (1.4 + 0.4), floored by the Exact step
    const value = a.hit(b)?.value ?? 0;
    expect(value).toBeGreaterThanOrEqual(179);
    expect(value).toBeLessThanOrEqual(100 * (CRITICAL_MULTIPLIER + 0.4));
  });

  it('takes the highest critDamage source only', () => {
    const d = derive([
      { stat: 'critDamage', add: 15 },
      { stat: 'critDamage', add: 40 },
      { stat: 'critDamage', add: 15 },
    ]).derived;
    expect(d.critDamage).toBe(40);
  });

  it('rolls crit sources as independent chances', () => {
    const base = derive([]).derived.crit;
    const two = derive([
      { stat: 'crit', add: 20 },
      { stat: 'crit', add: 50 },
    ]).derived.crit;
    // 1 - (0.8)(0.5) = 60%, on top of the base
    expect(two - base).toBeCloseTo(60, 5);
  });
});

describe('cooldown and mana cost reduction', () => {
  const nuke: Skill = {
    id: 'nuke',
    name: 'Nuke',
    describe: () => '',
    cost: 100,
    cooldown: 10,
    windup: 0.5,
    recovery: 0.2,
    targeting: Targeting.Enemy,
    wants: () => true,
    elite: () => false,
    release: () => {},
  };

  it('5% and 20% give 0.76 times the cooldown, with no cap', () => {
    const { sim, a, b } = setup([
      { stat: 'cooldownCut', add: 5 },
      { stat: 'cooldownCut', add: 20 },
    ]);
    a.mana = 100;
    expect(a.startCast(nuke, b)).toBe(true);
    expect(a.skillCooldowns.get('nuke')).toBeCloseTo(7.6, 5);
    expect(sim.time).toBe(0);
    const big = derive([
      { stat: 'cooldownCut', add: 90 },
      { stat: 'cooldownCut', add: 90 },
    ]).derived;
    expect(big.cooldownCut).toBeCloseTo(99, 5);
  });

  it('30% and 40% give 58%, capped at 50%', () => {
    const d = derive([
      { stat: 'manaCostCut', add: 30 },
      { stat: 'manaCostCut', add: 40 },
    ]).derived;
    expect(d.manaCostCut).toBe(50);
    const { a } = setup([
      { stat: 'maxMana', add: 100 },
      { stat: 'manaCostCut', add: 30 },
      { stat: 'manaCostCut', add: 40 },
    ]);
    expect(a.skillCost(nuke)).toBe(50);
  });

  it('is 58% below the cap', () => {
    const d = derive([
      { stat: 'manaCostCut', add: 10 },
      { stat: 'manaCostCut', add: 20 },
    ]).derived;
    expect(d.manaCostCut).toBeCloseTo(28, 5);
  });
});

describe('spell amp', () => {
  it('amplify on Category.Kind raises magical damage only, and sources add', () => {
    const magical: Modifier[] = [
      { amplify: Category.Kind, key: DamageKind.Magical, percent: 5 },
      { amplify: Category.Kind, key: DamageKind.Magical, percent: 15 },
    ];
    const { a, b } = setup(magical);
    expect(a.hit(b, { kind: DamageKind.Magical, fixed: 100 })?.value).toBe(120);
    expect(a.hit(b, { kind: DamageKind.Physical, fixed: 100 })?.value).toBe(100);
  });
});

describe('heal and buildup modifiers', () => {
  it('heal dealt and taken both apply to one heal and multiply', () => {
    const sim = new Sim(1);
    const healer = unit(sim, { modifiers: [{ heal: 'dealt', percent: 50 }] });
    const patient = unit(sim, { modifiers: [{ heal: 'taken', percent: 100 }] });
    patient.hp = 100;
    // 100 * 1.5 * 2
    expect(healer.heal(patient, 100).value).toBe(300);
  });

  it('heal sources add within a side', () => {
    const sim = new Sim(1);
    const healer = unit(sim, {
      modifiers: [
        { heal: 'dealt', percent: 10 },
        { heal: 'dealt', percent: 15 },
      ],
    });
    const patient = unit(sim);
    patient.hp = 100;
    expect(healer.heal(patient, 100).value).toBe(125);
  });

  it('buildupDealt adds and buildupTaken multiplies', () => {
    const { sim, a, b } = setup(
      [
        { buildupDealt: [STUN.id], percent: 10 },
        { buildupDealt: [STUN.id], percent: 20 },
      ],
      [
        { buildupTaken: [STUN.id], factor: 0.9 },
        { buildupTaken: [STUN.id], factor: 0.8 },
      ],
    );
    let seen = 0;
    sim.on(SimEvents.CheckBuildup, ValuePriority.Post, (event) => {
      if (event.status === STUN) {
        seen = event.value;
      }
    });
    b.buildUp(STUN, a, 100);
    // 100 * 1.3 * 0.9 * 0.8
    expect(seen).toBeCloseTo(93.6, 5);
    // Other statuses are untouched
    b.buildUp(CHILL, a, 100);
    expect(seen).toBeCloseTo(93.6, 5);
  });

  it('statusTime adds seconds to statuses the wearer applies', () => {
    const { a, b } = setup([
      { statusTime: [ROOTED.id], add: 0.5 },
      { statusTime: [ROOTED.id], add: 1 },
    ]);
    const status = b.addStatus(ROOTED, a);
    expect(status?.remaining).toBeCloseTo(ROOTED.duration + 1.5, 5);
    const other = b.addStatus(STUN, a);
    expect(other?.remaining).toBeCloseTo(STUN.duration, 5);
  });

  it('buildupOnHit adds its share of the threshold per basic attack hit', () => {
    const { a, b } = setup([
      { buildupOnHit: DREAD.id, share: 0.25 },
      { buildupOnHit: DREAD.id, share: 0.15 },
    ]);
    const limit = DREAD.threshold?.(b) ?? 0;
    expect(limit).toBeGreaterThan(0);
    a.hit(b, { flags: DamageFlags.BasicAttack });
    expect(b.buildup.get(DREAD.id)).toBeCloseTo(limit * 0.4, 5);
    // A spell adds none
    b.buildup.clear();
    a.hit(b, { kind: DamageKind.Magical, fixed: 10 });
    expect(b.buildup.get(DREAD.id) ?? 0).toBe(0);
  });
});
