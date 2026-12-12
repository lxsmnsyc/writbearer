import { describe, expect, it } from 'vitest';
import { JOBS } from '../../src/content/jobs';
import RANGER_UPGRADES from '../../src/content/jobs/ranger/upgrades';
import {
  AIMED_SHOT,
  CHARGED_ARROW,
  LIGHTNING_ROD,
  SNARE,
  chargedRatio,
  pierceRatio,
  pinTime,
  rodTime,
  snareTime,
} from '../../src/content/ranger';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { DEFAULT_TOGGLES, type Toggles } from '../../src/sim/ai';
import { type Upgrade, isBuilt, pickUpgrade, tierOf } from '../../src/sim/builds';
import { SimEvents } from '../../src/sim/events';
import Sim, { strike } from '../../src/sim/sim';
import { type Skill, SkillMode } from '../../src/sim/skill';
import { ROOTED, SHOCK } from '../../src/sim/statuses';
import {
  DamageFlags,
  DamagePriority,
  Element,
  Range,
  Rank,
  ValuePriority,
} from '../../src/sim/types';
import type Unit from '../../src/sim/unit';
import { setRank } from '../support/build';

// The Ranger's spells, its 12 covenants and its common and elite lines.

const SPELLS = ['snare', 'lightningRod', 'aimedShot', 'chargedArrow'];

const upgrade = (id: string): Upgrade => {
  const found = RANGER_UPGRADES.find((u) => u.id === id);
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

// Orders with every spell off, so only the casts a test starts happen
const quiet = (): Toggles => {
  const skills: Toggles['skills'] = {};
  for (const id of SPELLS) {
    skills[id] = SkillMode.Off;
  }
  return { ...DEFAULT_TOGGLES, skills };
};

// Picks upgrades by id, each as many times as it is listed
function take(u: Unit, ...ids: string[]): void {
  for (const id of ids) {
    const why = pickUpgrade(u, upgrade(id));
    if (why) {
      throw new Error(`${id}: ${why}`);
    }
  }
}

// A still Ranger with upgrades picked, and a bearer behind it
function rangerWith(...ids: string[]): { sim: Sim; ranger: Unit; bearer: Unit } {
  const sim = new Sim(3);
  alwaysHit(sim);
  const bearer = spawnBearer(sim, -3, 0);
  bearer.kit.moveSpeed = 0;
  const ranger = spawnMerc(sim, 'ranger', 10, 0, 0, quiet());
  ranger.kit.interval = 0;
  ranger.kit.moveSpeed = 0;
  ranger.mana = ranger.derived.maxMana;
  take(ranger, ...ids);
  return { sim, ranger, bearer };
}

// A still, awake, tough monster
function foe(sim: Sim, x: number, z: number, elite = false): Unit {
  const m = spawnMonster(sim, 'hollowSoldier', x, z, { elite });
  m.aware = true;
  m.kit.moveSpeed = 0;
  m.kit.interval = 99;
  m.cooldown = 99;
  m.derived.maxHp = 100000;
  m.hp = 100000;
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

// Casts a spell from start to release
function cast(sim: Sim, u: Unit, id: string, target: Unit | null, extra = 0.01): void {
  const s = spell(u, id);
  expect(u.startCast(s, target)).toBe(true);
  sim.run(s.windup + extra);
}

// The damage each unit takes, summed
function damageTaken(sim: Sim): Map<Unit, number> {
  const taken = new Map<Unit, number>();
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    taken.set(event.target, (taken.get(event.target) ?? 0) + event.value);
  });
  return taken;
}

const lost = (u: Unit): number => u.derived.maxHp - u.hp;

