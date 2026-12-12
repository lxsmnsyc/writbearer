import { afterEach, describe, expect, it } from 'vitest';
import { JOBS, JOB_KINDS } from '../../src/content/jobs';
import { spawnMerc } from '../../src/content/roster';
import { CHALLENGE, CRUSH, INTERCEPT, SHIELD_WALL_SKILL } from '../../src/content/vanguard';
import { EventPriority } from '../../src/core/event-emitter';
import RNG from '../../src/core/rng';
import { SimEvents } from '../../src/sim/events';
import { loadMerc, saveMerc } from '../../src/game/save';
import {
  COVENANT_CAP,
  MAX_RANK,
  type Tier,
  type Upgrade,
  cannotPick,
  castLinked,
  countOf,
  covenantsOf,
  heldOn,
  isLinkedCast,
  offerTier,
  pickUpgrade,
  raise,
  rankCap,
  spellOf,
  tierOf,
} from '../../src/sim/builds';
import { gainXp, xpToNext } from '../../src/sim/progress';
import Sim from '../../src/sim/sim';
import type Unit from '../../src/sim/unit';
import { setRank, withUpgrade } from '../support/build';

// The Vanguard's spells, in cast order
const SPELLS = [INTERCEPT, CHALLENGE, SHIELD_WALL_SKILL, CRUSH];

// A test upgrade: a cheaper spell, unless `extra` says otherwise.
const upgrade = (spell: string, n: number, extra: Partial<Upgrade> = {}): Upgrade => ({
  id: `${spell}-${n}`,
  spell,
  name: `${spell} ${n}`,
  describe: () => 'A test upgrade.',
  patch: { cost: 0 },
  ...extra,
});

// Three per spell: Challenge's, Crush's, Shield Wall's, then Intercept's
const POOL: Upgrade[] = [CHALLENGE, CRUSH, SHIELD_WALL_SKILL, INTERCEPT].flatMap((s) =>
  [1, 2, 3].map((n) => upgrade(s.id, n)),
);

// A line that costs 10 more mana per copy held, so the count shows in the cast.
const costly = (spell: string, n: number, tier: Tier, extra: Partial<Upgrade> = {}): Upgrade =>
  upgrade(spell, n, {
    tier,
    describe: (_, count = 1) => `${10 * count} more mana.`,
    patch: (s, count) => ({ cost: s.cost + 10 * count }),
    ...extra,
  });

// Tiered pool: 2 commons, 1 elite and 3 covenants per spell. Challenge
// deals no damage: it has a damage covenant and a damage common.
function tiered(): Upgrade[] {
  const pool: Upgrade[] = [];
  for (const s of SPELLS) {
    pool.push(costly(s.id, 1, 'common'), costly(s.id, 2, 'common'), costly(s.id, 3, 'elite'));
    for (const n of [4, 5, 6]) {
      pool.push(upgrade(s.id, n, { tier: 'covenant', patch: { cooldown: n } }));
    }
  }
  pool.push(
    upgrade('challenge', 7, { tier: 'covenant', damage: true }),
    costly('challenge', 8, 'common', { damage: true }),
  );
  return pool;
}

// The Vanguard's own upgrades, put back after each test
const UPGRADES = JOBS.vanguard.upgrades;

// Stands in for the Vanguard's upgrades, as a later version of the game might.
function useUpgrades(pool: Upgrade[]): void {
  JOBS.vanguard.upgrades = pool;
}

// A Vanguard, with the pool standing in for its upgrades.
function merc(level = 5, pool = POOL): Unit {
  useUpgrades(pool);
  return spawnMerc(new Sim(1), 'vanguard', level, 0, 0);
}

// The upgrade with this id in the Vanguard's current pool.
function byId(id: string): Upgrade {
  const found = JOBS.vanguard.upgrades.find((u) => u.id === id);
  if (!found) {
    throw new Error(`No upgrade ${id}.`);
  }
  return found;
}

// Picks an upgrade, failing the test if it cannot.
function pick(m: Unit, id: string): void {
  const why = pickUpgrade(m, byId(id));
  if (why) {
    throw new Error(why);
  }
}

const roundTrip = <T>(value: T): T => structuredClone(value);

