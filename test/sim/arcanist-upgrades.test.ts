import { describe, expect, it } from 'vitest';
import { EventPriority } from '../../src/core/event-emitter';
import { JOBS } from '../../src/content/jobs';
import { FIREBALL_RADIUS, NOVA_RADIUS, novaRatio } from '../../src/content/jobs/arcanist/spells';
import ARCANIST_UPGRADES from '../../src/content/jobs/arcanist/upgrades';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { DEFAULT_TOGGLES, type Toggles } from '../../src/sim/ai';
import { type Upgrade, cannotPick, isBuilt, pickUpgrade, tierOf } from '../../src/sim/builds';
import { SimEvents } from '../../src/sim/events';
import { effectiveDiscipline } from '../../src/sim/morale';
import Sim from '../../src/sim/sim';
import { type Skill, SkillMode } from '../../src/sim/skill';
import { BURN, FREEZE } from '../../src/sim/statuses';
import { DamageKind, DamagePriority, Range, Rank, ValuePriority } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

// The Arcanist's 12 covenants and its common and elite lines.

const SPELLS = ['frostNova', 'fireball', 'frostShard', 'firebolt'];

const upgrade = (id: string): Upgrade => {
  const found = ARCANIST_UPGRADES.find((u) => u.id === id);
  if (!found) {
    throw new Error(id);
  }
  return found;
};

// Every blow lands.
const alwaysHit = (sim: Sim): void => {
  sim.on(SimEvents.CheckHit, ValuePriority.Post, (event) => {
    event.hit = true;
  });
};

// Orders with every spell off, so only casts a test starts happen
const quiet = (): Toggles => {
  const skills: Toggles['skills'] = {};
  for (const id of SPELLS) {
    skills[id] = SkillMode.Off;
  }
  return { ...DEFAULT_TOGGLES, skills };
};

// An Arcanist at (1, 0) beside the bearer, with the named upgrades picked in order
function arcanistWith(ids: string | string[] | null = null): { sim: Sim; arcanist: Unit } {
  const sim = new Sim(3);
  alwaysHit(sim);
  const bearer = spawnBearer(sim, 0, 0);
  bearer.kit.moveSpeed = 0;
  const arcanist = spawnMerc(sim, 'arcanist', 10, 1, 0, quiet());
  // No basic attacks and no walking, so only the spells act
  arcanist.kit.interval = 0;
  arcanist.kit.moveSpeed = 0;
  // Bare-handed, as these numbers were set: the tier-1 staff's magic attack would
  // freeze the foe at once and hide the lines' buildup.
  arcanist.weaponLevel = null;
  arcanist.recalc();
  arcanist.mana = arcanist.derived.maxMana;
  const list = typeof ids === 'string' ? [ids] : (ids ?? []);
  for (const id of list) {
    const why = pickUpgrade(arcanist, upgrade(id));
    if (why) {
      throw new Error(`${id}: ${why}`);
    }
  }
  return { sim, arcanist };
}

// A still, awake, tough soldier
function foe(sim: Sim, x: number, z: number): Unit {
  const m = spawnMonster(sim, 'hollowSoldier', x, z);
  m.aware = true;
  m.kit.moveSpeed = 0;
  m.kit.interval = 99;
  m.cooldown = 99;
  m.derived.maxHp = 100000;
  m.hp = 100000;
  return m;
}

// The spell as the unit casts it, with its upgrades
function spell(u: Unit, id: string): Skill {
  const found = u.skills.find((s) => s.id === id);
  if (!found) {
    throw new Error(id);
  }
  return found;
}

const release = (sim: Sim, u: Unit, id: string, target: Unit | null = null): void => {
  spell(u, id).release(u, target, sim);
};

const lost = (u: Unit): number => u.derived.maxHp - u.hp;

// The skills the unit released from now on
function releases(sim: Sim, u: Unit): string[] {
  const out: string[] = [];
  sim.on(SimEvents.UnitSkillRelease, EventPriority.Post, (event) => {
    if (event.source === u) {
      out.push(event.skill.id);
    }
  });
  return out;
}

