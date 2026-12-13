import { describe, expect, it } from 'vitest';
import { BASE_BY_ID } from '../../src/content/items';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { Pack } from '../../src/game/inventory';
import { potionStack } from '../../src/gen/loot';
import type { MapNode } from '../../src/gen/graph';
import { areaBudget } from '../../src/gen/stage';
import RNG from '../../src/core/rng';
import { covenantsOf } from '../../src/sim/builds';
import Sim from '../../src/sim/sim';
import { warn } from '../../src/sim/warning';
import { setZone } from '../../src/sim/zone';
import { Element, Side } from '../../src/sim/types';
import dodge from '../support/dodge';
import {
  VARIATIONS,
  chooseRoad,
  formatLoss,
  indexOf,
  pickUpgrades,
  report,
  runSet,
  simulateRun,
  standUpAll,
  stockBelts,
  threatScale,
  tombIndexOf,
} from '../support/run-sim';

// The three-phase run sim's shape. It gates no numbers: those are read from
// `pnpm sim:run` and tuned elsewhere.

const STANDARD = ['vanguard', 'ranger', 'cleric'] as const;

// A node of a column with the fields the road choice reads
function node(row: number, kind: MapNode['kind'], reward?: MapNode['reward']): MapNode {
  return { row, kind, reward, next: [], cell: { x: 0, y: 0 } };
}