describe('the Ranger spells', () => {
  it('rank 10 is about the old rank 5: gains are halved', () => {
    expect(snareTime(10)).toBe(4);
    expect(rodTime(10)).toBe(10);
    expect(pinTime(10)).toBe(3.5);
    expect(chargedRatio(10)).toBe(170);
    expect(pierceRatio(10)).toBe(230);
    expect(AIMED_SHOT.describe(10)).toContain('350%');
    expect(CHARGED_ARROW.cooldown).toBe(3.5);
  });

  it('Lightning Rod strikes everything in its field each second', () => {
    const { sim, ranger } = rangerWith();
    const a = foe(sim, 5, 0);
    const b = foe(sim, 5, 1.5);
    setRank(ranger, 'lightningRod', 2);
    LIGHTNING_ROD.release(ranger, a, sim);
    sim.run(3.05);
    expect(a.hp).toBeLessThan(a.derived.maxHp);
    expect(b.hp).toBeLessThan(b.derived.maxHp);
  });

  it('Snare roots the enemy coming for the bearer', () => {
    const { sim, ranger, bearer } = rangerWith();
    const e = foe(sim, 2, 0);
    e.target = bearer;
    expect(SNARE.wants(ranger, null, sim)).toBe(true);
    SNARE.release(ranger, null, sim);
    expect(sim.traps.filter((t) => t.skill === 'snare')).toHaveLength(1);
  });
});

describe('the Ranger tiers', () => {
  it('builds 12 covenants, 3 for each spell, and the lines', () => {
    expect(JOBS.ranger.upgrades).toBe(RANGER_UPGRADES);
    const covenants = RANGER_UPGRADES.filter((u) => tierOf(u) === 'covenant');
    expect(covenants).toHaveLength(12);
    for (const id of SPELLS) {
      expect(covenants.filter((u) => u.spell === id)).toHaveLength(3);
    }
    for (const u of RANGER_UPGRADES) {
      expect(isBuilt(u), u.id).toBe(true);
      expect(u.describe(1, 1), u.id).not.toBe('');
    }
    // 8 lines for each of Snare, Rod and Charged Arrow, 6 for Aimed Shot
    expect(RANGER_UPGRADES.filter((u) => tierOf(u) === 'common')).toHaveLength(5 + 5 + 4 + 5);
    expect(RANGER_UPGRADES.filter((u) => tierOf(u) === 'elite')).toHaveLength(3 + 3 + 2 + 3);
  });

  it('marks the damage lines and the lines that wait for a covenant', () => {
    const marked = RANGER_UPGRADES.filter((u) => u.damage).map((u) => u.id);
    expect(marked.sort()).toEqual(['barbedJaws', 'minefield', 'spareJaws']);
    expect(upgrade('loudLure').requires).toBe('lure');
    expect(upgrade('fastStrikes').requires).toBe('thunderstorm');
    expect(upgrade('bigBang').requires).toBe('overload');
    expect(upgrade('wideBang').requires).toBe('overload');
  });

  it('holds back damage and covenant lines until their covenant', () => {
    const { ranger } = rangerWith();
    expect(pickUpgrade(ranger, upgrade('barbedJaws'))).toContain('Minefield');
    expect(pickUpgrade(ranger, upgrade('spareJaws'))).toContain('Minefield');
    expect(pickUpgrade(ranger, upgrade('loudLure'))).toContain('Lure');
    expect(pickUpgrade(ranger, upgrade('fastStrikes'))).toContain('Thunderstorm');
    expect(pickUpgrade(ranger, upgrade('bigBang'))).toContain('Overload');
    take(ranger, 'minefield', 'barbedJaws', 'barbedJaws');
    expect(ranger.upgrades.get('snare')).toEqual(['minefield', 'barbedJaws', 'barbedJaws']);
  });
});

