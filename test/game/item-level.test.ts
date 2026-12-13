import { describe, expect, it } from 'vitest';
import { RunStreams } from '../../src/core/seed';
import { loot } from '../../src/game/game/pickups';
import type GameState from '../../src/game/game/state';
import type { Prop } from '../../src/gen/stage';
import { type Item, ItemType } from '../../src/sim/item';
import Sim from '../../src/sim/sim';

// Opens one chest in the area at this index, and returns its equipment.
function openChest(index: number, holds?: Prop['holds']): Item[] {
  const chest: Prop = { kind: 'chest', x: 0, z: 0, seed: 0.5, holds };
  let found: Item[] = [];
  const g = {
    bearer: { alive: true, x: 0, z: 0, distanceTo: () => 0 },
    ground: [],
    stage: { props: [chest] },
    opening: chest,
    streams: new RunStreams('ASHEN'),
    sim: new Sim(1),
    stageIndex: index,
    mercs: () => [],
    giveSpareLives: () => {},
    scatter: (items: Item[]) => {
      found = items;
    },
  } as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
  loot(g);
  return found.filter((i) => i.base.type < ItemType.Gold);
}

describe('a chest’s items', () => {
  it('hold no equipment, whatever the reward', () => {
    for (const index of [0, 3, 6, 12]) {
      for (const holds of [undefined, 'gold', 'cards', 'lives'] as const) {
        expect(openChest(index, holds)).toEqual([]);
      }
    }
  });
});
