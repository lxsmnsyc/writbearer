import { describe, expect, it } from 'vitest';
import type { BaseEvent } from '../../src/core/event-emitter';
import { TOLL as TOLL_SPELL } from '../../src/content/miniboss-skills';
import { ITEM_ABILITIES } from '../../src/content/item-abilities';
import { useItemAbilities } from '../../src/sim/ai/item-abilities';
import { syncAuras } from '../../src/sim/auras';
import { SimEvents } from '../../src/sim/events';
import { type Item, type ItemAbility, ItemType } from '../../src/sim/item';
import { syncItemProcs } from '../../src/sim/item-procs';
import Sim from '../../src/sim/sim';
import { tickStatuses } from '../../src/sim/unit/statuses';
import { HEXED, ROOTED, SLOWED, STAND_FAST, STUN, TAUNTED } from '../../src/sim/statuses';
import type { BaseStats, Job } from '../../src/sim/stats';
import {
  DamageFlags,
  DamageKind,
  DamagePriority,
  Range,
  Side,
  ValuePriority,
} from '../../src/sim/types';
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

function mkSim(seed = 1): Sim {
  const sim = new Sim(seed);
  sim.on(SimEvents.CheckHit, ValuePriority.Post, (event) => {
    event.hit = true;
    event.critical = false;
  });
  return sim;
}

function unit(sim: Sim, x: number, side = Side.Party, spec: Partial<UnitSpec> = {}): Unit {
  return sim.add(
    new Unit(sim, {
      name: 'Unit',
      side,
      job: JOB,
      level: 1,
      base: ZERO,
      weapon: { min: 100, max: 100, matk: 100 },
      kit: { reach: 3 },
      x,
      ...spec,
    }),
  );
}

// A fixture item carrying one of the scripts
let uid = 0;
function wear(u: Unit, id: string, slot = 0): ItemAbility {
  const ability = ITEM_ABILITIES[id];
  const item: Item = {
    uid: ++uid,
    base: {
      id: `fixture-${id}`,
      name: 'Fixture',
      type: ItemType.Accessory,
      level: 1,
      maxSockets: 0,
      ability,
    },
    rolls: {},
    bonuses: [],
    sockets: 0,
    cards: [],
    quantity: 1,
  };
  u.equip(slot, item);
  return ability;
}

// Counts the damage events a unit takes
function watch(sim: Sim, target: Unit): { flags: number; value: number; kind: DamageKind }[] {
  const log: { flags: number; value: number; kind: DamageKind }[] = [];
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (e) => {
    if (e.target === target) {
      log.push({ flags: e.flags, value: e.value, kind: e.kind });
    }
  });
  return log;
}

function fire(u: Unit, id: string, event: BaseEvent): void {
  const ability = ITEM_ABILITIES[id];
  if (ability.kind === 'passive') {
    ability.fire(u, event, u.sim);
  }
}

describe('ITEM_ABILITIES table', () => {
  const rows: [string, string, string | undefined, number | undefined, number | undefined][] = [
    // id, kind, trigger, chance, cooldown
    ['echo', 'passive', 'healCast', 1, 4],
    ['lanternLight', 'aura', undefined, undefined, undefined],
    ['toll', 'active', undefined, undefined, 30],
    ['cleave', 'passive', 'attackHit', 1, 0],
    ['bash', 'passive', 'attackHit', 0.15, 2],
    ['warCadence', 'aura', undefined, undefined, undefined],
    ['briarReturn', 'passive', 'attacked', 1, 0],
    ['lastOath', 'passive', 'lowHealth', 1, 60],
    ['standFast', 'active', undefined, undefined, 30],
    ['arc', 'passive', 'spellHit', 0.25, 2],
    ['rewind', 'passive', 'windup', 0.15, 8],
    ['wellspring', 'aura', undefined, undefined, undefined],
    ['maim', 'passive', 'attackHit', 0.25, 0],
    ['hexMark', 'passive', 'controlApplied', 1, 4],
    ['snare', 'active', undefined, undefined, 25],
  ];
  const radii: Record<string, number> = {
    lanternLight: 4,
    toll: 4,
    warCadence: 5,
    standFast: 3,
    wellspring: 5,
    snare: 2.5,
  };

  it('has exactly the 15 ids with the contract kind, trigger, chance, cooldown and radius', () => {
    expect(Object.keys(ITEM_ABILITIES).sort()).toEqual(rows.map((r) => r[0]).sort());
    for (const [id, kind, trigger, chance, cooldown] of rows) {
      const a = ITEM_ABILITIES[id];
      expect(a.id).toBe(id);
      expect(a.kind).toBe(kind);
      expect(a.name.length).toBeGreaterThan(0);
      if (a.kind === 'passive') {
        expect(a.trigger).toBe(trigger);
        expect(a.chance).toBe(chance);
        expect(a.cooldown).toBe(cooldown);
      }
      if (a.kind === 'active') {
        expect(a.cooldown).toBe(cooldown);
      }
      if (a.kind !== 'passive') {
        expect(a.radius).toBe(radii[id]);
      }
    }
    expect(ITEM_ABILITIES.lastOath).toMatchObject({ below: 0.3 });
    expect(ITEM_ABILITIES.cleave).toMatchObject({ melee: true });
    expect(ITEM_ABILITIES.toll).toMatchObject({ rule: 'alliesHurt' });
    expect(ITEM_ABILITIES.standFast).toMatchObject({ rule: 'foesNear' });
    expect(ITEM_ABILITIES.snare).toMatchObject({ rule: 'targetPack' });
  });
});

