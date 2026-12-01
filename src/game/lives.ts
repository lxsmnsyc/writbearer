// Merc lives in the run: the lives a merc starts with, and the stand-up of
// every fallen merc when an area is cleared. The fall itself, with its life
// spent and its wait, is in src/sim/mechanics/death.ts.
import type Sim from '../sim/sim';
import type GameState from './game/state';
import { ratingOf, rulesFor } from './rating';

/** The lives each merc starts a run with, by the sim's rating. */
export function startLives(sim: Sim): number {
  return rulesFor(ratingOf(sim)).lives;
}

/**
 * Stands up every merc that is still down, at full health with its mana kept:
 * those with no life, and those still waiting on one. Returns how many rose.
 */
export function standAtClear(g: GameState): number {
  let rose = 0;
  for (const m of g.mercs()) {
    // Step 1: a merc that is up is left as it is
    if (m.alive) {
      continue;
    }
    // Step 2: the rest stand up now, any wait cut short
    if (m.standUp()) {
      rose++;
    }
  }
  if (rose > 0) {
    g.say(rose === 1 ? 'A fallen merc stands up.' : `${rose} fallen mercs stand up.`);
    g.hooks.onChange?.();
  }
  return rose;
}
