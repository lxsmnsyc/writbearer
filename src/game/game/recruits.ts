// The pick screen: the six recruits of a new run, the four the player takes,
// and the party standing in the Guild House once they are confirmed.
import { FIGHTERS, type Offer } from '../../content/recruits';
import { spawnMerc } from '../../content/roster';
import { startLives } from '../lives';
import type GameState from './state';
import { PARTY_SIZE } from './state';

/**
 * Why a choice of recruits cannot be confirmed, or null when it can: the
 * party needs exactly 4, and one of them a fighter (any job but the Cleric).
 */
export function pickProblem(offers: readonly Offer[], chosen: readonly number[]): string | null {
  if (new Set(chosen).size !== chosen.length || chosen.some((i) => !offers[i])) {
    return 'Pick recruits from the six on offer.';
  }
  if (chosen.length < PARTY_SIZE) {
    const left = PARTY_SIZE - chosen.length;
    return `Pick ${left} more: the party is ${PARTY_SIZE} mercs.`;
  }
  if (chosen.length > PARTY_SIZE) {
    return `The party is ${PARTY_SIZE} mercs at most.`;
  }
  const fighter = chosen.some((i) => (FIGHTERS as readonly string[]).includes(offers[i].kind));
  return fighter ? null : 'The Guild sends no Writ out without a sword: pick a fighter.';
}

/** Opens the pick screen, over the title. */
export function openPick(g: GameState): void {
  g.title = false;
  g.picking = g.stage.kind === 'guild';
  g.hooks.onTitle?.(false, g.streams.seed);
  g.hooks.onPick?.(g.picking);
}

/**
 * Confirms the chosen recruits (indexes into the six): they join the bearer
 * in the Guild House and the pick screen closes. Returns why it cannot, or null.
 */
export function confirmPick(g: GameState, chosen: readonly number[]): string | null {
  if (!g.picking) {
    return null;
  }
  const problem = pickProblem(g.starting, chosen);
  if (problem) {
    return problem;
  }
  const { x, z } = g.stage.entrance;
  chosen.forEach((index, i) => {
    join(g, g.starting[index], x + 1 - i * 0.6, z - 1 + i);
  });
  g.picking = false;
  g.hooks.onPick?.(false);
  g.views.snap(g.sim);
  g.hooks.onChange?.();
  return null;
}

function join(g: GameState, offer: Offer, x: number, z: number): void {
  const merc = spawnMerc(g.sim, offer.kind, offer.level, x, z, undefined, {
    name: offer.name,
    traits: offer.traits,
  });
  merc.lives = startLives(g.sim);
  g.compendium.meet({
    name: merc.name,
    job: merc.job.name,
    traits: offer.traits,
    level: offer.level,
  });
}
