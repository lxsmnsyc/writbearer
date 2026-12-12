import { describe, expect, it } from 'vitest';
import { type Offer, rollStartingOffers } from '../../src/content/recruits';
import { RunStreams, Stream } from '../../src/core/seed';
import { pickProblem } from '../../src/game/game/recruits';
import { START_LEVEL } from '../../src/game/stage';

function rollSix(seed: string): Offer[] {
  return rollStartingOffers(new RunStreams(seed).get(1, Stream.Recruits), START_LEVEL);
}

// The offers by index, split into fighters and the rest
function split(offers: readonly Offer[]): { fighters: number[]; others: number[] } {
  const fighters: number[] = [];
  const others: number[] = [];
  for (const [i, o] of offers.entries()) {
    (o.kind === 'cleric' ? others : fighters).push(i);
  }
  return { fighters, others };
}

describe('the pick screen', () => {
  it('shows the same six for the same seed', () => {
    for (const seed of ['ASHEN', 'WRIT', 'COAL']) {
      expect(rollSix(seed)).toEqual(rollSix(seed));
      expect(rollSix(seed)).toHaveLength(6);
    }
  });

  it('does not confirm until 4 are picked, and says how many more', () => {
    const offers = rollSix('ASHEN');
    expect(pickProblem(offers, [])).toMatch(/4 more/);
    expect(pickProblem(offers, [0, 1])).toMatch(/2 more/);
    expect(pickProblem(offers, [0, 1, 2])).toMatch(/1 more/);
  });

  it('does not confirm a party with no fighter', () => {
    const offers: Offer[] = rollSix('ASHEN').map((o, i) => ({
      ...o,
      kind: i < 4 ? 'cleric' : o.kind,
    }));
    expect(pickProblem(offers, [0, 1, 2, 3])).toMatch(/fighter/);
  });

  it('confirms 4 with a fighter, over many seeds', () => {
    for (let i = 0; i < 200; i++) {
      const offers = rollSix(`S${i}`);
      const { fighters, others } = split(offers);
      const picked = [fighters[0], ...[...fighters.slice(1), ...others].slice(0, 3)];
      expect(pickProblem(offers, picked), `S${i}`).toBeNull();
    }
  });

  it('refuses a repeated or unknown recruit, and a fifth', () => {
    const offers = rollSix('ASHEN');
    expect(pickProblem(offers, [0, 0, 1, 2])).not.toBeNull();
    expect(pickProblem(offers, [0, 1, 2, 9])).not.toBeNull();
    expect(pickProblem(offers, [0, 1, 2, 3, 4])).toMatch(/at most/);
  });
});
