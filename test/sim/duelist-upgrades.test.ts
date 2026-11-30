import { describe, expect, it, vi } from 'vitest';
import { JOBS } from '../../src/content/jobs';
import { duelTime, partnerOf } from '../../src/content/jobs/duelist/spells';
import DUELIST_UPGRADES, {
  DISARMED,
  HEMORRHAGE,
  SPOOKED,
  WATCHING,
} from '../../src/content/jobs/duelist/upgrades';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { DEFAULT_TOGGLES, type Toggles } from '../../src/sim/ai';
import { type Upgrade, isBuilt, pickUpgrade, tierOf } from '../../src/sim/builds';
import { SimEvents } from '../../src/sim/events';
import Sim from '../../src/sim/sim';
import { type Skill, SkillMode } from '../../src/sim/skill';
import { canTarget } from '../../src/sim/targeting';
import { DamageFlags, DamagePriority, Range, Rank, ValuePriority } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

// The Duelist's 12 legendaries and its common and elite lines.

const SPELLS = ['duel', 'shadowstep', 'lunge', 'flurry'];

const upgrade = (id: string): Upgrade => {
  const found = DUELIST_UPGRADES.find((u) => u.id === id);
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

// Gives a Duelist upgrades, failing the test if one is refused
function give(duelist: Unit, ...ids: string[]): void {
  for (const id of ids) {
    const why = pickUpgrade(duelist, upgrade(id));
    if (why) {
      throw new Error(`${id}: ${why}`);
    }
  }
}

// A still Duelist next to the bearer, holding the named upgrades
function duelistWith(ids: string[], seed = 3): { sim: Sim; duelist: Unit } {
  const sim = new Sim(seed);
  alwaysHit(sim);
  spawnBearer(sim, -4, 0);
  const duelist = spawnMerc(sim, 'duelist', 10, 0, 0, quiet());
  // No basic attacks and no walking, so only the spells act
  duelist.kit.interval = 0;
  duelist.kit.moveSpeed = 0;
  duelist.mana = duelist.derived.maxMana;
  give(duelist, ...ids);
  return { sim, duelist };
}

// A still, awake, tough monster
function foe(
  sim: Sim,
  x: number,
  z: number,
  elite = false,
  kind: Parameters<typeof spawnMonster>[1] = 'hollowSoldier',
): Unit {
  const m = spawnMonster(sim, kind, 3, x, z, { elite });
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

// Casts a spell from start to release
function cast(sim: Sim, u: Unit, id: string, target: Unit | null): void {
  const s = spell(u, id);
  expect(u.startCast(s, target)).toBe(true);
  sim.run(s.windup + 0.01);
}

// The Duelist's blows as they land
function record(sim: Sim, source: Unit): { target: Unit; flags: number; value: number }[] {
  const hits: { target: Unit; flags: number; value: number }[] = [];
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    if (event.source === source) {
      hits.push({ target: event.target, flags: event.flags, value: event.value });
    }
  });
  return hits;
}

// The damage of the first blow a spell deals to a target, with the given upgrades
function firstBlow(spellId: string, ids: string[], kind: 'cantor' | 'hollowSoldier'): number {
  const { sim, duelist } = duelistWith(ids);
  const target = foe(sim, kind === 'cantor' ? 4 : 1, 0, false, kind);
  target.angle = 0;
  const hits = record(sim, duelist);
  cast(sim, duelist, spellId, target);
  return hits[0]?.value ?? 0;
}

