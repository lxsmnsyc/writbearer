import { describe, expect, it } from 'vitest';
import { JOBS } from '../../src/content/jobs';
import { COVERING, MARKED, isMarked } from '../../src/content/jobs/warden';
import WARDEN_UPGRADES from '../../src/content/jobs/warden/upgrades';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { DEFAULT_TOGGLES, type Toggles } from '../../src/sim/ai';
import { type Upgrade, isBuilt, pickUpgrade, tierOf } from '../../src/sim/builds';
import { SimEvents } from '../../src/sim/events';
import type { Projectile } from '../../src/sim/projectile';
import Sim from '../../src/sim/sim';
import type { ActiveStatus } from '../../src/sim/status';
import { type Skill, SkillMode } from '../../src/sim/skill';
import { canTarget } from '../../src/sim/targeting';
import { DamageKind, DamagePriority, Range, Rank, ValuePriority } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

// The Warden's 12 legendaries and its common and elite lines.

const SPELLS = ['cover', 'execute', 'tripwire', 'pursue'];

const upgrade = (id: string): Upgrade => {
  const found = WARDEN_UPGRADES.find((u) => u.id === id);
  if (!found) {
    throw new Error(id);
  }
  return found;
};

// Every blow lands, unless a later listener says otherwise.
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

// Picks upgrades by id, each as many times as listed, failing if one is refused
function pick(u: Unit, ...ids: (string | [string, number])[]): void {
  for (const entry of ids) {
    const [id, times] = typeof entry === 'string' ? [entry, 1] : entry;
    for (let i = 0; i < times; i++) {
      const why = pickUpgrade(u, upgrade(id));
      if (why) {
        throw new Error(`${id}: ${why}`);
      }
    }
  }
}

// A still Warden beside a still bearer, holding what is listed
function wardenWith(
  ids: (string | [string, number])[],
  at = { x: 1, z: 0 },
): { sim: Sim; warden: Unit; bearer: Unit } {
  const sim = new Sim(3);
  alwaysHit(sim);
  const bearer = spawnBearer(sim, 0, 0);
  bearer.kit.moveSpeed = 0;
  const warden = spawnMerc(sim, 'warden', 10, at.x, at.z, quiet());
  // No basic attacks and no walking, so only the spells act
  warden.kit.interval = 0;
  warden.kit.moveSpeed = 0;
  warden.mana = warden.derived.maxMana;
  pick(warden, ...ids);
  return { sim, warden, bearer };
}

// A still, awake monster
function foe(sim: Sim, x: number, z: number, hp = 100000): Unit {
  const m = spawnMonster(sim, 'hollowSoldier', 3, x, z);
  m.aware = true;
  m.kit.moveSpeed = 0;
  m.kit.interval = 99;
  m.cooldown = 99;
  m.derived.maxHp = hp;
  m.hp = hp;
  return m;
}

// The spell as the unit casts it, with its lines
function spell(u: Unit, id: string): Skill {
  const found = u.skills.find((s) => s.id === id);
  if (!found) {
    throw new Error(id);
  }
  return found;
}

// A fixed True blow from `from` on `to`
const blow = (from: Unit, to: Unit, fixed = 100): void => {
  from.hit(to, { kind: DamageKind.True, range: Range.Melee, fixed });
};

// The damage each blow by `source` deals, as it lands
function record(sim: Sim, source: Unit): { target: Unit; value: number }[] {
  const hits: { target: Unit; value: number }[] = [];
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    if (event.source === source) {
      hits.push({ target: event.target, value: event.value });
    }
  });
  return hits;
}

// A marked foe
function marked(sim: Sim, warden: Unit, x: number, z: number, hp = 100000): Unit {
  const m = foe(sim, x, z, hp);
  m.addStatus(MARKED, warden);
  return m;
}

