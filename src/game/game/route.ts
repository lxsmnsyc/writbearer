// The layer's map and the party's way through it: which area it is in, what
// lies beyond each exit, and how the next area is planned and built.
import type RNG from '../../core/rng';
import { Stream } from '../../core/seed';
import { encounterById } from '../../gen/encounters';
import { fieldedPair } from '../../gen/stage/waves';
import {
  type Ahead,
  type AreaPlan,
  type ExitSide,
  type Fight,
  type Stage,
  generateStage,
} from '../../gen/stage';
import { MAP_ROLLS } from '../../gen/map-rolls';
import { type Cell, type LayerMap, type MapNode, generateLayerMap, seenAs } from '../../gen/graph';
import { AREAS_PER_LAYER, PHASES, TOMB_PHASE, phaseOf } from '../../gen/layers';
import { BOSS_ROLL, rollBoss } from '../../content/bosses/index';
import { type MiniBossId, miniBossesBy, miniBossesOf } from '../../content/minibosses';
import { EVENT_BY_ID, pickEvent } from '../../content/events';
import type GameState from './state';

const AREA_ROW_STREAM = 100;
// Towns stand in the first two layers only.
const TOWN_LAYERS = 2;
// How often an ordinary fight from the Rift Road down holds a mini-boss
const MINI_BOSS_CHANCE = 0.25;

// Whether the story's last phase is on: no boss, and the tomb below its last column.
export function inTombPhase(g: GameState): boolean {
  return phaseOf(g.stageIndex) === TOMB_PHASE;
}

// Whether an area is the last of its map, where the way down is: the boss's,
// or any area of the last column in the tomb's phase.
function endsMap(g: GameState, node: MapNode): boolean {
  return node.kind === 'boss' || g.node?.column === g.map.columns.length - 1;
}

// The area the party is in on the layer's map.
export function here(g: GameState): MapNode | null {
  return g.node ? (g.map.columns[g.node.column]?.[g.node.row] ?? null) : null;
}

// What lies beyond each of this area's exits.
export function aheadOf(g: GameState, node: MapNode | null): Ahead[] {
  if (!node) {
    return g.map.columns[0].map((n) => seenAs(n).kind);
  }
  if (endsMap(g, node)) {
    return ['down'];
  }
  const next = g.map.columns[(g.node?.column ?? 0) + 1];
  return node.next.map((row) => seenAs(next[row]).kind);
}

// The areas beyond each of this area's exits, for their signposts.
export function fightsAhead(g: GameState, node: MapNode | null): (Fight | undefined)[] {
  if (!node) {
    return g.map.columns[0].map(seenAs);
  }
  const next = g.map.columns[(g.node?.column ?? 0) + 1] ?? [];
  return endsMap(g, node) ? [] : node.next.map((row) => seenAs(next[row]));
}

// Rolls the map of the layer the current area is in.
export function rollMap(g: GameState): void {
  const layer = phaseOf(g.stageIndex);
  const tomb = inTombPhase(g);
  // Towns stand only in the layers where people still live.
  const rng = g.streams.area(1, Stream.Map, layer);
  g.map = generateLayerMap(rng, layer === 0 ? 1 : 2, layer < TOWN_LAYERS, layer, tomb);
  // The rolls after the map's own draws keep every seed's map as it was.
  const ctx = { phase: biome(g), rating: g.rating };
  for (const roll of MAP_ROLLS) {
    roll(rng, g.map, ctx);
  }
  // The last phase has no boss: its map ends on the way down to the tomb.
  if (!tomb) {
    // The boss is rolled apart from the map's own stream, so no node shifts.
    g.map.columns[AREAS_PER_LAYER - 1][0].boss = rollBoss(
      g.streams.area(1, Stream.Map, BOSS_ROLL + layer),
      layer,
    );
  }
  g.path = [];
}

// Which phase's ground and monsters the current area has: its own.
export function biome(g: GameState): number {
  const phase = phaseOf(g.stageIndex);
  return Math.min(phase, PHASES.length - 1);
}

// Where the party is, for the HUD and the map: the phase's name.
export function region(g: GameState): string {
  const phase = phaseOf(g.stageIndex);
  return PHASES[Math.min(phase, PHASES.length - 1)].name;
}

// The map column an index in the run stands for. A Waystation shares the
// index of its phase's column 1.
export function columnAt(g: GameState): number {
  const column = g.stageIndex % AREAS_PER_LAYER;
  return Math.min(Math.max(column, 0), g.map.columns.length - 1);
}

// Enters an area of the layer's map, by its column and row.
export function goTo(g: GameState, column: number, row: number): void {
  g.node = { column, row };
  g.path.push({ column, row });
  g.stageIndex = phaseOf(g.stageIndex) * AREAS_PER_LAYER + column;
}

