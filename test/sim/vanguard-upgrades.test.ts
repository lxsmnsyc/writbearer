import { describe, expect, it } from 'vitest';
import { JOBS } from '../../src/content/jobs';
import VANGUARD_UPGRADES from '../../src/content/jobs/vanguard/upgrades';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { rankOf } from '../../src/content/skills';
import { CRUSH, challengeTime, crushRatio } from '../../src/content/vanguard';
import { DEFAULT_TOGGLES, type Toggles } from '../../src/sim/ai';
import { type Upgrade, cannotPick, countOf, isBuilt, pickUpgrade } from '../../src/sim/builds';
import { SimEvents } from '../../src/sim/events';
import Sim from '../../src/sim/sim';
import { type Skill, SkillMode } from '../../src/sim/skill';
import { PETRIFY, SHIELD_WALL, STUN, SUNDERED, TAUNTED } from '../../src/sim/statuses';
import { DamageKind, DamagePriority, Range, ValuePriority } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

// The Vanguard's spells, its 12 legendaries and its common and elite lines.

const SPELLS = ['intercept', 'challenge', 'shieldWall', 'crush'];

const upgrade = (id: string): Upgrade => {
  const found = VANGUARD_UPGRADES.find((u) => u.id === id);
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

// Orders with every spell off, so only casts a test starts happen
const quiet = (): Toggles => {
  const skills: Toggles['skills'] = {};
  for (const id of SPELLS) {
    skills[id] = SkillMode.Off;
  }
  return { ...DEFAULT_TOGGLES, skills };
};

// A still Vanguard, with a still bearer at the origin and the named upgrades picked in order
function vanguardWith(
  ids: string | string[] | null,
  at = { x: 3, z: 0 },
): { sim: Sim; vanguard: Unit; bearer: Unit } {
  const sim = new Sim(3);
  alwaysHit(sim);
  const bearer = spawnBearer(sim, 0, 0);
  bearer.kit.moveSpeed = 0;
  const vanguard = spawnMerc(sim, 'vanguard', 10, at.x, at.z, quiet());
  // No basic attacks and no walking, so only the spells act
  vanguard.kit.interval = 0;
  vanguard.kit.moveSpeed = 0;
  vanguard.mana = vanguard.derived.maxMana;
  const list = typeof ids === 'string' ? [ids] : (ids ?? []);
  for (const id of list) {
    const why = pickUpgrade(vanguard, upgrade(id));
    if (why) {
      throw new Error(`${id}: ${why}`);
    }
  }
  return { sim, vanguard, bearer };
}

// Who has taken damage from `by` so far
function hurtUnits(sim: Sim, by: Unit): Set<Unit> {
  const hurt = new Set<Unit>();
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    if (event.value > 0 && event.source === by) {
      hurt.add(event.target);
    }
  });
  return hurt;
}

// Final damage `by` deals to `on`, one entry per blow
function damageTo(sim: Sim, by: Unit, on: Unit): number[] {
  const out: number[] = [];
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    if (event.source === by && event.target === on) {
      out.push(event.value);
    }
  });
  return out;
}

