import { describe, expect, it } from 'vitest';
import { AREA_EFFECT_NAME, LARGE_ONLY_EFFECTS } from '../../src/content/area-effects';
import { EffectDeck } from '../../src/gen/map-rolls/effects';
import { ALL_EFFECTS, BOSS_EFFECTS } from '../../src/content/area-effects/pools';
import { effectsOf } from '../../src/content/area-effects/run';
import { type MonsterKind, spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { setArea, spawnTagged } from '../../src/game/area-spawn';
import '../../src/game/captains';
import { type MapNode, generateLayerMap } from '../../src/gen/graph';
import { MAP_ROLLS } from '../../src/gen/map-rolls';
import { generateStage } from '../../src/gen/stage';
import Sim from '../../src/sim/sim';
import { POISON, STUN } from '../../src/sim/statuses';
import { DamageKind, Element, Range, Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

const RANGED_KINDS: readonly MonsterKind[] = ['hollowArcher', 'penitentSlinger'];
function hash(text: string): string {
  let h = 2166136261;
  for (const ch of text) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16);
}

const DT = 0.05;
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const SMALL: MonsterKind = 'husk';
const LARGE: MonsterKind = 'hollowShieldbearer';

// Rolls a phase's map the way the run does, without the boss roll
function rolled(seed: number, rating: number, depth = 0, tomb = false): MapNode[][] {
  const rng = new RNG(seed);
  const map = generateLayerMap(rng, 2, false, depth, tomb);
  for (const roll of MAP_ROLLS) {
    roll(rng, map, { phase: depth, rating });
  }
  return map.columns;
}

const isFight = (n: MapNode): boolean =>
  n.kind === 'combat' && n.objective !== 'maze' && n.objective !== 'ambush';

describe('rolling area effects', () => {
  it('gives every Fight area 2 different effects at rating 4', () => {
    for (const seed of SEEDS) {
      for (const node of rolled(seed, 4).flat()) {
        if (node.effects) {
          expect(new Set(node.effects).size).toBe(node.effects.length);
        }
        if (isFight(node)) {
          expect(node.effects).toHaveLength(2);
        }
      }
    }
  });

  it('deals no effect twice before all 20 have been dealt, then shuffles again', () => {
    for (const seed of SEEDS) {
      const deck = new EffectDeck(new RNG(seed));
      const node = {};
      const dealt: string[] = [];
      for (let i = 0; i < 20; i++) {
        dealt.push(...deck.deal(2, node, false));
      }
      expect(new Set(dealt.slice(0, 20)).size).toBe(20);
      expect(new Set(dealt.slice(20, 40)).size).toBe(20);
    }
  });

  it('deals again an effect that repeats a mutator, and never Quick with Frenzy', () => {
    for (const seed of SEEDS) {
      const deck = new EffectDeck(new RNG(seed));
      for (let i = 0; i < 12; i++) {
        const mutators = ['bloodMoon', 'volatile', 'frenzy'];
        const node = { mutators };
        const got = deck.deal(3, node, false);
        for (const banned of ['enraged', 'deathBurst', 'quick']) {
          expect(got).not.toContain(banned);
        }
      }
    }
  });

  it('gives an Elite area 1 more than a Fight area from rating 2', () => {
    // The third column is the 1 more that rating 6 and up add for an Elite area (rating-gen)
    for (const [rating, fight, extra] of [
      [2, 1, 0],
      [3, 1, 0],
      [4, 2, 0],
      [6, 3, 1],
      [8, 4, 1],
    ]) {
      for (const seed of SEEDS) {
        for (const node of rolled(seed, rating).flat()) {
          if (node.kind === 'elite' && node.objective !== 'maze') {
            expect(node.effects).toHaveLength(fight + 1 + extra);
          }
          if (isFight(node)) {
            expect(node.effects).toHaveLength(fight);
          }
        }
      }
    }
  });

  it('rolls nothing and draws nothing at ratings 0 and 1, and moves no room at any rating', () => {
    for (const seed of SEEDS) {
      const bare = new RNG(seed);
      const map = generateLayerMap(bare, 2, false, 0, false);
      for (const roll of MAP_ROLLS.slice(0, -1)) {
        roll(bare, map, { phase: 0, rating: 1 });
      }
      const after = bare.random();
      for (const rating of [0, 1]) {
        const rng = new RNG(seed);
        const columns = generateLayerMap(rng, 2, false, 0, false);
        for (const roll of MAP_ROLLS) {
          roll(rng, columns, { phase: 0, rating });
        }
        expect(rng.random()).toBe(after);
        expect(columns.columns.flat().every((n) => n.effects === undefined)).toBe(true);
      }
      const strip = (columns: MapNode[][]): string =>
        JSON.stringify(
          columns
            .flat()
            .map((n) => ({ ...n, effects: undefined, kind: undefined, mutators: undefined })),
        );
      expect(strip(rolled(seed, 4))).toBe(strip(map.columns));
      expect(strip(rolled(seed, 8))).toBe(strip(map.columns));
    }
  });

  it('keeps the deck rule on a real rolled phase map', () => {
    for (const seed of SEEDS) {
      const dealt: string[] = [];
      // Mutators strand cards on purpose, so the rule is read on a map without them
      const rng = new RNG(seed);
      const map = generateLayerMap(rng, 2, false, 0, false);
      for (const node of map.columns.flat()) {
        node.mutators = undefined;
      }
      for (const roll of MAP_ROLLS) {
        roll(rng, map, { phase: 0, rating: 4 });
      }
      for (const node of map.columns.flat()) {
        dealt.push(...(node.effects ?? []));
      }
      const first = dealt.slice(0, ALL_EFFECTS.length);
      expect(new Set(first).size).toBe(first.length);
    }
  });

  it('never holds Enraged with Blood moon or Death Burst with Volatile on a rolled map', () => {
    for (const seed of SEEDS) {
      for (const depth of [1, 2, 3]) {
        for (const node of rolled(seed, 8, depth).flat()) {
          if (node.mutators?.includes('bloodMoon')) {
            expect(node.effects ?? []).not.toContain('enraged');
          }
          if (node.mutators?.includes('volatile')) {
            expect(node.effects ?? []).not.toContain('deathBurst');
          }
        }
      }
    }
  });

  it('keeps the rooms of a seed as they were before effects existed', () => {
    const snapshot: Record<string, string> = {
      '1:0': '73bca8c0',
      '1:2': '17591f7a',
      '7:0': 'ed937b1c',
      '7:2': '1de0e001',
      '42:0': '9ce429d8',
      '42:2': 'eafc0fd7',
      '99:0': '3a4ff3d0',
      '99:2': '6aec352b',
      '1234:0': '976b2219',
      '1234:2': '3120b137',
    };
    for (const [key, want] of Object.entries(snapshot)) {
      const [seed, depth] = key.split(':').map(Number);
      const columns = rolled(seed, 2, depth);
      for (const node of columns.flat()) {
        node.effects = undefined;
      }
      expect(hash(JSON.stringify(columns))).toBe(want);
    }
  });

  it('lets stranded cards wait, dealing them first once they fit, and refills only after 20', () => {
    const deck = new EffectDeck(new RNG(5));
    const clash = { mutators: ['bloodMoon', 'volatile', 'frenzy'] };
    const dealt: string[] = [];
    // Eight areas of 2 take 16 of the 17 cards that fit, leaving 3 stranded and 1 free
    for (let i = 0; i < 8; i++) {
      dealt.push(...deck.deal(2, clash, false));
    }
    expect(new Set(dealt).size).toBe(16);
    // The ninth takes the last free card, then a repeat, as nothing in the deck fits
    const ninth = deck.deal(2, clash, false);
    expect(dealt).toContain(ninth[1]);
    // A clean area is dealt the 3 stranded cards first
    expect([...deck.deal(3, {}, false)].sort()).toEqual(['deathBurst', 'enraged', 'quick']);
    // Nothing fits an area that must hold more than there are effects
    expect(() => deck.deal(21, {}, false)).toThrow();
  });

  it('gives a boss 1 effect from its pool at rating 7, and a Labyrinth, an Event and the tomb none', () => {
    for (const seed of SEEDS) {
      const columns = rolled(seed, 7);
      const boss = columns.at(-1)![0];
      expect(boss.kind).toBe('boss');
      expect(boss.effects).toHaveLength(1);
      expect([...BOSS_EFFECTS]).toContain(boss.effects![0]);
      for (const node of columns.flat()) {
        if (node.kind === 'event' || node.objective === 'maze') {
          expect(node.effects).toBeUndefined();
        }
      }
      expect(rolled(seed, 6).at(-1)![0].effects).toBeUndefined();
      // The last phase's map ends on a Camp, not a boss
      for (const node of rolled(seed, 7, 3, true).flat()) {
        if (node.kind === 'camp') {
          expect(node.effects).toBeUndefined();
        }
      }
    }
  });

  it('holds every effect dealt to a boss inside its pool', () => {
    for (const seed of SEEDS) {
      for (const node of rolled(seed, 8).flat()) {
        if (node.kind === 'boss') {
          expect([...BOSS_EFFECTS]).toContain(node.effects![0]);
        }
      }
    }
  });
});

// An area of the Burned Village with the given effects live
function arena(effects: readonly string[]): Sim {
  const sim = new Sim(1);
  sim.setWorld([{ x0: 0, z0: 0, x1: 80, z1: 80 }]);
  const plan = {
    kind: 'combat' as const,
    ahead: ['combat' as const],
    encounter: 'burnedVillage' as const,
  };
  setArea(sim, generateStage(new RNG(3), 1, { ...plan, effects }));
  return sim;
}

const placed = (sim: Sim, kind: MonsterKind, x = 30, z = 30): Unit =>
  spawnTagged('placed', () => spawnMonster(sim, kind, x, z));

function run(sim: Sim, seconds: number): void {
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
  }
}