describe('the Cleric covenants in the build model', () => {
  it('holds all 3 Heal covenants at once, and offers each (1,000 seeds)', () => {
    const cleric = spawnMerc(new Sim(1), 'cleric', 10, 0, 0);
    const heal = JOBS.cleric.upgrades.filter((u) => u.spell === 'heal' && u.tier === 'covenant');
    expect(heal.map((u) => u.id).sort()).toEqual(['clChainMend', 'clTriage', 'clWrath']);
    const seen = new Set<string>();
    for (let seed = 0; seed < 1000; seed++) {
      for (const u of offerTier(cleric, 'covenant', new RNG(seed))) {
        seen.add(u.id);
      }
    }
    for (const u of heal) {
      expect(seen.has(u.id), u.id).toBe(true);
      expect(pickUpgrade(cleric, u), u.id).toBeNull();
    }
    expect(covenantsOf(cleric, 'heal')).toHaveLength(COVENANT_CAP);
  });
});

describe('the build model', () => {
  afterEach(() => {
    useUpgrades(UPGRADES);
  });

  it('caps a spell’s rank by merc level, at most 10', () => {
    expect(rankCap(1)).toBe(1);
    expect(rankCap(2)).toBe(2);
    expect(rankCap(5)).toBe(3);
    expect(rankCap(18)).toBe(10);
    expect(rankCap(40)).toBe(MAX_RANK);
  });

  it('knows its 4 spells at rank 1, casts them in order, and arrives with level − 1 shards', () => {
    const m = merc(5);
    expect(m.skills.map((s) => s.id)).toEqual(SPELLS.map((s) => s.id));
    expect(SPELLS.map((s) => m.skillRank(s.id))).toEqual([1, 1, 1, 1]);
    expect(m.shards).toBe(4);
    expect(m.skillPoints).toBe(0);
  });

  it('gains a shard per level, not a skill point', () => {
    const m = merc(5);
    gainXp(m, xpToNext(5));
    expect(m.level).toBe(6);
    expect(m.shards).toBe(5);
    expect(m.skillPoints).toBe(0);
  });

  it('raises a spell with a shard, up to the cap', () => {
    const m = merc(5);
    expect(raise(m, 'crush')).toBeNull();
    expect(raise(m, 'crush')).toBeNull();
    expect(m.skillRank('crush')).toBe(3);
    expect(m.shards).toBe(2);
    expect(raise(m, 'crush')).toBe('Needs level 6.');
    expect(m.skillRank('crush')).toBe(3);
    expect(m.shards).toBe(2);
  });

  it('cannot raise with no shards, or a spell it does not know', () => {
    const m = merc(5);
    m.shards = 0;
    expect(raise(m, 'crush')).toBe('No shards.');
    m.shards = 1;
    expect(raise(m, 'smite')).toBe('Not one of its spells.');
    setRank(m, 'crush', MAX_RANK);
    m.level = 30;
    expect(raise(m, 'crush')).toBe('Mastered.');
  });

  it('casts a spell with its upgrade’s patch', () => {
    const cheap = upgrade('crush', 4, { patch: { cost: 0, cooldown: 1 } });
    const m = merc(5, [cheap]);
    expect(spellOf(m, CRUSH)).toBe(CRUSH);
    withUpgrade(m, cheap);
    const cast = spellOf(m, CRUSH);
    expect(cast.id).toBe('crush');
    expect(cast.cost).toBe(0);
    expect(cast.cooldown).toBe(1);
    expect(cast.release).toBe(CRUSH.release);
    expect(m.skills[3]).toEqual(cast);
  });

  it('starts an upgrade’s passive at the spell’s rank, and again as the rank rises', () => {
    const ranks: number[] = [];
    let running = 0;
    const effect = upgrade('crush', 9, {
      patch: undefined,
      effect: {
        id: 'test',
        setup: (_, rank) => ({
          start: () => {
            ranks.push(rank);
            running++;
          },
          stop: () => {
            running--;
          },
        }),
      },
    });
    const m = merc(5, [effect]);
    withUpgrade(m, effect);
    raise(m, 'crush');
    expect(ranks).toEqual([1, 2]);
    expect(running).toBe(1);
  });

  it('loads the jobs’ upgrades from before the tiers as elites, held once', () => {
    let n = 0;
    let untiered = 0;
    for (const kind of JOB_KINDS) {
      // Jobs moved to the tiers declare a tier on every upgrade.
      if (JOBS[kind].upgrades.some((u) => u.tier !== undefined)) {
        continue;
      }
      untiered++;
      for (const u of JOBS[kind].upgrades) {
        expect(tierOf(u), u.id).toBe('elite');
        n++;
      }
    }
    expect(n).toBe(12 * untiered);
    const m = merc(5, UPGRADES);
    const first = UPGRADES.find((u) => u.spell === 'crush')!;
    expect(pickUpgrade(m, first)).toBeNull();
    expect(countOf(m, first.id)).toBe(1);
    expect(heldOn(m, 'crush')).toEqual([{ upgrade: first, count: 1 }]);
  });
});

