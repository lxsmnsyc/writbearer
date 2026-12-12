import { describe, expect, it } from 'vitest';
import { CARDS } from '../../src/content/cards';
import { BASE_BY_ID } from '../../src/content/items';
import { itemLines, itemName, plainItem } from '../../src/gen/loot';

// An item is its base, sockets and cards. Nothing is rolled per copy.

describe('an item', () => {
  it('has no quality, affixes, refine, element or item level', () => {
    const sword = plainItem(BASE_BY_ID.get('armingSword')!);
    for (const key of ['quality', 'affixes', 'refine', 'element', 'itemLevel']) {
      expect(key in sword, key).toBe(false);
    }
  });

  it('takes the middle of its base', () => {
    const base = BASE_BY_ID.get('armingSword')!;
    const sword = plainItem(base);
    expect(sword.rolls.min).toBe(Math.round((base.damage!.min.min + base.damage!.min.max) / 2));
  });

  it('is named by its base and shows base stats, requirements, sockets and cards', () => {
    const sword = plainItem(BASE_BY_ID.get('armingSword')!);
    sword.sockets = 2;
    sword.cards = [CARDS[0]];
    expect(itemName(sword)).toBe(sword.base.name);
    const lines = itemLines(sword);
    expect(lines.some((l) => l.startsWith('Damage '))).toBe(true);
    expect(lines.some((l) => l.startsWith('Requires '))).toBe(true);
    expect(lines.some((l) => l.startsWith('Sockets: ') && l.includes(CARDS[0].name))).toBe(true);
    expect(lines.some((l) => l.includes('Weight'))).toBe(false);
    expect(lines.some((l) => l.includes('Refined'))).toBe(false);
  });
});