// Damage `by` deals to each unit, one entry per blow
function damageBy(sim: Sim, by: Unit): Map<Unit, number[]> {
  const out = new Map<Unit, number[]>();
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    if (event.source === by && event.value > 0) {
      out.set(event.target, [...(out.get(event.target) ?? []), event.value]);
    }
  });
  return out;
}

const total = (list: number[] | undefined): number => (list ?? []).reduce((a, b) => a + b, 0);

describe('the Arcanist upgrades', () => {
  it('has 12 covenants, three per spell, and lines tied to real covenants', () => {
    const { upgrades, spells } = JOBS.arcanist;
    expect(upgrades).toBe(ARCANIST_UPGRADES);
    const ids = new Set<string>();
    for (const u of upgrades) {
      expect(ids.has(u.id), u.id).toBe(false);
      ids.add(u.id);
      expect(u.id.startsWith('ar'), u.id).toBe(true);
      expect(isBuilt(u), u.id).toBe(true);
      expect(u.describe(5, 2).length).toBeGreaterThan(5);
      // Every spell here deals damage, so no covenant stands in for it
      expect(u.damage, u.id).toBeUndefined();
      if (u.requires) {
        const legend = upgrades.find((o) => o.id === u.requires);
        expect(legend?.spell).toBe(u.spell);
        expect(tierOf(legend!)).toBe('covenant');
      }
    }
    for (const s of spells) {
      const mine = upgrades.filter((u) => u.spell === s.id);
      expect(mine.filter((u) => tierOf(u) === 'covenant')).toHaveLength(3);
      expect(mine.filter((u) => tierOf(u) === 'common').length).toBeGreaterThanOrEqual(3);
      expect(mine.filter((u) => tierOf(u) === 'elite').length).toBeGreaterThanOrEqual(2);
    }
  });

  it('keeps Elemental Sense innate, and a spell holds three covenants', () => {
    expect(JOBS.arcanist.innate.name).toBe('Elemental Sense');
    const { arcanist } = arcanistWith(['arGlacier', 'arFrostArmor', 'arShardRing']);
    expect(cannotPick(arcanist, upgrade('arGlacier'))).not.toBeNull();
  });
});

describe('Frost Nova covenants', () => {
  it('Glacier freezes the ground: enemies are slowed and Freeze lasts twice as long', () => {
    const { sim, arcanist } = arcanistWith('arGlacier');
    const enemy = foe(sim, 2.5, 0);
    release(sim, arcanist, 'frostNova');
    sim.run(0.2);
    expect(enemy.statuses.has('glacierSlow')).toBe(true);
    const zone = sim.zones.find((z) => z.owner === arcanist);
    expect(zone?.life).toBeGreaterThan(7);
    const walker = foe(sim, 2.5, 1);
    walker.addStatus(FREEZE, arcanist);
    sim.run(0.1);
    expect(walker.statuses.get('freeze')!.remaining).toBeGreaterThan(FREEZE.duration * 1.5);
  });

  it('Frost Armor fires a Nova around an ally hit in melee, once per ally every 8 s', () => {
    const { sim, arcanist } = arcanistWith('arFrostArmor');
    const bearer = sim.bearer!;
    const enemy = foe(sim, 0.5, 0.5);
    const hurt = damageBy(sim, arcanist);
    enemy.hit(bearer, { kind: DamageKind.True, range: Range.Melee, fixed: 5 });
    const first = total(hurt.get(enemy));
    expect(first).toBeGreaterThan(0);
    enemy.hit(bearer, { kind: DamageKind.True, range: Range.Melee, fixed: 5 });
    expect(total(hurt.get(enemy))).toBe(first);
    sim.run(8.5);
    enemy.hit(bearer, { kind: DamageKind.True, range: Range.Melee, fixed: 5 });
    expect(total(hurt.get(enemy))).toBeGreaterThan(first);
  });

  it('Shard Ring fires a free Frost Shard at each enemy outside the ring within 8 tiles', () => {
    const { sim, arcanist } = arcanistWith('arShardRing');
    const near = foe(sim, 2, 0);
    const far = foe(sim, 6, 0);
    const beyond = foe(sim, 12, 0);
    const fired = releases(sim, arcanist);
    const mana = arcanist.mana;
    release(sim, arcanist, 'frostNova');
    expect(fired.filter((id) => id === 'frostShard')).toHaveLength(1);
    expect(arcanist.mana).toBe(mana);
    expect(arcanist.skillCooldowns.get('frostShard') ?? 0).toBe(0);
    sim.run(2);
    expect(lost(far)).toBeGreaterThan(0);
    expect(lost(beyond)).toBe(0);
    expect(lost(near)).toBeGreaterThan(0);
  });
});

