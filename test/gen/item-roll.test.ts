import { describe, expect, it } from 'vitest';
import { CARDS } from '../../src/content/cards';
import { BASE_BY_ID } from '../../src/content/items';
import { itemLines, itemName, plainItem } from '../../src/gen/loot';

// An item is its base, sockets and cards. Nothing is rolled per copy.

describe('an item', () => {
  it('has no quality, affixes, refine, element, item level or per-copy stats', () => {
    const plate = plainItem(BASE_BY_ID.get('ironPlate')!);
    for (const key of [
      'quality',
      'affixes',
      'refine',
      'element',
      'itemLevel',
      'rolls',
      'bonuses',
    ]) {
      expect(key in plate, key).toBe(false);
    }
  });

  it('is named by its base and shows base stats, sockets and cards', () => {
    const plate = plainItem(BASE_BY_ID.get('ironPlate')!);
    plate.sockets = 2;
    plate.cards = [CARDS[0]];
    expect(itemName(plate)).toBe(plate.base.name);
    const lines = itemLines(plate);
    expect(lines).toContain('+15 armor');
    expect(lines.some((l) => l.startsWith('Sockets: ') && l.includes(CARDS[0].name))).toBe(true);
    expect(lines.some((l) => l.includes('Weight'))).toBe(false);
    expect(lines.some((l) => l.includes('Refined'))).toBe(false);
  });
});