// A still, awake monster
function foe(sim: Sim, x: number, z: number, elite = false): Unit {
  const m = spawnMonster(sim, 'hollowSoldier', x, z, { elite });
  m.aware = true;
  m.kit.moveSpeed = 0;
  m.kit.interval = 99;
  m.cooldown = 99;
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

// Casts a spell and runs through its windup
function cast(sim: Sim, u: Unit, id: string, target: Unit | null = null): void {
  const s = spell(u, id);
  expect(u.startCast(s, target)).toBe(true);
  sim.run(s.windup + 0.05);
}

// A fixed True blow from `from` on `to`
const blow = (from: Unit, to: Unit, fixed = 100): void => {
  from.hit(to, { kind: DamageKind.True, range: Range.Melee, fixed });
};

// A soldier going for the bearer, so Intercept has something to stand against
function threat(sim: Sim, bearer: Unit): Unit {
  const t = foe(sim, -1, 0);
  t.target = bearer;
  return t;
}

describe('the Vanguard spells', () => {
  it('has the ranks of the build model', () => {
    expect(JOBS.vanguard.spells.map((s) => s.id)).toEqual(SPELLS);
    // Half of the old per-rank gain: rank 10 is about the old rank 5
    expect(challengeTime(10)).toBe(5.5);
    expect(CRUSH.describe(10)).toContain('240%');
  });

  it('Shield Wall stops blows from the front, not from behind, and holds it still', () => {
    const { sim, vanguard } = vanguardWith(null, { x: 10, z: 0 });
    vanguard.angle = 0;
    const front = spawnMonster(sim, 'hollowSoldier', 11, 0);
    const behind = spawnMonster(sim, 'hollowSoldier', 9, 0);
    cast(sim, vanguard, 'shieldWall');
    expect(vanguard.statuses.has(SHIELD_WALL.id)).toBe(true);
    const hp = vanguard.hp;
    front.hit(vanguard, { kind: DamageKind.Physical, fixed: 50 });
    expect(vanguard.hp).toBe(hp);
    behind.hit(vanguard, { kind: DamageKind.Physical, fixed: 50, flags: 0x800 });
    expect(vanguard.hp).toBeLessThan(hp);
    expect(vanguard.speed).toBe(0);
  });
});

describe('the 12 legendaries', () => {
  it('has 12 built legendaries, 3 for each spell, and the damage ones flagged', () => {
    expect(JOBS.vanguard.upgrades).toBe(VANGUARD_UPGRADES);
    const legendaries = VANGUARD_UPGRADES.filter((u) => u.tier === 'legendary');
    expect(legendaries).toHaveLength(12);
    for (const spellId of SPELLS) {
      expect(legendaries.filter((u) => u.spell === spellId)).toHaveLength(3);
    }
    for (const u of VANGUARD_UPGRADES) {
      expect(isBuilt(u), u.id).toBe(true);
      expect(u.describe(5, 2), u.id).not.toBe('');
    }
    const damage = legendaries.filter((u) => u.damage).map((u) => u.id);
    expect(damage).toEqual(['bulldoze', 'brokenRanks', 'shieldReflect']);
  });

  it('Oathbound Intercepts by itself when an enemy starts a blow on the bearer, once per 4 s', () => {
    const { sim, vanguard, bearer } = vanguardWith('oathbound');
    const soldier = threat(sim, bearer);
    const mana = vanguard.mana;
    soldier.swing = 0;
    soldier.swingTarget = bearer;
    sim.run(0.1);
    expect(vanguard.x).toBeLessThan(0);
    // Free: no mana spent
    expect(vanguard.mana).toBeGreaterThanOrEqual(mana);
    vanguard.x = 3;
    sim.run(1);
    expect(vanguard.x).toBe(3);
    sim.run(4);
    soldier.swing = 0;
    soldier.swingTarget = bearer;
    sim.run(0.1);
    expect(vanguard.x).toBeLessThan(0);
  });

  it('Bulldoze hits, pushes away from the bearer and stuns every enemy in the dash', () => {
    const { sim, vanguard, bearer } = vanguardWith('bulldoze');
    threat(sim, bearer);
    const through = foe(sim, 1, 0.3);
    const clear = foe(sim, 1, 4);
    const hurt = hurtUnits(sim, vanguard);
    cast(sim, vanguard, 'intercept');
    expect(hurt.has(through)).toBe(true);
    expect(hurt.has(clear)).toBe(false);
    expect(through.statuses.has(STUN.id)).toBe(true);
    expect(through.x).toBeGreaterThan(1 + 2);
  });

  it('Hold the Line casts Challenge on the landing, free', () => {
    const { sim, vanguard, bearer } = vanguardWith('holdTheLine');
    const soldier = threat(sim, bearer);
    const mana = vanguard.mana;
    cast(sim, vanguard, 'intercept');
    expect(soldier.statuses.get(TAUNTED.id)?.source).toBe(vanguard);
    // Only Intercept's 8 mana went
    expect(mana - vanguard.mana).toBeLessThan(9);
  });

  it('Whole Field taunts everything within 10 tiles and cuts what the taunted deal by 25%', () => {
    const { sim, vanguard } = vanguardWith('wholeField');
    const far = foe(sim, 12, 0);
    const outside = foe(sim, 20, 0);
    cast(sim, vanguard, 'challenge');
    expect(far.statuses.has(TAUNTED.id)).toBe(true);
    expect(outside.statuses.has(TAUNTED.id)).toBe(false);
    const seen = damageTo(sim, far, vanguard);
    blow(far, vanguard, 100);
    expect(seen).toEqual([75]);
  });

  it('Standard plants a banner toward the largest group that holds enemies taunted', () => {
    const { sim, vanguard, bearer } = vanguardWith('standard', { x: 1, z: 0 });
    const a = foe(sim, 7, 0);
    foe(sim, 7.5, 0.5);
    cast(sim, vanguard, 'challenge');
    const banner = sim.zones.find((z) => z.kind === 'banner');
    expect(banner).toBeDefined();
    expect(banner!.x).toBeCloseTo(bearer.x + 3, 0);
    expect(a.statuses.get(TAUNTED.id)?.source).toBe(vanguard);
  });

  it('Broken Ranks puts 5 Sunder stacks on every taunted enemy and hits them', () => {
    const { sim, vanguard } = vanguardWith('brokenRanks', { x: 2, z: 0 });
    const near = foe(sim, 3, 0);
    const hurt = hurtUnits(sim, vanguard);
    cast(sim, vanguard, 'challenge');
    expect(near.statuses.get(SUNDERED.id)?.stacks).toBe(5);
    expect(hurt.has(near)).toBe(true);
  });

  it('Phalanx covers allies behind the wall and lets the formation advance at half speed', () => {
    const run = (ids: string[]): number => {
      const { sim, vanguard, bearer } = vanguardWith(ids, { x: 3, z: 0 });
      const soldier = foe(sim, 6, 0);
      cast(sim, vanguard, 'shieldWall');
      const hp = bearer.hp;
      soldier.hit(bearer, { kind: DamageKind.Physical, range: Range.Melee, flat: 60, ratio: 100 });
      if (ids.length > 0) {
        expect(vanguard.statuses.get(SHIELD_WALL.id)?.def.slow).toBe(0.5);
      }
      return hp - bearer.hp;
    };
    expect(run([])).toBeGreaterThan(0);
    expect(run(['phalanx'])).toBe(0);
  });

  it('Reflect sends blocked blows back for their own damage plus 50 + 5r%', () => {
    const { sim, vanguard } = vanguardWith('shieldReflect', { x: 10, z: 0 });
    vanguard.angle = 0;
    const soldier = foe(sim, 11, 0);
    soldier.hp = 1e6;
    cast(sim, vanguard, 'shieldWall');
    const back = damageTo(sim, vanguard, soldier);
    // The blow as it reaches the wall
    let before = 0;
    sim.on(SimEvents.UnitDamage, DamagePriority.Reduce, (event) => {
      if (event.target === vanguard) {
        before = event.value;
      }
    });
    soldier.hit(vanguard, { kind: DamageKind.Physical, fixed: 40 });
    expect(before).toBeGreaterThan(0);
    expect(back).toHaveLength(1);
    expect(back[0]).toBe(
      Math.floor(before * (1 + (50 + 5 * rankOf(vanguard, 'shieldWall')) / 100)),
    );
  });

  it('Counterblow casts Crush on a melee attacker the wall blocks, once per enemy per wall', () => {
    const { sim, vanguard } = vanguardWith('counterblow', { x: 10, z: 0 });
    vanguard.angle = 0;
    const soldier = foe(sim, 11, 0);
    soldier.hp = 1e6;
    cast(sim, vanguard, 'shieldWall');
    const mana = vanguard.mana;
    const crushes = damageTo(sim, vanguard, soldier);
    soldier.hit(vanguard, { kind: DamageKind.Physical, range: Range.Melee, flat: 40, ratio: 100 });
    expect(crushes).toHaveLength(1);
    soldier.hit(vanguard, { kind: DamageKind.Physical, range: Range.Melee, flat: 40, ratio: 100 });
    expect(crushes).toHaveLength(1);
    expect(vanguard.mana).toBe(mana);
  });

  it('Rift lays 5 discs of chasm that Petrify the enemies on it', () => {
    const { sim, vanguard } = vanguardWith('rift', { x: 0, z: 0 });
    const target = foe(sim, 1, 0);
    const far = foe(sim, 8, 0);
    cast(sim, vanguard, 'crush', target);
    expect(sim.zones.filter((z) => z.kind === 'rift')).toHaveLength(5);
    expect(sim.zones.every((z) => z.kind !== 'rift' || z.blocks === true)).toBe(true);
    sim.run(1.2);
    expect(far.statuses.has(PETRIFY.id)).toBe(true);
    sim.run(6);
    expect(sim.zones.some((z) => z.kind === 'rift')).toBe(false);
  });

  it('Stone Coffin keeps a Petrified target as a wall for 8 s, then bursts for 300%', () => {
    const { sim, vanguard } = vanguardWith('stoneCoffin', { x: 0, z: 0 });
    const target = foe(sim, 1, 0);
    target.hp = 1e6;
    target.addStatus(PETRIFY, vanguard, 1);
    const blows = damageTo(sim, vanguard, target);
    cast(sim, vanguard, 'crush', target);
    expect(blows).toHaveLength(1);
    expect(target.statuses.get(PETRIFY.id)!.remaining).toBeGreaterThan(5);
    sim.run(8.5);
    expect(blows).toHaveLength(2);
    expect(blows[1]).toBeGreaterThan(blows[0] * 2);
  });

  it('Tremor repeats Crush, free, on every stunned, rooted or Petrified enemy within 8 tiles', () => {
    const { sim, vanguard } = vanguardWith('tremor', { x: 0, z: 0 });
    const target = foe(sim, 1, 0);
    const pinned = foe(sim, 6, 0);
    const free = foe(sim, 6, 2);
    pinned.addStatus(STUN, vanguard, 5);
    const hurt = hurtUnits(sim, vanguard);
    const mana = vanguard.mana;
    cast(sim, vanguard, 'crush', target);
    expect(hurt.has(pinned)).toBe(true);
    expect(hurt.has(free)).toBe(false);
    expect(mana - vanguard.mana).toBeLessThanOrEqual(10);
  });

  it('holds all 3 legendaries of a spell at once', () => {
    const { vanguard } = vanguardWith(['oathbound', 'bulldoze', 'holdTheLine']);
    expect(countOf(vanguard, 'bulldoze')).toBe(1);
    expect(cannotPick(vanguard, upgrade('vgRam'))).toBeNull();
  });
});

describe('the common and elite lines', () => {
  it('stacks cooldown and mana lines off what is left, never reaching 0', () => {
    const { vanguard } = vanguardWith([
      'vgQuickGuard',
      'vgQuickGuard',
      'vgQuickerGuard',
      'vgLightStep',
    ]);
    const s = spell(vanguard, 'intercept');
    expect(s.cooldown).toBeCloseTo(8 * 0.9 ** 2 * 0.8, 6);
    expect(s.cost).toBeCloseTo(8 * 0.9, 6);
    const crush = vanguardWith(['vgQuickBlow', 'vgCheapBlow', 'vgCheapBlow']).vanguard;
    expect(spell(crush, 'crush').cooldown).toBeCloseTo(6 * 0.9, 6);
    expect(spell(crush, 'crush').cost).toBeCloseTo(10 * 0.81, 6);
    const roar = vanguardWith(['vgQuickRoar']).vanguard;
    expect(spell(roar, 'challenge').cooldown).toBeCloseTo(9 * 0.9, 6);
    const brace = vanguardWith(['vgQuickBrace']).vanguard;
    expect(spell(brace, 'shieldWall').cooldown).toBeCloseTo(12 * 0.9, 6);
  });

  it('Long Stride and Longer Stride add their reach together', () => {
    const wants = (ids: string[]): boolean => {
      const { sim, vanguard, bearer } = vanguardWith(ids);
      vanguard.x = 4 + 0.5 * rankOf(vanguard, 'intercept') + 1.3;
      threat(sim, bearer);
      return spell(vanguard, 'intercept').wants(vanguard, null, sim);
    };
    expect(wants([])).toBe(false);
    expect(wants(['vgLongStride'])).toBe(false);
    expect(wants(['vgLongerStride'])).toBe(false);
    expect(wants(['vgLongerStride', 'vgLongStride'])).toBe(true);
  });

  it('the roar lines add taunt time and radius to Challenge', () => {
    const taunted = (ids: string[], gap: number): number => {
      const { sim, vanguard } = vanguardWith(ids, { x: 0, z: 0 });
      const near = foe(sim, gap, 0);
      cast(sim, vanguard, 'challenge');
      return near.statuses.get(TAUNTED.id)?.remaining ?? 0;
    };
    // Past the base 3 tiles: only the radius lines reach it
    expect(taunted([], 3.5)).toBe(0);
    expect(taunted(['vgLoudRoar', 'vgLouderRoar'], 3.5)).toBeGreaterThan(0);
    // Inside: the time lines lengthen it
    expect(taunted(['vgLongRoar', 'vgLongerRoar'], 2)).toBeGreaterThan(taunted([], 2) + 0.8);
  });

  it('Firm Stance and Firmer Stance add seconds to the wall', () => {
    const wall = (ids: string[]): number => {
      const { sim, vanguard } = vanguardWith(ids);
      cast(sim, vanguard, 'shieldWall');
      return vanguard.statuses.get(SHIELD_WALL.id)!.remaining;
    };
    expect(wall(['vgFirmStance', 'vgFirmStance', 'vgFirmerStance'])).toBeCloseTo(wall([]) + 1, 1);
  });

  it('Warded Face and Sealed Face stop more of the magic the wall lets through', () => {
    const taken = (ids: string[]): number => {
      const { sim, vanguard } = vanguardWith(ids, { x: 10, z: 0 });
      vanguard.angle = 0;
      const soldier = foe(sim, 11, 0);
      cast(sim, vanguard, 'shieldWall');
      const seen = damageTo(sim, soldier, vanguard);
      soldier.hit(vanguard, { kind: DamageKind.Magical, flat: 100, ratio: 100 });
      return seen[0] ?? 0;
    };
    const base = taken([]);
    expect(base).toBeGreaterThan(0);
    expect(taken(['vgWardedFace'])).toBeLessThan(base);
    // Both lines in one cut: 5 + 10 points, not a second cut on the first
    // The cut rounds down once, so allow 1 off
    expect(
      Math.abs(taken(['vgWardedFace', 'vgSealedFace']) - base * (1 - 2 * 0.15)),
    ).toBeLessThanOrEqual(1);
    expect(
      taken(['vgSealedFace', 'vgSealedFace', 'vgSealedFace', 'vgSealedFace', 'vgSealedFace']),
    ).toBe(0);
  });

  it('the Crush lines grow its damage and its Earth buildup', () => {
    const hit = (ids: string[]): { damage: number; earth: number } => {
      const { sim, vanguard } = vanguardWith(ids, { x: 0, z: 0 });
      const target = foe(sim, 1, 0);
      target.hp = 1e6;
      const seen = damageTo(sim, vanguard, target);
      cast(sim, vanguard, 'crush', target);
      return { damage: seen[0], earth: target.buildup.get(PETRIFY.id) ?? 0 };
    };
    const base = hit([]);
    const heavy = hit(['vgHeavyBlow', 'vgHeavierBlow', 'vgStoneWeight', 'vgStoneMass']);
    expect(heavy.damage).toBeGreaterThan(base.damage);
    expect(heavy.earth).toBeGreaterThan(base.earth);
    expect(crushRatio(1)).toBe(150);
  });

  it('keeps the damage lines and the legendary-only lines out until their legendary', () => {
    const { vanguard } = vanguardWith(null);
    expect(cannotPick(vanguard, upgrade('vgRam'))).toBe('Needs Bulldoze first.');
    expect(cannotPick(vanguard, upgrade('vgWatchful'))).toBe('Needs Oathbound first.');
    expect(cannotPick(vanguard, upgrade('vgDeepRift'))).toBe('Needs Rift first.');
    expect(cannotPick(vanguard, upgrade('vgHeavyBlow'))).toBeNull();
    const held = vanguardWith(['bulldoze', 'shieldReflect', 'brokenRanks', 'oathbound', 'rift']);
    for (const id of [
      'vgRam',
      'vgBatteringRam',
      'vgRebound',
      'vgHardRebound',
      'vgRankBreaker',
      'vgWatchful',
      'vgDeepRift',
    ]) {
      expect(cannotPick(held.vanguard, upgrade(id)), id).toBeNull();
    }
  });

  it('the lines that grow a legendary number do: Ram, Deep Rift', () => {
    const bulldozed = (ids: string[]): number => {
      const { sim, vanguard, bearer } = vanguardWith(['bulldoze', ...ids]);
      threat(sim, bearer);
      const through = foe(sim, 1, 0.3);
      through.hp = 1e6;
      const seen = damageTo(sim, vanguard, through);
      cast(sim, vanguard, 'intercept');
      return seen[0];
    };
    expect(bulldozed(['vgRam', 'vgBatteringRam'])).toBeGreaterThan(bulldozed([]));
    const rift = vanguardWith(['rift', 'vgDeepRift', 'vgDeepRift'], { x: 0, z: 0 });
    const target = foe(rift.sim, 1, 0);
    cast(rift.sim, rift.vanguard, 'crush', target);
    expect(rift.sim.zones.find((z) => z.kind === 'rift')!.life).toBeGreaterThan(7);
  });

  it("Counterblow's Crush also repeats through Tremor and lays a Rift", () => {
    const { sim, vanguard } = vanguardWith(['counterblow', 'tremor', 'rift'], { x: 10, z: 0 });
    vanguard.angle = 0;
    const soldier = foe(sim, 11, 0);
    soldier.hp = 1e6;
    const pinned = foe(sim, 15, 0);
    pinned.addStatus(STUN, vanguard, 5);
    cast(sim, vanguard, 'shieldWall');
    const hurt = hurtUnits(sim, vanguard);
    soldier.hit(vanguard, { kind: DamageKind.Physical, range: Range.Melee, flat: 40, ratio: 100 });
    expect(hurt.has(pinned)).toBe(true);
    expect(sim.zones.filter((z) => z.kind === 'rift')).toHaveLength(5);
  });

  it('Cowed deepens the damage cut of Whole Field by 3 points', () => {
    const { sim, vanguard } = vanguardWith(['wholeField', 'vgCowed']);
    const far = foe(sim, 5, 0);
    cast(sim, vanguard, 'challenge');
    const seen = damageTo(sim, far, vanguard);
    blow(far, vanguard, 100);
    expect(seen).toEqual([72]);
  });

  it('Watchful widens the watch of Oathbound by 0.6 tiles', () => {
    const fires = (ids: string[]): boolean => {
      const { sim, vanguard, bearer } = vanguardWith(['oathbound', ...ids]);
      const soldier = threat(sim, bearer);
      vanguard.x = soldier.x + 6.3;
      soldier.swing = 0;
      soldier.swingTarget = bearer;
      sim.run(0.1);
      return vanguard.x < 0;
    };
    expect(fires([])).toBe(false);
    expect(fires(['vgWatchful'])).toBe(true);
  });

  it('Rally Point widens the hold of the banner by 0.8 tiles', () => {
    const radius = (ids: string[]): number => {
      const { sim, vanguard } = vanguardWith(['standard', ...ids], { x: 1, z: 0 });
      foe(sim, 7, 0);
      cast(sim, vanguard, 'challenge');
      return sim.zones.find((z) => z.kind === 'banner')!.r;
    };
    expect(radius(['vgRallyPoint']) - radius([])).toBeCloseTo(0.8, 6);
  });

  it('Wide Line lets Phalanx cover an ally 0.4 tiles farther', () => {
    const lost = (ids: string[]): number => {
      const { sim, vanguard, bearer } = vanguardWith(['phalanx', ...ids], { x: 4.2, z: 0 });
      const soldier = foe(sim, 8, 0);
      cast(sim, vanguard, 'shieldWall');
      const hp = bearer.hp;
      soldier.hit(bearer, { kind: DamageKind.Physical, range: Range.Melee, flat: 60, ratio: 100 });
      return hp - bearer.hp;
    };
    expect(lost([])).toBeGreaterThan(0);
    expect(lost(['vgWideLine'])).toBe(0);
  });

  it('Rebound and Hard Rebound add to the damage Reflect sends back', () => {
    const back = (ids: string[]): number => {
      const { sim, vanguard } = vanguardWith(['shieldReflect', ...ids], { x: 10, z: 0 });
      vanguard.angle = 0;
      const soldier = foe(sim, 11, 0);
      soldier.hp = 1e6;
      cast(sim, vanguard, 'shieldWall');
      const sent = damageTo(sim, vanguard, soldier);
      soldier.hit(vanguard, { kind: DamageKind.Physical, fixed: 40 });
      return sent[0];
    };
    expect(back(['vgRebound', 'vgHardRebound'])).toBeGreaterThan(back([]));
  });

  it('Rank Breaker adds to the Earth damage of Broken Ranks', () => {
    const hit = (ids: string[]): number => {
      const { sim, vanguard } = vanguardWith(['brokenRanks', ...ids], { x: 2, z: 0 });
      const near = foe(sim, 3, 0);
      near.hp = 1e6;
      const seen = damageTo(sim, vanguard, near);
      cast(sim, vanguard, 'challenge');
      return seen[0];
    };
    expect(hit(['vgRankBreaker', 'vgRankBreaker'])).toBeGreaterThan(hit([]));
  });

  it('Tomb Burst adds to the burst of Stone Coffin', () => {
    const burst = (ids: string[]): number => {
      const { sim, vanguard } = vanguardWith(['stoneCoffin', ...ids], { x: 0, z: 0 });
      const target = foe(sim, 1, 0);
      target.hp = 1e6;
      target.addStatus(PETRIFY, vanguard, 1);
      const blows = damageTo(sim, vanguard, target);
      cast(sim, vanguard, 'crush', target);
      sim.run(8.5);
      return blows[1];
    };
    expect(burst(['vgTombBurst'])).toBeGreaterThan(burst([]));
  });
});
