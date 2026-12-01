import { describe, expect, it } from 'vitest';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { encounterById, pairOf } from '../../src/gen/encounters';
import { affinity } from '../../src/sim/elements';
import { SimEvents } from '../../src/sim/events';
import { setRating } from '../../src/game/rating';
import Sim from '../../src/sim/sim';
import { ROOTED } from '../../src/sim/statuses';
import { DamageFlags, DamageKind, DamagePriority, Element, Rank } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

const DT = 0.05;

function world(walls: { x: number; z: number; r: number }[] = []): Sim {
  const sim = new Sim(1);
  sim.obstacles.push(...walls);
  sim.setWorld([{ x0: 0, z0: 0, x1: 60, z1: 40 }]);
  return sim;
}

// Ticks until a warning from `source` is on the ground. Returns whether one came.
function untilWarned(sim: Sim, source: Unit, seconds = 8): boolean {
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
    if (sim.warnings.some((w) => w.source === source)) {
      return true;
    }
  }
  return false;
}

function run(sim: Sim, seconds: number): void {
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
  }
}

describe('the Gibbet Keeper', () => {
  it('shows a 3 tile line first, then chops whoever stays on it', () => {
    const sim = world();
    // The bearer stands still, so it stays on the line
    const bearer = spawnBearer(sim, 12, 10);
    const keeper = spawnMonster(sim, 'gibbetKeeper', 10, 10);
    keeper.aware = true;
    keeper.target = bearer;
    expect(untilWarned(sim, keeper)).toBe(true);
    const warning = sim.warnings.find((w) => w.source === keeper);
    expect(warning?.shape.kind).toBe('line');
    if (warning?.shape.kind === 'line') {
      expect(Math.hypot(warning.shape.x2 - warning.x, warning.shape.z2 - warning.z)).toBeCloseTo(3);
    }
    // The line has not struck yet, so no skill hit has landed
    let chopped = 0;
    sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      if (event.source === keeper && (event.flags & DamageFlags.Skill) !== 0) {
        chopped++;
      }
    });
    run(sim, 1.2);
    expect(chopped).toBeGreaterThan(0);
  });
});

describe('the Gibbet Keeper, stepping off', () => {
  it('a unit that leaves the line after the warning takes no hit', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 12, 10);
    const keeper = spawnMonster(sim, 'gibbetKeeper', 10, 10);
    keeper.aware = true;
    keeper.target = bearer;
    expect(untilWarned(sim, keeper)).toBe(true);
    let chopped = 0;
    sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      if (event.source === keeper && (event.flags & DamageFlags.Skill) !== 0) {
        chopped++;
      }
    });
    bearer.x = 12;
    bearer.z = 14;
    run(sim, 1.2);
    expect(chopped).toBe(0);
  });
});

describe('the Rotwood', () => {
  it('shows its roots first and holds the bearer for 2 seconds', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 16, 10);
    const tree = spawnMonster(sim, 'rotwood', 10, 10);
    tree.aware = true;
    expect(untilWarned(sim, tree)).toBe(true);
    expect(bearer.statuses.has(ROOTED.id)).toBe(false);
    // Out of the line, the bearer is not held
    run(sim, 1.5);
    expect(bearer.statuses.has(ROOTED.id)).toBe(true);
    expect(bearer.statuses.get(ROOTED.id)?.remaining).toBeLessThanOrEqual(2);
  });

  function struck(): { sim: Sim; tree: Unit; hit: () => void; mites: () => Unit[] } {
    const sim = world();
    spawnBearer(sim, 50, 30);
    const merc = spawnMerc(sim, 'vanguard', 1, 12, 10);
    const tree = spawnMonster(sim, 'rotwood', 10, 10);
    return {
      sim,
      tree,
      hit: () => {
        merc.hit(tree, { kind: DamageKind.True, fixed: 10, flags: DamageFlags.BasicAttack });
      },
      mites: () => sim.living().filter((u) => u.kind === 'mite'),
    };
  }

  it('drops one mite per 2 seconds of being struck, up to 4', () => {
    const { sim, hit, mites } = struck();
    hit();
    expect(mites()).toHaveLength(1);
    // A second hit within 2 seconds drops none
    run(sim, 0.5);
    hit();
    expect(mites()).toHaveLength(1);
    // A hit after 2 seconds drops another
    run(sim, 2);
    hit();
    expect(mites()).toHaveLength(2);
    for (let i = 0; i < 6; i++) {
      run(sim, 2.1);
      hit();
    }
    expect(mites().length).toBeLessThanOrEqual(4);
  });

  it('drops none when an ally strikes it', () => {
    const { sim, tree, mites } = struck();
    const ally = spawnMonster(sim, 'husk', 12, 12);
    ally.hit(tree, { kind: DamageKind.True, fixed: 10, flags: DamageFlags.BasicAttack });
    expect(mites()).toHaveLength(0);
  });

  it('drops mites that take the area spawn steps: rating 0 cuts their health', () => {
    const plain = struck();
    plain.hit();
    const cut = struck();
    setRating(cut.sim, 0);
    cut.hit();
    expect(cut.mites()[0].derived.maxHp).toBeLessThan(plain.mites()[0].derived.maxHp);
  });
});