describe('Fireball covenants', () => {
  it('Meteor hits a 5-tile area for 300%, sets the ground alight and burns friends under 60 Discipline', () => {
    const { sim, arcanist } = arcanistWith('arMeteor');
    const target = foe(sim, 5, 0);
    const wide = foe(sim, 5, 4.5);
    const hurt = damageBy(sim, arcanist);
    release(sim, arcanist, 'fireball', target);
    expect(lost(wide)).toBeGreaterThan(0);
    expect(sim.zones.some((z) => z.kind === 'volcano' && z.owner === arcanist)).toBe(true);
    const base = arcanistWith();
    const same = foe(base.sim, 5, 0);
    const baseHurt = damageBy(base.sim, base.arcanist);
    release(base.sim, base.arcanist, 'fireball', same);
    expect(total(hurt.get(target))).toBeGreaterThan(1.8 * total(baseHurt.get(same)));
    expect(spell(arcanist, 'fireball').friendlyFire).toBeTypeOf('function');
  });

  it('Barrage throws one ball at every pack in sight', () => {
    const { sim, arcanist } = arcanistWith('arBarrage');
    const first = [foe(sim, 5, 0), foe(sim, 5, 1)];
    const second = [foe(sim, 5, 8), foe(sim, 5.5, 8)];
    release(sim, arcanist, 'fireball', first[0]);
    for (const e of [...first, ...second]) {
      expect(lost(e), `${e.x},${e.z}`).toBeGreaterThan(0);
    }
    // Without it the far pack is left alone
    const base = arcanistWith();
    const a = foe(base.sim, 5, 0);
    const b = foe(base.sim, 5, 8);
    release(base.sim, base.arcanist, 'fireball', a);
    expect(lost(a)).toBeGreaterThan(0);
    expect(lost(b)).toBe(0);
  });

  it('Thermal Shock triples the hit on a Frozen enemy and ends its Freeze in a free Nova', () => {
    const { sim, arcanist } = arcanistWith('arThermalShock');
    const cold = foe(sim, 5, 0);
    const warm = foe(sim, 5, 1);
    cold.addStatus(FREEZE, arcanist);
    const fired = releases(sim, arcanist);
    const mana = arcanist.mana;
    const hurt = damageBy(sim, arcanist);
    release(sim, arcanist, 'fireball', warm);
    expect(hurt.get(cold)![0]).toBeGreaterThan(2.5 * hurt.get(warm)![0]);
    expect(fired).toContain('frostNova');
    expect(arcanist.mana).toBe(mana);
    expect(arcanist.skillCooldowns.get('frostNova') ?? 0).toBe(0);
    expect(cold.statuses.has('freeze')).toBe(false);
    // It stays where it was
    expect(arcanist.x).toBe(1);
  });
});