// Builds the area the party is in, as the map has it, or as `kind`.
export function buildStage(g: GameState, kind?: MapNode['kind']): Stage {
  const node = here(g);
  const row = g.node?.row ?? 0;
  const area = g.stageIndex + AREA_ROW_STREAM * row;
  g.pendingEvent = null;
  // A test or playtest may turn every fight into a Labyrinth area
  const labyrinthForced = g.options.objective === 'labyrinth' && node?.objective !== undefined;
  const plan: AreaPlan = {
    kind: labyrinthForced ? 'labyrinth' : (kind ?? node?.kind ?? 'combat'),
    ahead: aheadOf(g, node),
    aheadFights: fightsAhead(g, node),
    objective:
      labyrinthForced || node?.kind === 'labyrinth'
        ? 'labyrinth'
        : node?.objective && (g.options.objective ?? node.objective),
    biome: biome(g),
    boss: node?.kind === 'boss' ? node.boss : undefined,
    encounter: node?.encounter,
    effects: node?.effects,
    rating: g.rating,
  };
  plan.sides = sidesAhead(g);
  // The director sets how much threat a fight holds, by the party's standing.
  if (plan.objective) {
    plan.scale = g.director.scale(plan.kind === 'elite');
    plan.mutators = node?.mutators;
    plan.miniBoss = pickMiniBoss(g, plan, area);
  }
  if (plan.kind === 'event') {
    const rng = g.streams.area(1, Stream.Events, area);
    const forced = g.options.event ? EVENT_BY_ID.get(g.options.event) : undefined;
    const def = forced ?? pickEvent(rng, biome(g), g.eventsSeen);
    g.eventsSeen.add(def.id);
    g.pendingEvent = { def, rng, state: rng.state };
    plan.scene = def.props;
  }
  // Each area of a column lays out from its own stream; the first keeps
  // the stream areas had before the map.
  return generateStage(g.streams.area(1, Stream.Layout, area), g.stageIndex, plan);
}

/**
 * Which edge each of the current area's exits leaves by, from the layer's
 * plan: toward the room each road leads to, ahead, left or right of the
 * way the party came in. So the world turns as the map shows it.
 */
export function sidesAhead(g: GameState): ExitSide[] {
  const node = here(g);
  const { columns, start } = g.map;
  if (!node) {
    return sidesToward(
      start,
      { x: 1, y: 0 },
      columns[0].map((n) => n.cell),
    );
  }
  if (node.kind === 'boss') {
    return [];
  }
  const before = g.path.at(-2);
  const from = before ? (columns[before.column]?.[before.row]?.cell ?? start) : start;
  const facing = { x: node.cell.x - from.x, y: node.cell.y - from.y };
  const next = columns[(g.node?.column ?? 0) + 1] ?? [];
  return sidesToward(
    node.cell,
    facing,
    node.next.map((row) => next[row].cell),
  );
}

// Whether a fight holds a mini-boss, and which: always in an Elite fight,
// a quarter of the time from the Rift Road down, never one met before in
// the run, and none in a Labyrinth, an Ambush or a Ritual.
function pickMiniBoss(g: GameState, plan: AreaPlan, area: number): MiniBossId | undefined {
  const o = plan.objective;
  if (!o || o === 'labyrinth' || o === 'ambush' || o === 'ritual') {
    return undefined;
  }
  const elite = plan.kind === 'elite';
  if (!elite && o === 'horde') {
    return undefined;
  }
  const rng = g.streams.area(1, Stream.Director, area);
  const layer = biome(g);
  if (plan.encounter) {
    return pickByEncounter(g.metMiniBosses, plan, rng);
  }
  if (!elite && (layer < 1 || !rng.chance(MINI_BOSS_CHANCE))) {
    return undefined;
  }
  const left = miniBossesOf(layer).filter((m) => !g.metMiniBosses.has(m.id));
  if (left.length === 0) {
    return undefined;
  }
  const pick = rng.pick(left);
  g.metMiniBosses.add(pick.id);
  return pick.id;
}

// With an encounter (doc 18 "Mini-bosses"): none in an Elite area, whose farthest
// boss spot takes an elite large monster; else a quarter of the time, one built
// on the encounter's large or small monster, from the first phase.
export function pickByEncounter(
  met: ReadonlySet<MiniBossId> & { add(id: MiniBossId): unknown },
  plan: AreaPlan,
  rng: RNG,
): MiniBossId | undefined {
  if (plan.kind === 'elite' || !plan.encounter || !rng.chance(MINI_BOSS_CHANCE)) {
    return undefined;
  }
  const def = encounterById(plan.encounter);
  const pair = fieldedPair(plan.encounter);
  const bases = [def.large, def.small, pair.large, pair.small];
  const left = miniBossesBy(bases).filter((m) => !met.has(m.id));
  if (left.length === 0) {
    return undefined;
  }
  const pick = rng.pick(left);
  met.add(pick.id);
  return pick.id;
}

/** This layer's map, the areas crossed, and where the party is now. */
export function layerMap(g: GameState): {
  map: LayerMap;
  path: { column: number; row: number }[];
  at: { column: number; row: number } | null;
  layer: number;
  title: string;
} {
  return {
    // An Ambush shows as a Camp until the party has been there.
    map: {
      ...g.map,
      columns: g.map.columns.map((column, c) =>
        column.map((n, row) =>
          g.path.some((p) => p.column === c && p.row === row) ? n : seenAs(n),
        ),
      ),
    },
    path: [...g.path],
    at: g.node,
    layer: Math.floor(g.stageIndex / AREAS_PER_LAYER),
    title: region(g),
  };
}

/**
 * The edge of an area each road leaves by, for rooms on the layer's plan:
 * the one straight on from the way in is ahead, east as the area is built;
 * the one to its left north, and to its right south.
 */
export function sidesToward(from: Cell, facing: Cell, rooms: readonly Cell[]): ExitSide[] {
  const sides = rooms.map((r) => {
    const d = { x: r.x - from.x, y: r.y - from.y };
    if (d.x === facing.x && d.y === facing.y) {
      return 'east';
    }
    // Left of the way in, as an area turned to face it has its north
    return d.x === facing.y && d.y === -facing.x ? 'north' : 'south';
  });
  // A road to a room that is not beside this one (a Labyrinth column's second
  // exit) can share an edge with another: it takes an edge no road uses.
  const used = new Set<ExitSide>();
  const spare: ExitSide[] = (['east', 'north', 'south'] as const).filter((s) => !sides.includes(s));
  for (const [k, side] of sides.entries()) {
    if (used.has(side)) {
      sides[k] = spare.shift() ?? side;
    }
    used.add(sides[k]);
  }
  return sides;
}