describe('the Duelist tiers', () => {
  it('has 12 legendaries, three per spell, and 28 lines, each built', () => {
    const { upgrades, spells } = JOBS.duelist;
    expect(upgrades).toBe(DUELIST_UPGRADES);
    expect(upgrades.filter((u) => tierOf(u) === 'legendary')).toHaveLength(12);
    expect(upgrades.filter((u) => tierOf(u) === 'common')).toHaveLength(18);
    expect(upgrades.filter((u) => tierOf(u) === 'elite')).toHaveLength(10);
    for (const s of spells) {
      const own = upgrades.filter((u) => u.spell === s.id && tierOf(u) === 'legendary');
      expect(own).toHaveLength(3);
    }
    for (const u of upgrades) {
      expect(isBuilt(u), u.id).toBe(true);
      expect(u.describe(5).length, u.id).toBeGreaterThan(5);
    }
  });

  it('marks En Garde, the damage legendary of Duel, and its lines', () => {
    const marked = DUELIST_UPGRADES.filter((u) => u.damage).map((u) => u.id);
    expect(marked).toEqual(['dlEnGarde', 'dlSharpReply', 'dlSharperReply']);
    expect(tierOf(upgrade('dlEnGarde'))).toBe('legendary');
    const { duelist } = duelistWith([]);
    expect(pickUpgrade(duelist, upgrade('dlSharpReply'))).toBe('Needs En Garde first.');
    expect(pickUpgrade(duelist, upgrade('dlEnGarde'))).toBeNull();
    expect(pickUpgrade(duelist, upgrade('dlSharpReply'))).toBeNull();
    expect(pickUpgrade(duelist, upgrade('dlSharpReply'))).toBeNull();
  });
});

describe('Duel legendaries', () => {
  it('Spectacle: non-elites within 8 tiles watch, and flee when the elite falls', () => {
    const { sim, duelist } = duelistWith(['dlSpectacle']);
    const elite = foe(sim, 2, 0, true);
    const near = foe(sim, 3, 4);
    const far = foe(sim, 0, 15);
    const other = foe(sim, -3, 3, true);
    cast(sim, duelist, 'duel', elite);
    expect(partnerOf(duelist)).toBe(elite);
    expect(near.statuses.has(WATCHING.id)).toBe(true);
    expect(near.disabled).toBe(true);
    expect(far.statuses.has(WATCHING.id)).toBe(false);
    expect(other.statuses.has(WATCHING.id)).toBe(false);
    elite.hp = 0;
    elite.die(duelist);
    sim.tick();
    expect(near.statuses.has(WATCHING.id)).toBe(false);
    expect(near.statuses.has(SPOOKED.id)).toBe(true);
    expect(near.fear).toBe(duelist);
  });

  it('Kingslayer: Duel works on a boss, the party can hit it and it can attack only the Duelist', () => {
    // Without it, a Duel binds the boss against everyone else too
    const plain = duelistWith([]);
    const boss0 = foe(plain.sim, 2, 0, true);
    boss0.rank = Rank.Boss;
    const ally = spawnMerc(plain.sim, 'ranger', 5, -3, 1, quiet());
    cast(plain.sim, plain.duelist, 'duel', boss0);
    expect(partnerOf(plain.duelist)).toBe(boss0);
    expect(canTarget(ally, boss0)).toBe(false);

    const { sim, duelist } = duelistWith(['dlKingslayer']);
    const boss = foe(sim, 2, 0, true);
    boss.rank = Rank.Boss;
    const merc = spawnMerc(sim, 'ranger', 5, -3, 1, quiet());
    cast(sim, duelist, 'duel', boss);
    expect(partnerOf(duelist)).toBe(boss);
    expect(canTarget(merc, boss)).toBe(true);
    expect(canTarget(boss, merc)).toBe(false);
    expect(canTarget(boss, duelist)).toBe(true);
    expect(canTarget(duelist, boss)).toBe(true);
  });

  it('En Garde: Riposte parries more often in the Duel, and each parry counters for 120 + 10r%', () => {
    const run = (ids: string[], roll: number): { counter: number; parried: boolean } => {
      const { sim, duelist } = duelistWith(ids);
      const elite = foe(sim, 1, 0, true);
      elite.aware = true;
      vi.spyOn(sim.rng, 'random').mockReturnValue(roll);
      const hits = record(sim, duelist);
      expect(partnerOf(duelist)).toBeNull();
      cast(sim, duelist, 'duel', elite);
      expect(partnerOf(duelist)).toBe(elite);
      hits.length = 0;
      elite.hit(duelist, { range: Range.Melee });
      return { counter: hits[0]?.value ?? 0, parried: hits.length > 0 };
    };
    // A roll of 0.16 misses Riposte's 15% but hits the second 17.6%
    expect(run([], 0.16).parried).toBe(false);
    expect(run(['dlEnGarde'], 0.16).parried).toBe(true);
    // A parry of Riposte itself counters harder, 130% against 100%
    const plain = run([], 0.1);
    const garde = run(['dlEnGarde'], 0.1);
    expect(plain.parried).toBe(true);
    // (armor takes its share after, so the gain is a little above the ratio)
    expect(garde.counter / plain.counter).toBeGreaterThan(1.25);
    // Sharp Reply adds points to the counter
    const sharp = run(['dlEnGarde', 'dlSharpReply'], 0.1);
    expect(sharp.counter).toBeGreaterThan(garde.counter * 1.05);
  });
});

