import { describe, expect, it } from 'vitest';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { CHOIR_STAND_UP, PIECE_BY_ID, applySets } from '../../src/content/sets';
import { RunStreams } from '../../src/core/seed';
import watchSim from '../../src/game/game/listeners';
import type GameState from '../../src/game/game/state';
import { Pack } from '../../src/game/inventory';
import { standAtClear } from '../../src/game/lives';
import { makeSetPiece } from '../../src/gen/loot';
import { EquipSlot } from '../../src/sim/item';
import { reveal } from '../../src/content/creditor';
import { setZone } from '../../src/sim/zone';
import { STAND_UP_TIME } from '../../src/sim/lives';
import Sim from '../../src/sim/sim';
import { DamageKind, Element, Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

function party(): { sim: Sim; bearer: Unit; mercs: Unit[] } {
  const sim = new Sim(1);
  const bearer = spawnBearer(sim, 0, 0);
  const mercs = [spawnMerc(sim, 'vanguard', 6, 1, 0), spawnMerc(sim, 'ranger', 6, 2, 0)];
  return { sim, bearer, mercs };
}

// A hard blow that would tear a monster apart, on a merc
function fell(sim: Sim, merc: Unit): void {
  const mite = spawnMonster(sim, 'mite', merc.x, merc.z);
  mite.hit(merc, { kind: DamageKind.True, fixed: 99999 });
  sim.units.delete(mite);
}

function runOf(sim: Sim, bearer: Unit): GameState {
  const g = {
    sim,
    bearer,
    stage: { index: 3, kind: 'combat', props: [] },
    stageIndex: 3,
    slain: 0,
    souls: 0,
    over: false,
    streams: new RunStreams('LIVES'),
    pack: new Pack(),
    hooks: {},
    bonus: null,
    labyrinthGold: null,
    compendium: { end: () => undefined, beat: () => undefined },
    say: () => undefined,
    mercs: () => [...sim.units].filter((u) => u.side === Side.Party && u !== bearer),
  } as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
  watchSim(g);
  return g;
}

describe('merc lives', () => {
  it('a fall with a life spends it, and the merc stands up after the wait, with full health and mana', () => {
    const { sim, mercs } = party();
    const [m] = mercs;
    m.lives = 2;
    m.mana = 7;
    fell(sim, m);
    expect(m.alive).toBe(false);
    expect(m.lives).toBe(1);
    expect(m.torn).toBe(false);
    sim.tick(STAND_UP_TIME - 0.5);
    expect(m.alive).toBe(false);
    sim.tick(1);
    expect(m.alive).toBe(true);
    expect(m.hp).toBe(m.derived.maxHp);
    expect(m.mana).toBe(m.derived.maxMana);
    expect(m.lives).toBe(1);
  });

  it('a fall with no life stays down however long the fight runs', () => {
    const { sim, mercs } = party();
    fell(sim, mercs[0]);
    sim.tick(STAND_UP_TIME * 3);
    expect(mercs[0].alive).toBe(false);
    expect(mercs[0].lives).toBe(0);
  });

  it('stands up at the clear: a merc with none, and one still waiting', () => {
    const { sim, bearer, mercs } = party();
    const g = runOf(sim, bearer);
    mercs[1].lives = 1;
    fell(sim, mercs[0]);
    fell(sim, mercs[1]);
    sim.tick(1);
    expect(standAtClear(g)).toBe(2);
    for (const m of mercs) {
      expect(m.alive).toBe(true);
      expect(m.hp).toBe(m.derived.maxHp);
    }
    sim.tick(STAND_UP_TIME * 2);
    expect(mercs[1].lives).toBe(0);
  });

  it('every fall adds exactly 1 soul, with a life or without', () => {
    const { sim, bearer, mercs } = party();
    const g = runOf(sim, bearer);
    mercs[0].lives = 1;
    fell(sim, mercs[0]);
    expect(g.souls).toBe(1);
    fell(sim, mercs[1]);
    expect(g.souls).toBe(2);
    sim.tick(STAND_UP_TIME + 1);
    fell(sim, mercs[0]);
    expect(g.souls).toBe(3);
  });

  it('the bearer has no lives, and its death ends the run', () => {
    const { sim, bearer } = party();
    const g = runOf(sim, bearer);
    bearer.lives = 3;
    fell(sim, bearer);
    expect(bearer.lives).toBe(3);
    expect(bearer.standIn).toBe(-1);
    expect(g.over).toBe(true);
    sim.tick(STAND_UP_TIME + 1);
    expect(bearer.alive).toBe(false);
  });

  it('a merc wearing the Pale Choir set stands up sooner', () => {
    const { sim, mercs } = party();
    const third = spawnMerc(sim, 'cleric', 6, 3, 0);
    const worn = [mercs[0], mercs[1], third];
    const ids = ['choirCenser', 'choirHood', 'choirVestments'];
    const slots = [EquipSlot.Weapon, EquipSlot.Head, EquipSlot.Body];
    for (const [i, m] of worn.entries()) {
      const def = PIECE_BY_ID.get(ids[i]);
      if (def) {
        m.equip(slots[i], makeSetPiece(def.piece));
      }
    }
    for (const m of worn) {
      m.lives = 1;
    }
    applySets(sim);
    expect(mercs[0].standSooner).toBe(CHOIR_STAND_UP);
    fell(sim, mercs[0]);
    expect(mercs[0].standIn).toBe(STAND_UP_TIME - CHOIR_STAND_UP);
    sim.tick(STAND_UP_TIME - CHOIR_STAND_UP + 0.5);
    expect(mercs[0].alive).toBe(true);
  });

  it('a monster body is still torn by a heavy blow', () => {
    const sim = new Sim(1);
    spawnBearer(sim, 0, 0);
    const mite = spawnMonster(sim, 'mite', 3, 3);
    spawnMonster(sim, 'mite', 3, 3).hit(mite, { kind: DamageKind.True, fixed: 99999 });
    expect(mite.torn).toBe(true);
  });

  it('in the tomb a merc with a life stands up, one with none stays down, none changes side', () => {
    const { sim, bearer, mercs } = party();
    mercs[0].lives = 1;
    fell(sim, mercs[0]);
    fell(sim, mercs[1]);
    reveal(sim, bearer, 2);
    for (const m of mercs) {
      expect(m.side).toBe(Side.Party);
    }
    sim.tick(STAND_UP_TIME + 1);
    expect(mercs[0].alive).toBe(true);
    expect(mercs[0].side).toBe(Side.Party);
    expect(mercs[1].alive).toBe(false);
    expect(mercs[1].side).toBe(Side.Party);
  });

  it('stands up outside a damage zone that it fell in', () => {
    const { sim, mercs } = party();
    sim.setWorld([{ x0: 0, z0: 0, x1: 40, z1: 40 }]);
    const [m] = mercs;
    m.x = 20;
    m.z = 20;
    m.lives = 1;
    const foe = spawnMonster(sim, 'mite', 30, 30);
    setZone(sim, { kind: 'fire', owner: foe, x: 20, z: 20, r: 3, life: 99, element: Element.Fire });
    fell(sim, m);
    sim.tick(STAND_UP_TIME + 1);
    expect(m.alive).toBe(true);
    expect(Math.hypot(m.x - 20, m.z - 20)).toBeGreaterThan(3);
  });

  it('stands up on the floor when its body lies off it', () => {
    const { sim, mercs } = party();
    sim.setWorld([{ x0: 0, z0: 0, x1: 10, z1: 10 }]);
    const [m] = mercs;
    m.x = 5;
    m.z = 5;
    m.lives = 1;
    fell(sim, m);
    m.x = 14;
    m.z = 5;
    expect(sim.nav?.walkable(m.x, m.z)).toBe(false);
    sim.tick(STAND_UP_TIME + 1);
    expect(m.alive).toBe(true);
    expect(sim.nav?.walkable(m.x, m.z)).toBe(true);
  });
});
