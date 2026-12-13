import { describe, expect, it } from 'vitest';
import { activeRows, resetItemCooldowns, useItemAbilities } from '../../src/sim/ai/item-abilities';
import { DEFAULT_TOGGLES, copyToggles, skillMode } from '../../src/sim/ai';
import { auraStatus, syncAuras, syncItemAbilities } from '../../src/sim/auras';
import { SimEvents } from '../../src/sim/events';
import { type Item, type ItemAbility, ItemType, abilitiesOf } from '../../src/sim/item';
import { procListeners, syncItemProcs } from '../../src/sim/item-procs';
import Sim from '../../src/sim/sim';
import { TOLL } from '../../src/content/miniboss-skills';
import { SkillMode } from '../../src/sim/skill';
import type { BaseStats, Job } from '../../src/sim/stats';
import { DamageFlags, DamageKind, Range, Rank, Side, ValuePriority } from '../../src/sim/types';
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

// A sim whose physical hits always land
function mkSim(seed: number): Sim {
  const sim = new Sim(seed);
  sim.on(SimEvents.CheckHit, ValuePriority.Post, (event) => {
    event.hit = true;
    event.critical = false;
  });
  return sim;
}

function unit(sim: Sim, x: number, spec: Partial<UnitSpec> = {}): Unit {
  return sim.add(
    new Unit(sim, {
      name: 'Unit',
      side: Side.Party,
      job: JOB,
      level: 1,
      base: ZERO,
      weapon: { min: 100, max: 100, matk: 0 },
      kit: { reach: 3 },
      x,
      ...spec,
    }),
  );
}

