import { describe, expect, it } from 'vitest';
import { EVENTS, type EventScene } from '../../src/content/events';
import { BASE_BY_ID } from '../../src/content/items';
import { spawnBearer, spawnMerc } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { Pack } from '../../src/game/inventory';
import { potionStack } from '../../src/gen/loot';
import { generateGuild, generateStage } from '../../src/gen/stage';
import Sim from '../../src/sim/sim';
import { Side } from '../../src/sim/types';

// The party units on the field, living or not.
function countParty(sim: Sim): number {
  let n = 0;
  for (const u of sim.units) {
    if (u.side === Side.Party) {
      n++;
    }
  }
  return n;
}

describe('no hiring after the Guild House', () => {
  it('every Event choice leaves the party the size it was', () => {
    for (const def of EVENTS) {
      for (let seed = 1; seed <= 4; seed++) {
        // One run per choice of the Event
        for (let pick = 0; pick < 4; pick++) {
          // Step 1: a party of two mercs and the bearer, with gold and a potion.
          const sim = new Sim(1);
          spawnBearer(sim, 10, 10);
          spawnMerc(sim, 'vanguard', 6, 11, 10);
          spawnMerc(sim, 'ranger', 6, 11, 11);
          const pack = new Pack();
          pack.gold = 10000;
          pack.add(potionStack(BASE_BY_ID.get('healingDraught')!, 2));
          const scene: EventScene = {
            rng: new RNG(seed),
            sim,
            pack,
            level: 5,
            at: { x: 14, z: 12 },
            give: () => {},
          };
          // Step 2: make the choice and count the party again.
          const play = def.begin(scene);
          const before = countParty(sim);
          if (pick < play.choices.length && !play.choices[pick].why?.()) {
            play.choices[pick].pick();
          }
          expect(countParty(sim), `${def.id} choice ${pick}`).toBe(before);
        }
      }
    }
  });

  it('a Town, a Camp and a field hold no merc to hire', () => {
    for (let seed = 1; seed <= 6; seed++) {
      for (const kind of ['town', 'camp', 'combat'] as const) {
        const stage = generateStage(new RNG(seed), 6, { kind, ahead: ['combat'] });
        expect(stage.recruits, `${kind} ${seed}`).toBeUndefined();
        expect(stage.props.some((p) => p.kind === 'campfire') && kind === 'town').toBe(false);
      }
    }
  });

  it('the Guild House still offers recruits', () => {
    const stage = generateGuild(new RNG(1), ['combat']);
    expect(stage.recruits?.length).toBeGreaterThan(0);
  });
});