describe('Frost Shard covenants', () => {
  it('Shatter kills a Frozen non-boss it hits and sends 6 shards at the rest', () => {
    const { sim, arcanist } = arcanistWith('arShatter');
    const victim = foe(sim, 4, 0);
    const other = foe(sim, 6, 0);
    victim.addStatus(FREEZE, arcanist);
    release(sim, arcanist, 'frostShard', victim);
    sim.run(3);
    expect(victim.alive).toBe(false);
    expect(lost(other)).toBeGreaterThan(0);
    expect(other.buildup.get('chill') ?? 0).toBeGreaterThan(0);
  });

  it('Shatter spares a boss and an enemy that is not Frozen', () => {
    const { sim, arcanist } = arcanistWith('arShatter');
    const boss = foe(sim, 4, 0);
    boss.rank = Rank.Boss;
    boss.addStatus(FREEZE, arcanist);
    const warm = foe(sim, 4, 1);
    release(sim, arcanist, 'frostShard', boss);
    release(sim, arcanist, 'frostShard', warm);
    sim.run(2);
    expect(boss.alive).toBe(true);
    expect(warm.alive).toBe(true);
  });

  it('Permafrost keeps Freeze up while the target keeps being hit', () => {
    const { sim, arcanist } = arcanistWith('arPermafrost');
    const enemy = foe(sim, 4, 0);
    enemy.addStatus(FREEZE, arcanist);
    sim.run(1.6);
    expect(enemy.statuses.get('freeze')!.remaining).toBeLessThan(0.6);
    arcanist.hit(enemy, { kind: DamageKind.True, range: Range.Ranged, fixed: 5 });
    expect(enemy.statuses.get('freeze')!.remaining).toBeGreaterThanOrEqual(FREEZE.duration);
  });

  it('Twin Bolts also fires a free Firebolt with each Frost Shard', () => {
    const { sim, arcanist } = arcanistWith('arTwinBolts');
    const enemy = foe(sim, 4, 0);
    const fired = releases(sim, arcanist);
    const mana = arcanist.mana;
    release(sim, arcanist, 'frostShard', enemy);
    expect(fired).toEqual(['firebolt']);
    expect(arcanist.mana).toBe(mana);
    expect(arcanist.skillCooldowns.get('firebolt') ?? 0).toBe(0);
    sim.run(2);
    expect(enemy.statuses.has('burn') || (enemy.buildup.get('burn') ?? 0) > 0).toBe(true);
  });
});

describe('Firebolt covenants', () => {
  it('Contagion spreads Burn every second and burning enemies explode when they die', () => {
    const { sim, arcanist } = arcanistWith('arContagion');
    const a = foe(sim, 4, 0);
    const b = foe(sim, 5, 0);
    a.addStatus(BURN, arcanist);
    sim.run(2.1);
    expect(b.buildup.get('burn') ?? 0).toBeGreaterThan(0);
    const before = lost(b);
    const hurt = damageBy(sim, arcanist);
    a.derived.maxHp = 100;
    a.hp = 1;
    arcanist.hit(a, { kind: DamageKind.True, range: Range.Ranged, fixed: 50 });
    expect(a.alive).toBe(false);
    expect(total(hurt.get(b))).toBeGreaterThan(0);
    expect(lost(b)).toBeGreaterThan(before);
  });

  it('Font gives mana to every ally on each hit', () => {
    const { sim, arcanist } = arcanistWith('arFont');
    const cleric = spawnMerc(sim, 'cleric', 10, 0, 1, quiet());
    cleric.mana = 0;
    const enemy = foe(sim, 4, 0);
    release(sim, arcanist, 'firebolt', enemy);
    sim.run(1.5);
    const plain = arcanistWith();
    const friend = spawnMerc(plain.sim, 'cleric', 10, 0, 1, quiet());
    friend.mana = 0;
    release(plain.sim, plain.arcanist, 'firebolt', foe(plain.sim, 4, 0));
    plain.sim.run(1.5);
    expect(cleric.mana - friend.mana).toBeCloseTo(2, 1);
  });

  it('Ember and Rime casts a free Frost Nova around the corpse of a Firebolt kill only', () => {
    const { sim, arcanist } = arcanistWith('arEmberAndRime');
    const other = foe(sim, 8, 3);
    other.derived.maxHp = 100;
    other.hp = 1;
    const fired = releases(sim, arcanist);
    arcanist.hit(other, { kind: DamageKind.True, range: Range.Ranged, fixed: 50 });
    expect(other.alive).toBe(false);
    expect(fired).toEqual([]);
    const dead = foe(sim, 8, 0);
    const near = foe(sim, 9, 0);
    const mana = arcanist.mana;
    dead.derived.maxHp = 100;
    dead.hp = 1;
    release(sim, arcanist, 'firebolt', dead);
    sim.run(1.5);
    expect(dead.alive).toBe(false);
    expect(fired).toContain('frostNova');
    expect(arcanist.mana).toBe(mana);
    expect(lost(near)).toBeGreaterThan(0);
    expect(arcanist.x).toBe(1);
  });
});