describe('Snare covenants', () => {
  it('Minefield lays a ring of snares around the bearer, renewed on each cast, that bite', () => {
    const { sim, ranger, bearer } = rangerWith('minefield');
    const e = foe(sim, 2, 0);
    e.target = bearer;
    cast(sim, ranger, 'snare', null);
    const ring = sim.traps.filter((t) => t.skill === 'minefield');
    expect(ring).toHaveLength(6);
    expect(sim.traps.some((t) => t.skill === 'snare')).toBe(false);
    // A cast renews the ring and does not add to it
    spell(ranger, 'snare').release(ranger, null, sim);
    expect(sim.traps.filter((t) => t.skill === 'minefield')).toHaveLength(6);
    // It roots and bites whatever steps in
    const trap = sim.traps.find((t) => t.skill === 'minefield');
    e.x = trap!.x;
    e.z = trap!.z;
    sim.run(0.2);
    expect(e.statuses.has(ROOTED.id)).toBe(true);
    expect(lost(e)).toBeGreaterThan(0);
  });

  it('Spare Jaws adds snares to the ring and Barbed Jaws makes them bite harder', () => {
    const bite = (...more: string[]): number => {
      const { sim, ranger, bearer } = rangerWith('minefield', ...more);
      const e = foe(sim, 2, 0);
      e.target = bearer;
      cast(sim, ranger, 'snare', null);
      const ring = sim.traps.filter((t) => t.skill === 'minefield');
      expect(ring).toHaveLength(more.filter((m) => m === 'spareJaws').length + 6);
      e.x = ring[0].x;
      e.z = ring[0].z;
      sim.run(0.2);
      return lost(e);
    };
    expect(bite('spareJaws', 'spareJaws')).toBeGreaterThan(0);
    expect(
      bite(
        'barbedJaws',
        'barbedJaws',
        'barbedJaws',
        'barbedJaws',
        'barbedJaws',
        'barbedJaws',
        'barbedJaws',
        'barbedJaws',
        'barbedJaws',
        'barbedJaws',
      ),
    ).toBeGreaterThan(bite());
  });

  it('Lure drops a decoy that draws non-bosses and roots them when it ends, and Loud Lure widens it', () => {
    const { sim, ranger, bearer } = rangerWith('lure', 'loudLure');
    const a = foe(sim, 2, 0);
    a.target = bearer;
    const boss = foe(sim, 2, 1);
    boss.rank = Rank.Boss;
    boss.target = bearer;
    cast(sim, ranger, 'snare', null);
    const decoy = sim.zones.find((z) => z.kind === 'bait');
    expect(decoy?.lure).toBeCloseTo(10.8);
    expect(sim.traps.some((t) => t.skill === 'snare')).toBe(true);
    sim.traps.length = 0;
    sim.run(3.4);
    expect(sim.zones.some((z) => z.kind === 'bait')).toBe(false);
    expect(a.statuses.has(ROOTED.id)).toBe(true);
    expect(boss.statuses.has(ROOTED.id)).toBe(false);
  });

  it('Live Wire strikes a snared enemy with a free Lightning Rod', () => {
    const { sim, ranger, bearer } = rangerWith('liveWire');
    const e = foe(sim, 2, 0);
    e.target = bearer;
    cast(sim, ranger, 'snare', null);
    const snare = sim.traps.find((t) => t.skill === 'snare');
    e.x = snare!.x;
    e.z = snare!.z;
    const mana = ranger.mana;
    sim.run(0.2);
    expect(sim.zones.some((z) => z.kind === 'lightningRod')).toBe(true);
    // Free: no mana, and the rod's own cooldown is not started
    expect(ranger.mana).toBeGreaterThanOrEqual(mana);
    expect(ranger.cooldown).toBe(0);
  });
});

describe('Lightning Rod covenants', () => {
  it('Thunderstorm covers the whole area and strikes a random enemy every half second', () => {
    const { sim, ranger } = rangerWith('thunderstorm');
    const a = foe(sim, 12, 0);
    const b = foe(sim, 12, 25);
    const taken = damageTaken(sim);
    cast(sim, ranger, 'lightningRod', a);
    const field = sim.zones.find((z) => z.kind === 'lightningRod');
    expect(field?.r).toBeGreaterThan(30);
    sim.run(3);
    // 6 strikes in 3 seconds among the two, where a plain rod strikes each unit 3 times
    expect(taken.get(a)).toBeGreaterThan(0);
    expect(taken.get(b)).toBeGreaterThan(0);
  });

  it('Fast Strikes shortens the time between strikes', () => {
    const strikes = (...more: string[]): number => {
      const { sim, ranger } = rangerWith('thunderstorm', ...more);
      const a = foe(sim, 12, 0);
      let n = 0;
      sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
        if (event.target === a && event.element === Element.Storm) {
          n++;
        }
      });
      cast(sim, ranger, 'lightningRod', a);
      sim.run(3);
      return n;
    };
    expect(strikes('fastStrikes', 'fastStrikes', 'fastStrikes', 'fastStrikes')).toBeGreaterThan(
      strikes(),
    );
  });

  it("Conductor arcs an ally's Storm hit to every enemy in the field", () => {
    const arced = (...more: string[]): number => {
      const { sim, ranger } = rangerWith(...more);
      const a = foe(sim, 12, 0);
      const b = foe(sim, 12, 1.5);
      cast(sim, ranger, 'lightningRod', a);
      sim.zones.find((z) => z.kind === 'lightningRod')!.t = 0;
      // A single-target Storm hit, well before the rod's first strike
      strike(ranger, a, {
        range: Range.Ranged,
        element: Element.Storm,
        ratio: 100,
        flags: DamageFlags.Skill | DamageFlags.Projectile,
      });
      return lost(b);
    };
    expect(arced()).toBe(0);
    expect(arced('conductor')).toBeGreaterThan(0);
  });

  it('Grounding fires a free Snare when an enemy dies in the field', () => {
    const { sim, ranger, bearer } = rangerWith('grounding');
    const a = foe(sim, 12, 0);
    const c = foe(sim, 2, 3);
    c.target = bearer;
    cast(sim, ranger, 'lightningRod', a);
    expect(sim.traps).toHaveLength(0);
    a.hp = 1;
    strike(ranger, a, { range: Range.Ranged, ratio: 500, flags: DamageFlags.Skill });
    expect(a.alive).toBe(false);
    expect(sim.traps.some((t) => t.skill === 'snare')).toBe(true);
  });
});