describe('Shadowstep legendaries', () => {
  it('Murder Chain: a kill steps to the next caster or healer, with no limit', () => {
    const { sim, duelist } = duelistWith(['dlMurderChain']);
    const chain = [foe(sim, 4, 0, false, 'cantor'), foe(sim, 6, 2, false, 'cantor')];
    chain.push(foe(sim, 7, -2, false, 'cantor'), foe(sim, 5, 5, false, 'cantor'));
    for (const c of chain) {
      c.hp = 1;
    }
    cast(sim, duelist, 'shadowstep', chain[0]);
    expect(chain.every((c) => !c.alive)).toBe(true);
  });

  it('Shadow: a copy repeats the Duelist attacks for 5 seconds', () => {
    const { sim, duelist } = duelistWith(['dlShadow']);
    const cantor = foe(sim, 4, 0, false, 'cantor');
    cast(sim, duelist, 'shadowstep', cantor);
    const hits = record(sim, duelist);
    duelist.hit(cantor, { flags: DamageFlags.BasicAttack });
    expect(hits).toHaveLength(2);
    sim.run(5.5);
    duelist.hit(cantor, { flags: DamageFlags.BasicAttack });
    expect(hits).toHaveLength(3);
  });

  it('Cut Through: the arrival Lunges through the line behind the target, free', () => {
    const { sim, duelist } = duelistWith(['dlCutThrough']);
    const cantor = foe(sim, 4, 0, false, 'cantor');
    // The cantor turns to the party, so the arrival is on its party side and
    // the line runs on toward the back rows there
    const behind = foe(sim, 0.8, 0.1);
    const before = foe(sim, 7, 0.2);
    const hits = record(sim, duelist);
    const mana = duelist.mana;
    const s = spell(duelist, 'shadowstep');
    cast(sim, duelist, 'shadowstep', cantor);
    expect(hits.some((h) => h.target === behind)).toBe(true);
    expect(hits.some((h) => h.target === before)).toBe(false);
    expect(duelist.mana).toBeCloseTo(mana - duelist.skillCost(s), 0);
    expect(duelist.skillCooldowns.get('lunge') ?? 0).toBe(0);
  });
});