// Sets a Tripwire of the Warden's, with an enemy far off, and returns it
function setWire(sim: Sim, warden: Unit): Unit {
  const coming = foe(sim, 9, 0);
  const wire = spell(warden, 'tripwire');
  expect(wire.wants(warden, null, sim)).toBe(true);
  wire.release(warden, null, sim);
  return coming;
}

// A hollow archer shooting at the bearer, so Cover has cause
function shooter(sim: Sim, bearer: Unit): Unit {
  const archer = spawnMonster(sim, 'hollowArcher', 5, 9, 0);
  archer.kit.moveSpeed = 0;
  archer.aware = true;
  archer.target = bearer;
  return archer;
}

// Whether Cover stops a shot from `archer` at `target`
function stopsShot(sim: Sim, archer: Unit, target: Unit): boolean {
  const projectile: Projectile = {
    source: archer,
    x: archer.x,
    z: archer.z,
    dx: 1,
    dz: 0,
    speed: 10,
    left: 20,
    homing: null,
    radius: 0.3,
    pierce: false,
    hits: new Set(),
    options: {},
    skill: null,
    done: false,
  };
  const check = { id: 'CheckProjectile', disabled: false, source: archer, target, projectile };
  sim.emit(SimEvents.CheckProjectile, check);
  return check.disabled;
}

type Picks = (string | [string, number])[];

const LINES = WARDEN_UPGRADES.filter((u) => tierOf(u) !== 'legendary');
const LEGENDS = WARDEN_UPGRADES.filter((u) => tierOf(u) === 'legendary');

describe('the Warden upgrades', () => {
  it('has 12 legendaries, 3 per spell, and 32 lines, each built', () => {
    const { upgrades, spells } = JOBS.warden;
    expect(upgrades).toBe(WARDEN_UPGRADES);
    expect(LEGENDS).toHaveLength(12);
    expect(LINES).toHaveLength(32);
    for (const s of spells) {
      expect(
        LEGENDS.filter((u) => u.spell === s.id),
        s.id,
      ).toHaveLength(3);
      expect(LINES.filter((u) => u.spell === s.id && tierOf(u) === 'common')).toHaveLength(5);
      expect(LINES.filter((u) => u.spell === s.id && tierOf(u) === 'elite')).toHaveLength(3);
    }
    for (const u of upgrades) {
      expect(isBuilt(u), u.id).toBe(true);
      expect(u.describe(1)).not.toBe('');
      expect(u.describe(3, 4)).not.toBe('');
    }
  });

  it('marks the damage legendary of Cover and Tripwire, and their damage lines', () => {
    expect(LEGENDS.filter((u) => u.damage).map((u) => u.id)).toEqual(['vendetta', 'reversal']);
    expect(LINES.filter((u) => u.damage).map((u) => u.id)).toEqual([
      'grudge',
      'bloodGrudge',
      'blastCharge',
      'stunningBlast',
    ]);
  });

  it('gives each line that names a legendary the id of one on its own spell', () => {
    for (const u of LINES) {
      if (u.requires !== undefined) {
        const need = upgrade(u.requires);
        expect(tierOf(need), u.id).toBe('legendary');
        expect(need.spell, u.id).toBe(u.spell);
      }
    }
  });

  it('refuses a damage line or a requires line until its legendary is held', () => {
    const { warden } = wardenWith([]);
    for (const u of LINES) {
      if (u.damage || u.requires) {
        expect(pickUpgrade(warden, u), u.id).toMatch(/^Needs /);
      }
    }
    pick(warden, 'vendetta', 'sanctuary', 'headsman', 'regicide', 'lastRites');
    pick(warden, 'grudge', 'bloodGrudge', 'wideWatch', 'longSwing', 'crownBite', 'wideRites');
  });
});