describe('the Drowned Wailer', () => {
  it('is Spectral, so a neutral hit loses half its force', () => {
    const wailer = spawnMonster(world(), 'drownedWailer', 10, 10);
    expect(wailer.element).toBe(Element.Spectral);
    expect(affinity(Element.Neutral, wailer.element, wailer.elementLevel)).toBe(50);
  });
});

describe('the Chain Warden', () => {
  it('shows its hook first, then drags the bearer toward its pack', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 17, 10);
    const warden = spawnMonster(sim, 'chainWarden', 10, 10);
    warden.aware = true;
    expect(untilWarned(sim, warden)).toBe(true);
    const from = Math.hypot(bearer.x - warden.x, bearer.z - warden.z);
    run(sim, 1.2);
    const after = Math.hypot(bearer.x - warden.x, bearer.z - warden.z);
    expect(after).toBeLessThan(from);
    expect(bearer.statuses.has(ROOTED.id)).toBe(true);
  });
});

describe('the Chain Warden, in the way', () => {
  it('stops a dragged unit at a wall, on walkable ground in bounds', () => {
    // A wall of posts between the Warden and the bearer
    const wall = Array.from({ length: 9 }, (_, i) => ({ x: 14, z: 4 + i * 1.5, r: 1 }));
    const sim = world(wall);
    const bearer = spawnBearer(sim, 17, 10);
    const warden = spawnMonster(sim, 'chainWarden', 10, 10);
    warden.aware = true;
    expect(untilWarned(sim, warden)).toBe(true);
    run(sim, 1.2);
    expect(sim.nav?.walkable(bearer.x, bearer.z)).toBe(true);
    expect(bearer.x).toBeGreaterThan(0);
    expect(bearer.x).toBeLessThan(60);
    expect(bearer.z).toBeGreaterThan(0);
    expect(bearer.z).toBeLessThan(40);
  });

  it('does not drag a boss', () => {
    const sim = world();
    const victim = spawnBearer(sim, 17, 10);
    victim.rank = Rank.Boss;
    const warden = spawnMonster(sim, 'chainWarden', 10, 10);
    warden.aware = true;
    expect(untilWarned(sim, warden)).toBe(true);
    run(sim, 1.2);
    expect(victim.x).toBeCloseTo(17);
    expect(victim.z).toBeCloseTo(10);
  });
});

describe('the pairs', () => {
  it('give each encounter its own large monster, with no stand-in', () => {
    const cases = [
      ['burnedVillage', 'gibbetKeeper', 'husk'],
      ['blightedWood', 'rotwood', 'mite'],
      ['drownedFen', 'drownedWailer', 'bloat'],
      ['rim', 'chainWarden', 'hollowSoldier'],
    ] as const;
    for (const [id, large, small] of cases) {
      const pair = pairOf(encounterById(id));
      expect(pair.large).toBe(large);
      expect(pair.small).toBe(small);
      expect(pair.largeStandsIn).toBe(false);
      expect(pair.smallStandsIn).toBe(false);
    }
  });
});