// Every pick order that matters: as listed, and reversed
const orders = (ids: string[]): string[][] => [ids, [...ids].reverse()];

describe('the three covenants of one spell together', () => {
  it('Frost Nova: Glacier, Frost Armor and Shard Ring all still act', () => {
    for (const order of orders(['arGlacier', 'arFrostArmor', 'arShardRing'])) {
      const { sim, arcanist } = arcanistWith(order);
      const bearer = sim.bearer!;
      const enemy = foe(sim, 2, 0);
      const far = foe(sim, 6, 0);
      const fired = releases(sim, arcanist);
      release(sim, arcanist, 'frostNova');
      sim.run(0.2);
      expect(fired).toContain('frostShard');
      expect(enemy.statuses.has('glacierSlow')).toBe(true);
      const before = lost(enemy);
      enemy.hit(bearer, { kind: DamageKind.True, range: Range.Melee, fixed: 5 });
      expect(lost(enemy)).toBeGreaterThan(before);
      sim.run(2);
      expect(lost(far)).toBeGreaterThan(0);
    }
  });

  it('Fireball: Meteor, Barrage and Thermal Shock all still act', () => {
    for (const order of orders(['arMeteor', 'arBarrage', 'arThermalShock'])) {
      const { sim, arcanist } = arcanistWith(order);
      const target = foe(sim, 5, 0);
      const wide = foe(sim, 5, 4.5);
      const far = [foe(sim, 5, 9), foe(sim, 5.5, 9)];
      const cold = foe(sim, 6, 0);
      cold.addStatus(FREEZE, arcanist);
      const fired = releases(sim, arcanist);
      release(sim, arcanist, 'fireball', target);
      expect(lost(wide)).toBeGreaterThan(0);
      expect(lost(far[0])).toBeGreaterThan(0);
      expect(cold.statuses.has('freeze')).toBe(false);
      expect(fired).toContain('frostNova');
      expect(sim.zones.some((z) => z.kind === 'volcano')).toBe(true);
    }
  });

  it('Frost Shard: Shatter, Permafrost and Twin Bolts all still act', () => {
    for (const order of orders(['arShatter', 'arPermafrost', 'arTwinBolts'])) {
      const { sim, arcanist } = arcanistWith(order);
      const victim = foe(sim, 4, 0);
      const other = foe(sim, 6, 0);
      victim.addStatus(FREEZE, arcanist);
      other.addStatus(FREEZE, arcanist);
      const fired = releases(sim, arcanist);
      release(sim, arcanist, 'frostShard', victim);
      expect(fired).toContain('firebolt');
      sim.run(1.2);
      expect(victim.alive).toBe(false);
      expect(lost(other)).toBeGreaterThan(0);
      expect(other.statuses.get('freeze')?.remaining ?? 0).toBeGreaterThan(0);
    }
  });

  it('Firebolt: Contagion, Font and Ember and Rime all still act', () => {
    for (const order of orders(['arContagion', 'arFont', 'arEmberAndRime'])) {
      const { sim, arcanist } = arcanistWith(order);
      const cleric = spawnMerc(sim, 'cleric', 10, 0, 1, quiet());
      cleric.mana = 0;
      const a = foe(sim, 4, 0);
      const b = foe(sim, 5, 0);
      a.addStatus(BURN, arcanist);
      const fired = releases(sim, arcanist);
      release(sim, arcanist, 'firebolt', a);
      sim.run(2.1);
      expect(cleric.mana).toBeGreaterThan(0);
      expect(b.buildup.get('burn') ?? 0).toBeGreaterThan(0);
      a.derived.maxHp = 100;
      a.hp = 1;
      release(sim, arcanist, 'firebolt', a);
      sim.run(1.5);
      expect(a.alive).toBe(false);
      expect(fired).toContain('frostNova');
    }
  });
});