describe('Cover legendaries', () => {
  it('Sanctuary: doubles the cover and also covers allies within 4 tiles', () => {
    const { sim, warden, bearer } = wardenWith(['sanctuary']);
    const plain = wardenWith([]);
    for (const w of [{ sim, warden, bearer }, plain]) {
      shooter(w.sim, w.bearer);
      spell(w.warden, 'cover').release(w.warden, null, w.sim);
    }
    const time = plain.warden.statuses.get(COVERING.id)?.remaining ?? 0;
    expect(time).toBeGreaterThan(3);
    expect(warden.statuses.get(COVERING.id)?.remaining).toBeCloseTo(time * 2, 5);
    // A shot at an ally beside the Warden is stopped, one at an ally far off is not.
    const near = spawnMerc(sim, 'ranger', 10, warden.x + 1, 0, quiet());
    const far = spawnMerc(sim, 'ranger', 10, warden.x + 8, 0, quiet());
    const archer = shooter(sim, bearer);
    const shot = (target: Unit): boolean => stopsShot(sim, archer, target);
    near.x = warden.x + 1;
    archer.x = warden.x + 6;
    archer.z = 0;
    expect(shot(near)).toBe(false);
    near.x = warden.x - 1;
    expect(shot(near)).toBe(true);
    far.x = warden.x - 8;
    expect(shot(far)).toBe(false);
  });

  it('Body Double: during Cover, monsters turn from the bearer to the Warden', () => {
    const { sim, warden, bearer } = wardenWith(['bodyDouble']);
    const archer = shooter(sim, bearer);
    const brute = foe(sim, 3, 0);
    brute.target = bearer;
    expect(canTarget(brute, bearer)).toBe(true);
    spell(warden, 'cover').release(warden, null, sim);
    expect(canTarget(brute, bearer)).toBe(false);
    expect(canTarget(archer, bearer)).toBe(false);
    expect(brute.target).toBe(warden);
    expect(canTarget(brute, warden)).toBe(true);
    warden.removeStatus(COVERING.id);
    expect(canTarget(brute, bearer)).toBe(true);
  });

  it('Vendetta: each enemy that attacks during Cover is marked and gets one free Pursue', () => {
    const { sim, warden } = wardenWith(['vendetta']);
    const m = foe(sim, 4, 0);
    const other = foe(sim, 4, 4);
    const hits = record(sim, warden);
    blow(m, warden);
    expect(hits).toHaveLength(0);
    warden.addStatus(COVERING, warden, 5);
    blow(m, warden);
    expect(isMarked(m)).toBe(true);
    const leaps = hits.filter((h) => h.target === m && h.value > 0);
    expect(leaps).toHaveLength(1);
    expect(warden.distanceTo(m)).toBeLessThan(1.2);
    // Free: no cooldown, no mana.
    expect(warden.skillCooldowns.get('pursue') ?? 0).toBe(0);
    expect(warden.mana).toBe(warden.derived.maxMana);
    // Once per enemy and Cover.
    blow(m, warden);
    expect(hits.filter((h) => h.target === m && h.value > 0)).toHaveLength(1);
    blow(other, warden);
    expect(hits.filter((h) => h.target === other && h.value > 0)).toHaveLength(1);
  });

  it('Vendetta: reaches a ranged shooter past 6 tiles, and counts a shot Cover stops', () => {
    const { sim, warden, bearer } = wardenWith(['vendetta']);
    const archer = shooter(sim, bearer);
    archer.x = 9;
    warden.addStatus(COVERING, warden, 5);
    const hits = record(sim, warden);
    expect(warden.distanceTo(archer)).toBeGreaterThan(6);
    // A shot at the bearer from in front is stopped by Cover and deals no damage.
    expect(stopsShot(sim, archer, bearer)).toBe(true);
    expect(isMarked(archer)).toBe(true);
    expect(hits.filter((h) => h.target === archer && h.value > 0)).toHaveLength(1);
    expect(warden.distanceTo(archer)).toBeLessThan(1.2);
  });
});