describe('actives', () => {
  it('Toll heals allies within 4 tiles for 15% of max health, through the AI rule', () => {
    const sim = mkSim();
    const a = unit(sim, 0);
    const near = unit(sim, 3);
    const far = unit(sim, 6);
    wear(a, 'toll');
    for (const u of [a, near, far]) {
      u.hp = 100;
    }
    useItemAbilities(sim, a);
    expect(a.hp).toBeCloseTo(100 + 150);
    expect(near.hp).toBeCloseTo(250);
    expect(far.hp).toBe(100);
    // On cooldown now
    a.hp = 100;
    useItemAbilities(sim, a);
    expect(a.hp).toBe(100);
  });

  it('Stand Fast taunts foes within 3 tiles for 3 s and cuts damage taken by 25% for 5 s', () => {
    const sim = mkSim();
    const a = unit(sim, 0);
    const foes = [
      unit(sim, 1, Side.Monster),
      unit(sim, 2, Side.Monster),
      unit(sim, 2.5, Side.Monster),
    ];
    const far = unit(sim, 8, Side.Monster);
    for (const f of foes) {
      f.aware = true;
    }
    wear(a, 'standFast');
    const log = watch(sim, a);
    useItemAbilities(sim, a);
    for (const f of foes) {
      expect(f.statuses.get(TAUNTED.id)?.remaining).toBe(3);
      expect(f.target).toBe(a);
    }
    expect(far.statuses.has(TAUNTED.id)).toBe(false);
    expect(a.statuses.get(STAND_FAST.id)?.remaining).toBe(5);
    foes[0].hit(a, { kind: DamageKind.Magical, fixed: 100, flags: DamageFlags.Pierce });
    foes[0].hit(a, { kind: DamageKind.True, fixed: 100 });
    expect(log.map((l) => l.value)).toEqual([75, 75]);
    // It ends after 5 s
    tickStatuses(a, 6);
    expect(a.statuses.has(STAND_FAST.id)).toBe(false);
    foes[0].hit(a, { kind: DamageKind.True, fixed: 100 });
    expect(log.at(-1)?.value).toBe(100);
  });

  it('Snare fills 100% of rooted on the target and foes within 2.5 tiles', () => {
    const sim = mkSim();
    const a = unit(sim, 0);
    const t = unit(sim, 4, Side.Monster);
    const next = unit(sim, 5.5, Side.Monster);
    const more = unit(sim, 4, Side.Monster, { z: 1.5 });
    const out = unit(sim, 9, Side.Monster);
    t.aware = true;
    next.aware = true;
    more.aware = true;
    a.target = t;
    wear(a, 'snare');
    useItemAbilities(sim, a);
    expect(t.statuses.has(ROOTED.id)).toBe(true);
    expect(next.statuses.has(ROOTED.id)).toBe(true);
    expect(more.statuses.has(ROOTED.id)).toBe(true);
    expect(out.statuses.has(ROOTED.id)).toBe(false);
  });

  it('Snare half-fill leaves the bar below full', () => {
    const sim = mkSim();
    const a = unit(sim, 0);
    const t = unit(sim, 3, Side.Monster);
    t.buildUp(ROOTED, a, (ROOTED.threshold?.(t) ?? 0) * 0.5);
    expect(t.statuses.has(ROOTED.id)).toBe(false);
    expect(t.buildup.get(ROOTED.id)).toBeGreaterThan(0);
  });
});

