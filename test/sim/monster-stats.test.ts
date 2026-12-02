import { describe, expect, it } from 'vitest';
import { MINI_BOSSES, spawnMiniBoss } from '../../src/content/minibosses';
import {
  MONSTERS,
  type MonsterOptions,
  bandOf,
  placeOf,
  spawnDisguisedAssassin,
  spawnMonster,
} from '../../src/content/roster';
import { isBuiltKind } from '../../src/content/monsters/table';
import { type Band, STAT_BANDS } from '../../src/content/monsters/stats';
import { setArea } from '../../src/game/area-spawn';
import { Compendium, compendiumView } from '../../src/game/compendium';
import { AREAS_PER_LAYER } from '../../src/gen/layers';
import { type Stage, generateStage } from '../../src/gen/stage';
import RNG from '../../src/core/rng';
import Sim from '../../src/sim/sim';
import { STUN } from '../../src/sim/statuses';
import type Unit from '../../src/sim/unit';

type Kind = keyof typeof MONSTERS;

// Every built monster with written stats: all but the bosses
function writtenKinds(): Kind[] {
  const out: Kind[] = [];
  for (const kind of Object.keys(MONSTERS)) {
    if (isBuiltKind(kind) && placeOf(kind)) {
      out.push(kind);
    }
  }
  return out;
}

// An area at a run index, generated once
const AREAS = new Map<number, Stage>();
function areaAt(index: number): Stage {
  let stage = AREAS.get(index);
  if (!stage) {
    stage = generateStage(new RNG(1), index);
    AREAS.set(index, stage);
  }
  return stage;
}

function spawnIn(kind: Kind, index: number | null, options: MonsterOptions = {}): Unit {
  const sim = new Sim(1);
  if (index !== null) {
    setArea(sim, areaAt(index));
  }
  return spawnMonster(sim, kind, 0, 0, options);
}

function inBand(value: number, band: Band): boolean {
  return value >= band[0] && value <= band[1];
}

function statsOf(u: Unit): number[] {
  const d = u.derived;
  return [d.maxHp, d.atkMin, d.atkMax, d.armor, d.accuracy, d.evasion];
}

describe('monster stats', () => {
  it('puts every built monster inside its phase band for its size', () => {
    const kinds = writtenKinds();
    expect(kinds.length).toBe(22);
    for (const kind of kinds) {
      const u = spawnIn(kind, null);
      const band = bandOf(kind)!;
      const d = u.derived;
      const where = `${kind}: ${statsOf(u).join(' ')}`;
      expect(inBand(d.maxHp, band.hp), where).toBe(true);
      expect(inBand(d.atkMin, band.attack), where).toBe(true);
      expect(inBand(d.atkMax, band.attack), where).toBe(true);
      expect(inBand(d.armor, band.armor), where).toBe(true);
      expect(inBand(d.accuracy, band.accuracy), where).toBe(true);
      expect(inBand(d.evasion, band.evasion), where).toBe(true);
    }
  });

  it('gives a monster the same stats in column 1 and column 4 of a phase', () => {
    for (const kind of writtenKinds()) {
      for (const phase of [0, 1, 2]) {
        const first = spawnIn(kind, phase * AREAS_PER_LAYER);
        const last = spawnIn(kind, phase * AREAS_PER_LAYER + 3);
        expect(statsOf(last), kind).toEqual(statsOf(first));
        expect(statsOf(first), kind).toEqual(statsOf(spawnIn(kind, null)));
      }
    }
  });

  it('gives a monster no level', () => {
    for (const kind of writtenKinds()) {
      const u = spawnIn(kind, 3);
      expect(u.level).toBe(0);
      expect(u.phase).toBe(placeOf(kind)?.phase);
    }
  });

  it('makes a mini-boss its base monster plus its bonus', () => {
    const sim = new Sim(1);
    const def = MINI_BOSSES.shieldOath;
    const base = spawnMonster(new Sim(1), def.kind, 0, 0).derived;
    const { boss } = spawnMiniBoss(sim, def, 0, 0);
    // Its affixes (Bound, Stoneskin) add their own; read the bonus off the
    // modifiers the spawn gave it, before them.
    const plain = spawnMiniBoss(new Sim(1), { ...def, affixes: [] }, 0, 0).boss.derived;
    expect(plain.maxHp).toBe(Math.floor(base.maxHp * 3.5));
    expect(plain.atkMin).toBe(Math.floor(base.atkMin * 1.4));
    expect(plain.atkMax).toBe(Math.floor(base.atkMax * 1.4));
    expect(plain.armor).toBe(base.armor + 20);
    expect(plain.accuracy).toBe(base.accuracy);
    expect(boss.named).toBe(true);
  });

  it('leaves a monster of any story phase as written', () => {
    const story = spawnIn('husk', 2 * AREAS_PER_LAYER + 3);
    expect(statsOf(story)).toEqual(statsOf(spawnIn('husk', null)));
  });

  it('moves a kind met outside its phase to the area phase', () => {
    // An Event ambush of Hollow soldiers (phase 1) in a phase 3 area
    const moved = spawnIn('hollowSoldier', 2 * AREAS_PER_LAYER + 3, { atAreaPhase: true });
    expect(moved.phase).toBe(2);
    const band = STAT_BANDS[2].small;
    expect(moved.derived.maxHp).toBeGreaterThan(spawnIn('hollowSoldier', null).derived.maxHp);
    expect(inBand(moved.derived.accuracy, band.accuracy)).toBe(true);
    expect(inBand(moved.derived.evasion, band.evasion)).toBe(true);
    // In its own phase it does not move
    const home = spawnIn('hollowSoldier', 3, { atAreaPhase: true });
    expect(statsOf(home)).toEqual(statsOf(spawnIn('hollowSoldier', null)));
  });

  it('gives the disguised assassin the area phase', () => {
    const at = (index: number): Unit => {
      const sim = new Sim(1);
      setArea(sim, areaAt(index));
      return spawnDisguisedAssassin(sim, 0, 0);
    };
    const own = spawnIn('hollowed', null);
    const early = at(3);
    expect(early.phase).toBe(0);
    expect(early.derived.maxHp).toBeLessThan(own.derived.maxHp);
    const home = at(2 * AREAS_PER_LAYER + 3);
    expect(statsOf(home)).toEqual(statsOf(own));
  });

  it('keeps buildup thresholds near the old ones, rising by phase (three phases)', () => {
    const at = (kind: Kind): number => STUN.threshold?.(spawnIn(kind, null)) ?? 0;
    expect(at('husk')).toBe(126);
    expect(at('crawler')).toBe(152);
    expect(at('penitent')).toBe(180);
    expect(at('skulker')).toBe(180);
  });

  it('shows no level in a monster’s compendium entry', () => {
    const c = new Compendium(false);
    for (const kind of Object.keys(MONSTERS)) {
      c.see(kind);
      c.beat(kind);
    }
    const monsters = compendiumView(c.data).find((s) => s.title === 'Monsters');
    expect(monsters).toBeDefined();
    for (const entry of monsters?.entries ?? []) {
      expect(entry.lines.join(' ')).not.toMatch(/\blevel\b|\bLv\b/i);
    }
  });
});
