// The rolls that run on a layer map after `generateLayerMap`, each from the
// map stream's same RNG, in this order. Add to the end: an earlier draw moves
// every seed's later ones.
import type RNG from '../../core/rng';
import { type LayerMap, settleRewards } from '../graph';
import rollAreaEffects from './effects';
import rollEncounters from './encounters';
import rollEvents from './events';
import rollLabyrinth from './labyrinth';
import addRatingElite from './rating-elite';

export interface MapRollContext {
  // Which phase's pool the map rolls from, counting from 0
  phase: number;
  rating: number;
}

export type MapRoll = (rng: RNG, map: LayerMap, ctx: MapRollContext) => void;

export const MAP_ROLLS: readonly MapRoll[] = [
  // labyrinth-area. It comes first: it adds roads, and the encounter roll must see
  // every road into a room to keep a path from meeting an encounter twice. It also
  // gives the Labyrinth areas their encounter, so it runs before the rating's Elite
  // and its marks are the same at every rating.
  rollLabyrinth,
  // encounter-roll
  rollEncounters,
  // event-nodes. Before the rating's rolls, so a seed's Events are the same at every rating.
  rollEvents,
  // rating-gen
  addRatingElite,
  // area-effects
  rollAreaEffects,
  // road-rewards. Last, so it sees every road and area the rolls above add: the
  // Labyrinth's roads and added fights can put one kind twice at a fork. It draws
  // nothing, so its place moves no seed's draws.
  settleRewards,
];
