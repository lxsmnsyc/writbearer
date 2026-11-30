import { describe, expect, it } from 'vitest';
import { EventPriority } from '../../src/core/event-emitter';
import { JOBS } from '../../src/content/jobs';
import SELLSWORD_UPGRADES, {
  GOLDEN_STEP,
  HOBBLE_ROOT,
  TURNCOAT_GOLD,
  goldenBonus,
} from '../../src/content/jobs/sellsword/upgrades';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { DEFAULT_TOGGLES, type Toggles } from '../../src/sim/ai';
import { type Upgrade, countOf, isBuilt, pickUpgrade, tierOf } from '../../src/sim/builds';
import { SimEvents } from '../../src/sim/events';
import Sim from '../../src/sim/sim';
import { type Skill, SkillMode } from '../../src/sim/skill';
import { BLIND, ROOTED, STUN, TAUNTED } from '../../src/sim/statuses';
import { TURNED_ID } from '../../src/sim/ai/turned';
import { DamageFlags, DamagePriority, ValuePriority } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

// The Sellsword's 12 legendaries and its common and elite lines.

const SPELLS = ['rush', 'pocketSand', 'hamstring', 'cleave'];

const upgrade = (id: string): Upgrade => {
  const found = SELLSWORD_UPGRADES.find((u) => u.id === id);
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

// Holds an upgrade `n` times
function pick(u: Unit, id: string, n = 1): void {
  for (let i = 0; i < n; i++) {
    expect(pickUpgrade(u, upgrade(id))).toBeNull();
  }
}

// A still Sellsword at (1, 0) holding some upgrades, next to the bearer at the origin
function sellswordWith(...ids: string[]): { sim: Sim; sword: Unit } {
  const sim = new Sim(5);
  alwaysHit(sim);
  spawnBearer(sim, 0, 0);
  const sword = spawnMerc(sim, 'sellsword', 10, 1, 0, quiet());
  sword.kit.interval = 0;
  sword.kit.moveSpeed = 0;
  sword.mana = sword.derived.maxMana;
  for (const id of ids) {
    pick(sword, id);
  }
  return { sim, sword };
}

// A still, awake, tough monster
function foe(
  sim: Sim,
  x: number,
  z: number,
  kind: Parameters<typeof spawnMonster>[1] = 'hollowSoldier',
): Unit {
  const m = spawnMonster(sim, kind, 3, x, z);
  m.aware = true;
  m.kit.moveSpeed = 0;
  m.kit.interval = 99;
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

const lost = (u: Unit): number => u.derived.maxHp - u.hp;

// Names the spells released through the event while `run` goes
function released(sim: Sim, run: () => void): string[] {
  const ids: string[] = [];
  const watch = (event: { skill: Skill }): void => {
    ids.push(event.skill.id);
  };
  sim.on(SimEvents.UnitSkillRelease, EventPriority.Post, watch);
  run();
  sim.off(SimEvents.UnitSkillRelease, EventPriority.Post, watch);
  return ids;
}

const blinded = (e: Unit): boolean =>
  e.statuses.has(BLIND.id) || (e.buildup.get(BLIND.id) ?? 0) > 0;

// Damage a spell does to a fresh target with the lines held
function damageWith(spellId: string, ids: string[]): number {
  const { sim, sword } = sellswordWith(...ids);
  const enemy = foe(sim, 2, 0);
  enemy.target = sim.bearer;
  spell(sword, spellId).release(sword, enemy, sim);
  return lost(enemy);
}

describe('the Sellsword build', () => {
  it('has 12 legendaries, 3 per spell, and every line of the Lines table, all built', () => {
    const { upgrades, spells } = JOBS.sellsword;
    expect(upgrades).toBe(SELLSWORD_UPGRADES);
    const legendaries = upgrades.filter((u) => tierOf(u) === 'legendary');
    expect(legendaries).toHaveLength(12);
    for (const s of spells) {
      expect(legendaries.filter((u) => u.spell === s.id)).toHaveLength(3);
    }
    expect(upgrades.filter((u) => tierOf(u) === 'common')).toHaveLength(20);
    expect(upgrades.filter((u) => tierOf(u) === 'elite')).toHaveLength(11);
    for (const u of upgrades) {
      expect(isBuilt(u), u.id).toBe(true);
      expect(u.describe(5, 2).length, u.id).toBeGreaterThan(5);
    }
  });

  it('marks Pocket Sand damage legendary and the lines that wait for it or another legendary', () => {
    expect(upgrade('grit').damage).toBe(true);
    expect(upgrade('coarseGrit').damage).toBe(true);
    expect(upgrade('sharpGrit').damage).toBe(true);
    expect(upgrade('bloodhound').requires).toBe('bloodrush');
    expect(upgrade('cheapCoin').requires).toBe('turncoat');
    expect(upgrade('wideHobble').requires).toBe('hobble');
    expect(upgrade('gilded').requires).toBe('goldenEdge');
    const sim = new Sim(1);
    spawnBearer(sim, 0, 0);
    const sword = spawnMerc(sim, 'sellsword', 10, 1, 0, quiet());
    expect(pickUpgrade(sword, upgrade('coarseGrit'))).not.toBeNull();
    expect(pickUpgrade(sword, upgrade('bloodhound'))).not.toBeNull();
    pick(sword, 'grit');
    expect(pickUpgrade(sword, upgrade('coarseGrit'))).toBeNull();
  });
});

describe('Rush legendaries', () => {
  it('Bloodrush Rushes each other enemy attacking an ally within 8 tiles', () => {
    const { sim, sword } = sellswordWith('bloodrush');
    const a = foe(sim, 3, 0);
    const b = foe(sim, -3, 0);
    const c = foe(sim, 0, 7);
    const idle = foe(sim, 0, -6);
    for (const e of [a, b, c]) {
      e.target = sim.bearer;
    }
    spell(sword, 'rush').release(sword, a, sim);
    expect(lost(a)).toBeGreaterThan(0);
    expect(lost(b)).toBeGreaterThan(0);
    expect(lost(c)).toBeGreaterThan(0);
    expect(lost(idle)).toBe(0);
  });

  it('Collar drags the target back to where the Sellsword started', () => {
    const { sim, sword } = sellswordWith('collar');
    const enemy = foe(sim, 5, 0);
    enemy.target = sim.bearer;
    spell(sword, 'rush').release(sword, enemy, sim);
    expect(lost(enemy)).toBeGreaterThan(0);
    expect(enemy.x).toBeCloseTo(1);
    expect(enemy.z).toBeCloseTo(0);
  });

  it('Dust Up (link) throws Pocket Sand at each side of the ring, free', () => {
    const { sim, sword } = sellswordWith('dustUp');
    const east = foe(sim, 3, 0);
    // The Rush lands the Sellsword west of the target, so the other one stands behind it
    const west = foe(sim, 0.8, 0);
    east.target = sim.bearer;
    const mana = sword.mana;
    const ids = released(sim, () => {
      spell(sword, 'rush').release(sword, east, sim);
    });
    expect(ids.filter((id) => id === 'pocketSand').length).toBeGreaterThanOrEqual(2);
    expect(blinded(east)).toBe(true);
    expect(blinded(west)).toBe(true);
    expect(sword.mana).toBe(mana);
    expect(sword.skillCooldowns.get('pocketSand') ?? 0).toBe(0);
  });
});

describe('Pocket Sand legendaries', () => {
  it('Blind Brawl turns a blinded enemy on the nearest unit, friend or foe', () => {
    const { sim, sword } = sellswordWith('blindBrawl');
    const blind = foe(sim, 12, 0);
    const mate = foe(sim, 13, 0);
    blind.kit.interval = 0.5;
    blind.kit.reach = 2;
    blind.addStatus(BLIND, sword, 5);
    sim.tick();
    expect(blind.statuses.get(TAUNTED.id)?.source).toBe(mate);
    for (let i = 0; i < 200; i++) {
      sim.tick();
    }
    expect(lost(mate)).toBeGreaterThan(0);
  });

  it('Turncoat pays gold and turns the Human with the most health for the area', () => {
    const { sim, sword } = sellswordWith('turncoat');
    sim.purse = { gold: 100 };
    const weak = foe(sim, 2, 0, 'penitent');
    const strong = foe(sim, 2.5, 0.2, 'penitent');
    weak.hp = 50;
    strong.hp = 90;
    spell(sword, 'pocketSand').release(sword, weak, sim);
    expect(strong.statuses.has(TURNED_ID)).toBe(true);
    expect(weak.statuses.has(TURNED_ID)).toBe(false);
    expect(sim.purse.gold).toBe(100 - TURNCOAT_GOLD);
    expect(strong.statuses.get(TURNED_ID)!.remaining).toBeGreaterThan(1000);
  });

  it('Turncoat does nothing without the gold', () => {
    const { sim, sword } = sellswordWith('turncoat');
    sim.purse = { gold: 1 };
    const human = foe(sim, 2, 0, 'penitent');
    spell(sword, 'pocketSand').release(sword, human, sim);
    expect(human.statuses.has(TURNED_ID)).toBe(false);
    expect(sim.purse.gold).toBe(1);
  });

  it('Grit (link, damage) slows and bleeds blinded enemies, and casts Hamstring free on the target', () => {
    const { sim, sword } = sellswordWith('grit');
    const enemy = foe(sim, 1.5, 0);
    enemy.addStatus(BLIND, sword, 5);
    const mana = sword.mana;
    const ids = released(sim, () => {
      spell(sword, 'pocketSand').release(sword, enemy, sim);
    });
    expect(ids).toContain('hamstring');
    expect(sword.mana).toBe(mana);
    expect(sword.skillCooldowns.get('hamstring') ?? 0).toBe(0);
    expect(enemy.statuses.has('hamstrung')).toBe(true);
    const before = lost(enemy);
    for (let i = 0; i < 80; i++) {
      sim.tick();
    }
    expect(lost(enemy)).toBeGreaterThan(before);
  });
});

describe('Hamstring legendaries', () => {
  it('Hobble slows every enemy within 3 tiles, and a second slow roots', () => {
    const { sim, sword } = sellswordWith('hobble');
    const main = foe(sim, 2, 0);
    const near = foe(sim, 3.5, 0);
    const far = foe(sim, 9, 0);
    spell(sword, 'hamstring').release(sword, main, sim);
    expect(main.statuses.has('hamstrung')).toBe(true);
    expect(near.statuses.has('hamstrung')).toBe(true);
    expect(far.statuses.has('hamstrung')).toBe(false);
    expect(main.statuses.has(ROOTED.id)).toBe(false);
    spell(sword, 'hamstring').release(sword, main, sim);
    expect(main.statuses.get(ROOTED.id)?.remaining).toBeCloseTo(HOBBLE_ROOT);
    expect(near.statuses.has(ROOTED.id)).toBe(true);
  });

  it('Tendon Cut keeps the slow for the rest of the area', () => {
    const { sim, sword } = sellswordWith('tendonCut');
    const enemy = foe(sim, 2, 0);
    spell(sword, 'hamstring').release(sword, enemy, sim);
    expect(enemy.statuses.get('hamstrung')!.remaining).toBeGreaterThan(1000);
  });

  it('Follow-through (link) casts Cleave on the target and its neighbors, free', () => {
    const { sim, sword } = sellswordWith('followThrough');
    const a = foe(sim, 2, 0);
    const b = foe(sim, 2, 0.5);
    const mana = sword.mana;
    const ids = released(sim, () => {
      spell(sword, 'hamstring').release(sword, a, sim);
    });
    expect(ids).toContain('cleave');
    expect(lost(b)).toBeGreaterThan(0);
    expect(sword.mana).toBe(mana);
    expect(sword.skillCooldowns.get('cleave') ?? 0).toBe(0);
  });
});

describe('Cleave legendaries', () => {
  it('Harvest casts Cleave again, free, when it kills', () => {
    const { sim, sword } = sellswordWith('harvest');
    const first = foe(sim, 1.8, 0);
    const second = foe(sim, 1.8, 0.4);
    first.hp = 1;
    const ids = released(sim, () => {
      spell(sword, 'cleave').release(sword, first, sim);
    });
    expect(first.alive).toBe(false);
    expect(ids).toContain('cleave');
    expect(lost(second)).toBeGreaterThan(0);
  });

  it('Harvest ignores a kill by another spell', () => {
    const { sim, sword } = sellswordWith('harvest');
    const first = foe(sim, 1.8, 0);
    first.hp = 1;
    const ids = released(sim, () => {
      spell(sword, 'hamstring').release(sword, first, sim);
    });
    expect(first.alive).toBe(false);
    expect(ids).not.toContain('cleave');
  });

  it('Golden Edge adds 1% damage per 100 gold to all its spells', () => {
    const plain = damageWith('hamstring', []);
    const { sim, sword } = sellswordWith('goldenEdge');
    sim.purse = { gold: 2000 };
    expect(goldenBonus(sword)).toBeCloseTo(20 * GOLDEN_STEP);
    const enemy = foe(sim, 2, 0);
    enemy.target = sim.bearer;
    spell(sword, 'hamstring').release(sword, enemy, sim);
    expect(lost(enemy)).toBeGreaterThan(plain * 1.1);
  });

  it('Opening (link) resets Rush when Cleave hits a blinded enemy', () => {
    const { sim, sword } = sellswordWith('opening');
    const enemy = foe(sim, 1.5, 0);
    sword.skillCooldowns.set('rush', 5);
    spell(sword, 'cleave').release(sword, enemy, sim);
    expect(sword.skillCooldowns.get('rush')).toBe(5);
    enemy.addStatus(BLIND, sword, 5);
    spell(sword, 'cleave').release(sword, enemy, sim);
    expect(sword.skillCooldowns.get('rush')).toBe(0);
  });
});

describe('common and elite lines', () => {
  it('a damage line adds points to the spell damage, and stacks', () => {
    const none = damageWith('rush', []);
    const one = damageWith('rush', ['hardCharge']);
    const elite = damageWith('rush', ['harderCharge']);
    expect(one).toBeGreaterThan(none);
    expect(elite).toBeGreaterThan(one);
    expect(damageWith('hamstring', ['deepCut'])).toBeGreaterThan(damageWith('hamstring', []));
    expect(damageWith('cleave', ['broadSwing'])).toBeGreaterThan(damageWith('cleave', []));
    const { sword } = sellswordWith('hardCharge');
    pick(sword, 'hardCharge', 2);
    expect(countOf(sword, 'hardCharge')).toBe(3);
  });

  it('a cooldown line takes a share off what is left, and never reaches 0', () => {
    const { sword } = sellswordWith();
    const base = spell(sword, 'rush').cooldown;
    pick(sword, 'quickCharge');
    expect(spell(sword, 'rush').cooldown).toBeCloseTo(base * 0.9);
    pick(sword, 'quickCharge', 30);
    expect(spell(sword, 'rush').cooldown).toBeGreaterThan(0);
  });

  it('a mana line takes a share off the cost', () => {
    const { sword } = sellswordWith();
    const base = spell(sword, 'cleave').cost;
    pick(sword, 'lightSwing', 2);
    expect(spell(sword, 'cleave').cost).toBeCloseTo(base * 0.81);
  });

  it('a stun line adds buildup to Rush', () => {
    const run = (ids: string[]): number => {
      const { sim, sword } = sellswordWith(...ids);
      const enemy = foe(sim, 2, 0);
      spell(sword, 'rush').release(sword, enemy, sim);
      return (enemy.buildup.get(STUN.id) ?? 0) + (enemy.statuses.has(STUN.id) ? 1000 : 0);
    };
    expect(run(['fullShoulder'])).toBeGreaterThan(run([]));
    expect(run(['shoulder'])).toBeGreaterThan(run([]));
  });

  it('a range line lets Rush reach past 6 tiles', () => {
    const { sim, sword } = sellswordWith('longerCharge');
    sword.x = -4;
    const enemy = foe(sim, 3, 0);
    enemy.target = sim.bearer;
    expect(spell(sword, 'rush').aim?.(sword, sim)).toBe(enemy);
    spell(sword, 'rush').release(sword, enemy, sim);
    expect(lost(enemy)).toBeGreaterThan(0);
    const base = sellswordWith();
    base.sword.x = -4;
    const far = foe(base.sim, 3, 0);
    far.target = base.sim.bearer;
    expect(spell(base.sword, 'rush').aim?.(base.sword, base.sim)).toBeNull();
  });

  it('Bloodhound widens Bloodrush only once Bloodrush is held', () => {
    const { sword } = sellswordWith();
    expect(pickUpgrade(sword, upgrade('bloodhound'))).not.toBeNull();
    pick(sword, 'bloodrush');
    pick(sword, 'bloodhound', 2);
    expect(countOf(sword, 'bloodhound')).toBe(2);
    const reach = upgrade('bloodrush').describe(1);
    expect(reach).toContain('8');
  });

  it('a blind line adds buildup, and a cone line reaches further', () => {
    const run = (ids: string[], x: number): number => {
      const { sim, sword } = sellswordWith(...ids);
      const enemy = foe(sim, x, 0);
      enemy.statuses.clear();
      spell(sword, 'pocketSand').release(sword, enemy, sim);
      return (enemy.buildup.get(BLIND.id) ?? 0) + (enemy.statuses.has(BLIND.id) ? 1000 : 0);
    };
    expect(run(['finerGrit'], 2.5)).toBeGreaterThan(run([], 2.5));
    expect(run(['fineGrit'], 2.5)).toBeGreaterThan(run([], 2.5));
    // 3.5 tiles from the Sellsword at x 1: past the 3-tile cone
    expect(run([], 4.5)).toBe(0);
    expect(run(['longerThrow', 'longSand'], 4.5)).toBeGreaterThan(0);
  });

  it('a slow line deepens the slow, and a time line lengthens it', () => {
    const slow = (ids: string[]): { slow: number; time: number } => {
      const { sim, sword } = sellswordWith(...ids);
      const enemy = foe(sim, 2, 0);
      spell(sword, 'hamstring').release(sword, enemy, sim);
      const s = enemy.statuses.get('hamstrung')!;
      return { slow: s.def.slow ?? 1, time: s.remaining };
    };
    const base = slow([]);
    expect(slow(['heavyDrag']).slow).toBeLessThan(slow(['drag']).slow);
    expect(slow(['drag']).slow).toBeLessThan(base.slow);
    expect(slow(['longerLimp']).time).toBeGreaterThan(slow(['longLimp']).time);
    expect(slow(['longLimp']).time).toBeGreaterThan(base.time);
  });

  it('an arc line brings in an enemy just past the old arc, within 3 targets', () => {
    const run = (ids: string[]): number => {
      const { sim, sword } = sellswordWith(...ids);
      const main = foe(sim, 2, 0);
      // About 70 degrees off the line to the main target: past 60, inside 72
      const side = foe(sim, 1 + 0.9 * Math.cos(1.22), 0.9 * Math.sin(1.22));
      sword.face(main);
      spell(sword, 'cleave').release(sword, main, sim);
      return lost(side);
    };
    expect(run([])).toBe(0);
    expect(run(['wideArc'])).toBeGreaterThan(0);
    expect(run(['widerArc'])).toBeGreaterThan(0);
  });

  it('Cheap Coin lowers the Turncoat price, Wide Hobble widens Hobble, Gilded raises Golden Edge', () => {
    const { sim, sword } = sellswordWith(
      'turncoat',
      'cheapCoin',
      'goldenEdge',
      'gilded',
      'hobble',
      'wideHobble',
    );
    sim.purse = { gold: 1000 };
    const human = foe(sim, 2, 0, 'penitent');
    spell(sword, 'pocketSand').release(sword, human, sim);
    expect(sim.purse.gold).toBe(1000 - Math.round(TURNCOAT_GOLD * 0.9));
    expect(goldenBonus(sword)).toBeCloseTo(9 * (GOLDEN_STEP + 0.001));
    const main = foe(sim, 2, 0.5);
    // 3.2 tiles from the target: past Hobble's 3, inside the 3.3 of one Wide Hobble
    const edge = foe(sim, 2, 3.7);
    spell(sword, 'hamstring').release(sword, main, sim);
    expect(edge.statuses.has('hamstrung')).toBe(true);
  });

  it('Coarse Grit and Sharp Grit raise the Grit bleed', () => {
    const bleed = (ids: string[]): number => {
      const { sim, sword } = sellswordWith('grit', ...ids);
      const enemy = foe(sim, 6, 0);
      enemy.addStatus(BLIND, sword, 10);
      let dealt = 0;
      sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
        if (event.target === enemy && (event.flags & DamageFlags.DoT) !== 0) {
          dealt += event.value;
        }
      });
      for (let i = 0; i < 100; i++) {
        sim.tick();
      }
      return dealt;
    };
    expect(bleed(['sharpGrit'])).toBeGreaterThan(bleed([]));
    expect(bleed(['coarseGrit'])).toBeGreaterThan(bleed([]));
  });
});

