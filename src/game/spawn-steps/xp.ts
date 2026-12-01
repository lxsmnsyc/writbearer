import { MONSTER_DEFS } from '../../content/monsters/defs';
import { isPairKind } from '../../content/monsters/defs/kinds';
import type { Stage } from '../../gen/stage';
import { XP_WEIGHT, setXpWeight, xpWeight } from '../../sim/progress';
import type Sim from '../../sim/sim';
import { Rank } from '../../sim/types';
import type Unit from '../../sim/unit';
import type { SpawnContext } from '../area-spawn';

// One area's experience: the total weight its monsters hold, and how much of
// a level the kills have given so far
interface AreaXp {
  total: number;
  given: number;
  // The weight of the monsters killed so far, whatever the cap let them give
  taken: number;
  // Set once the area is cleared or given up: later kills pay nothing
  closed: boolean;
  // Seconds of the sim when the area was first seen: its packs spawn then
  at: number;
}

// Kills never give the whole area, so the clear always has some left to fill
const KILLS_MOST = 1 - 1e-6;
// What a wave's mini-boss escort weighs, as a guess: escorts are 3 to 5 small monsters
const ESCORT_WEIGHT = 4;

const areas = new WeakMap<Stage, AreaXp>();
const owners = new WeakMap<Unit, AreaXp>();

// Whether a unit or pack carries the large flag the large step sets
const flagged = (it: object): boolean => Reflect.get(it, 'large') === true;

const isLargeKind = (kind: string): boolean =>
  isPairKind(kind) && MONSTER_DEFS.get(kind)?.size === 'large';

// A monster that came with its area: what it weighs
function weightOf(unit: Unit, ctx: SpawnContext): number {
  if (unit.rank === Rank.Boss) {
    return XP_WEIGHT.boss;
  }
  // A pack's mini-boss is the pack's first unit; a wave's is found when it dies
  if (ctx.pack?.mini) {
    return XP_WEIGHT.miniBoss;
  }
  const base = flagged(unit) || isLargeKind(unit.kind) ? XP_WEIGHT.large : XP_WEIGHT.small;
  return base + (unit.rank === Rank.Elite ? XP_WEIGHT.elite : 0);
}

// What a wave or mob rolled with the area weighs at its full size
function crowdWeight(kinds: readonly string[], elite: number, mini: boolean): number {
  let total = mini ? XP_WEIGHT.miniBoss + ESCORT_WEIGHT : 0;
  for (const [i, kind] of kinds.entries()) {
    total += isLargeKind(kind) ? XP_WEIGHT.large : XP_WEIGHT.small;
    total += i === elite ? XP_WEIGHT.elite : 0;
  }
  return total;
}

// The weight of the waves and mobs an area rolled: they spawn later
function crowdsOf(stage: Stage): number {
  let total = 0;
  for (const wave of stage.waves ?? []) {
    total += crowdWeight(wave.kinds, wave.elite, wave.mini !== undefined);
  }
  for (const mob of stage.mobs ?? []) {
    total += crowdWeight(mob.kinds, -1, false);
  }
  return total;
}

/**
 * Gives a monster placed with its area its weight. Monsters made during the
 * fight keep none, so they give nothing.
 */
export default function step(unit: Unit, ctx: SpawnContext, sim: Sim): void {
  const { stage } = ctx;
  if (ctx.source !== 'placed' || !stage || unit.kind === 'hornPost') {
    return;
  }
  let area = areas.get(stage);
  if (!area) {
    area = { total: crowdsOf(stage), given: 0, taken: 0, closed: false, at: sim.time };
    areas.set(stage, area);
  }
  const weight = weightOf(unit, ctx);
  setXpWeight(unit, weight);
  owners.set(unit, area);
  // Packs and the boss spawn as the area is entered; waves and mobs are counted above
  if (sim.time === area.at && (stage.packs.length > 0 || stage.boss)) {
    area.total += weight;
  }
}

/**
 * The share of a level a kill gives every living merc, once. It is 0 for a
 * monster made during the fight, and never takes the area past one level.
 */
export function takeKillShare(unit: Unit): number {
  const area = owners.get(unit);
  if (!area) {
    return 0;
  }
  // A wave's mini-boss has a name once it is made, which the step cannot see
  const weight = unit.named && xpWeight(unit) > 0 ? XP_WEIGHT.miniBoss : xpWeight(unit);
  if (area.closed || weight <= 0 || area.total <= 0) {
    return 0;
  }
  area.taken += weight;
  const share = Math.min(weight / area.total, 1, KILLS_MOST - area.given);
  if (share <= 0) {
    owners.delete(unit);
    return 0;
  }
  area.given += share;
  owners.delete(unit);
  return share;
}

/** Closes an area's experience when it is cleared or given up: later kills pay nothing. */
export function closeArea(stage: Stage): void {
  const area = areas.get(stage);
  if (area) {
    area.closed = true;
  }
}

/** Whether every monster the area rolled is dead and the area is still open. */
export function areaDrained(stage: Stage): boolean {
  const area = areas.get(stage);
  return area !== undefined && !area.closed && area.total > 0 && area.taken >= area.total - 1e-6;
}