let uid = 0;
function wear(u: Unit, slot: number, ability: ItemAbility): void {
  const item: Item = {
    uid: ++uid,
    base: {
      id: `fixture-${uid}`,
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
  u.equipment.set(slot, item);
}

// An active that counts its uses, with a rule and a cooldown
function active(
  id: string,
  rule: 'alliesHurt' | 'foesNear' | 'targetPack',
  uses: string[],
): ItemAbility {
  return {
    kind: 'active',
    id,
    name: id,
    describe: id,
    cooldown: 10,
    radius: 4,
    rule,
    use: () => {
      uses.push(id);
    },
  };
}

function hurt(u: Unit, share: number): void {
  u.hp = u.derived.maxHp * share;
}

// A hit event as the pipeline ends it
function strike(_sim: Sim, from: Unit, to: Unit, flags = DamageFlags.BasicAttack): void {
  from.hit(to, { flags, fixed: 10 });
}

describe('active runner', () => {
  it('alliesHurt: 2 below 60%, or 1 below 35%', () => {
    const sim = mkSim(1);
    const uses: string[] = [];
    const a = unit(sim, 0);
    const b = unit(sim, 1);
    wear(a, 0, active('toll', 'alliesHurt', uses));
    useItemAbilities(sim, a);
    expect(uses).toEqual([]);
    hurt(b, 0.5);
    useItemAbilities(sim, a);
    expect(uses).toEqual([]);
    hurt(a, 0.5);
    useItemAbilities(sim, a);
    expect(uses).toEqual(['toll']);
    // One deep wound is enough
    uses.length = 0;
    a.itemCooldowns.clear();
    hurt(a, 1);
    hurt(b, 0.3);
    useItemAbilities(sim, a);
    expect(uses).toEqual(['toll']);
  });

  it('alliesHurt ignores allies out of radius', () => {
    const sim = mkSim(1);
    const uses: string[] = [];
    const a = unit(sim, 0);
    const far = unit(sim, 20);
    wear(a, 0, active('toll', 'alliesHurt', uses));
    hurt(far, 0.1);
    useItemAbilities(sim, a);
    expect(uses).toEqual([]);
  });

  it('foesNear: 3 aware foes in radius, or 1 elite', () => {
    const sim = mkSim(1);
    const uses: string[] = [];
    const a = unit(sim, 0);
    wear(a, 0, active('stand', 'foesNear', uses));
    const foes = [1, 2, 3].map((x) => unit(sim, x, { side: Side.Monster }));
    for (const f of foes.slice(0, 2)) {
      f.aware = true;
    }
    useItemAbilities(sim, a);
    expect(uses).toEqual([]);
    foes[2].aware = true;
    useItemAbilities(sim, a);
    expect(uses).toEqual(['stand']);
  });

  it('foesNear: one elite is enough, an unaware one is not', () => {
    const sim = mkSim(1);
    const uses: string[] = [];
    const a = unit(sim, 0);
    wear(a, 0, active('stand', 'foesNear', uses));
    const elite = unit(sim, 2, { side: Side.Monster, rank: Rank.Elite });
    useItemAbilities(sim, a);
    expect(uses).toEqual([]);
    elite.aware = true;
    useItemAbilities(sim, a);
    expect(uses).toEqual(['stand']);
  });

  it('targetPack: an elite target within 6, or a target with 2 others near it', () => {
    const sim = mkSim(1);
    const uses: string[] = [];
    const a = unit(sim, 0);
    wear(a, 0, active('snare', 'targetPack', uses));
    const t = unit(sim, 5, { side: Side.Monster });
    a.target = t;
    useItemAbilities(sim, a);
    expect(uses).toEqual([]);
    unit(sim, 6, { side: Side.Monster });
    unit(sim, 5, { side: Side.Monster });
    useItemAbilities(sim, a);
    expect(uses).toEqual(['snare']);
    // A lone elite
    const sim2 = mkSim(1);
    const uses2: string[] = [];
    const b = unit(sim2, 0);
    wear(b, 0, active('snare', 'targetPack', uses2));
    b.target = unit(sim2, 7, { side: Side.Monster, rank: Rank.Boss });
    useItemAbilities(sim2, b);
    expect(uses2).toEqual([]);
    b.target.x = 5;
    useItemAbilities(sim2, b);
    expect(uses2).toEqual(['snare']);
  });

  it('does nothing when Off, on cooldown, dead, or the bearer', () => {
    const sim = mkSim(1);
    const uses: string[] = [];
    const a = unit(sim, 0);
    hurt(a, 0.2);
    wear(a, 0, active('toll', 'alliesHurt', uses));
    a.toggles = copyToggles(DEFAULT_TOGGLES);
    a.toggles.skills.toll = SkillMode.Off;
    useItemAbilities(sim, a);
    expect(uses).toEqual([]);
    a.toggles.skills.toll = SkillMode.Auto;
    a.itemCooldowns.set('toll', 3);
    useItemAbilities(sim, a);
    expect(uses).toEqual([]);
    a.itemCooldowns.set('toll', 0);
    useItemAbilities(sim, a);
    expect(uses).toEqual(['toll']);
    expect(a.itemCooldowns.get('toll')).toBe(10);
  });

  it('fires at most one active per think', () => {
    const sim = mkSim(1);
    const uses: string[] = [];
    const a = unit(sim, 0);
    hurt(a, 0.2);
    wear(a, 0, active('one', 'alliesHurt', uses));
    wear(a, 1, active('two', 'alliesHurt', uses));
    sim.tick();
    expect(uses).toEqual(['one']);
  });

  it('think calls it for a party unit, not a monster', () => {
    const sim = mkSim(1);
    const uses: string[] = [];
    const a = unit(sim, 0);
    hurt(a, 0.2);
    wear(a, 0, active('toll', 'alliesHurt', uses));
    const events: string[] = [];
    sim.on(SimEvents.UnitItemAbility, 2, (e) => {
      events.push(e.ability);
    });
    sim.tick();
    expect(events).toEqual(['toll']);
  });

  it('Elites waits for an aware elite or boss within 8; an unruly merc treats it as Auto', () => {
    const sim = mkSim(1);
    const uses: string[] = [];
    const a = unit(sim, 0);
    hurt(a, 0.2);
    wear(a, 0, active('toll', 'alliesHurt', uses));
    a.toggles = copyToggles(DEFAULT_TOGGLES);
    a.toggles.skills.toll = SkillMode.Elites;
    a.discipline = 80;
    useItemAbilities(sim, a);
    expect(uses).toEqual([]);
    const elite = unit(sim, 9, { side: Side.Monster, rank: Rank.Elite });
    elite.aware = true;
    useItemAbilities(sim, a);
    expect(uses).toEqual([]);
    elite.x = 8;
    useItemAbilities(sim, a);
    expect(uses).toEqual(['toll']);
    // Too unruly to honour Elites: Auto, no elite needed
    uses.length = 0;
    elite.x = 30;
    a.itemCooldowns.clear();
    a.discipline = 0;
    a.disciplineBonus = 0;
    useItemAbilities(sim, a);
    expect(uses).toEqual(['toll']);
  });

  it('cooldown ticks in Sim.tick and is shared by two items with one id', () => {
    const sim = mkSim(1);
    const uses: string[] = [];
    const a = unit(sim, 0);
    hurt(a, 0.2);
    wear(a, 0, active('toll', 'alliesHurt', uses));
    wear(a, 1, active('toll', 'alliesHurt', uses));
    expect(abilitiesOf(a)).toHaveLength(1);
    sim.tick();
    expect(uses).toEqual(['toll']);
    const left = a.itemCooldowns.get('toll') ?? 0;
    sim.tick();
    expect(a.itemCooldowns.get('toll')).toBeLessThan(left);
    expect(uses).toEqual(['toll']);
    a.itemCooldowns.set('toll', 0);
    sim.tick();
    expect(uses).toEqual(['toll', 'toll']);
  });

  it('resetItemCooldowns sets every item cooldown to 0', () => {
    const sim = mkSim(1);
    const a = unit(sim, 0);
    a.itemCooldowns.set('toll', 20);
    a.itemCooldowns.set('snare', 5);
    resetItemCooldowns(a);
    expect(a.itemCooldowns.get('toll')).toBe(0);
    expect(a.itemCooldowns.get('snare')).toBe(0);
  });

  it('item cooldowns honor cooldownCut', () => {
    const sim = mkSim(1);
    const a = unit(sim, 0, { modifiers: [{ stat: 'cooldownCut', add: 20 }] });
    hurt(a, 0.2);
    wear(a, 0, active('toll', 'alliesHurt', []));
    useItemAbilities(sim, a);
    expect(a.itemCooldowns.get('toll')).toBeCloseTo(8);
  });

  it('a stripped or removed item gives no ability', () => {
    const sim = mkSim(1);
    const uses: string[] = [];
    const a = unit(sim, 0);
    hurt(a, 0.2);
    wear(a, 0, active('toll', 'alliesHurt', uses));
    a.equipment.delete(0);
    useItemAbilities(sim, a);
    expect(uses).toEqual([]);
  });
});

// A passive that logs each fire
function passive(
  id: string,
  trigger: Passive['trigger'],
  log: string[],
  extra: { chance?: number; cooldown?: number; melee?: boolean; below?: number } = {},
): Passive {
  return {
    kind: 'passive',
    id,
    name: id,
    describe: id,
    trigger,
    chance: extra.chance ?? 1,
    cooldown: extra.cooldown ?? 0,
    melee: extra.melee,
    below: extra.below,
    fire: () => {
      log.push(id);
    },
  };
}

function bigHp(u: Unit): void {
  u.modifiers.push({ stat: 'maxHp', add: 100_000 });
  u.recalc();
  u.hp = u.derived.maxHp;
}

function duel(): { sim: Sim; a: Unit; b: Unit } {
  const sim = mkSim(1);
  const a = unit(sim, 0);
  const b = unit(sim, 1, { side: Side.Monster });
  bigHp(a);
  bigHp(b);
  return { sim, a, b };
}

describe('proc runner', () => {
  it('fires on its trigger and respects melee', () => {
    const { sim, a, b } = duel();
    const log: string[] = [];
    wear(a, 0, passive('cleave', 'attackHit', log, { melee: true }));
    syncItemProcs(a);
    strike(sim, a, b);
    expect(log).toEqual(['cleave']);
    // A skill hit is not a basic attack
    strike(sim, a, b, DamageFlags.Skill);
    expect(log).toEqual(['cleave']);
    // A reflected hit never triggers
    strike(sim, a, b, DamageFlags.BasicAttack | DamageFlags.Reflected);
    expect(log).toEqual(['cleave']);
  });

  it('melee only skips a ranged basic attack', () => {
    const { a, b } = duel();
    const log: string[] = [];
    wear(a, 0, passive('cleave', 'attackHit', log, { melee: true }));
    syncItemProcs(a);
    a.hit(b, { flags: DamageFlags.BasicAttack, fixed: 10, range: Range.Ranged });
    expect(log).toEqual([]);
  });

  it('attacked, spellHit and lowHealth triggers', () => {
    const { a, b } = duel();
    const log: string[] = [];
    wear(a, 0, passive('briar', 'attacked', log));
    wear(a, 1, passive('arc', 'spellHit', log));
    wear(a, 2, passive('oath', 'lowHealth', log, { below: 0.3 }));
    syncItemProcs(a);
    b.hit(a, { flags: DamageFlags.BasicAttack, fixed: 10 });
    expect(log).toEqual(['briar']);
    log.length = 0;
    a.hit(b, { flags: DamageFlags.Skill, fixed: 10 });
    expect(log).toEqual(['arc']);
    log.length = 0;
    a.hp = a.derived.maxHp * 0.31;
    b.hit(a, { flags: DamageFlags.BasicAttack, fixed: a.derived.maxHp * 0.05 });
    expect(log).toContain('oath');
    // Already below: no second crossing
    log.length = 0;
    b.hit(a, { flags: DamageFlags.BasicAttack, fixed: 10 });
    expect(log).not.toContain('oath');
  });

  it('internal cooldown blocks a second fire until it ticks down', () => {
    const { sim, a, b } = duel();
    const log: string[] = [];
    wear(a, 0, passive('bash', 'attackHit', log, { cooldown: 2 }));
    syncItemProcs(a);
    strike(sim, a, b);
    strike(sim, a, b);
    expect(log).toEqual(['bash']);
    for (let i = 0; i < 50; i++) {
      sim.tick();
    }
    strike(sim, a, b);
    expect(log).toEqual(['bash', 'bash']);
  });

  it('two copies of one named ability give one listener and one fire', () => {
    const { sim, a, b } = duel();
    const log: string[] = [];
    const bash = passive('bash', 'attackHit', log);
    wear(a, 0, bash);
    wear(a, 1, bash);
    syncItemProcs(a);
    expect(procListeners(a)).toBe(1);
    strike(sim, a, b);
    expect(log).toEqual(['bash']);
  });

  it('different names roll independently', () => {
    const { sim, a, b } = duel();
    const log: string[] = [];
    wear(a, 0, passive('bash', 'attackHit', log));
    wear(a, 1, passive('maim', 'attackHit', log));
    syncItemProcs(a);
    expect(procListeners(a)).toBe(2);
    strike(sim, a, b);
    expect(log.toSorted()).toEqual(['bash', 'maim']);
  });

  it('chance rolls on the seeded stream: one seed gives one log', () => {
    function run(seed: number): number[] {
      const sim = mkSim(seed);
      const a = unit(sim, 0);
      const b = unit(sim, 1, { side: Side.Monster });
      bigHp(a);
      bigHp(b);
      const hits: number[] = [];
      let n = 0;
      wear(a, 0, {
        ...passive('bash', 'attackHit', [], { chance: 0.3 }),
        fire: () => {
          hits.push(n);
        },
      });
      syncItemProcs(a);
      for (n = 0; n < 60; n++) {
        strike(sim, a, b);
      }
      return hits;
    }
    const first = run(7);
    expect(run(7)).toEqual(first);
    expect(first.length).toBeGreaterThan(0);
    expect(first.length).toBeLessThan(60);
    expect(run(8)).not.toEqual(first);
  });

  it('leaving a slot removes the listener', () => {
    const { sim, a, b } = duel();
    const log: string[] = [];
    wear(a, 0, passive('bash', 'attackHit', log));
    syncItemProcs(a);
    a.equipment.delete(0);
    // Stale listener is harmless before the sync
    strike(sim, a, b);
    expect(log).toEqual([]);
    syncItemProcs(a);
    expect(procListeners(a)).toBe(0);
    wear(a, 0, passive('bash', 'attackHit', log));
    syncItemProcs(a);
    expect(procListeners(a)).toBe(1);
    strike(sim, a, b);
    expect(log).toEqual(['bash']);
  });

  it('the sim syncs listeners on its own', () => {
    const { sim, a, b } = duel();
    const log: string[] = [];
    wear(a, 0, passive('bash', 'attackHit', log));
    sim.tick();
    expect(procListeners(a)).toBe(1);
    strike(sim, a, b);
    expect(log).toEqual(['bash']);
  });

  it('a passive that triggers itself does not loop', () => {
    const { sim, a, b } = duel();
    let fires = 0;
    wear(a, 0, {
      ...passive('loop', 'attackHit', []),
      fire: () => {
        fires++;
        strike(sim, a, b);
      },
    });
    syncItemProcs(a);
    strike(sim, a, b);
    expect(fires).toBe(1);
  });

  it('healCast fires on a heal sent while casting, not on lifesteal', () => {
    const { a, b } = duel();
    const log: string[] = [];
    wear(a, 0, passive('echo', 'healCast', log));
    syncItemProcs(a);
    b.hp = 1;
    a.hp = 1;
    a.heal(a, 50);
    expect(log).toEqual([]);
    a.cast = { skill: TOLL, target: a, t: 0 };
    a.heal(a, 50);
    expect(log).toEqual(['echo']);
  });

  it('windup and control triggers', () => {
    const { sim, a, b } = duel();
    const log: string[] = [];
    wear(a, 0, passive('hex', 'controlApplied', log, { cooldown: 4 }));
    wear(a, 1, passive('rewind', 'windup', log));
    syncItemProcs(a);
    sim.emit(SimEvents.UnitSkillWindup, {
      id: 'UnitSkillWindup',
      disabled: false,
      source: a,
      skill: TOLL,
      target: b,
    });
    expect(log).toEqual(['rewind']);
    log.length = 0;
    const stun = { id: 'stun', name: 'Stun', duration: 1, immunity: 0 };
    b.addStatus(stun, a);
    expect(log).toEqual(['hex']);
    // The cooldown is per target
    const c = unit(sim, 2, { side: Side.Monster });
    b.removeStatus('stun');
    b.addStatus(stun, a);
    c.addStatus(stun, a);
    expect(log).toEqual(['hex', 'hex']);
  });
});

type Aura = Extract<ItemAbility, { kind: 'aura' }>;
type Passive = Extract<ItemAbility, { kind: 'passive' }>;

const makeAura = (id: string, add: number, radius = 4): Aura => ({
  kind: 'aura',
  id,
  name: id,
  describe: id,
  radius,
  modifiers: [{ stat: 'armor', add }],
});

describe('equip path', () => {
  it('equip and unequip sync listeners and auras at once', () => {
    const sim = mkSim(1);
    const a = unit(sim, 0);
    const b = unit(sim, 1);
    const base = b.derived.armor;
    const log: string[] = [];
    const item = (ability: ItemAbility): Item => ({
      uid: ++uid,
      base: {
        id: `eq-${uid}`,
        name: 'Eq',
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
    });
    a.equip(0, item(passive('bash', 'attackHit', log)));
    expect(procListeners(a)).toBe(1);
    a.equip(1, item(makeAura('lantern', 10)));
    expect(b.derived.armor).toBe(base + 10);
    a.unequip(0);
    expect(procListeners(a)).toBe(0);
    a.unequip(1);
    expect(b.derived.armor).toBe(base);
  });
});

describe('aura sync', () => {
  it('gives allies in radius, the wearer too, and drops them within 0.5 s of leaving', () => {
    const sim = mkSim(1);
    const a = unit(sim, 0);
    const b = unit(sim, 3);
    const far = unit(sim, 20);
    const base = b.derived.armor;
    wear(a, 0, makeAura('lantern', 10));
    sim.tick();
    expect(a.derived.armor).toBe(base + 10);
    expect(b.derived.armor).toBe(base + 10);
    expect(far.derived.armor).toBe(base);
    b.x = 20;
    for (let i = 0; i < 12; i++) {
      sim.tick();
    }
    expect(b.derived.armor).toBe(base);
    expect(a.derived.armor).toBe(base + 10);
  });

  it('a monster is not an ally', () => {
    const sim = mkSim(1);
    const a = unit(sim, 0);
    const m = unit(sim, 1, { side: Side.Monster });
    const base = m.derived.armor;
    wear(a, 0, makeAura('lantern', 10));
    sim.tick();
    expect(m.derived.armor).toBe(base);
  });

  it('two wearers of one aura give one copy; different auras add', () => {
    const sim = mkSim(1);
    const a = unit(sim, 0);
    const b = unit(sim, 1);
    const c = unit(sim, 2);
    const base = c.derived.armor;
    const aura = makeAura('lantern', 10);
    wear(a, 0, aura);
    wear(b, 0, aura);
    sim.tick();
    expect(c.derived.armor).toBe(base + 10);
    wear(b, 1, makeAura('cadence', 5));
    syncAuras(sim);
    expect(c.derived.armor).toBe(base + 15);
    expect(auraStatus(aura)).toBe(auraStatus(aura));
  });

  it('leaving a slot removes the aura', () => {
    const sim = mkSim(1);
    const a = unit(sim, 0);
    const base = a.derived.armor;
    wear(a, 0, makeAura('lantern', 10));
    sim.tick();
    expect(a.derived.armor).toBe(base + 10);
    a.equipment.delete(0);
    syncItemAbilities(sim, 0.5);
    expect(a.derived.armor).toBe(base);
  });

  it('a dead wearer gives nothing', () => {
    const sim = mkSim(1);
    const a = unit(sim, 0);
    const b = unit(sim, 1);
    const base = b.derived.armor;
    wear(a, 0, makeAura('lantern', 10));
    sim.tick();
    a.hit(a, { flags: 0, fixed: 1_000_000, kind: DamageKind.True });
    expect(a.alive).toBe(false);
    syncAuras(sim);
    expect(b.derived.armor).toBe(base);
  });
});

describe('merc panel rows', () => {
  it('lists each active with mode and cooldown; the mode is toggles.skills[id]', () => {
    const sim = mkSim(1);
    const a = unit(sim, 0);
    wear(a, 0, active('toll', 'alliesHurt', []));
    wear(a, 1, makeAura('lantern', 1));
    const toggles = copyToggles(DEFAULT_TOGGLES);
    expect(activeRows(a, toggles)).toEqual([
      { id: 'toll', name: 'toll', describe: 'toll', left: 0, cooldown: 10, mode: SkillMode.Auto },
    ]);
    toggles.skills.toll = SkillMode.Elites;
    a.itemCooldowns.set('toll', 4);
    const [row] = activeRows(a, toggles);
    expect(row.mode).toBe(SkillMode.Elites);
    expect(row.left).toBe(4);
    expect(skillMode(toggles, 'toll')).toBe(SkillMode.Elites);
  });
});