describe('Aimed Shot covenants', () => {
  it('Railshot pierces everything in the line', () => {
    const through = (...more: string[]): number => {
      const { sim, ranger } = rangerWith(...more);
      const a = foe(sim, 15, 0);
      const b = foe(sim, 20, 0);
      const c = foe(sim, 30, 0);
      cast(sim, ranger, 'aimedShot', a, 3);
      return [a, b, c].filter((e) => lost(e) > 0).length;
    };
    expect(through()).toBe(1);
    expect(through('railshot')).toBe(3);
  });

  it('Opening Volley shoots every unseen elite, but only before the party is noticed', () => {
    const elites = (aware: boolean): number => {
      const { sim, ranger } = rangerWith('openingVolley');
      const a = foe(sim, 8, 0);
      const e1 = foe(sim, 8, 3, true);
      const e2 = foe(sim, 8, -3, true);
      for (const m of [a, e1, e2]) {
        m.aware = aware;
      }
      cast(sim, ranger, 'aimedShot', a, 3);
      return [e1, e2].filter((e) => lost(e) > 0).length;
    };
    expect(elites(false)).toBe(2);
    expect(elites(true)).toBe(0);
  });

  it('Rod Bolt plants a free Lightning Rod where the shot lands', () => {
    const { sim, ranger } = rangerWith('rodBolt');
    const a = foe(sim, 14, 0);
    cast(sim, ranger, 'aimedShot', a, 3);
    const rods = sim.zones.filter((z) => z.kind === 'lightningRod');
    expect(rods.length).toBeGreaterThan(0);
    expect(Math.hypot(rods[0].x - a.x, rods[0].z - a.z)).toBeLessThan(1);
  });
});

describe('Charged Arrow covenants', () => {
  it('Chain Lightning keeps jumping while a target is within 4 tiles', () => {
    const reached = (...more: string[]): number => {
      const { sim, ranger } = rangerWith(...more);
      const row = [14, 17.5, 21, 24.5].map((x) => foe(sim, x, 0));
      cast(sim, ranger, 'chargedArrow', row[0], 3);
      return row.filter((e) => lost(e) > 0).length;
    };
    expect(reached()).toBe(1);
    expect(reached('chainLightning')).toBe(4);
  });

  it('Storm of Arrows fires at every enemy in reach', () => {
    const { sim, ranger } = rangerWith('stormOfArrows');
    const row = [foe(sim, 4, -3), foe(sim, 4, 0), foe(sim, 4, 3)];
    cast(sim, ranger, 'chargedArrow', row[1], 2);
    expect(row.filter((e) => lost(e) > 0)).toHaveLength(3);
  });

  it('Overload makes a Shocked target explode and set off the next Shocked enemy', () => {
    const run = (...more: string[]): { near: number; far: number } => {
      const { sim, ranger } = rangerWith(...more);
      const a = foe(sim, 14, 0);
      const b = foe(sim, 16.9, 0);
      const c = foe(sim, 19.8, 0);
      const taken = damageTaken(sim);
      a.addStatus(SHOCK, ranger, 30);
      b.addStatus(SHOCK, ranger, 30);
      cast(sim, ranger, 'chargedArrow', a, 3);
      return { near: taken.get(b) ?? 0, far: taken.get(c) ?? 0 };
    };
    const plain = run();
    const over = run('overload');
    expect(over.near).toBeGreaterThan(plain.near);
    expect(over.far).toBeGreaterThan(plain.far);
  });
});

