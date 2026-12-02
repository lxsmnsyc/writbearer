import { describe, expect, it } from 'vitest';
import { RunStreams } from '../../src/core/seed';
import { loot } from '../../src/game/game/pickups';
import type GameState from '../../src/game/game/state';
import { AREAS_PER_LAYER, itemLevel } from '../../src/gen/layers';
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
  it('take the level of the fight area they are found in', () => {
    for (const index of [0, 3, 6, 12]) {
      for (const holds of [undefined, 'gold', 'items'] as const) {
        const items = openChest(index, holds);
        expect(items.length).toBeGreaterThan(0);
        for (const item of items) {
          expect(item.itemLevel).toBe(itemLevel(index));
        }
      }
    }
  });

  it('are of a higher level in a later area of a phase than in its first', () => {
    for (let phase = 0; phase < 3; phase++) {
      const first = phase * AREAS_PER_LAYER;
      const later = first + AREAS_PER_LAYER - 2;
      const low = Math.max(...openChest(first).map((i) => i.itemLevel));
      const high = Math.min(...openChest(later).map((i) => i.itemLevel));
      expect(high).toBeGreaterThan(low);
    }
  });
});
