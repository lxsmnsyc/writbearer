import { describe, expect, it } from 'vitest';
import { bestiaryOf } from '../../src/content/bestiary';
import { CARD_OF } from '../../src/content/cards';
import { MONSTER_DEFS } from '../../src/content/monsters/defs';
import { PAIR_KINDS } from '../../src/content/monsters/defs/kinds';
import { STAT_BANDS, fixedStats } from '../../src/content/monsters/stats';
import { MONSTERS, isBuilt, spawnMonster, templateOf } from '../../src/content/roster';
import { MONSTER_ORDER } from '../../src/game/compendium';
import { MONSTER_LOOKS } from '../../src/render/looks/monsters';
import Sim from '../../src/sim/sim';
import { deriveStats } from '../../src/sim/stats';
import { Range } from '../../src/sim/types';

describe('fixedStats', () => {
  it('gives the written health and attack at level 1 and level 20', () => {
    const t = fixedStats(
      { hp: 300, attack: [30, 40], armor: 25, accuracy: 14, evasion: 7, mana: 20 },
      { name: 'Test', range: Range.Melee, kit: { reach: 1, interval: 1, moveSpeed: 2 } },
    );
    for (const level of [1, 20]) {
      const { derived } = deriveStats({
        job: t.job,
        level,
        base: t.base,
        weapon: t.weapon,
        modifiers: t.modifiers ?? [],
      });
      expect(derived.maxHp).toBe(300);
      expect(derived.atkMin).toBe(30);
      expect(derived.atkMax).toBe(40);
      expect(derived.armor).toBe(25);
      expect(derived.maxMana).toBe(20);
    }
    // A monster spawns at level 0, where accuracy and evasion are exact too
    const { derived } = deriveStats({
      job: t.job,
      level: 0,
      base: t.base,
      weapon: t.weapon,
      modifiers: t.modifiers ?? [],
    });
    expect(derived.maxHp).toBe(300);
    expect(derived.accuracy).toBe(14);
    expect(derived.evasion).toBe(7);
  });
});

describe('the monster registry', () => {
  it('names 44 kinds, none built today', () => {
    expect(PAIR_KINDS).toHaveLength(44);
    expect(new Set(PAIR_KINDS).size).toBe(44);
    for (const kind of PAIR_KINDS) {
      expect(Object.hasOwn(MONSTERS, kind)).toBe(false);
    }
  });

  it('an unbuilt kind has no template and never spawns', () => {
    // The first kind no group file has built yet
    const unbuilt = PAIR_KINDS.find((kind) => !MONSTER_DEFS.has(kind));
    expect(unbuilt).toBeDefined();
    if (unbuilt) {
      expect(isBuilt(unbuilt)).toBe(false);
      expect(templateOf(unbuilt)).toBeUndefined();
      expect(() => spawnMonster(new Sim(1), unbuilt, 0, 0)).toThrow();
    }
  });

  // Every def in a group file, whichever pairs node has landed.
  it('every def spawns, is whole and sits in its phase band', () => {
    for (const [kind, def] of MONSTER_DEFS) {
      expect(PAIR_KINDS).toContain(kind);
      expect(def.kind).toBe(kind);
      expect(spawnMonster(new Sim(1), kind, 0, 0).kind).toBe(kind);
      expect(CARD_OF.has(kind), kind).toBe(true);
      expect(bestiaryOf(kind), kind).toBeDefined();
      expect(MONSTER_ORDER, kind).toContain(kind);
      expect(MONSTER_LOOKS.has(kind), kind).toBe(true);
      const band = STAT_BANDS[def.phase][def.size];
      const unit = spawnMonster(new Sim(1), kind, 0, 0);
      const inside = (n: number, [lo, hi]: readonly [number, number]): boolean =>
        n >= lo && n <= hi;
      expect(inside(unit.derived.maxHp, band.hp), `${kind} hp`).toBe(true);
      expect(inside(unit.derived.atkMin, band.attack), `${kind} atkMin`).toBe(true);
      expect(inside(unit.derived.atkMax, band.attack), `${kind} atkMax`).toBe(true);
      expect(inside(unit.derived.armor, band.armor), `${kind} armor`).toBe(true);
      expect(inside(unit.derived.accuracy, band.accuracy), `${kind} accuracy`).toBe(true);
      expect(inside(unit.derived.evasion, band.evasion), `${kind} evasion`).toBe(true);
    }
  });
});