describe('Execute legendaries', () => {
  it('Headsman: one swing strikes every marked enemy within 5 tiles', () => {
    const { sim, warden } = wardenWith(['headsman']);
    const main = marked(sim, warden, 2, 0);
    const a = marked(sim, warden, -3, 0);
    const b = marked(sim, warden, 4, 3);
    const far = marked(sim, warden, 8, 0);
    const unmarked = foe(sim, 3, 1);
    const hits = record(sim, warden);
    spell(warden, 'execute').release(warden, main, sim);
    for (const m of [main, a, b]) {
      expect(hits.filter((h) => h.target === m && h.value > 0).length, 'in reach').toBeGreaterThan(
        0,
      );
    }
    expect(hits.some((h) => h.target === far)).toBe(false);
    expect(hits.some((h) => h.target === unmarked)).toBe(false);
  });

  it('Regicide: the kill threshold is 35%, and a boss loses 10% of its missing health', () => {
    const low = (id: string[]): Unit => {
      const { sim, warden } = wardenWith(id);
      const m = marked(sim, warden, 2, 0, 1000);
      m.hp = 300;
      spell(warden, 'execute').release(warden, m, sim);
      return m;
    };
    expect(low([]).alive).toBe(true);
    expect(low(['regicide']).alive).toBe(false);
    const { sim, warden } = wardenWith(['regicide']);
    const boss = marked(sim, warden, 2, 0, 100000);
    boss.rank = Rank.Boss;
    boss.hp = 50000;
    const hits = record(sim, warden);
    spell(warden, 'execute').release(warden, boss, sim);
    const dealt = hits.reduce((sum, h) => sum + h.value, 0);
    expect(boss.alive).toBe(true);
    expect(50000 - boss.hp).toBe(dealt);
    // The bite is 10% of the 50000 missing, before the blow's own damage.
    expect(dealt).toBeGreaterThanOrEqual(5000);
  });

  it('Last Rites: an execution marks every enemy within 4 tiles and readies Pursue', () => {
    const { sim, warden } = wardenWith(['lastRites']);
    const m = marked(sim, warden, 2, 0, 150);
    m.hp = 15;
    const near = foe(sim, 3, 2);
    const far = foe(sim, 9, 0);
    warden.skillCooldowns.set('pursue', 3);
    spell(warden, 'execute').release(warden, m, sim);
    expect(m.alive).toBe(false);
    expect(warden.skillCooldowns.get('pursue')).toBe(0);
    expect(isMarked(near)).toBe(true);
    expect(isMarked(far)).toBe(false);
  });
});

describe('Tripwire legendaries', () => {
  it('Perimeter: a 6-tile ring around the party that lasts the area and trips each crosser', () => {
    const { sim, warden, bearer } = wardenWith(['perimeter'], { x: -1, z: 0 });
    setWire(sim, warden);
    expect(sim.traps).toHaveLength(0);
    const ring = sim.zones.find((z) => z.kind === 'perimeter');
    expect(ring?.r).toBe(6);
    if (!ring) {
      return;
    }
    expect(spell(warden, 'tripwire').wants(warden, null, sim)).toBe(false);
    const inside = foe(sim, 4, 0);
    const outside = foe(sim, 12, 0);
    sim.tick();
    expect(inside.statuses.has('tripped')).toBe(true);
    expect(isMarked(inside)).toBe(true);
    expect(outside.statuses.has('tripped')).toBe(false);
    // It follows the bearer.
    bearer.x = 3;
    sim.tick();
    expect(ring.x).toBe(3);
    // A new area ends it.
    sim.area++;
    sim.tick();
    sim.tick();
    expect(sim.zones.includes(ring)).toBe(false);
  });

  it('Reversal: a triggered trap blasts the pack, stuns it and gives every merc a free hit', () => {
    const { sim, warden } = wardenWith(['reversal'], { x: -1, z: 0 });
    const coming = setWire(sim, warden);
    const trap = sim.traps[0];
    const pack = foe(sim, trap.x + 3, 1);
    const away = foe(sim, trap.x + 30, 0);
    const ranger = spawnMerc(sim, 'ranger', 10, -2, 1, quiet());
    const hits = record(sim, warden);
    const rangerHits = record(sim, ranger);
    coming.x = trap.x;
    coming.z = trap.z;
    sim.tick();
    for (const m of [coming, pack]) {
      expect(m.statuses.has('stun'), 'stunned').toBe(true);
      expect(m.statuses.get('stun')?.remaining).toBeGreaterThan(1);
      expect(m.hp).toBeLessThan(100000);
    }
    expect(away.statuses.has('stun')).toBe(false);
    expect(hits.length).toBeGreaterThanOrEqual(3);
    expect(rangerHits.length).toBeGreaterThan(0);
  });

  it('Snapline: a triggered trap casts a free Pursue on that enemy from any distance', () => {
    const { sim, warden } = wardenWith(['snapline'], { x: -9, z: 0 });
    const coming = setWire(sim, warden);
    const trap = sim.traps[0];
    coming.x = trap.x;
    coming.z = trap.z;
    expect(warden.distanceTo(coming)).toBeGreaterThan(10);
    const hits = record(sim, warden);
    sim.tick();
    expect(hits.filter((h) => h.target === coming && h.value > 0)).toHaveLength(1);
    expect(warden.distanceTo(coming)).toBeLessThan(1.2);
    expect(warden.skillCooldowns.get('pursue') ?? 0).toBe(0);
  });
});

