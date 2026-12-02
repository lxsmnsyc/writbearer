import { describe, expect, it } from 'vitest';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { RunStreams } from '../../src/core/seed';
import { setArea, spawnTagged } from '../../src/game/area-spawn';
import { checkObjective } from '../../src/game/game/fight';
import watchSim, { lootLevel, purseLevel } from '../../src/game/game/listeners';
import type GameState from '../../src/game/game/state';
import { Pack } from '../../src/game/inventory';
import { enterStage } from '../../src/game/stage';
import { itemLevel } from '../../src/gen/layers';
import { rollDrops } from '../../src/gen/loot';
import { ItemType } from '../../src/sim/item';
import { type AreaPlan, type Stage, generateStage } from '../../src/gen/stage';
import {
  LEVELS_PER_AREA,
  XP_WEIGHT,
  areaWeight,
  gainShare,
  killShare,
  setXpWeight,
  topUp,
  xpToNext,
  xpWeight,
} from '../../src/sim/progress';
import Sim from '../../src/sim/sim';
import { DamageKind, Rank, Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

// Just what the kill listener and the clear read of a run
function run(sim: Sim, bearer: Unit, stage: Stage): GameState {
  const g = {
    sim,
    bearer,
    stage,
    slain: 0,
    stageIndex: stage.index,
    streams: new RunStreams('AREA-XP'),
    pack: new Pack(),
    compendium: { beat: () => undefined },
    effects: { levelUp: () => undefined },
    hooks: {},
    bonus: null,
    bonusMet: null,
    prize: null,
    shake: 0,
    souls: 0,
    over: false,
    offers: [],
    views: { snap: () => undefined },
    director: { endArea: () => undefined },
    objective: {
      done: false,
      failed: false,
      kind: 'hunt',
      hidden: () => false,
      update: () => true,
    },
    mercs: () => [...sim.units].filter((u) => u.side === Side.Party && u !== bearer),
    scatter: () => undefined,
    say: () => undefined,
    itemsChanged: () => undefined,
  } as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
  watchSim(g);
  return g;
}

// A stage entered by a party of mercs at level 7
function area(
  index = 3,
  plan: Partial<AreaPlan> = {},
  seed = 3,
): { sim: Sim; stage: Stage; g: GameState; mercs: Unit[] } {
  const sim = new Sim(1);
  sim.setWorld([{ x0: 0, z0: 0, x1: 200, z1: 200 }]);
  const bearer = spawnBearer(sim, 1, 1);
  const mercs = [spawnMerc(sim, 'vanguard', 7, 2, 1), spawnMerc(sim, 'ranger', 7, 2, 2)];
  const stage = generateStage(new RNG(seed), index, {
    kind: 'combat',
    ahead: ['combat'],
    ...plan,
  });
  enterStage(sim, stage);
  return { sim, stage, g: run(sim, bearer, stage), mercs };
}

const monsters = (sim: Sim): Unit[] =>
  [...sim.units].filter((u) => u.side === Side.Monster && !u.still);

const slay = (sim: Sim, monster: Unit): void => {
  const killer = [...sim.units].find((u) => u.side === Side.Party);
  killer?.hit(monster, { kind: DamageKind.True, fixed: 999999 });
};

describe('experience weights', () => {
  it('weigh doc 18’s example area at 50, a small kill 2% and the elite 20%', () => {
    const sim = new Sim(1);
    const units: Unit[] = [];
    // 30 small and 3 large
    for (let i = 0; i < 33; i++) {
      const u = spawnMonster(sim, 'crawler', i, 0);
      setXpWeight(u, i < 3 ? XP_WEIGHT.large : XP_WEIGHT.small);
      units.push(u);
    }
    // One of the large is an elite: the example's 30 + 15 + 5
    setXpWeight(units[0], XP_WEIGHT.large + XP_WEIGHT.elite);
    expect(areaWeight(units)).toBe(50);
    expect(killShare(units[10], 50)).toBeCloseTo(0.02);
    expect(killShare(units[0], 50)).toBeCloseTo(0.2);
  });

  it("give a merc a share of the area's levels, at any level", () => {
    const sim = new Sim(1);
    const low = spawnMerc(sim, 'vanguard', 5, 0, 0);
    const high = spawnMerc(sim, 'vanguard', 20, 0, 0);
    gainShare(low, 0.25);
    gainShare(high, 0.25);
    // A quarter of the area's 2 levels is half a bar
    expect(low.xp / xpToNext(5)).toBeCloseTo(0.25 * LEVELS_PER_AREA);
    expect(high.xp / xpToNext(20)).toBeCloseTo(0.25 * LEVELS_PER_AREA);
  });

  it('are set by the spawn step on what the area placed, and on nothing else', () => {
    const sim = new Sim(1);
    const stage = generateStage(new RNG(3), 3, { kind: 'combat', ahead: ['combat'] });
    setArea(sim, stage);
    const small = spawnTagged('placed', () => spawnMonster(sim, 'crawler', 0, 0));
    const elite = spawnTagged('placed', () => spawnMonster(sim, 'crawler', 1, 0, { elite: true }));
    const called = spawnMonster(sim, 'crawler', 2, 0);
    expect(xpWeight(small)).toBe(1);
    expect(elite.rank).toBe(Rank.Elite);
    expect(xpWeight(elite)).toBe(6);
    expect(xpWeight(called)).toBe(0);
  });
});

describe('experience per area', () => {
  it('gives each living merc exactly 2 levels for a full clear', () => {
    const { sim, g, mercs } = area();
    const before = mercs.map((m) => m.level);
    for (const m of monsters(sim)) {
      slay(sim, m);
    }
    // Kills fill the area's levels and no more: the clear fills the last sliver
    for (const [i, m] of mercs.entries()) {
      expect(m.level + m.xp / xpToNext(m.level) - before[i]).toBeGreaterThan(1.99);
      expect(m.level - before[i]).toBeLessThanOrEqual(LEVELS_PER_AREA);
    }
    checkObjective(g);
    expect(mercs.map((m) => m.level)).toEqual(before.map((l) => l + LEVELS_PER_AREA));
    expect(mercs.map((m) => m.xp)).toEqual([0, 0]);
  });

  it('gives every merc exactly 2 levels for a bare clear, a fallen one too', () => {
    const { g, mercs } = area();
    mercs[1].alive = false;
    checkObjective(g);
    expect(mercs[0].level).toBe(7 + LEVELS_PER_AREA);
    expect(mercs[1].level).toBe(7 + LEVELS_PER_AREA);
  });

  it('tops up a merc that fell mid-area to the same level as the others', () => {
    const { sim, g, mercs } = area();
    const [a, b] = monsters(sim);
    slay(sim, a);
    mercs[1].alive = false;
    slay(sim, b);
    checkObjective(g);
    expect(mercs[0].level).toBe(7 + LEVELS_PER_AREA);
    expect(mercs[1].level).toBe(7 + LEVELS_PER_AREA);
  });

  it('forgets an area that was never cleared when the next one starts', () => {
    const { sim, mercs, g: first } = area();
    // Kills fill most of the area's levels, but nobody clears it
    for (const m of monsters(sim)) {
      slay(sim, m);
    }
    expect(mercs[0].level).toBeGreaterThan(7);
    // The party leaves without a clear: what stood in the area is gone
    for (const m of monsters(sim)) {
      sim.units.delete(m);
    }
    const stage = generateStage(new RNG(4), 4, { kind: 'combat', ahead: ['combat'] });
    enterStage(sim, stage);
    const before = mercs[0].level;
    const g = run(sim, first.bearer, stage);
    for (const m of monsters(sim).filter((u) => u.alive && u.side === Side.Monster)) {
      slay(sim, m);
    }
    checkObjective(g);
    expect(mercs[0].level).toBe(before + LEVELS_PER_AREA);
  });

  it('tops a merc up from any point in its bar', () => {
    const sim = new Sim(1);
    const merc = spawnMerc(sim, 'vanguard', 5, 0, 0);
    gainShare(merc, 0.4);
    expect(topUp(merc)).toBe(LEVELS_PER_AREA);
    expect(merc.level).toBe(5 + LEVELS_PER_AREA);
    expect(merc.xp).toBe(0);
  });

  it('gives a Camp nothing', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 1, 1);
    const merc = spawnMerc(sim, 'vanguard', 7, 2, 1);
    const stage = generateStage(new RNG(3), 3, { kind: 'camp', ahead: ['combat'] });
    enterStage(sim, stage);
    const g = run(sim, bearer, stage);
    // A Camp has no objective, so nothing clears
    Object.assign(g, { objective: null });
    checkObjective(g);
    expect(merc.level).toBe(7);
    expect(merc.xp).toBe(0);
  });

  it('pays nothing for kills after the clear, and the next clear gives 2 levels', () => {
    const first = area();
    const [a, b] = [...first.sim.units].filter((u) => u.side === Side.Monster && !u.still);
    slay(first.sim, a);
    checkObjective(first.g);
    const level = first.mercs[0].level;
    // A kill after the clear pays nothing
    slay(first.sim, b);
    expect(first.mercs[0].xp).toBe(0);
    expect(first.mercs[0].level).toBe(level);
    // The next area: a full clear gives exactly one more level
    const stage = generateStage(new RNG(4), 4, { kind: 'combat', ahead: ['combat'] });
    enterStage(first.sim, stage);
    const g = run(first.sim, first.g.bearer, stage);
    for (const m of monsters(first.sim).filter((u) => u.alive)) {
      slay(first.sim, m);
    }
    checkObjective(g);
    expect(first.mercs[0].level).toBe(level + LEVELS_PER_AREA);
    expect(first.mercs[0].xp).toBe(0);
  });

  it('keeps paying kills after a failed Escort, and fills exactly 2 levels', () => {
    const { sim, g, mercs } = area();
    const [a, b] = monsters(sim);
    slay(sim, a);
    const before = mercs[0].xp;
    Object.assign(g.objective ?? {}, { failed: true });
    checkObjective(g);
    expect(mercs[0].level).toBe(7);
    expect(mercs[0].xp).toBe(before);
    slay(sim, b);
    expect(mercs[0].level).toBe(7);
    expect(mercs[0].xp).toBeGreaterThan(before);
    for (const m of monsters(sim).filter((u) => u.alive)) {
      slay(sim, m);
    }
    checkObjective(g);
    expect(mercs[0].level).toBe(7 + LEVELS_PER_AREA);
    expect(mercs[0].xp).toBe(0);
  });

  it('gives a failed Escort no offers and no chest', () => {
    const { sim, g } = area();
    Object.assign(g.objective ?? {}, { failed: true });
    for (const m of monsters(sim)) {
      slay(sim, m);
    }
    checkObjective(g);
    expect(g.offers).toEqual([]);
    expect(g.prize).toBeNull();
  });

  it('gives nothing for a called monster', () => {
    const { sim, mercs } = area();
    const called = spawnMonster(sim, 'crawler', 20, 20);
    slay(sim, called);
    expect(called.alive).toBe(false);
    expect(mercs.map((m) => m.xp)).toEqual([0, 0]);
  });

  it('counts a Horde’s waves at full size, so its first kill fills little', () => {
    const sim = new Sim(1);
    sim.setWorld([{ x0: 0, z0: 0, x1: 200, z1: 200 }]);
    const bearer = spawnBearer(sim, 1, 1);
    const merc = spawnMerc(sim, 'vanguard', 7, 2, 1);
    const stage = generateStage(new RNG(5), 3, {
      kind: 'combat',
      ahead: ['combat'],
      objective: 'horde',
    });
    const waveKinds = (stage.waves ?? []).reduce((n, w) => n + w.kinds.length, 0);
    expect(waveKinds).toBeGreaterThan(5);
    enterStage(sim, stage);
    run(sim, bearer, stage);
    // A Horde has no packs: its monsters come with the waves
    const later = spawnTagged('placed', () => spawnMonster(sim, 'crawler', 20, 20));
    slay(sim, later);
    expect(merc.xp / xpToNext(7)).toBeLessThan(2 / waveKinds);
  });
});