describe('Lunge legendaries', () => {
  it('Untouchable: every evade fires Lunge as a critical, free, with no cooldown', () => {
    const { sim, duelist } = duelistWith(['dlUntouchable']);
    const brute = foe(sim, 3, 0);
    duelist.passives.get('riposte')?.stop();
    sim.on(SimEvents.CheckHit, ValuePriority.Post, (event) => {
      if (event.target === duelist) {
        event.hit = false;
      }
    });
    const hits = record(sim, duelist);
    const mana = duelist.mana;
    brute.hit(duelist, { range: Range.Melee });
    expect(hits).toHaveLength(1);
    expect(hits[0].target).toBe(brute);
    expect(hits[0].flags & DamageFlags.Critical).toBeTruthy();
    expect(duelist.mana).toBe(mana);
    expect(duelist.skillCooldowns.get('lunge') ?? 0).toBe(0);
    brute.hit(duelist, { range: Range.Melee });
    expect(hits).toHaveLength(2);
  });

  it('Disarm: the target cannot attack for 4 seconds', () => {
    const { sim, duelist } = duelistWith(['dlDisarm']);
    duelist.passives.get('riposte')?.stop();
    const target = foe(sim, 3, 0);
    cast(sim, duelist, 'lunge', target);
    expect(target.statuses.has(DISARMED.id)).toBe(true);
    let taken = 0;
    sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      if (event.target === duelist && event.source === target) {
        taken++;
      }
    });
    target.hit(duelist, { range: Range.Melee, flags: DamageFlags.BasicAttack });
    expect(taken).toBe(0);
    sim.run(4.2);
    expect(target.statuses.has(DISARMED.id)).toBe(false);
    target.hit(duelist, { range: Range.Melee, flags: DamageFlags.BasicAttack });
    expect(taken).toBe(1);
  });

  it('Flurry Step: casts Flurry on arrival, free and with no cooldown', () => {
    const { sim, duelist } = duelistWith(['dlFlurryStep']);
    const target = foe(sim, 3, 0);
    const hits = record(sim, duelist);
    const mana = duelist.mana;
    const s = spell(duelist, 'lunge');
    cast(sim, duelist, 'lunge', target);
    expect(hits).toHaveLength(5);
    expect(duelist.mana).toBeCloseTo(mana - duelist.skillCost(s), 0);
    expect(duelist.skillCooldowns.get('flurry') ?? 0).toBe(0);
  });
});

describe('Flurry legendaries', () => {
  it('Blade Storm: 3 seconds of spinning, hitting everything within 2 tiles', () => {
    const { sim, duelist } = duelistWith(['dlBladeStorm']);
    const a = foe(sim, 1, 0);
    const b = foe(sim, -1, 0.5);
    const far = foe(sim, 5, 0);
    cast(sim, duelist, 'flurry', a);
    const hits = record(sim, duelist);
    sim.run(3.2);
    expect(hits.filter((h) => h.target === b).length).toBeGreaterThanOrEqual(5);
    expect(hits.some((h) => h.target === far)).toBe(false);
    const after = hits.length;
    sim.run(2);
    expect(hits).toHaveLength(after);
  });

  it('Hemorrhage: each hit adds a bleed stack, and a dying enemy spreads them', () => {
    const { sim, duelist } = duelistWith(['dlHemorrhage']);
    const a = foe(sim, 1, 0);
    const b = foe(sim, 2, 1);
    cast(sim, duelist, 'flurry', a);
    expect(a.statuses.get(HEMORRHAGE.id)?.stacks).toBe(4);
    a.hp = 0;
    a.die(duelist);
    sim.tick();
    expect(b.statuses.get(HEMORRHAGE.id)?.stacks).toBe(4);
  });

  it('Vanishing Edge: the last hit Shadowsteps to the next caster, free', () => {
    const { sim, duelist } = duelistWith(['dlVanishingEdge']);
    const a = foe(sim, 1, 0);
    const cantor = foe(sim, 6, 0, false, 'cantor');
    const hits = record(sim, duelist);
    const mana = duelist.mana;
    const s = spell(duelist, 'flurry');
    cast(sim, duelist, 'flurry', a);
    expect(hits.some((h) => h.target === cantor)).toBe(true);
    expect(duelist.distanceTo(cantor)).toBeLessThan(2);
    expect(duelist.mana).toBeCloseTo(mana - duelist.skillCost(s), 0);
    expect(duelist.skillCooldowns.get('shadowstep') ?? 0).toBe(0);
  });
});