describe('the run sim', () => {
  it('reports one row per phase over 4 seeds of 1 phase', () => {
    const r = runSet([...STANDARD], 4, 1);
    expect(r.runs).toBe(4);
    expect(r.rows).toHaveLength(1);
    const [row] = r.rows;
    expect(row.phase).toBe(1);
    expect(row.entered).toBe(4);
    expect(row.reached).toBeLessThanOrEqual(row.entered);
    expect(row.beat).toBeLessThanOrEqual(row.reached);
    if (row.meanLives !== null) {
      expect(row.meanLives).toBeGreaterThan(0);
    }
    expect(row.meanBearerLow).toBeGreaterThanOrEqual(0);
    expect(row.meanBearerLow).toBeLessThanOrEqual(1);
    expect(row.meanFightTime).toBeGreaterThan(0);
    expect(r.ends.won + r.ends.bearer + r.ends.party + r.ends['boss-time']).toBe(4);
    expect(Object.keys(r.objectives).length).toBeGreaterThan(0);
    expect(r.capped).toBeInstanceOf(Array);
    expect(r.labyrinthShare).toBeGreaterThanOrEqual(0);
    expect(r.labyrinthShare).toBeLessThanOrEqual(1);
  }, 180000);

  it('gives the same run twice for the same seed and party', () => {
    const options = { seed: 'S12', party: ['warden', 'duelist'] as const, phases: 1 };
    const a = report([simulateRun(options)], 1);
    const b = report([simulateRun(options)], 1);
    expect(b).toEqual(a);
  }, 180000);

  it('walks the stages as the game numbers them: 5 columns, the tomb at 14', () => {
    expect(tombIndexOf(3)).toBe(14);
    expect(tombIndexOf(1)).toBe(5);
    expect(indexOf(2, 0)).toBe(10);
    expect(indexOf(2, 3)).toBe(13);
    expect(indexOf(1, 4)).toBe(9);
  });

  it('takes a Labyrinth when it is offered and the policy says so', () => {
    const column = [node(0, 'combat', 'gold'), node(1, 'labyrinth', 'cards')];
    const from = { ...node(0, 'combat'), next: [0, 1] };
    expect(chooseRoad(column, from, new RNG(1), true).kind).toBe('labyrinth');
    // Never taken when the policy says no, and not offered when no road leads there
    expect(chooseRoad(column, from, new RNG(1), false).kind).toBe('combat');
    expect(chooseRoad(column, { ...from, next: [0] }, new RNG(1), true).kind).toBe('combat');
    // A Lives road is preferred over the draw
    const lives = [node(0, 'combat', 'gold'), node(1, 'combat', 'lives')];
    expect(chooseRoad(lives, { ...from, next: [0, 1] }, new RNG(1), false).reward).toBe('lives');
    // A choice never moves the draws after it
    const a = new RNG(5);
    const b = new RNG(5);
    chooseRoad(column, from, a, true);
    chooseRoad(column, from, b, false);
    expect(a.random()).toBe(b.random());
  });

  it('plays the Labyrinth areas a run is offered', () => {
    const run = simulateRun({
      seed: 'S10',
      party: [...STANDARD],
      phases: 1,
      labyrinth: 'always',
      replay: false,
    });
    const played = run.phases[0].objectives.filter((o) => o.objective === 'labyrinth');
    expect(played.length).toBeGreaterThan(0);
    expect(played.every((o) => o.cleared === 'played')).toBe(true);
    // Never taking it plays none while a fight stands beside it
    const never = simulateRun({
      seed: 'S10',
      party: [...STANDARD],
      phases: 1,
      labyrinth: 'never',
      replay: false,
    });
    expect(never.phases[0].objectives.length).toBeGreaterThan(0);
    expect(
      never.phases[0].objectives.filter((o) => o.objective === 'labyrinth').length,
    ).toBeLessThan(played.length);
  }, 180000);

  it('keeps a merc with no life down until the area clears, then stands it up whole', () => {
    const sim = new Sim(1);
    spawnBearer(sim, 2, 2);
    const spent = spawnMerc(sim, 'vanguard', 5, 3, 2);
    const spare = spawnMerc(sim, 'ranger', 5, 3, 3);
    spent.lives = 0;
    spare.lives = 1;
    spent.die(null);
    spare.die(null);
    // The one with a life stands up by itself; the other stays down
    for (let i = 0; i < 20 * 30; i++) {
      sim.tick();
    }
    expect(spare.alive).toBe(true);
    expect(spent.alive).toBe(false);
    spent.hp = 0;
    // The clear stands it up at full health
    expect(standUpAll([spent, spare])).toBe(1);
    expect(spent.alive).toBe(true);
    expect(spent.hp).toBe(spent.derived.maxHp);
  });

  it('in focus mode builds the spell that holds a covenant', () => {
    for (const kind of ['vanguard', 'cleric', 'warden'] as const) {
      const m = spawnMerc(new Sim(1), kind, 5, 0, 0);
      const rng = new RNG(3);
      pickUpgrades(m, 'covenant', rng, 'focus');
      const [covenant] = covenantsOf(m);
      expect(covenant).toBeDefined();
      for (let i = 0; i < 6; i++) {
        pickUpgrades(m, i % 2 === 0 ? 'common' : 'elite', rng, 'focus');
      }
      for (const [spell, ids] of m.upgrades) {
        expect(spell === covenant.spell || ids.length === 0).toBe(true);
      }
    }
  });

  it('holds an area to a share of the budget growth through the director scale', () => {
    expect(threatScale(3)).toBe(1);
    expect(threatScale(0, 0)).toBe(1);
    const first = areaBudget(0, false);
    const at = areaBudget(3, false);
    expect(threatScale(3, 0)).toBeCloseTo(first / at);
    expect(threatScale(3, 0.5)).toBeCloseTo((first + (at - first) * 0.5) / at);
  });

  it('plays the three phases and the tomb, with lives, at the standard party', () => {
    // A seed that clears every area it plays and meets the Creditor. With the
    // item merchant's buy rule and a start purse of 400, 6 of S1 to S48 meet it
    // at rating 1 (S1, S11, S17, S23, S34, S37), so any change to the random draws or the shop can move the
    // winners: when this fails, find the winning seeds again and replace the list.
    let found: ReturnType<typeof simulateRun> | null = null;
    for (const seed of ['S1', 'S11']) {
      const run = simulateRun({ seed, party: [...STANDARD], phases: 3, replay: false });
      if (run.phases.length === 3 && run.phases[2].reachedBoss) {
        found = run;
        break;
      }
    }
    expect(found, 'one of the seeds meets the Creditor').not.toBeNull();
    const run = found!;
    expect(run.phases[2].bossId).toBe('creditor');
    expect(run.final).not.toBeNull();
    expect(run.won).toBe(run.final!.beat);
    // Level 1 at the start, 2 levels for each of the 14 areas
    expect(run.final!.mercLevel).toBe(29);
    // The mercs came in with the rating's lives
    expect(run.phases[0].livesAtBoss).toBeGreaterThan(0);
  }, 300000);

  it('replays a lost seed under other choices and says that none won it', () => {
    // At rating 8 a merc has no life, and the Labyrinth's traps kill
    const a = simulateRun({ seed: 'S3', party: [...STANDARD], phases: 3, rating: 8 });
    expect(a.won).toBe(false);
    expect(a.firstTry).toBe(false);
    expect(a.replay).not.toBeNull();
    expect(a.replay!.won).toBeNull();
    expect(a.replay!.tried).toEqual(VARIATIONS.map((v) => v.name));
    // Same seed, same report
    const b = simulateRun({ seed: 'S3', party: [...STANDARD], phases: 3, rating: 8 });
    expect(b).toEqual(a);
    expect(report([b], 3)).toEqual(report([a], 3));
    const r = report([a], 3);
    expect(r.replayed).toBe(1);
    expect(r.unbeatable).toBe(1);
  }, 180000);

  it('replays a lost seed and reports the choice that won it', () => {
    // The first seed of the list that loses its first try and is won by a replay
    let run: ReturnType<typeof simulateRun> | null = null;
    for (const seed of ['S4', 'S3', 'S6', 'S7', 'S9']) {
      const tried = simulateRun({ seed, party: [...STANDARD], phases: 3 });
      if (!tried.firstTry && tried.won && tried.replay) {
        run = tried;
        break;
      }
    }
    expect(run, 'one of the seeds is won by a replay').not.toBeNull();
    expect(run!.replay!.won).not.toBeNull();
    expect(VARIATIONS.map((v) => v.name)).toContain(run!.replay!.won);
    // It tried the variations up to the one that won, no more
    expect(run!.replay!.tried.at(-1)).toBe(run!.replay!.won);
    const r = report([run!], 3);
    expect(r.savedByReplay).toBe(1);
    expect(r.choices[run!.replay!.won!]).toBe(1);
  }, 600000);

  it('traces every lost run, the same twice for the same seed', () => {
    const lost: string[] = [];
    const options = {
      seed: 'S2',
      party: ['vanguard', 'ranger', 'cleric', 'arcanist'] as const,
      phases: 2,
      pick: 'focus' as const,
      replay: false,
    };
    const a = simulateRun({
      ...options,
      losses: (b) => {
        lost.push(b);
      },
    });
    const b = simulateRun(options);
    expect(b).toEqual(a);
    expect(a.won).toBe(a.loss === null);
    if (a.loss) {
      expect(lost).toEqual([formatLoss(a.loss)]);
      expect(a.loss.faults).toBeInstanceOf(Array);
      expect(a.loss.entering[0].kind).toBe('bearer');
    }
  }, 120000);

  it('hands potions to the mercs and keeps one healing potion for the bearer', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 2, 2);
    const mercs = [spawnMerc(sim, 'vanguard', 5, 3, 2), spawnMerc(sim, 'cleric', 5, 3, 3)];
    const pack = new Pack();
    pack.add(potionStack(BASE_BY_ID.get('healingDraught')!, 4));
    const held = (): number =>
      mercs.reduce((n, m) => n + (m.beltPotion('health')?.quantity ?? 0), 0);
    const had = held();
    stockBelts(sim, bearer, pack, mercs);
    expect(pack.healingPotion()?.quantity).toBe(1);
    expect(held() - had).toBe(3);
  });

  it('has a merc drink from its belt when hurt', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 2, 2);
    const merc = spawnMerc(sim, 'vanguard', 5, 3, 2);
    const pack = new Pack();
    pack.add(potionStack(BASE_BY_ID.get('healingDraught')!, 4));
    stockBelts(sim, bearer, pack, [merc]);
    const before = merc.beltPotion('health')!.quantity;
    merc.hp = merc.derived.maxHp * 0.2;
    for (let i = 0; i < 20; i++) {
      sim.tick();
    }
    expect(merc.beltPotion('health')?.quantity ?? 0).toBeLessThan(before);
    expect(merc.hp).toBeGreaterThan(merc.derived.maxHp * 0.2);
  });

  // Turned back on with merc lives: a merc that falls stands up again, so the
  // bearer is no longer left alone behind a dead party
  it('keeps the bearer alive behind a Vanguard and a Warden on a seed the old sim lost it on', () => {
    // Seed S12 lost the bearer to a horde in phase 1 before the mercs went
    // ahead and the bearer stepped away. The Warden's Living Shield shares
    // the hits the bearer takes (fit-story: parties without a guard for the
    // bearer lose it in most runs).
    const run = simulateRun({
      seed: 'S12',
      party: ['vanguard', 'warden', 'ranger', 'cleric'],
      phases: 1,
      pick: 'focus',
      replay: false,
    });
    expect(run.end).not.toBe('bearer');
  }, 120000);

  // fit-parties: the bearer ran back across a warning's middle toward where
  // it wanted to stand, and a Rift Vulture's dive hit it 4 times in 4
  it('runs out of a circle the short way, even when it wants to stand across it', () => {
    const sim = new Sim(1);
    sim.setFloor(40, 40);
    const bearer = spawnBearer(sim, 20, 20.5);
    warn(sim, {
      x: 20,
      z: 20,
      shape: { kind: 'circle', r: 2 },
      windup: 1.2,
      spare: Side.Monster,
      source: null,
      strike: () => undefined,
    });
    // It wants to stand 10 tiles past the circle's far side
    dodge(sim, bearer, { x: 20, z: 10 }, { shortest: true });
    const to = bearer.order!;
    expect(Math.hypot(to.x - 20, to.z - 20)).toBeGreaterThan(2);
    // Out through the near side: 1.5 tiles to the edge, then a little past
    expect(Math.hypot(to.x - bearer.x, to.z - bearer.z)).toBeLessThan(2.6);
    expect(to.z).toBeGreaterThan(20);
  });

  it('steps sideways out of a line, not along it', () => {
    const sim = new Sim(1);
    sim.setFloor(40, 40);
    const bearer = spawnBearer(sim, 20, 20);
    warn(sim, {
      x: 20,
      z: 10,
      shape: { kind: 'line', x2: 20, z2: 30, width: 1.8 },
      windup: 1.2,
      spare: Side.Monster,
      source: null,
      strike: () => undefined,
    });
    dodge(sim, bearer, { x: 20, z: 35 }, { shortest: true });
    const to = bearer.order!;
    expect(Math.abs(to.x - 20)).toBeGreaterThan(0.9);
    expect(Math.abs(to.z - 20)).toBeLessThan(1);
  });

  it("steps out of a monster's burning ground, and not out of the party's own", () => {
    const sim = new Sim(1);
    sim.setFloor(40, 40);
    const bearer = spawnBearer(sim, 20, 20);
    const cleric = spawnMerc(sim, 'cleric', 1, 22, 20);
    const ground = { x: 20, z: 20, r: 2, life: 5, element: Element.Fire, pulse: () => undefined };
    setZone(sim, { ...ground, kind: 'ownFire', owner: cleric });
    dodge(sim, bearer, { x: 20, z: 20 }, { shortest: true });
    expect(bearer.order).toBeNull();
    setZone(sim, { ...ground, kind: 'slagFire', owner: spawnMonster(sim, 'kilnBrute', 30, 30) });
    dodge(sim, bearer, { x: 20, z: 20 }, { shortest: true });
    const to = bearer.order!;
    expect(Math.hypot(to.x - 20, to.z - 20)).toBeGreaterThan(2);
  });
});
