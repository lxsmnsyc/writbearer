import type { Pack, Stage } from '../gen/stage';
import type Sim from '../sim/sim';
import type Unit from '../sim/unit';

export type SpawnSource =
  // Rolled with the area: packs, site keepers, the lair, mini-bosses, escorts, the boss, waves and mobs
  | 'placed'
  // Made during the fight: captains' calls, summons, raised dead, horn calls, mutator spawns
  | 'made';

export interface SpawnContext {
  // The area it spawns into, or null outside an area (tests)
  stage: Stage | null;
  source: SpawnSource;
  // The pack it belongs to, when placed from one
  pack?: Pack;
  // Its index in pack.kinds
  index?: number;
}

export type AreaSpawnStep = (unit: Unit, ctx: SpawnContext, sim: Sim) => void;

// The area each simulation has live
const areas = new WeakMap<Sim, Stage | null>();

// The tag of the spawn site now running, if any
let tag: Omit<SpawnContext, 'stage'> | null = null;

/** The area live in a simulation, or null. */
export const areaOf = (sim: Sim): Stage | null => areas.get(sim) ?? null;

/** Tells the simulation which area is live. Called when an area is entered or joined. */
export function setArea(sim: Sim, stage: Stage | null): void {
  areas.set(sim, stage);
}

/** Runs a spawn site and tags every monster it makes with where it came from. */
export function spawnTagged(
  source: SpawnSource,
  fn: () => Unit,
  extra: { pack?: Pack; index?: number } = {},
): Unit {
  const before = tag;
  tag = { source, ...extra };
  try {
    return fn();
  } finally {
    tag = before;
  }
}

/**
 * The context of a monster made now: its tag, or `made` with none. Reading it
 * spends the tag's pack and index.
 */
export function contextOf(sim: Sim): SpawnContext {
  const ctx: SpawnContext = { stage: areas.get(sim) ?? null, source: 'made', ...tag };
  // Only the first monster a site makes is the pack's own. Escorts and adds
  // made inside the same call keep the source alone.
  if (tag) {
    tag = { source: tag.source };
  }
  return ctx;
}