describe('Pursue legendaries', () => {
  it('Hound: chains through every other marked enemy on the field at 70% damage', () => {
    const { sim, warden } = wardenWith(['hound']);
    const first = marked(sim, warden, 5, 0);
    const second = marked(sim, warden, -5, 3);
    const third = marked(sim, warden, 9, -6);
    const unmarked = foe(sim, 3, 3);
    const hits = record(sim, warden);
    spell(warden, 'pursue').release(warden, first, sim);
    const dealt = (m: Unit): number =>
      hits.filter((h) => h.target === m).reduce((s, h) => s + h.value, 0);
    expect(dealt(first)).toBeGreaterThan(0);
    for (const m of [second, third]) {
      expect(dealt(m)).toBeGreaterThan(0);
      expect(dealt(m) / dealt(first)).toBeGreaterThan(0.5);
      expect(dealt(m) / dealt(first)).toBeLessThan(0.9);
    }
    expect(dealt(unmarked)).toBe(0);
  });

  it('Pack Hunt: every melee merc leaps in with the Warden', () => {
    const { sim, warden } = wardenWith(['packHunt']);
    const vanguard = spawnMerc(sim, 'vanguard', 10, -6, 2, quiet());
    vanguard.kit.moveSpeed = 0;
    const ranger = spawnMerc(sim, 'ranger', 10, -6, -2, quiet());
    const m = marked(sim, warden, 5, 0);
    spell(warden, 'pursue').release(warden, m, sim);
    expect(vanguard.distanceTo(m)).toBeLessThan(1.2);
    expect(ranger.distanceTo(m)).toBeGreaterThan(5);
  });

  it('Death Warrant: landing on a marked enemy below 20% casts a free Execute', () => {
    const run = (ids: string[]): { m: Unit; warden: Unit } => {
      const { sim, warden } = wardenWith(ids);
      const m = marked(sim, warden, 5, 0, 100000);
      m.hp = 5000;
      spell(warden, 'pursue').release(warden, m, sim);
      return { m, warden };
    };
    expect(run([]).m.alive).toBe(true);
    const { m, warden } = run(['deathWarrant']);
    expect(m.alive).toBe(false);
    expect(warden.skillCooldowns.get('execute') ?? 0).toBe(0);
  });

  it('Death Warrant: does nothing for a foe at 50% health', () => {
    const { sim, warden } = wardenWith(['deathWarrant']);
    const m = marked(sim, warden, 5, 0, 100000);
    m.hp = 50000;
    spell(warden, 'pursue').release(warden, m, sim);
    expect(m.alive).toBe(true);
  });
});