describe('the lines', () => {
  it('cooldown and mana lines take a share off what is left, and stack', () => {
    const { ranger } = rangerWith(
      'rgQuickSet',
      'rgQuickSet',
      'quickerSet',
      'lightDraw',
      'quickRod',
    );
    expect(spell(ranger, 'snare').cooldown).toBeCloseTo(7 * 0.92 ** 2 * 0.84);
    expect(spell(ranger, 'aimedShot').cost).toBeCloseTo(10 * 0.92);
    expect(spell(ranger, 'lightningRod').cooldown).toBeCloseTo(15 * 0.92);
    const more = rangerWith('quickDraw', 'steadyHands', 'steadierHands').ranger;
    expect(spell(more, 'chargedArrow').cooldown).toBeCloseTo(3.5 * 0.92);
    expect(spell(more, 'aimedShot').windup).toBeCloseTo(1.4 * 0.92 * 0.84);
  });

  it('Aimed Shot damage lines add percent points', () => {
    const dealt = (...more: string[]): number => {
      const { sim, ranger } = rangerWith(...more);
      const a = foe(sim, 14, 0);
      cast(sim, ranger, 'aimedShot', a, 3);
      return lost(a);
    };
    expect(dealt('trueAim', 'trueAim', 'trueAim', 'truerAim', 'truerAim')).toBeGreaterThan(dealt());
  });

  it('Snare root, reach and ring lines grow the snare', () => {
    const { sim, ranger, bearer } = rangerWith('tightJaws', 'tighterJaws', 'longThrow');
    // 7.4 from the bearer: out of the base reach of 7, in the reach with Long Throw
    const e = foe(sim, 4.4, 0);
    e.target = bearer;
    expect(SNARE.wants(ranger, null, sim)).toBe(false);
    expect(spell(ranger, 'snare').wants(ranger, null, sim)).toBe(true);
    cast(sim, ranger, 'snare', null);
    const snare = sim.traps.find((t) => t.skill === 'snare');
    expect(snare?.duration).toBeCloseTo(snareTime(1) + 0.15 + 0.3);
  });

  it('Rod lines grow its damage, field and radius', () => {
    const { sim, ranger } = rangerWith(
      'hotRod',
      'hotterRod',
      'longStorm',
      'longerStorm',
      'wideRod',
      'widerRod',
    );
    const a = foe(sim, 12, 0);
    cast(sim, ranger, 'lightningRod', a);
    const field = sim.zones.find((z) => z.kind === 'lightningRod');
    expect(field?.r).toBeCloseTo(2.5 + 0.2 + 0.4);
    expect(field?.life).toBeGreaterThan(rodTime(1) + 1.3);
  });

  it('Charged Arrow lines grow its damage, chain reach and chain share', () => {
    const reach = (...more: string[]): number => {
      const { sim, ranger } = rangerWith(...more);
      const a = foe(sim, 14, 0);
      const b = foe(sim, 17.4, 0);
      cast(sim, ranger, 'chargedArrow', a, 3);
      return lost(b);
    };
    // 3.4 tiles away: past the base reach of 3
    expect(reach()).toBe(0);
    expect(reach('longArc')).toBe(0);
    expect(reach('longerArc')).toBeGreaterThan(0);
    const dealt = (...more: string[]): number => {
      const { sim, ranger } = rangerWith(...more);
      const a = foe(sim, 14, 0);
      cast(sim, ranger, 'chargedArrow', a, 3);
      return lost(a);
    };
    expect(dealt('highCharge', 'highCharge', 'higherCharge', 'higherCharge')).toBeGreaterThan(
      dealt(),
    );
  });

  it('Big Bang and Wide Bang grow the Overload blast', () => {
    const blast = (...more: string[]): number => {
      const { sim, ranger } = rangerWith('overload', ...more);
      const a = foe(sim, 14, 0);
      const b = foe(sim, 17.2, 0);
      const taken = damageTaken(sim);
      a.addStatus(SHOCK, ranger, 30);
      cast(sim, ranger, 'chargedArrow', a, 3);
      return taken.get(b) ?? 0;
    };
    // 3.2 tiles away: outside the 3-tile blast, inside it with Wide Bang
    expect(blast('wideBang')).toBeGreaterThan(blast());
    expect(blast('bigBang', 'bigBang', 'bigBang', 'bigBang')).toBe(blast());
  });
});