describe('lines', () => {
  it('damage lines add percent points to the spell and stack', () => {
    const base = arcanistWith();
    const near = foe(base.sim, 2, 0);
    const baseHurt = damageBy(base.sim, base.arcanist);
    release(base.sim, base.arcanist, 'frostNova');
    const plain = total(baseHurt.get(near));

    const more = arcanistWith(['arBitterRing', 'arBitterRing', 'arBittererRing']);
    const enemy = foe(more.sim, 2, 0);
    const hurt = damageBy(more.sim, more.arcanist);
    release(more.sim, more.arcanist, 'frostNova');
    const ratio = (novaRatio(10) + 8 + 8 + 16) / novaRatio(10);
    expect(total(hurt.get(enemy))).toBeGreaterThan(plain * (ratio - 0.12));
    expect(total(hurt.get(enemy))).toBeLessThan(plain * (ratio + 0.3));
  });

  it('buildup lines add to the Chill of a Nova', () => {
    const chillOf = (ids: string[]): number => {
      const { sim, arcanist } = arcanistWith(ids);
      const enemy = foe(sim, 2, 0);
      release(sim, arcanist, 'frostNova');
      return enemy.buildup.get('chill') ?? 0;
    };
    expect(chillOf(['arDeepChill', 'arDeeperChill']) - chillOf([])).toBeCloseTo(8, 5);
    const burnOf = (ids: string[]): number => {
      const { sim, arcanist } = arcanistWith(ids);
      const target = foe(sim, 4, 0);
      release(sim, arcanist, 'firebolt', target);
      sim.run(0.8);
      return target.buildup.get('burn') ?? 0;
    };
    expect(burnOf(['arKindling', 'arTinder']) - burnOf([])).toBeCloseTo(6, 5);
  });

  it('radius lines widen the ring and the blast', () => {
    const plain = arcanistWith();
    const out = foe(plain.sim, 1 + NOVA_RADIUS + 0.3, 0);
    release(plain.sim, plain.arcanist, 'frostNova');
    expect(lost(out)).toBe(0);
    const wide = arcanistWith(['arWideRing', 'arWideRing']);
    const caught = foe(wide.sim, 1 + NOVA_RADIUS + 0.3, 0);
    expect(spell(wide.arcanist, 'frostNova').wants(wide.arcanist, null, wide.sim)).toBe(true);
    release(wide.sim, wide.arcanist, 'frostNova');
    expect(lost(caught)).toBeGreaterThan(0);

    const blast = arcanistWith(['arWideBlast', 'arWiderBlast']);
    const hit = foe(blast.sim, 5, 0);
    const edge = foe(blast.sim, 5, FIREBALL_RADIUS + 0.4);
    release(blast.sim, blast.arcanist, 'fireball', hit);
    expect(lost(edge)).toBeGreaterThan(0);
  });

  it('cooldown and mana lines cut a share of what is left, never to 0', () => {
    const { arcanist } = arcanistWith([
      'arQuickRing',
      'arQuickRing',
      'arThinCast',
      'arQuickerShard',
      'arQuickerShard',
    ]);
    expect(spell(arcanist, 'frostNova').cooldown).toBeCloseTo(7 * 0.92 ** 2);
    expect(spell(arcanist, 'fireball').cost).toBeCloseTo(16 * 0.92);
    expect(spell(arcanist, 'frostShard').cooldown).toBeCloseTo(2.5 * 0.84 ** 2);
    const many = arcanistWith(Array.from({ length: 30 }, () => 'arQuickBolt'));
    expect(spell(many.arcanist, 'firebolt').cooldown).toBeGreaterThan(0);
  });

  it('damage lines of the bolts and the shard grow their hits', () => {
    const hits = (ids: string[], id: string): number => {
      const { sim, arcanist } = arcanistWith(ids);
      const enemy = foe(sim, 4, 0);
      const hurt = damageBy(sim, arcanist);
      release(sim, arcanist, id, enemy);
      sim.run(1.5);
      return total(hurt.get(enemy));
    };
    expect(hits(['arSharpIce', 'arSharperIce'], 'frostShard')).toBeGreaterThan(
      hits([], 'frostShard') * 1.1,
    );
    expect(hits(['arHotBolt', 'arHotterBolt'], 'firebolt')).toBeGreaterThan(
      hits([], 'firebolt') * 1.1,
    );
    expect(hits(['arHotCore', 'arHotterCore'], 'fireball')).toBeGreaterThan(
      hits([], 'fireball') * 1.1,
    );
  });

  it('lines tied to a covenant wait for it and grow its number', () => {
    for (const [line, legend] of [
      ['arLongWinter', 'arGlacier'],
      ['arReadyArmor', 'arFrostArmor'],
      ['arBigRock', 'arMeteor'],
      ['arColdSplinters', 'arShatter'],
    ]) {
      const { arcanist } = arcanistWith();
      expect(cannotPick(arcanist, upgrade(line))).not.toBeNull();
      expect(pickUpgrade(arcanist, upgrade(legend))).toBeNull();
      expect(cannotPick(arcanist, upgrade(line))).toBeNull();
    }
    const winter = arcanistWith(['arGlacier', 'arLongWinter', 'arLongWinter']);
    release(winter.sim, winter.arcanist, 'frostNova');
    expect(winter.sim.zones.find((z) => z.owner === winter.arcanist)!.life).toBeCloseTo(9.2);

    const rock = arcanistWith(['arMeteor', 'arBigRock']);
    const target = foe(rock.sim, 5, 0);
    const plain = arcanistWith(['arMeteor']);
    const same = foe(plain.sim, 5, 0);
    const hurt = damageBy(rock.sim, rock.arcanist);
    const baseHurt = damageBy(plain.sim, plain.arcanist);
    release(rock.sim, rock.arcanist, 'fireball', target);
    release(plain.sim, plain.arcanist, 'fireball', same);
    expect(total(hurt.get(target))).toBeGreaterThan(total(baseHurt.get(same)));
  });

  it('Ready Armor shortens the wait of Frost Armor', () => {
    const { sim, arcanist } = arcanistWith(['arFrostArmor', 'arReadyArmor', 'arReadyArmor']);
    const bearer = sim.bearer!;
    const enemy = foe(sim, 0.5, 0.5);
    const hurt = damageBy(sim, arcanist);
    enemy.hit(bearer, { kind: DamageKind.True, range: Range.Melee, fixed: 5 });
    const first = total(hurt.get(enemy));
    // 8 s x 0.84 x 0.84 = 5.6 s
    sim.run(6);
    enemy.hit(bearer, { kind: DamageKind.True, range: Range.Melee, fixed: 5 });
    expect(total(hurt.get(enemy))).toBeGreaterThan(first);
  });
});

