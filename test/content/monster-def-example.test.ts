import { describe, expect, it, vi } from 'vitest';
import { bestiaryOf } from '../../src/content/bestiary';
import { CARDS, CARD_OF } from '../../src/content/cards';
import { MONSTER_DEFS } from '../../src/content/monsters/defs';
import { PAIR_KINDS } from '../../src/content/monsters/defs/kinds';
import type { MonsterDef } from '../../src/content/monsters/defs/types';
import { isBuilt, spawnMonster } from '../../src/content/roster';
import { MONSTER_ORDER } from '../../src/game/compendium';
import { THREAT } from '../../src/gen/stage/packs';
import { C } from '../../src/render/palette';
import { type Part, drawUnit, hitFraction, isKind } from '../../src/render/rig';
import Sim from '../../src/sim/sim';
import { iconOr } from '../../src/ui/icons';

const drawn = vi.hoisted(() => ({ calls: 0, parts: 0 }));

// The worked example for a pairs node, copied from here. A def is one entry in its group file,
// and a look is one entry in the matching look file. Nothing else is edited.
vi.mock('../../src/content/monsters/defs/p1a', async () => {
  const { fixedStats: fixed } = await import('../../src/content/monsters/stats');
  const { default: monsterCard } = await import('../../src/content/monsters/defs/card');
  const def: MonsterDef = {
    kind: 'gibbetKeeper',
    name: 'Gibbet Keeper',
    phase: 0,
    size: 'small',
    faction: 'hollowed',
    template: fixed(
      { hp: 120, attack: [18, 24], armor: 10, accuracy: 12, evasion: 6 },
      { name: 'Gibbet Keeper', range: 0, kit: { reach: 1, interval: 1.2, moveSpeed: 2.4 } },
    ),
    threat: 2,
    card: monsterCard('gibbetKeeper', 'Gibbet Keeper', 1, {
      fits: [],
      describe: '+1 STR.',
      modifiers: [{ base: 'str', add: 1 }],
    }),
    bestiary: { who: 'A test monster.', how: 'It stands.' },
    icon: 'husk',
  };
  return { default: [def] };
});

vi.mock('../../src/render/looks/monsters/p1a', () => ({
  default: [
    [
      'gibbetKeeper',
      {
        base: 'husk',
        size: 1.1,
        hitFraction: 0.4,
        paper: 'bone',
        draw: ({ parts, sk }: { parts: Part[]; sk: unknown }) => {
          drawn.calls++;
          drawn.parts = parts.length;
          expect(sk).toBeDefined();
        },
      },
    ],
  ],
}));

const noop = new Proxy(
  {},
  {
    get: () => () => undefined,
    set: () => true,
  },
) as unknown as CanvasRenderingContext2D; // oxlint-disable-line typescript/no-unsafe-type-assertion

describe('a monster added in a group file', () => {
  it('a def in a group file is everywhere a monster must be', () => {
    expect(isBuilt('gibbetKeeper')).toBe(true);
    // It spawns
    const unit = spawnMonster(new Sim(1), 'gibbetKeeper', 1, 0, 0);
    expect(unit.kind).toBe('gibbetKeeper');
    expect(unit.derived.maxHp).toBe(120);
    // A card, a bestiary entry and threat
    const def = MONSTER_DEFS.get('gibbetKeeper')!;
    expect(CARD_OF.get('gibbetKeeper')).toBe(def.card);
    expect(CARDS).toContain(def.card);
    expect(bestiaryOf('gibbetKeeper')?.how).toBe('It stands.');
    expect(THREAT.gibbetKeeper).toBe(2);
    // A compendium slot, after every built monster and boss, in PAIR_KINDS order
    const added = PAIR_KINDS.filter((kind) => MONSTER_DEFS.has(kind));
    expect(MONSTER_ORDER.slice(-added.length)).toEqual(added);
    // An icon
    expect(iconOr('gibbetKeeper', 'combat')).toBe('husk');
    // A figure, drawn on its base with its added shape
    expect(isKind('gibbetKeeper')).toBe(true);
    expect(hitFraction('gibbetKeeper')).toBe(0.4);
    const rigUnit = {
      kind: 'gibbetKeeper' as const,
      x: 0,
      z: 0,
      angle: 0,
      walk: 0,
      stride: 0,
      atk: -1,
      shout: -1,
      fall: -1,
      hurt: 1,
      alert: false,
    };
    drawUnit(noop, rigUnit, (x, z) => ({ x, y: z }), C, 0, false);
    expect(drawn.calls).toBe(1);
    expect(drawn.parts).toBeGreaterThan(0);
  });
});