describe('depth from phase and column', () => {
  it('gives every item of an area the area’s level, whatever dropped it', () => {
    for (const index of [0, 3, 9, 17, 24, 30]) {
      const { sim, stage } = area(index);
      const g = { stageIndex: stage.index } as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
      expect(lootLevel(g)).toBe(itemLevel(index));
      for (const m of monsters(sim)) {
        // Gold and potions keep the level they had: 2 + index, a level more for a boss
        expect(purseLevel(g, m)).toBe(2 + index + (m.rank === Rank.Boss || m.named ? 1 : 0));
      }
      expect(itemLevel(index)).toBe(2 + index);
    }
  });

  it('gives a boss’s and a mini-boss’s items the area’s level, and their gold a level more', () => {
    const g = { stageIndex: 7 } as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
    const boss = area(7, { kind: 'boss', ahead: ['down'], boss: 'broodMother' });
    const bosses = monsters(boss.sim).filter((m) => m.rank === Rank.Boss);
    expect(bosses.length).toBeGreaterThan(0);
    for (const m of bosses) {
      expect(lootLevel(g)).toBe(itemLevel(7));
      expect(purseLevel(g, m)).toBe(itemLevel(7) + 1);
    }
    const mini = area(10, { objective: 'hunt', miniBoss: 'shieldOath' }, 4);
    const named = monsters(mini.sim).filter((m) => m.named);
    expect(named.length).toBeGreaterThan(0);
    for (const m of named) {
      expect(purseLevel({ stageIndex: 10 }, m)).toBe(itemLevel(10) + 1);
      expect(xpWeight(m)).toBe(XP_WEIGHT.miniBoss);
    }
  });

  it('drops a boss’s equipment at the area’s level, not above it', () => {
    const g = { stageIndex: 7 } as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
    const sim = new Sim(1);
    const rng = new RNG(3);
    let seen = 0;
    for (let i = 0; i < 20; i++) {
      for (const item of rollDrops(rng, lootLevel(g), Rank.Boss, 1, sim, itemLevel(7) + 1)) {
        if (item.base.type < ItemType.Gold) {
          seen++;
          expect(item.itemLevel).toBe(itemLevel(7));
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
  });
});