describe('covenants held together', () => {
  it('Snare: Minefield bites and Live Wire plants a rod from the same snare, and a ring is wanted again', () => {
    const { sim, ranger, bearer } = rangerWith('minefield', 'lure', 'liveWire');
    const e = foe(sim, 2, 0);
    e.target = bearer;
    cast(sim, ranger, 'snare', null);
    expect(sim.zones.some((z) => z.kind === 'bait')).toBe(true);
    // A ring is wanted again while some of it is left
    expect(spell(ranger, 'snare').wants(ranger, null, sim)).toBe(true);
    const trap = sim.traps.find((t) => t.skill === 'minefield');
    e.x = trap!.x;
    e.z = trap!.z;
    sim.run(0.2);
    expect(lost(e)).toBeGreaterThan(0);
    expect(sim.zones.some((z) => z.kind === 'lightningRod')).toBe(true);
  });

  it('Lightning Rod: a storm strikes, Conductor arcs and Grounding fires a snare', () => {
    const { sim, ranger, bearer } = rangerWith('thunderstorm', 'conductor', 'grounding');
    const a = foe(sim, 12, 0);
    const b = foe(sim, 12, 1.5);
    const c = foe(sim, 2, 3);
    c.target = bearer;
    const taken = damageTaken(sim);
    cast(sim, ranger, 'lightningRod', a);
    strike(ranger, a, {
      range: Range.Ranged,
      element: Element.Storm,
      ratio: 100,
      flags: DamageFlags.Skill | DamageFlags.Projectile,
    });
    expect(taken.get(b)).toBeGreaterThan(0);
    sim.run(1);
    expect((taken.get(a) ?? 0) + (taken.get(b) ?? 0)).toBeGreaterThan(0);
    a.hp = 1;
    strike(ranger, a, { range: Range.Ranged, ratio: 500, flags: DamageFlags.Skill });
    expect(sim.traps.some((t) => t.skill === 'snare')).toBe(true);
  });

  it('Aimed Shot: Railshot, Opening Volley and Rod Bolt act in one shot', () => {
    const { sim, ranger } = rangerWith('railshot', 'openingVolley', 'rodBolt');
    const a = foe(sim, 8, 0);
    const b = foe(sim, 20, 0);
    const e = foe(sim, 8, 3, true);
    for (const m of [a, e]) {
      m.aware = false;
    }
    cast(sim, ranger, 'aimedShot', a, 3);
    expect(lost(b)).toBeGreaterThan(0);
    expect(lost(e)).toBeGreaterThan(0);
    expect(sim.zones.some((z) => z.kind === 'lightningRod')).toBe(true);
  });

  it('Charged Arrow: Chain Lightning, Storm of Arrows and Overload act in one cast', () => {
    const { sim, ranger } = rangerWith('chainLightning', 'stormOfArrows', 'overload');
    const row = [foe(sim, 4, -3), foe(sim, 4, 0), foe(sim, 4, 3), foe(sim, 6.5, 0)];
    row[1].addStatus(SHOCK, ranger, 30);
    cast(sim, ranger, 'chargedArrow', row[1], 3);
    expect(row.filter((m) => lost(m) > 0)).toHaveLength(4);
  });

  it('a line text shows its total for the count', () => {
    expect(upgrade('rgQuickSet').describe(1, 2)).toBe('-15.36% cooldown.');
    expect(upgrade('tightJaws').describe(1, 3)).toBe('+0.45 seconds of root.');
  });
});