describe('procs and their extra hits', () => {
  function duel(): { sim: Sim; a: Unit; t: Unit; side: Unit; far: Unit } {
    const sim = mkSim();
    const a = unit(sim, 0);
    const t = unit(sim, 1, Side.Monster);
    const side = unit(sim, 2, Side.Monster);
    const far = unit(sim, 5, Side.Monster);
    return { sim, a, t, side, far };
  }

  it('Cleave hits foes within 1.5 tiles for 30% of the hit, never on a ranged attack', () => {
    const { sim, a, t, side, far } = duel();
    wear(a, 'cleave');
    const onSide = watch(sim, side);
    const onFar = watch(sim, far);
    a.hit(t, { flags: DamageFlags.BasicAttack, fixed: 100, range: Range.Melee });
    expect(onSide).toHaveLength(1);
    expect(onSide[0].value).toBe(30);
    expect(onSide[0].kind).toBe(DamageKind.Physical);
    expect(onFar).toHaveLength(0);
    a.hit(t, { flags: DamageFlags.BasicAttack, fixed: 100, range: Range.Ranged });
    expect(onSide).toHaveLength(1);
  });

  it('Briar Return sends back 25% of the damage taken, as the same type, without a loop', () => {
    const { sim, a, t } = duel();
    wear(a, 'briarReturn');
    wear(t, 'briarReturn');
    const onFoe = watch(sim, t);
    const onWearer = watch(sim, a);
    t.hit(a, { kind: DamageKind.Magical, fixed: 100 });
    expect(onWearer).toHaveLength(1);
    expect(onFoe).toHaveLength(1);
    expect(onFoe[0]).toMatchObject({ kind: DamageKind.Magical, value: 25 });
    expect(onFoe[0].flags & DamageFlags.Reflected).toBeTruthy();
    t.hit(a, { kind: DamageKind.Physical, fixed: 200, flags: DamageFlags.Pierce });
    expect(onFoe[1]).toMatchObject({ kind: DamageKind.Physical });
    expect(onFoe[1].value).toBe(50);
  });

  it('Arc jumps to 2 other foes within 4 tiles for 30% as magic; the jumps set off no proc', () => {
    const { sim, a, t, side, far } = duel();
    const third = unit(sim, 3, Side.Monster);
    wear(a, 'arc');
    wear(a, 'cleave', 1);
    const sided = [watch(sim, side), watch(sim, third), watch(sim, far)];
    // A spell hit, rolled to fire: force the chance through the runner's stream
    let landed = false;
    for (let i = 0; i < 200 && !landed; i++) {
      a.itemCooldowns.clear();
      a.hit(t, { kind: DamageKind.Magical, fixed: 100, flags: DamageFlags.Skill });
      landed = sided[0].length > 0;
    }
    expect(landed).toBe(true);
    const events = sided.map((s) => s.length);
    // Two nearest, not the one past 4 tiles of the target
    expect(events[0]).toBeGreaterThan(0);
    expect(events[1]).toBeGreaterThan(0);
    expect(events[2]).toBe(0);
    expect(sided[0][0]).toMatchObject({ kind: DamageKind.Magical, value: 30 });
    // The jump is not a Skill or basic attack, so no second Arc roll comes of it
    expect(sided[0][0].flags & (DamageFlags.Skill | DamageFlags.BasicAttack)).toBe(0);
    expect(sided[0]).toHaveLength(events[0]);
    expect(events[0]).toBe(events[1]);
  });

  it('Bash fills the stun bar at 15% with a 2 s ICD, on the seeded stream', () => {
    const { sim, a, t } = duel();
    wear(a, 'bash');
    let hits = 0;
    while (!t.statuses.has(STUN.id) && hits < 500) {
      a.hit(t, { flags: DamageFlags.BasicAttack, fixed: 1, range: Range.Melee });
      hits++;
    }
    expect(t.statuses.has(STUN.id)).toBe(true);
    // ICD: no second fill at the same sim time
    expect(a.itemCooldowns.get('bash')).toBe(2);
    expect(hits).toBeGreaterThan(0);
    const again = mkSim();
    const a2 = unit(again, 0);
    const t2 = unit(again, 1, Side.Monster);
    wear(a2, 'bash');
    let hits2 = 0;
    while (!t2.statuses.has(STUN.id) && hits2 < 500) {
      a2.hit(t2, { flags: DamageFlags.BasicAttack, fixed: 1, range: Range.Melee });
      hits2++;
    }
    expect(hits2).toBe(hits);
    expect(sim).toBeDefined();
  });

  it('Maim fills half of the slowed bar', () => {
    const { a, t } = duel();
    const event = a.hit(t, { flags: DamageFlags.BasicAttack, fixed: 1 });
    expect(event).not.toBeNull();
    if (!event) {
      return;
    }
    fire(a, 'maim', event);
    const limit = SLOWED.threshold?.(t) ?? 0;
    expect(limit).toBeGreaterThan(0);
    expect(t.buildup.get(SLOWED.id)).toBeCloseTo(limit * 0.5);
    expect(t.statuses.has(SLOWED.id)).toBe(false);
    fire(a, 'maim', event);
    expect(t.statuses.has(SLOWED.id)).toBe(true);
  });

  it('Hex Mark hexes a foe once per 4 s per target and it takes 15% more from every source', () => {
    const { sim, a, t, side } = duel();
    wear(a, 'hexMark');
    const log = watch(sim, t);
    t.addStatus(STUN, a);
    expect(t.statuses.get(HEXED.id)?.remaining).toBe(4);
    a.hit(t, { kind: DamageKind.True, fixed: 100 });
    expect(log.at(-1)?.value).toBe(115);
    // Same target within 4 s: no refresh
    t.statuses.get(HEXED.id)!.remaining = 1;
    t.removeStatus(STUN.id);
    t.addStatus(STUN, a);
    expect(t.statuses.get(HEXED.id)?.remaining).toBe(1);
    // Another target is marked
    side.addStatus(STUN, a);
    expect(side.statuses.has(HEXED.id)).toBe(true);
  });

  it('Last Oath heals 25% once below 30% health, then waits 60 s', () => {
    const { sim, a, t } = duel();
    wear(a, 'lastOath');
    a.hp = 400;
    t.hit(a, { kind: DamageKind.True, fixed: 150 });
    // 250 left, below 300: heals 250
    expect(a.hp).toBeCloseTo(500);
    a.hp = 400;
    t.hit(a, { kind: DamageKind.True, fixed: 150 });
    expect(a.hp).toBeCloseTo(250);
    expect(a.itemCooldowns.get('lastOath')).toBeGreaterThan(59);
    expect(sim).toBeDefined();
  });

  it('Rewind resets the spell cooldown, at 15% with an 8 s ICD', () => {
    const { sim, a, t } = duel();
    wear(a, 'rewind');
    let tries = 0;
    let reset = false;
    while (!reset && tries < 500) {
      a.skillCooldowns.set(TOLL_SPELL.id, 20);
      sim.emit(SimEvents.UnitSkillWindup, {
        id: 'UnitSkillWindup',
        disabled: false,
        source: a,
        skill: TOLL_SPELL,
        target: t,
      });
      tries++;
      // The windup itself sets the cooldown; Rewind runs after and clears it
      reset = a.skillCooldowns.get(TOLL_SPELL.id) === 0;
    }
    expect(reset).toBe(true);
    expect(a.itemCooldowns.get('rewind')).toBe(8);
    // ICD blocks another reset now
    sim.emit(SimEvents.UnitSkillWindup, {
      id: 'UnitSkillWindup',
      disabled: false,
      source: a,
      skill: TOLL_SPELL,
      target: t,
    });
    expect(a.skillCooldowns.get(TOLL_SPELL.id)).toBeGreaterThan(0);
  });

  it('Echo heals the most hurt other ally within 4 tiles for 30% of the heal, ICD 4 s', () => {
    const sim = mkSim();
    const a = unit(sim, 0);
    const b = unit(sim, 2);
    const c = unit(sim, 3);
    const far = unit(sim, 9);
    wear(a, 'echo');
    syncItemProcs(a);
    a.hp = 100;
    b.hp = 500;
    c.hp = 200;
    far.hp = 10;
    a.cast = { skill: TOLL_SPELL, target: b, t: 0 };
    a.heal(b, 100);
    // b took 100 from the spell, c (lowest other ally in range) took 30
    expect(b.hp).toBe(600);
    expect(c.hp).toBeCloseTo(230);
    expect(a.hp).toBe(100);
    expect(far.hp).toBe(10);
    // ICD
    a.heal(b, 100);
    expect(c.hp).toBeCloseTo(230);
  });
});

describe('auras', () => {
  it('Lantern Light, War Cadence and Wellspring change hpRegen, attackSpeed and manaCostCut', () => {
    const sim = mkSim();
    const a = unit(sim, 0);
    const near = unit(sim, 3.5);
    const mid = unit(sim, 4.5);
    const far = unit(sim, 7);
    wear(a, 'lanternLight', 0);
    wear(a, 'warCadence', 1);
    wear(a, 'wellspring', 2);
    syncAuras(sim);
    const regen = near.derived.hpRegen;
    expect(a.derived.hpRegen - far.derived.hpRegen).toBe(3);
    expect(regen - far.derived.hpRegen).toBe(3);
    expect(mid.derived.hpRegen - far.derived.hpRegen).toBe(0);
    for (const u of [a, near, mid]) {
      expect(u.derived.attackSpeed - far.derived.attackSpeed).toBe(15);
      expect(u.derived.manaCostCut - far.derived.manaCostCut).toBeCloseTo(15);
    }
    expect(far.derived.attackSpeed).toBe(0);
  });
});