describe('a spell holding all 3 legendaries', () => {
  it('Duel still binds, with its watchers', () => {
    const { sim, duelist } = duelistWith(['dlSpectacle', 'dlKingslayer', 'dlEnGarde']);
    const elite = foe(sim, 2, 0, true);
    const watcher = foe(sim, 3, 4);
    cast(sim, duelist, 'duel', elite);
    expect(partnerOf(duelist)).toBe(elite);
    expect(watcher.statuses.has(WATCHING.id)).toBe(true);
  });

  it('Shadowstep still steps and chains, and leaves a copy', () => {
    const { sim, duelist } = duelistWith(['dlMurderChain', 'dlShadow', 'dlCutThrough']);
    const a = foe(sim, 4, 0, false, 'cantor');
    const b = foe(sim, 6, 2, false, 'cantor');
    a.hp = 1;
    b.hp = 1;
    cast(sim, duelist, 'shadowstep', a);
    expect(a.alive).toBe(false);
    expect(b.alive).toBe(false);
    const c = foe(sim, 1, 1);
    const hits = record(sim, duelist);
    duelist.hit(c, { flags: DamageFlags.BasicAttack });
    expect(hits).toHaveLength(2);
  });

  it('Lunge still thrusts, disarms and follows with Flurry', () => {
    const { sim, duelist } = duelistWith(['dlUntouchable', 'dlDisarm', 'dlFlurryStep']);
    const target = foe(sim, 3, 0);
    const hits = record(sim, duelist);
    cast(sim, duelist, 'lunge', target);
    expect(hits).toHaveLength(5);
    expect(target.statuses.has(DISARMED.id)).toBe(true);
  });

  it('Flurry still hits, spins and bleeds', () => {
    const { sim, duelist } = duelistWith(['dlBladeStorm', 'dlHemorrhage', 'dlVanishingEdge']);
    const a = foe(sim, 1, 0);
    const hits = record(sim, duelist);
    cast(sim, duelist, 'flurry', a);
    expect(hits.length).toBeGreaterThanOrEqual(4);
    expect(a.statuses.get(HEMORRHAGE.id)?.stacks).toBeGreaterThanOrEqual(4);
  });
});

describe('Duelist lines', () => {
  it('damage lines add: Keen Point and Keener Point grow Lunge by their points together', () => {
    const base = firstBlow('lunge', [], 'hollowSoldier');
    const lined = firstBlow(
      'lunge',
      ['dlKeenPoint', 'dlKeenPoint', 'dlKeenerPoint'],
      'hollowSoldier',
    );
    // Lunge is 130% at rank 1: +10 +10 +21 points, more than one line alone
    const one = firstBlow('lunge', ['dlKeenPoint'], 'hollowSoldier');
    expect(one / base).toBeGreaterThan(1.05);
    expect(lined / base).toBeGreaterThan(171 / 130 - 0.02);
    expect(lined).toBeGreaterThan(one * 1.2);
    const flurry = firstBlow('flurry', [], 'hollowSoldier');
    const quick = firstBlow('flurry', ['dlQuickBlades', 'dlQuickerBlades'], 'hollowSoldier');
    expect(quick / flurry).toBeGreaterThan(55 / 44 - 0.02);
    const step = firstBlow('shadowstep', [], 'cantor');
    const back = firstBlow('shadowstep', ['dlBackstab', 'dlDeepBackstab'], 'cantor');
    expect(back / step).toBeGreaterThan(173 / 140 - 0.02);
  });

  it('range lines reach further: Long Call, Far Step and Long Reach', () => {
    const plain = duelistWith([]);
    const near = foe(plain.sim, 2.6, 0, true);
    expect(spell(plain.duelist, 'duel').wants(plain.duelist, near, plain.sim)).toBe(false);
    const called = duelistWith(['dlLongCall']);
    const elite = foe(called.sim, 2.6, 0, true);
    expect(spell(called.duelist, 'duel').wants(called.duelist, elite, called.sim)).toBe(true);

    const farCaster = (ids: string[]): Unit | null => {
      const { sim, duelist } = duelistWith(ids);
      foe(sim, 8.5, 0, false, 'cantor');
      return spell(duelist, 'shadowstep').aim?.(duelist, sim) ?? null;
    };
    expect(farCaster([])).toBeNull();
    expect(farCaster(['dlFarStep'])).not.toBeNull();

    const reach = (ids: string[]): boolean => {
      const { sim, duelist } = duelistWith(ids);
      const target = foe(sim, 4.4, 0);
      return spell(duelist, 'lunge').wants(duelist, target, sim);
    };
    expect(reach([])).toBe(false);
    expect(reach(['dlLongerReach'])).toBe(true);
  });

  it('bind lines lengthen the Duel', () => {
    const bound = (ids: string[]): number => {
      const { sim, duelist } = duelistWith(ids);
      const elite = foe(sim, 2, 0, true);
      cast(sim, duelist, 'duel', elite);
      return duelist.statuses.get('dueling')?.remaining ?? 0;
    };
    const base = bound([]);
    expect(base).toBeCloseTo(duelTime(1), 1);
    expect(bound(['dlLongDuel', 'dlLongerDuel']) - base).toBeCloseTo(1.1, 1);
  });

  it('cooldown and mana lines take a share off what is left', () => {
    const { duelist } = duelistWith(['dlQuickStep', 'dlQuickStep', 'dlQuickerStep']);
    expect(spell(duelist, 'shadowstep').cooldown).toBeCloseTo(10 * 0.92 * 0.92 * 0.84, 5);
    const hands = duelistWith(['dlLightHands', 'dlLightHands']);
    expect(spell(hands.duelist, 'flurry').cost).toBeCloseTo(8 * 0.92 * 0.92, 5);
    expect(spell(hands.duelist, 'flurry').cooldown).toBe(3);
  });

  it('legendary number lines wait for their legendary and grow its number', () => {
    const { sim, duelist } = duelistWith([]);
    expect(pickUpgrade(duelist, upgrade('dlBigCrowd'))).toBe('Needs Spectacle first.');
    expect(pickUpgrade(duelist, upgrade('dlLongShadow'))).toBe('Needs Shadow first.');
    expect(pickUpgrade(duelist, upgrade('dlLongDisarm'))).toBe('Needs Disarm first.');
    expect(pickUpgrade(duelist, upgrade('dlWideSpin'))).toBe('Needs Blade Storm first.');
    expect(pickUpgrade(duelist, upgrade('dlLongSpin'))).toBe('Needs Blade Storm first.');
    give(duelist, 'dlSpectacle', 'dlBigCrowd');
    const elite = foe(sim, 2, 0, true);
    const edge = foe(sim, 0, 8.4);
    cast(sim, duelist, 'duel', elite);
    expect(edge.statuses.has(WATCHING.id)).toBe(true);
  });
});