describe('lines of one number add, not take the larger', () => {
  it('Long and Longer Charge together reach 7.5 tiles', () => {
    const { sim, sword } = sellswordWith('longCharge', 'longerCharge');
    sword.x = -4.5;
    const enemy = foe(sim, 3, 0);
    enemy.target = sim.bearer;
    expect(spell(sword, 'rush').aim?.(sword, sim)).toBe(enemy);
    spell(sword, 'rush').release(sword, enemy, sim);
    expect(lost(enemy)).toBeGreaterThan(0);
  });

  it('Long and Longer Throw reach 3.8 tiles and blind a near enemy once', () => {
    const buildup = (ids: string[], x: number): number => {
      const { sim, sword } = sellswordWith(...ids);
      const enemy = foe(sim, x, 0);
      spell(sword, 'pocketSand').release(sword, enemy, sim);
      return (enemy.buildup.get(BLIND.id) ?? 0) + (enemy.statuses.has(BLIND.id) ? 1000 : 0);
    };
    expect(buildup(['longSand', 'longerThrow'], 4.8)).toBeGreaterThan(0);
    // 3.2 tiles out: one throw's buildup, not two
    expect(buildup(['longSand', 'longerThrow'], 4.2)).toBe(45);
    // Fine Grit's buildup reaches the longer cone too
    expect(buildup(['longerThrow', 'fineGrit'], 4.5)).toBeGreaterThan(
      buildup(['longerThrow'], 4.5),
    );
  });

  it('Wide and Wider Arc hit an enemy at 90 degrees, and an enemy at 70 once', () => {
    const run = (ids: string[], radians: number): number => {
      const { sim, sword } = sellswordWith(...ids);
      const main = foe(sim, 2, 0);
      const side = foe(sim, 1 + 0.9 * Math.cos(radians), 0.9 * Math.sin(radians));
      sword.face(main);
      spell(sword, 'cleave').release(sword, main, sim);
      return lost(side);
    };
    expect(run(['wideArc'], 1.5)).toBe(0);
    expect(run(['wideArc', 'widerArc'], 1.5)).toBeGreaterThan(0);
    expect(run(['wideArc', 'widerArc'], 1.22)).toBe(run(['wideArc'], 1.22));
  });

  it('Hard and Harder Charge equal three Hard Charges', () => {
    expect(damageWith('rush', ['hardCharge', 'harderCharge'])).toBe(
      damageWith('rush', ['hardCharge', 'hardCharge', 'hardCharge']),
    );
  });

  it('a linked Cleave inside Cleave gets its own factor once', () => {
    const run = (ids: string[]): number => {
      const { sim, sword } = sellswordWith('harvest', ...ids);
      const first = foe(sim, 1.8, 0);
      const second = foe(sim, 1.8, 0.4);
      first.hp = 1;
      spell(sword, 'cleave').release(sword, first, sim);
      return lost(second);
    };
    const plain = run([]);
    const one = run(['broadSwing']);
    expect(one).toBeGreaterThan(plain);
    expect(one).toBeLessThan(plain * 1.2 * 1.2);
  });

  it("Grit's slow carries Heavy Drag, and Hamstring still casts on a gritted enemy", () => {
    const slowOf = (ids: string[]): number => {
      const { sim, sword } = sellswordWith('grit', ...ids);
      const enemy = foe(sim, 6, 0);
      enemy.addStatus(BLIND, sword, 10);
      sim.tick();
      return enemy.statuses.get('gritted')?.def.slow ?? 1;
    };
    expect(slowOf(['heavyDrag'])).toBeLessThan(slowOf([]));
    const { sim, sword } = sellswordWith('grit');
    const enemy = foe(sim, 1.5, 0);
    enemy.addStatus(BLIND, sword, 10);
    sim.tick();
    expect(spell(sword, 'hamstring').wants(sword, enemy, sim)).toBe(true);
  });

  it('Tendon Cut does not stop Hamstring being cast again', () => {
    const { sim, sword } = sellswordWith('tendonCut');
    const enemy = foe(sim, 1.5, 0);
    spell(sword, 'hamstring').release(sword, enemy, sim);
    expect(spell(sword, 'hamstring').wants(sword, enemy, sim)).toBe(true);
  });

  it('Turncoat skips Humans that turn() refuses', () => {
    const { sim, sword } = sellswordWith('turncoat');
    sim.purse = { gold: 500 };
    const named = foe(sim, 2, 0, 'penitent');
    named.named = true;
    named.hp = 99999;
    const plain = foe(sim, 2.2, 0.2, 'penitent');
    plain.hp = 10;
    spell(sword, 'pocketSand').release(sword, named, sim);
    expect(plain.statuses.has(TURNED_ID)).toBe(true);
    expect(named.statuses.has(TURNED_ID)).toBe(false);
  });

  describe.each([
    ['in order', false],
    ['in reverse', true],
  ])('a spell holding all 3 legendaries, picked %s', (_name, reverse) => {
    const order = (ids: string[]): string[] => (reverse ? [...ids].reverse() : ids);

    it('Rush keeps Bloodrush, Collar and Dust Up', () => {
      const { sim, sword } = sellswordWith(...order(['bloodrush', 'collar', 'dustUp']));
      const a = foe(sim, 5, 0);
      const b = foe(sim, 0, 5);
      a.target = sim.bearer;
      b.target = sim.bearer;
      const ids = released(sim, () => {
        spell(sword, 'rush').release(sword, a, sim);
      });
      expect(lost(b)).toBeGreaterThan(0);
      expect(a.x).toBeCloseTo(1);
      expect(ids).toContain('pocketSand');
    });

    it('Pocket Sand keeps Turncoat and Grit', () => {
      const { sim, sword } = sellswordWith(...order(['blindBrawl', 'turncoat', 'grit']));
      sim.purse = { gold: 500 };
      const human = foe(sim, 1.5, 0, 'penitent');
      human.addStatus(BLIND, sword, 10);
      const ids = released(sim, () => {
        spell(sword, 'pocketSand').release(sword, human, sim);
      });
      expect(human.statuses.has(TURNED_ID)).toBe(true);
      expect(ids).toContain('hamstring');
    });

    it('Hamstring keeps Hobble, Tendon Cut and Follow-through', () => {
      const { sim, sword } = sellswordWith(...order(['hobble', 'tendonCut', 'followThrough']));
      const main = foe(sim, 2, 0.5);
      const near = foe(sim, 3.5, 0.5);
      const ids = released(sim, () => {
        spell(sword, 'hamstring').release(sword, main, sim);
      });
      expect(near.statuses.has('hamstrung')).toBe(true);
      expect(main.statuses.get('hamstrung')?.remaining).toBeGreaterThan(1000);
      expect(ids).toContain('cleave');
    });

    it('Cleave keeps Harvest, Golden Edge and Opening', () => {
      const { sim, sword } = sellswordWith(...order(['harvest', 'goldenEdge', 'opening']));
      sim.purse = { gold: 2000 };
      const first = foe(sim, 1.8, 0);
      const second = foe(sim, 1.8, 0.4);
      second.addStatus(BLIND, sword, 10);
      first.hp = 1;
      sword.skillCooldowns.set('rush', 5);
      const ids = released(sim, () => {
        spell(sword, 'cleave').release(sword, first, sim);
      });
      expect(first.alive).toBe(false);
      expect(ids).toContain('cleave');
      expect(lost(second)).toBeGreaterThan(0);
      expect(sword.skillCooldowns.get('rush')).toBe(0);
    });
  });

  it('describes lines without float noise', () => {
    expect(upgrade('longCharge').describe(1, 3)).toBe('+1.8 tiles of range.');
    expect(upgrade('longerCharge').describe(1, 3)).toBe('+3.6 tiles of range.');
  });
});