describe('review fixes', () => {
  // The AI casts only Frost Shard
  const shardOnly = (): Toggles => {
    const skills: Toggles['skills'] = {};
    for (const id of SPELLS) {
      skills[id] = id === 'frostShard' ? SkillMode.Auto : SkillMode.Off;
    }
    return { ...DEFAULT_TOGGLES, skills };
  };

  it('Shatter makes the AI shard a Frozen enemy that Elemental Sense would not', () => {
    for (const held of [true, false]) {
      const sim = new Sim(3);
      alwaysHit(sim);
      spawnBearer(sim, 0, 0);
      const arcanist = spawnMerc(sim, 'arcanist', 10, 1, 0, shardOnly());
      arcanist.kit.interval = 0;
      arcanist.kit.moveSpeed = 0;
      arcanist.mana = arcanist.derived.maxMana;
      if (held) {
        expect(pickUpgrade(arcanist, upgrade('arShatter'))).toBeNull();
      }
      const enemy = foe(sim, 4, 0);
      enemy.addStatus(FREEZE, arcanist);
      const wants = spell(arcanist, 'frostShard').wants(arcanist, enemy, sim);
      expect(wants).toBe(held);
      const fired = releases(sim, arcanist);
      sim.run(1.5);
      expect(fired.includes('frostShard')).toBe(held);
    }
  });

  it('Shatter bursts a Frozen enemy the shard kills outright', () => {
    const { sim, arcanist } = arcanistWith('arShatter');
    const victim = foe(sim, 4, 0);
    const other = foe(sim, 6, 0);
    victim.derived.maxHp = 5;
    victim.hp = 5;
    victim.addStatus(FREEZE, arcanist);
    release(sim, arcanist, 'frostShard', victim);
    sim.run(2);
    expect(victim.alive).toBe(false);
    expect(lost(other)).toBeGreaterThan(0);
  });

  it('Meteor counts foes only, and holds while a friend would stand in the blast', () => {
    const lone = arcanistWith('arMeteor');
    const target = foe(lone.sim, 5, 0);
    // The bearer stands beside the lone foe
    lone.sim.bearer!.x = 5;
    lone.sim.bearer!.z = 1;
    expect(spell(lone.arcanist, 'fireball').wants(lone.arcanist, target, lone.sim)).toBe(false);

    const pack = arcanistWith('arMeteor');
    const a = foe(pack.sim, 5, 0);
    foe(pack.sim, 5, 1);
    pack.sim.bearer!.x = 5;
    pack.sim.bearer!.z = 2;
    // Discipline 40: the friend would burn, so it holds
    expect(effectiveDiscipline(pack.arcanist)).toBeLessThan(60);
    expect(spell(pack.arcanist, 'fireball').wants(pack.arcanist, a, pack.sim)).toBe(false);
    // At 60 or more it casts, and spares the friend
    pack.arcanist.discipline = 100;
    expect(effectiveDiscipline(pack.arcanist)).toBeGreaterThanOrEqual(60);
    {
      expect(spell(pack.arcanist, 'fireball').wants(pack.arcanist, a, pack.sim)).toBe(true);
      const bearer = pack.sim.bearer!;
      release(pack.sim, pack.arcanist, 'fireball', a);
      expect(bearer.hp).toBe(bearer.derived.maxHp);
    }
  });

  it('Meteor burns a friend in the blast under 60 Discipline', () => {
    const { sim, arcanist } = arcanistWith('arMeteor');
    const target = foe(sim, 5, 0);
    const bearer = sim.bearer!;
    bearer.x = 5;
    bearer.z = 1;
    expect(effectiveDiscipline(arcanist)).toBeLessThan(60);
    release(sim, arcanist, 'fireball', target);
    expect(bearer.hp).toBeLessThan(bearer.derived.maxHp);
  });

  it('Contagion explodes for the bolt damage the lines grow', () => {
    const blastOn = (ids: string[]): number => {
      const { sim, arcanist } = arcanistWith(['arContagion', ...ids]);
      const a = foe(sim, 4, 0);
      const b = foe(sim, 5, 0);
      a.addStatus(BURN, arcanist);
      a.derived.maxHp = 100;
      a.hp = 1;
      const hurt = damageBy(sim, arcanist);
      arcanist.hit(a, { kind: DamageKind.True, range: Range.Ranged, fixed: 50 });
      return total(hurt.get(b));
    };
    expect(blastOn(['arHotBolt', 'arHotterBolt', 'arHotterBolt'])).toBeGreaterThan(
      blastOn([]) * 1.2,
    );
  });

  it('Shard Ring skips enemies that are not awake', () => {
    const { sim, arcanist } = arcanistWith('arShardRing');
    const asleep = foe(sim, 6, 0);
    asleep.aware = false;
    const awake = foe(sim, 6, 2);
    const fired = releases(sim, arcanist);
    release(sim, arcanist, 'frostNova');
    expect(fired.filter((id) => id === 'frostShard')).toHaveLength(1);
    sim.run(2);
    expect(lost(awake)).toBeGreaterThan(0);
    expect(lost(asleep)).toBe(0);
  });

  it('writes line texts without float noise at a count of 3', () => {
    for (const u of ARCANIST_UPGRADES) {
      expect(u.describe(5, 3), u.id).not.toMatch(/\d\.\d{3,}/);
    }
    expect(upgrade('arWideRing').describe(5, 3)).toContain('+0.6 tiles');
    expect(upgrade('arLongWinter').describe(5, 3)).toContain('+1.8 s');
  });
});