describe('Cover lines', () => {
  it('cooldown and mana lines stack, each taking its share off what is left', () => {
    const { warden } = wardenWith([
      ['quickCover', 3],
      ['quickerCover', 2],
      ['lightCover', 2],
    ]);
    const cover = spell(warden, 'cover');
    expect(cover.cooldown).toBeCloseTo(12 * 0.9 ** 3 * 0.8 ** 2, 5);
    expect(cover.cost).toBeCloseTo(12 * 0.9 ** 2, 5);
    const many = wardenWith([['quickerCover', 200]]);
    expect(spell(many.warden, 'cover').cooldown).toBeGreaterThan(0);
  });

  it('time lines add seconds of cover', () => {
    const { sim, warden, bearer } = wardenWith([['longWatch', 2], 'longerWatch']);
    shooter(sim, bearer);
    spell(warden, 'cover').release(warden, null, sim);
    const plain = wardenWith([]);
    shooter(plain.sim, plain.bearer);
    spell(plain.warden, 'cover').release(plain.warden, null, plain.sim);
    const base = plain.warden.statuses.get(COVERING.id)?.remaining ?? 0;
    expect(warden.statuses.get(COVERING.id)?.remaining).toBeCloseTo(base + 0.6 + 0.6, 5);
  });

  it('damage lines grow the Vendetta leap, and Wide Watch grows Sanctuary', () => {
    const leap = (ids: (string | [string, number])[]): number => {
      const { sim, warden } = wardenWith(['vendetta', ...ids]);
      const m = foe(sim, 4, 0);
      const hits = record(sim, warden);
      warden.addStatus(COVERING, warden, 5);
      blow(m, warden);
      return hits.filter((h) => h.target === m).reduce((s, h) => s + h.value, 0);
    };
    const plain = leap([]);
    // Pursue is 108% at rank 1: 2 x 22 points is 41% more, 11 points 10% more
    expect(leap([['bloodGrudge', 2]]) / plain).toBeCloseTo(152 / 108, 0);
    expect(leap(['grudge']) / plain).toBeGreaterThan(1);
    expect(leap([['bloodGrudge', 2]])).toBeGreaterThan(leap(['grudge']));
    const { sim, warden } = wardenWith(['sanctuary', ['wideWatch', 5]]);
    const ally = spawnMerc(sim, 'ranger', 10, warden.x - 5.9, 0, quiet());
    const archer = shooter(sim, spawnBearer(sim, 0, 0));
    archer.x = warden.x - 12;
    spell(warden, 'cover').release(warden, null, sim);
    archer.x = warden.x - 14;
    // The shooter is behind the ally, away from the Warden: not covered.
    expect(stopsShot(sim, archer, ally)).toBe(false);
    archer.x = warden.x + 6;
    expect(stopsShot(sim, archer, ally)).toBe(true);
  });
});

