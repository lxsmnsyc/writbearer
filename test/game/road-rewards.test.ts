import { describe, expect, it } from 'vitest';
import { spawnMerc, spawnMonster } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import {
  REWARDS as KINDS,
  type MapNode,
  REWARD_NAME,
  type Reward,
  generateLayerMap,
} from '../../src/gen/graph';
import { MAP_ROLLS } from '../../src/gen/map-rolls';
import { LIVES_CHEST, giveLife, giveSpareLives, spoilsOf } from '../../src/game/game/rewards';
import { SAVE_VERSION, isSave } from '../../src/game/save';
import type GameState from '../../src/game/game/state';
import { ItemType } from '../../src/sim/item';
import Sim from '../../src/sim/sim';
import type Unit from '../../src/sim/unit';

// A phase's map, rolled as the run rolls it, without the boss
function rolled(seed: number, depth: number): ReturnType<typeof generateLayerMap> {
  const rng = new RNG(seed);
  const map = generateLayerMap(rng, depth === 0 ? 1 : 2, depth, depth === 2);
  for (const roll of MAP_ROLLS) {
    roll(rng, map, { phase: depth, rating: 1 });
  }
  return map;
}

// Just what a chest and the assign screen read and change
function stand(mercs: Unit[], sim: Sim, kind: string): GameState {
  const g = {
    spareLives: 0,
    livesOpen: false,
    keys: { clear: () => {} },
    say: () => {},
    itemsChanged: () => {},
    mercs: () => mercs,
    sim,
    stage: { kind },
    giveSpareLives(this: GameState, n: number) {
      giveSpareLives(this, n);
    },
  };
  return g as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
}

// The rewards the exits of one fork show
function kindsOf(fork: MapNode[]): Reward[] {
  const kinds: Reward[] = [];
  for (const node of fork) {
    if (node.reward) {
      kinds.push(node.reward);
    }
  }
  return kinds;
}

function party(n: number): { sim: Sim; mercs: Unit[] } {
  const sim = new Sim(1);
  const mercs = Array.from({ length: n }, () => spawnMerc(sim, 'vanguard', 5, 0, 0));
  return { sim, mercs };
}

describe('road rewards', () => {
  it('are Gold, Cards or Lives', () => {
    expect([...KINDS]).toEqual(['gold', 'cards', 'lives']);
  });

  it('never show one kind twice at a fork, a Labyrinth area counted', () => {
    let labyrinths = 0;
    for (let seed = 1; seed <= 1000; seed++) {
      const map = rolled(seed, seed % 3);
      for (const [c, column] of map.columns.entries()) {
        const forks =
          c === 0 ? [column] : map.columns[c - 1].map((n) => n.next.map((r) => column[r]));
        for (const fork of forks) {
          const kinds = kindsOf(fork);
          expect(new Set(kinds).size).toBe(kinds.length);
        }
        labyrinths += column.filter((n) => n.kind === 'labyrinth').length;
      }
    }
    expect(labyrinths).toBeGreaterThan(0);
  });

  it('pay an Elite area the same as a Fight area', () => {
    for (const reward of KINDS) {
      const out: string[] = [];
      for (const kind of ['combat', 'elite']) {
        const { sim, mercs } = party(2);
        const g = stand(mercs, sim, kind);
        const spoils = spoilsOf(g, reward, new RNG(5), 6, false);
        out.push(JSON.stringify(spoils.map((i) => [i.base.id, i.quantity])) + g.spareLives);
      }
      expect(out[1]).toBe(out[0]);
    }
  });

  it('give 4 lives, to any mercs the player picks, all to one if wanted', () => {
    const { sim, mercs } = party(3);
    const g = stand(mercs, sim, 'elite');
    spoilsOf(g, 'lives', new RNG(1), 6, false);
    expect(g.spareLives).toBe(LIVES_CHEST);
    expect(g.livesOpen).toBe(true);
    for (let i = 0; i < LIVES_CHEST; i++) {
      expect(giveLife(g, 1)).toBeNull();
    }
    expect(giveLife(g, 1)).not.toBeNull();
    expect(g.spareLives).toBe(0);
    expect(mercs.map((m) => m.lives)).toEqual([0, 4, 0]);
  });

  it('can be split across mercs', () => {
    const { sim, mercs } = party(3);
    const g = stand(mercs, sim, 'combat');
    spoilsOf(g, 'lives', new RNG(1), 6, false);
    for (const i of [0, 0, 1, 2]) {
      giveLife(g, i);
    }
    expect(mercs.map((m) => m.lives)).toEqual([2, 1, 1]);
  });

  it('pays the bonus gold on every kind of chest, and nothing else', () => {
    for (const reward of KINDS) {
      const gold = (better: boolean): number => {
        const { sim, mercs } = party(2);
        const g = stand(mercs, sim, 'combat');
        const spoils = spoilsOf(g, reward, new RNG(5), 6, better);
        expect(spoils.map((i) => i.base.id)).toEqual(
          spoilsOf(stand(mercs, sim, 'combat'), reward, new RNG(5), 6, false).map((i) => i.base.id),
        );
        return spoils[0].quantity;
      };
      expect(gold(true)).toBe(gold(false) * 2);
    }
  });

  it('pays 4 lives and the bonus gold from a Lives area whose challenge was met', () => {
    const { sim, mercs } = party(2);
    const g = stand(mercs, sim, 'combat');
    const plain = spoilsOf(stand(mercs, sim, 'combat'), 'lives', new RNG(5), 6, false);
    const met = spoilsOf(g, 'lives', new RNG(5), 6, true);
    expect(g.spareLives).toBe(LIVES_CHEST);
    expect(met).toHaveLength(plain.length);
    expect(met[0].quantity).toBe(plain[0].quantity * 2);
  });

  it('fills a Cards chest with the card of each monster kind in the area', () => {
    const { sim, mercs } = party(2);
    spawnMonster(sim, 'crawler', 3, 3);
    spawnMonster(sim, 'crawler', 4, 3);
    const spoils = spoilsOf(stand(mercs, sim, 'combat'), 'cards', new RNG(5), 6, false);
    const cards = spoils.filter((i) => i.base.type === ItemType.Card);
    expect(cards).toHaveLength(1);
    expect(spoils.some((i) => i.base.type < ItemType.Gold)).toBe(false);
  });

  it('names the Cards reward, and a pre-rename seed rolls the same draws', () => {
    expect(REWARD_NAME.cards).toBe('Cards');
    expect(KINDS.indexOf('cards')).toBe(1);
  });

  it('rejects a save from before the road rewards', () => {
    expect(isSave({ version: SAVE_VERSION - 1 })).toBe(false);
    expect(isSave({ version: SAVE_VERSION })).toBe(true);
  });
});