describe('upgrade tiers', () => {
  afterEach(() => {
    useUpgrades(UPGRADES);
  });

  it('stacks a common 5 times, and its patch grows with the count', () => {
    const m = merc(5, tiered());
    for (let i = 1; i <= 5; i++) {
      pick(m, 'crush-1');
      expect(countOf(m, 'crush-1')).toBe(i);
      expect(spellOf(m, CRUSH).cost).toBe(CRUSH.cost + 10 * i);
    }
    expect(m.skills[3].cost).toBe(CRUSH.cost + 50);
    expect(heldOn(m, 'crush')).toHaveLength(1);
    expect(byId('crush-1').describe(1, countOf(m, 'crush-1'))).toBe('50 more mana.');
  });

  it('stacks an elite with no cap', () => {
    const m = merc(5, tiered());
    for (let i = 0; i < 12; i++) {
      pick(m, 'crush-3');
    }
    expect(countOf(m, 'crush-3')).toBe(12);
  });

  it('folds commons and elites first, then covenants, whatever the pick order', () => {
    const m = merc(5, tiered());
    pick(m, 'crush-4');
    pick(m, 'crush-1');
    pick(m, 'crush-1');
    pick(m, 'crush-3');
    const held = heldOn(m, 'crush').map((h) => [h.upgrade.id, h.count]);
    expect(held).toEqual([
      ['crush-1', 2],
      ['crush-3', 1],
      ['crush-4', 1],
    ]);
    const cast = spellOf(m, CRUSH);
    expect(cast.cost).toBe(CRUSH.cost + 20 + 10);
    expect(cast.cooldown).toBe(4);
  });

  it('holds up to 3 covenants on a spell, each once', () => {
    const pool = [...tiered(), upgrade('crush', 9, { tier: 'covenant' })];
    const m = merc(5, pool);
    pick(m, 'crush-4');
    expect(cannotPick(m, byId('crush-4'))).toBe('Already held.');
    pick(m, 'crush-5');
    pick(m, 'crush-6');
    expect(covenantsOf(m, 'crush').map((u) => u.id)).toEqual(['crush-4', 'crush-5', 'crush-6']);
    expect(pickUpgrade(m, byId('crush-9'))).toBe(`The spell holds ${COVENANT_CAP} covenants.`);
    expect(covenantsOf(m, 'crush')).toHaveLength(3);
    expect(offerTier(m, 'covenant', new RNG(1), 20).some((u) => u.spell === 'crush')).toBe(false);
  });

  it('offers 3 cards of the tier asked, the same for a seed', () => {
    const m = merc(5, tiered());
    for (const tier of ['common', 'elite', 'covenant'] as const) {
      const offer = offerTier(m, tier, new RNG(11));
      expect(offer).toHaveLength(3);
      expect(new Set(offer).size).toBe(3);
      for (const u of offer) {
        expect(tierOf(u)).toBe(tier);
      }
      expect(offerTier(m, tier, new RNG(11))).toEqual(offer);
    }
  });

  it('leaves a held covenant out of the offers', () => {
    const m = merc(5, tiered());
    pick(m, 'crush-4');
    for (let seed = 0; seed < 200; seed++) {
      const offer = offerTier(m, 'covenant', new RNG(seed), 30);
      expect(offer.map((u) => u.id)).not.toContain('crush-4');
    }
  });

  it('always offers a card for the spell holding a covenant (1,000 seeds)', () => {
    const m = merc(5, tiered());
    pick(m, 'crush-4');
    for (let seed = 0; seed < 1000; seed++) {
      for (const tier of ['common', 'elite'] as const) {
        const offer = offerTier(m, tier, new RNG(seed));
        expect(
          offer.some((u) => u.spell === 'crush'),
          `seed ${seed}`,
        ).toBe(true);
      }
    }
  });

  it('pulls equally toward each spell holding a covenant', () => {
    const m = merc(5, tiered());
    pick(m, 'crush-4');
    pick(m, 'intercept-4');
    // Elites: one per spell, so a card for a spell comes from its pull or by chance.
    const seen = { crush: 0, intercept: 0 };
    for (let seed = 0; seed < 1000; seed++) {
      const spells = offerTier(m, 'elite', new RNG(seed), 1).map((u) => u.spell);
      expect(['crush', 'intercept']).toContain(spells[0]);
      if (spells[0] === 'crush') {
        seen.crush++;
      } else {
        seen.intercept++;
      }
    }
    expect(seen.crush).toBeGreaterThan(400);
    expect(seen.intercept).toBeGreaterThan(400);
  });

  it('offers a no-damage spell no damage line before its damage covenant', () => {
    const m = merc(5, tiered());
    const line = byId('challenge-8');
    expect(cannotPick(m, line)).toBe('Needs challenge 7 first.');
    for (let seed = 0; seed < 300; seed++) {
      const offer = offerTier(m, 'common', new RNG(seed), 30);
      expect(offer).not.toContain(line);
    }
    pick(m, 'challenge-7');
    expect(cannotPick(m, line)).toBeNull();
    expect(offerTier(m, 'common', new RNG(1), 30)).toContain(line);
  });

  it('lets an unbuilt damage covenant hold back no damage line', () => {
    const pool = tiered().filter((u) => u.id !== 'challenge-7');
    pool.push(upgrade('challenge', 7, { tier: 'covenant', damage: true, patch: undefined }));
    const m = merc(5, pool);
    expect(cannotPick(m, byId('challenge-8'))).toBeNull();
    expect(offerTier(m, 'common', new RNG(1), 30)).toContain(byId('challenge-8'));
  });

  it('fires a linked spell free, with its lines, and refuses a link back to it', () => {
    const m = merc(5, tiered());
    pick(m, 'crush-1');
    pick(m, 'crush-1');
    m.mana = 0;
    const fired: string[] = [];
    const inner: boolean[] = [];
    m.sim.on(SimEvents.UnitSkillRelease, EventPriority.Pre, (event) => {
      fired.push(`${event.skill.id}:${event.skill.cost}`);
      expect(isLinkedCast(m, event.skill.id)).toBe(true);
      if (event.skill.id === 'crush') {
        inner.push(castLinked(m, 'crush'), castLinked(m, 'challenge'));
      }
      // Stop the real effect: only the release itself is under test.
      event.disabled = true;
    });
    expect(castLinked(m, 'crush')).toBe(true);
    expect(fired).toEqual([`crush:${CRUSH.cost + 20}`, `challenge:${CHALLENGE.cost}`]);
    expect(inner).toEqual([false, true]);
    expect(m.mana).toBe(0);
    expect(m.skillCooldowns.get('crush') ?? 0).toBe(0);
    expect(m.skillCooldowns.get('challenge') ?? 0).toBe(0);
    expect(m.cast).toBeNull();
    expect(isLinkedCast(m, 'crush')).toBe(false);
    expect(castLinked(m, 'smite')).toBe(false);
  });

  it('offers a line that requires a covenant only once the unit holds it', () => {
    const line = costly('intercept', 9, 'elite', { requires: 'intercept-4' });
    const m = merc(5, [...tiered(), line]);
    expect(cannotPick(m, line)).toBe('Needs intercept 4 first.');
    for (let seed = 0; seed < 300; seed++) {
      expect(offerTier(m, 'elite', new RNG(seed), 30)).not.toContain(line);
    }
    pick(m, 'intercept-4');
    expect(cannotPick(m, line)).toBeNull();
    expect(offerTier(m, 'elite', new RNG(1), 30)).toContain(line);
  });

  it('keeps the counts of a card above x1 through a save', () => {
    const m = merc(9, tiered());
    pickUpgrade(m, byId('crush-1'), 1.5);
    pickUpgrade(m, byId('crush-3'), 2);
    expect([...m.upgrades.get('crush')!]).toContain('crush-1*0.5');
    const back = loadMerc(new Sim(1), roundTrip(saveMerc(m)), 0, 0);
    expect(countOf(back, 'crush-1')).toBe(1.5);
    expect(countOf(back, 'crush-3')).toBe(2);
    expect([...back.upgrades]).toEqual([...m.upgrades]);
    expect(spellOf(back, CRUSH)).toEqual(spellOf(m, CRUSH));
  });

  it('keeps shards, ranks, lines and covenants through a save', () => {
    const m = merc(9, tiered());
    raise(m, 'crush');
    raise(m, 'crush');
    raise(m, 'intercept');
    pick(m, 'crush-1');
    pick(m, 'crush-1');
    pick(m, 'crush-3');
    pick(m, 'crush-5');
    pick(m, 'intercept-2');
    const back = loadMerc(new Sim(1), roundTrip(saveMerc(m)), 0, 0);
    expect(back.spells.map((s) => s.id)).toEqual(SPELLS.map((s) => s.id));
    expect(back.shards).toBe(5);
    expect(back.skillRank('crush')).toBe(3);
    expect(back.skillRank('intercept')).toBe(2);
    expect([...back.upgrades]).toEqual([...m.upgrades]);
    expect(countOf(back, 'crush-1')).toBe(2);
    expect(covenantsOf(back).map((u) => u.id)).toEqual(['crush-5']);
    expect(spellOf(back, CRUSH)).toEqual(spellOf(m, CRUSH));
    expect(back.skills[3]).toEqual(spellOf(m, CRUSH));
  });

  it('keeps an id it cannot find, so a later version can', () => {
    const m = merc(9);
    pick(m, POOL[4].id);
    // A version where the upgrade was renamed: its old id is not in the build.
    useUpgrades(POOL.slice(0, 4));
    const lost = loadMerc(new Sim(1), roundTrip(saveMerc(m)), 0, 0);
    expect([...lost.upgrades]).toEqual([['crush', [POOL[4].id]]]);
    expect(spellOf(lost, CRUSH)).toBe(CRUSH);
    const saved = roundTrip(saveMerc(lost));
    expect(saved.upgrades).toEqual([['crush', [POOL[4].id]]]);

    useUpgrades(POOL);
    const found = loadMerc(new Sim(1), saved, 0, 0);
    expect(spellOf(found, CRUSH).cost).toBe(0);
  });

  it('loads an old save’s elite upgrade once, or pays a shard for one that is gone', () => {
    const saved = roundTrip(saveMerc(merc(9)));
    const shards = saved.shards ?? 0;
    saved.upgrades = [
      ['crush', POOL[4].id],
      ['challenge', 'renamedLongAgo'],
    ];
    const back = loadMerc(new Sim(1), saved, 0, 0);
    expect([...back.upgrades]).toEqual([['crush', [POOL[4].id]]]);
    expect(countOf(back, POOL[4].id)).toBe(1);
    expect(spellOf(back, CRUSH).cost).toBe(0);
    expect(back.shards).toBe(shards + 1);
  });

  it('gives an old save’s tree ranks back as shards', () => {
    // Saved while the Vanguard was on its tree: 3 points spent, 4 left.
    const saved = roundTrip(saveMerc(merc(8)));
    delete saved.shards;
    delete saved.upgrades;
    saved.skillPoints = 4;
    saved.ranks = [
      ['challenge', 2],
      ['shieldWall', 1],
    ];
    const back = loadMerc(new Sim(1), saved, 0, 0);
    expect(back.shards).toBe(7);
    expect(back.skillPoints).toBe(0);
    expect(SPELLS.map((s) => back.skillRank(s.id))).toEqual([1, 1, 1, 1]);
    expect([...back.passives.keys()]).toEqual(['sunder']);
    expect(back.skills.map((s) => s.id)).toEqual(SPELLS.map((s) => s.id));
  });
});