describe('Execute lines', () => {
  const dealt = (ids: Picks): number => {
    const { sim, warden } = wardenWith(ids);
    const m = marked(sim, warden, 2, 0);
    const hits = record(sim, warden);
    spell(warden, 'execute').release(warden, m, sim);
    return hits.reduce((s, h) => s + h.value, 0);
  };

  it('damage lines add points to the ratio, common and elite', () => {
    // Execute is 132% at rank 1
    expect(dealt([['keenEdge', 2]]) / dealt([])).toBeCloseTo(158 / 132, 1);
    expect(dealt(['keenerEdge']) / dealt([])).toBeCloseTo(158 / 132, 1);
  });

  it('threshold lines raise the kill threshold, and it stops at 100%', () => {
    const kills = (ids: (string | [string, number])[], share: number): boolean => {
      const { sim, warden } = wardenWith(ids);
      const m = marked(sim, warden, 2, 0);
      m.hp = 100000 * share;
      spell(warden, 'execute').release(warden, m, sim);
      return !m.alive;
    };
    expect(kills([], 0.25)).toBe(false);
    expect(kills([['lowBar', 3]], 0.25)).toBe(true);
    expect(kills([['lowBar', 2], 'lowerBar'], 0.29)).toBe(false);
    expect(kills([['lowerBar', 2]], 0.27)).toBe(true);
    expect(kills([['lowerBar', 100]], 0.9)).toBe(true);
  });

  it('a cooldown line shortens Execute', () => {
    const { warden } = wardenWith([['quickEdge', 2]]);
    expect(spell(warden, 'execute').cooldown).toBeCloseTo(8 * 0.81, 5);
  });

  it('lines of a legendary grow its number: Long Swing, Crown Bite and Wide Rites', () => {
    const { sim, warden } = wardenWith(['headsman', ['longSwing', 2]]);
    const main = marked(sim, warden, 2, 0);
    const edge = marked(sim, warden, 1 + 5.8, 0);
    const out = marked(sim, warden, 1 + 6.5, 0);
    const hits = record(sim, warden);
    spell(warden, 'execute').release(warden, main, sim);
    expect(hits.some((h) => h.target === edge)).toBe(true);
    expect(hits.some((h) => h.target === out)).toBe(false);

    const bite = (n: number): number => {
      const w = wardenWith(['regicide', ...(n ? [['crownBite', n] as [string, number]] : [])]);
      const boss = marked(w.sim, w.warden, 2, 0, 100000);
      boss.rank = Rank.Boss;
      boss.hp = 50000;
      spell(w.warden, 'execute').release(w.warden, boss, w.sim);
      return boss.hp;
    };
    expect(bite(5)).toBeLessThan(bite(0));

    const rites = wardenWith(['lastRites', ['wideRites', 2]]);
    const m = marked(rites.sim, rites.warden, 2, 0, 150);
    m.hp = 15;
    const at5 = foe(rites.sim, 1 + 5.5, 0);
    spell(rites.warden, 'execute').release(rites.warden, m, rites.sim);
    expect(isMarked(at5)).toBe(true);
  });
});

describe('Tripwire lines', () => {
  const sprung = (
    ids: (string | [string, number])[],
  ): { warden: Unit; status: ActiveStatus | undefined } => {
    const { sim, warden } = wardenWith(ids, { x: -1, z: 0 });
    const coming = setWire(sim, warden);
    const trap = sim.traps[0];
    coming.x = trap.x;
    coming.z = trap.z;
    sim.tick();
    return { warden, status: coming.statuses.get('tripped') };
  };

  it('slow lines add points of slow, common and elite', () => {
    // 32% slow at rank 1
    expect(sprung([]).status?.def.slow).toBeCloseTo(0.68, 5);
    expect(sprung([['tightWire', 2], 'tighterWire']).status?.def.slow).toBeCloseTo(0.68 - 0.12, 5);
  });

  it('time lines add seconds of slow', () => {
    const base = sprung([]).status?.remaining ?? 0;
    expect(base).toBeGreaterThan(3);
    const more = sprung([['longSnag', 2], 'longerSnag']).status?.remaining ?? 0;
    expect(more).toBeCloseTo(base + 0.8 + 0.8, 1);
  });

  it('a cooldown line shortens Tripwire', () => {
    const { warden } = wardenWith([['quickSet', 2]]);
    expect(spell(warden, 'tripwire').cooldown).toBeCloseTo(12 * 0.81, 5);
  });

  it('damage lines grow Reversal: Blast Charge adds damage and Stunning Blast adds stun', () => {
    const blast = (ids: (string | [string, number])[]): { lost: number; stun: number } => {
      const { sim, warden } = wardenWith(['reversal', ...ids], { x: -1, z: 0 });
      const coming = setWire(sim, warden);
      const trap = sim.traps[0];
      coming.x = trap.x;
      coming.z = trap.z;
      sim.tick();
      return {
        lost: 100000 - coming.hp,
        stun: coming.statuses.get('stun')?.remaining ?? 0,
      };
    };
    const plain = blast([]);
    const charged = blast([['blastCharge', 3]]);
    expect(charged.lost).toBeGreaterThan(plain.lost);
    const stunned = blast(['stunningBlast']);
    expect(stunned.stun).toBeGreaterThan(plain.stun + 0.2);
  });

  it('Wide Ring widens the Perimeter ring', () => {
    const { sim, warden } = wardenWith(['perimeter', ['wideRing', 5]], { x: -1, z: 0 });
    setWire(sim, warden);
    expect(sim.zones.find((z) => z.kind === 'perimeter')?.r).toBeCloseTo(9, 5);
  });
});