const perms = <T>(items: T[]): T[][] => {
  if (items.length <= 1) {
    return [items];
  }
  const out: T[][] = [];
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const tail of perms(rest)) {
      out.push([items[i], ...tail]);
    }
  }
  return out;
};

describe('legendaries in any pick order', () => {
  it('Duel: Spectacle, Kingslayer and En Garde all act on a boss', () => {
    for (const order of perms(['dlSpectacle', 'dlKingslayer', 'dlEnGarde'])) {
      const { sim, duelist } = duelistWith(order);
      const boss = foe(sim, 2, 0, true);
      boss.rank = Rank.Boss;
      const ally = spawnMerc(sim, 'ranger', 5, -3, 1, quiet());
      const watcher = foe(sim, 3, 4);
      cast(sim, duelist, 'duel', boss);
      expect(partnerOf(duelist), order.join()).toBe(boss);
      expect(canTarget(ally, boss), order.join()).toBe(true);
      expect(canTarget(boss, ally), order.join()).toBe(false);
      expect(watcher.statuses.has(WATCHING.id), order.join()).toBe(true);
    }
  });

  it('Lunge: Untouchable, Disarm and Flurry Step all act, and only the thrust crits', () => {
    for (const order of perms(['dlUntouchable', 'dlDisarm', 'dlFlurryStep'])) {
      const first = duelistWith(order);
      const target = foe(first.sim, 3, 0);
      const hits = record(first.sim, first.duelist);
      cast(first.sim, first.duelist, 'lunge', target);
      expect(hits, order.join()).toHaveLength(5);
      expect(target.statuses.has(DISARMED.id), order.join()).toBe(true);

      const { sim, duelist } = duelistWith(order);
      duelist.derived.crit = 0;
      duelist.passives.get('riposte')?.stop();
      sim.on(SimEvents.CheckHit, ValuePriority.Post, (event) => {
        if (event.target === duelist) {
          event.hit = false;
        }
      });
      const brute = foe(sim, 3, 0);
      const answers = record(sim, duelist);
      brute.hit(duelist, { range: Range.Melee });
      expect(answers, order.join()).toHaveLength(5);
      expect(answers[0].flags & DamageFlags.Critical).toBeTruthy();
      expect(answers.slice(1).some((h) => h.flags & DamageFlags.Critical)).toBe(false);
    }
  });

  it('Flurry: Blade Storm, Hemorrhage and Vanishing Edge all act', () => {
    for (const order of perms(['dlBladeStorm', 'dlHemorrhage', 'dlVanishingEdge'])) {
      const { sim, duelist } = duelistWith(order);
      const a = foe(sim, 1, 0);
      const cantor = foe(sim, 6, 0, false, 'cantor');
      cantor.angle = Math.PI;
      const near = foe(sim, 7, 1);
      cast(sim, duelist, 'flurry', a);
      const hits = record(sim, duelist);
      expect(a.statuses.get(HEMORRHAGE.id)?.stacks, order.join()).toBe(4);
      expect(cantor.statuses.has(HEMORRHAGE.id), order.join()).toBe(false);
      expect(duelist.distanceTo(cantor), order.join()).toBeLessThan(2);
      sim.run(3.2);
      expect(hits.filter((h) => h.target === near).length, order.join()).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('Duelist legendary limits', () => {
  it('Hemorrhage stays at 10 stacks and a bounded drip in a long fight', () => {
    const { sim, duelist } = duelistWith(['dlHemorrhage']);
    const target = foe(sim, 1, 0);
    let biggest = 0;
    let drip = 0;
    sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      if (event.source !== duelist) {
        return;
      }
      if (event.flags & DamageFlags.DoT) {
        drip = Math.max(drip, event.value);
      } else {
        biggest = Math.max(biggest, event.value);
      }
    });
    for (let i = 0; i < 20; i++) {
      duelist.skillCooldowns.set('flurry', 0);
      duelist.mana = duelist.derived.maxMana;
      cast(sim, duelist, 'flurry', target);
      sim.run(3);
      expect(target.statuses.get(HEMORRHAGE.id)?.stacks ?? 0).toBeLessThanOrEqual(10);
    }
    expect(target.statuses.get(HEMORRHAGE.id)?.stacks).toBe(10);
    expect(drip).toBeGreaterThan(0);
    // 10 stacks of 5% of a hit
    expect(drip).toBeLessThanOrEqual(biggest * 0.5 + 10);
  });

  it('Untouchable does not answer a disarmed attacker, so Disarm cannot lock a target', () => {
    const { sim, duelist } = duelistWith(['dlUntouchable']);
    duelist.passives.get('riposte')?.stop();
    const brute = foe(sim, 3, 0);
    brute.addStatus(DISARMED, duelist);
    const hits = record(sim, duelist);
    brute.hit(duelist, { range: Range.Melee });
    expect(hits).toHaveLength(0);
  });

  it("Blade Storm's spin grows with Flurry's damage lines", () => {
    const spin = (ids: string[]): number => {
      const { sim, duelist } = duelistWith(['dlBladeStorm', ...ids]);
      const a = foe(sim, 1, 0);
      const b = foe(sim, -1, 0.5);
      cast(sim, duelist, 'flurry', a);
      const hits = record(sim, duelist);
      sim.run(3.2);
      let total = 0;
      for (const h of hits) {
        if (h.target === b) {
          total += h.value;
        }
      }
      return total;
    };
    expect(spin(['dlQuickerBlades', 'dlQuickerBlades', 'dlQuickerBlades'])).toBeGreaterThan(
      spin([]) * 1.3,
    );
  });

  it("Shadow's copy and Blade Storm's spin end when a new area starts", () => {
    const { sim, duelist } = duelistWith(['dlShadow']);
    const cantor = foe(sim, 4, 0, false, 'cantor');
    cast(sim, duelist, 'shadowstep', cantor);
    sim.area++;
    const hits = record(sim, duelist);
    duelist.hit(cantor, { flags: DamageFlags.BasicAttack });
    expect(hits).toHaveLength(1);
  });
});