// The same monster in an area with the effect and in one without
function pair(effect: string, kind: MonsterKind = SMALL): { on: Unit; off: Unit; sim: Sim } {
  const sim = arena([effect]);
  return { on: placed(sim, kind), off: placed(arena([]), kind), sim };
}

describe('the effects on a spawned monster', () => {
  it('Brutal: 30% more damage', () => {
    const { on, off } = pair('brutal');
    expect(on.derived.atkMax / off.derived.atkMax).toBeCloseTo(1.3, 1);
  });

  it('Quick: moves 35% faster', () => {
    const { on, off } = pair('quick');
    expect(on.kit.moveSpeed / off.kit.moveSpeed).toBeCloseTo(1.35, 5);
  });

  it('Armored: 15 more armor', () => {
    const { on, off } = pair('armored');
    expect(on.derived.armor - off.derived.armor).toBe(15);
  });

  it('Warded: takes 30% less damage from spells', () => {
    const lost = (effect: string): number => {
      const sim = arena(effect ? [effect] : []);
      const m = placed(sim, SMALL);
      const merc = spawnMerc(sim, 'vanguard', 5, 31, 30);
      const before = m.hp;
      merc.hit(m, { kind: DamageKind.Magical, fixed: 10 });
      return before - m.hp;
    };
    expect(lost('warded') / lost('')).toBeCloseTo(0.7, 1);
  });

  it('Enraged: attacks 50% faster below half health', () => {
    const { on, off, sim } = pair('enraged');
    const base = on.kit.interval;
    run(sim, 0.2);
    expect(on.kit.interval).toBe(base);
    on.hp = on.derived.maxHp * 0.4;
    run(sim, 0.2);
    expect(on.kit.interval).toBeCloseTo(base / 1.5, 5);
    expect(off.kit.interval).toBe(base);
  });

  it('Venomous: its hits are Venom, which Poisons', () => {
    expect(pair('venomous').on.attackElement).toBe(Element.Venom);
  });

  it('Vampiric: heals 15% of the damage it deals', () => {
    const sim = arena(['vampiric']);
    const m = placed(sim, SMALL);
    const merc = spawnMerc(sim, 'vanguard', 5, 31, 30);
    m.hp = 10;
    m.hit(merc, { kind: DamageKind.True, fixed: 100 });
    expect(m.hp).toBeCloseTo(25, 0);
  });

  it('Thorns: throws back 10% of melee damage', () => {
    const sim = arena(['thorns']);
    const m = placed(sim, SMALL);
    const merc = spawnMerc(sim, 'vanguard', 5, 31, 30);
    const before = merc.hp;
    merc.hit(m, { kind: DamageKind.True, range: Range.Melee, fixed: 100 });
    expect(before - merc.hp).toBeCloseTo(10, 0);
  });

  it('Mana Burn: drains a quarter of the damage as mana', () => {
    const sim = arena(['manaBurn']);
    const m = placed(sim, SMALL);
    const merc = spawnMerc(sim, 'vanguard', 5, 31, 30);
    merc.mana = 100;
    m.hit(merc, { kind: DamageKind.True, fixed: 40 });
    expect(100 - merc.mana).toBeCloseTo(10, 0);
  });

  it('Enchanted: adds damage of the area element on a hit', () => {
    const lost = (effect: string): number => {
      const sim = arena(effect ? [effect] : []);
      const m = placed(sim, SMALL);
      const merc = spawnMerc(sim, 'vanguard', 5, 31, 30);
      const before = merc.hp;
      m.hit(merc, { kind: DamageKind.True, fixed: 40 });
      return before - merc.hp;
    };
    expect(lost('enchanted')).toBeGreaterThan(lost(''));
  });

  it('Multishot: a ranged monster looses 1 more shot, a melee one does not', () => {
    const ranged = RANGED_KINDS[0];
    expect(ranged).toBeDefined();
    const { on, off } = pair('multishot', ranged);
    expect(on.volley - off.volley).toBe(1);
    const melee = pair('multishot');
    expect(melee.on.volley).toBe(melee.off.volley);
  });

  it('Unshaken: a stun lasts half as long', () => {
    const sim = arena(['unshaken']);
    const m = placed(sim, SMALL);
    const merc = spawnMerc(sim, 'vanguard', 5, 31, 30);
    merc.addStatus(STUN, merc, 4);
    m.addStatus(STUN, merc, 4);
    expect(m.statuses.get(STUN.id)!.remaining).toBe(2);
    expect(merc.statuses.get(STUN.id)!.remaining).toBe(4);
  });

  it('Mending: heals 2% of health a second after 3 seconds unhit', () => {
    const { on, off, sim } = pair('mending');
    on.hp = on.derived.maxHp * 0.5;
    off.hp = off.derived.maxHp * 0.5;
    run(sim, 2.5);
    expect(on.hp).toBe(on.derived.maxHp * 0.5);
    run(sim, 3);
    expect(on.hp).toBeGreaterThan(on.derived.maxHp * 0.5);
  });

  it('Crowded: has no spawn behavior, and generation makes the area hold more', () => {
    const count = (effects: string[]): number => {
      let n = 0;
      for (const seed of SEEDS) {
        const stage = generateStage(new RNG(seed), 2, {
          kind: 'combat',
          ahead: ['combat'],
          encounter: 'burnedVillage',
          effects,
        });
        for (const p of stage.packs) {
          n += p.kinds.length;
        }
        for (const w of stage.waves ?? []) {
          n += w.kinds.length;
        }
      }
      return n;
    };
    expect(count(['crowded'])).toBeGreaterThan(count([]));
    const { on, off } = pair('crowded');
    expect(on.derived.atkMax).toBe(off.derived.atkMax);
    expect(on.kit.moveSpeed).toBe(off.kit.moveSpeed);
  });

  it("Death Burst: a large monster bursts as it dies, for 15% of a merc's health", () => {
    const sim = arena(['deathBurst']);
    const large = placed(sim, LARGE);
    const merc = spawnMerc(sim, 'vanguard', 5, 31, 30);
    const before = merc.hp;
    merc.hit(large, { kind: DamageKind.True, fixed: 1e6 });
    expect(large.alive).toBe(false);
    run(sim, 1.5);
    expect(before - merc.hp).toBeCloseTo(merc.derived.maxHp * 0.15, 0);
  });

  it('Last Call: a large monster calls 3 small ones when it falls below half health', () => {
    const sim = arena(['lastCall']);
    const large = placed(sim, LARGE);
    const merc = spawnMerc(sim, 'vanguard', 5, 40, 30);
    expect(sim.living(Side.Monster)).toHaveLength(1);
    merc.hit(large, { kind: DamageKind.True, fixed: large.derived.maxHp * 0.6 });
    run(sim, 3);
    expect(sim.living(Side.Monster)).toHaveLength(4);
  });

  it('Martyr: small monsters nearby heal 30% and hit 20% harder when a large one dies', () => {
    const sim = arena(['martyr']);
    const large = placed(sim, LARGE);
    const small = placed(sim, SMALL, 32, 30);
    const far = placed(sim, SMALL, 60, 60);
    const merc = spawnMerc(sim, 'vanguard', 5, 31, 30);
    small.hp = 1;
    far.hp = 1;
    const damage = small.derived.atkMax;
    merc.hit(large, { kind: DamageKind.True, fixed: 1e6 });
    expect(small.hp).toBeGreaterThanOrEqual(small.derived.maxHp * 0.3);
    expect(far.hp).toBe(1);
    expect(small.derived.atkMax / damage).toBeCloseTo(1.2, 1);
  });

  it('Shielded: a ward of 25% of health takes damage first and refills after 5 seconds unhit', () => {
    const sim = arena(['shielded']);
    const large = placed(sim, LARGE);
    const merc = spawnMerc(sim, 'vanguard', 5, 70, 70);
    const ward = large.derived.maxHp * 0.25;
    expect(effectsOf(sim).wardOf(large).most).toBeCloseTo(ward, 5);
    merc.hit(large, { kind: DamageKind.True, fixed: Math.floor(ward) });
    expect(large.hp).toBe(large.derived.maxHp);
    run(sim, 5.5);
    expect(effectsOf(sim).wardOf(large).ward).toBeCloseTo(ward, 5);
  });

  it("Bound: the area's large monsters share their health", () => {
    const sim = arena(['bound']);
    const a = placed(sim, LARGE);
    const b = placed(sim, LARGE, 40, 40);
    const merc = spawnMerc(sim, 'vanguard', 5, 31, 30);
    merc.hit(a, { kind: DamageKind.True, fixed: 100 });
    expect(a.hp).toBeLessThan(a.derived.maxHp);
    expect(b.hp).toBeLessThan(b.derived.maxHp);
  });

  it('Teleport: a large monster blinks to the bearer every 6 seconds', () => {
    const sim = arena(['teleport']);
    const large = placed(sim, LARGE, 10, 10);
    large.aware = true;
    large.kit.moveSpeed = 0;
    spawnBearer(sim, 60, 60);
    let jumped = 0;
    let last = { x: large.x, z: large.z };
    for (let t = 0; t < 9; t += DT) {
      sim.tick(DT);
      jumped = Math.max(jumped, Math.hypot(large.x - last.x, large.z - last.z));
      last = { x: large.x, z: large.z };
    }
    expect(jumped).toBeGreaterThan(20);
  });

  it("gives a monster made mid-fight the area's effects, a Last Call follower included", () => {
    const sim = arena(['brutal', 'lastCall']);
    const made = spawnMonster(sim, SMALL, 20, 20);
    expect(effectsOf(sim).of(made)).toContain('brutal');
    const large = placed(sim, LARGE);
    const merc = spawnMerc(sim, 'vanguard', 5, 40, 30);
    merc.hit(large, { kind: DamageKind.True, fixed: large.derived.maxHp * 0.6 });
    run(sim, 3);
    const followers = sim.living(Side.Monster).filter((u) => u !== large && u !== made);
    expect(followers).toHaveLength(3);
    for (const f of followers) {
      expect(effectsOf(sim).of(f)).toContain('brutal');
    }
  });

  it('gives its effects once, however often the step runs', () => {
    const sim = arena(['quick', 'multishot', 'bound']);
    const base = placed(arena([]), RANGED_KINDS[0]);
    const a = placed(sim, RANGED_KINDS[0]);
    const speed = a.kit.moveSpeed;
    const again = (): void => {
      effectsOf(sim).give(a, ['quick', 'multishot', 'bound'], Element.Fire);
    };
    again();
    again();
    expect(a.kit.moveSpeed).toBe(speed);
    expect(a.kit.moveSpeed / base.kit.moveSpeed).toBeCloseTo(1.35, 5);
    expect(a.volley - base.volley).toBe(1);
  });

  it('Venomous: a hit builds Poison buildup on its target', () => {
    const sim = arena(['venomous']);
    const m = placed(sim, SMALL);
    const merc = spawnMerc(sim, 'vanguard', 5, 31, 30);
    for (let i = 0; i < 40 && !merc.statuses.has(POISON.id); i++) {
      m.hit(merc, { kind: DamageKind.True, fixed: 1 });
    }
    expect(merc.statuses.has(POISON.id) || (merc.buildup.get(POISON.id) ?? 0) > 0).toBe(true);
  });

  it('drops a unit that leaves the fight without dying', () => {
    const sim = arena(['quick']);
    const m = placed(sim, SMALL);
    m.alive = false;
    run(sim, 0.2);
    expect(effectsOf(sim).of(m)).toEqual([]);
  });

  it('an effect for large monsters only does nothing to a small monster', () => {
    const sim = arena(LARGE_ONLY_EFFECTS);
    const small = placed(sim, SMALL);
    expect(effectsOf(sim).of(small)).toEqual([]);
    expect(effectsOf(sim).of(placed(sim, LARGE)).length).toBe(LARGE_ONLY_EFFECTS.length);
  });

  it('knows a name for each of the 20 effects', () => {
    expect(ALL_EFFECTS).toHaveLength(20);
    for (const id of ALL_EFFECTS) {
      expect(AREA_EFFECT_NAME[id]).toBeTruthy();
    }
  });
});