describe('Pursue lines', () => {
  const dealt = (ids: Picks): { total: number; m: Unit } => {
    const { sim, warden } = wardenWith(ids);
    const m = marked(sim, warden, 4, 0);
    const hits = record(sim, warden);
    spell(warden, 'pursue').release(warden, m, sim);
    return { total: hits.reduce((s, h) => s + h.value, 0), m };
  };

  it('damage lines add points to the ratio, common and elite', () => {
    // Pursue is 108% at rank 1
    expect(dealt([['hardLanding', 2]]).total / dealt([]).total).toBeCloseTo(130 / 108, 1);
    expect(dealt(['harderLanding']).total / dealt([]).total).toBeCloseTo(130 / 108, 1);
  });

  it('stun lines add buildup', () => {
    const stun = (ids: (string | [string, number])[]): number =>
      dealt(ids).m.buildup.get('stun') ?? 0;
    const base = stun([]);
    expect(base).toBeGreaterThan(0);
    expect(stun([['jarringLeap', 3]])).toBeCloseTo(base + 6, 5);
    expect(stun([['stunningLeap', 2]])).toBeCloseTo(base + 8, 5);
  });

  it('Long Leap adds reach: the Warden closes in first', () => {
    const { sim, warden } = wardenWith([['longLeap', 2]]);
    const m = marked(sim, warden, 1 + 6.9, 0);
    const base = JOBS.warden.spells[3];
    expect(base.wants(warden, m, sim)).toBe(false);
    const pursue = spell(warden, 'pursue');
    expect(pursue.wants(warden, m, sim)).toBe(true);
    pursue.release(warden, m, sim);
    expect(warden.distanceTo(m)).toBeLessThan(1.2);
    const far = marked(sim, warden, warden.x + 7.5, 0);
    expect(pursue.wants(warden, far, sim)).toBe(false);
  });

  it('a cooldown line shortens Pursue', () => {
    const { warden } = wardenWith([['quickLeap', 2]]);
    expect(spell(warden, 'pursue').cooldown).toBeCloseTo(4 * 0.81, 5);
  });

  it('lines of a legendary grow its number: Long Scent and Last Breath', () => {
    const chain = (n: number): number => {
      const { sim, warden } = wardenWith([
        'hound',
        ...(n ? [['longScent', n] as [string, number]] : []),
      ]);
      const first = marked(sim, warden, 5, 0);
      const second = marked(sim, warden, -5, 3);
      const hits = record(sim, warden);
      spell(warden, 'pursue').release(warden, first, sim);
      return hits.filter((h) => h.target === second).reduce((s, h) => s + h.value, 0);
    };
    expect(chain(3)).toBeGreaterThan(chain(0));
    const warrant = (n: number): number => {
      const { sim, warden } = wardenWith([
        'deathWarrant',
        ...(n ? [['lastBreath', n] as [string, number]] : []),
      ]);
      const m = marked(sim, warden, 5, 0, 100000);
      m.hp = 23000;
      const hits = record(sim, warden);
      spell(warden, 'pursue').release(warden, m, sim);
      return hits.length;
    };
    // Execute is cast at 23% only with Last Breath: a second blow lands.
    expect(warrant(2)).toBe(warrant(0) + 1);
  });
});
