import { describe, expect, it } from 'vitest';
import { Compendium } from '../../src/game/compendium';
import { ALL_RATINGS, FIRST_OPEN, getOpenedRating } from '../../src/game/rating';

describe('opening ratings', () => {
  it('opens the rating above the one the Creditor was beaten at, never past 8', () => {
    for (const open of ALL_RATINGS) {
      for (const beaten of ALL_RATINGS) {
        const next = getOpenedRating(open, beaten);
        const want = beaten >= 1 && beaten >= open ? Math.min(8, beaten + 1) : open;
        expect(next, `open ${open}, beaten ${beaten}`).toBe(want);
      }
    }
  });

  it('keeps the highest open rating in the compendium, only for a win', () => {
    const book = new Compendium(false);
    expect(book.openRating).toBe(FIRST_OPEN);
    book.end('risen', 1);
    book.end('fallen', 1);
    expect(book.openRating).toBe(1);
    book.end('sealed', 1);
    expect(book.openRating).toBe(2);
    book.end('sealed', 0);
    expect(book.openRating).toBe(2);

    // A merged record keeps the higher of the two
    const other = new Compendium(false);
    other.data.opened = 5;
    book.merge(other.data);
    expect(book.openRating).toBe(5);
  });
});
