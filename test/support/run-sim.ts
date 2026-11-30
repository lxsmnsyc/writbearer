// A naive whole-run simulation, headless and with no DOM: a party walks one
// path through each phase's map, fights each fight area, rests at Camps and
// ends each phase on its boss. It reports how hard each phase was. See
// docs/roadmaps/writbearer/nodes/run-sim/brief.md.
//
// It heals as the game does: Camps, the Respite road reward, blossoms on the
// ground, healing potions from drops, chests and the starter pack (handed to
// the mercs' belts), and a Town's Temple and Market. The mercs go ahead of
// the bearer, which keeps behind them.
//
// What it leaves out, as the brief allows: Events, equipment from loot,
// wages, morale, mutators' effects, the level director (every fight at its
// usual threat, and no relief blossoms), the bonus challenges and
// Horn-Bearers' alarms. A Labyrinth is counted as cleared without play. A
// Vault's key is taken the moment its holder dies.
//
// Loot it skips or orders differently from the game:
// - Monster drops roll `rollDrops` once per kill on the run's loot stream,
//   and only potions and gold are kept. The game also rolls cards, uniques,
//   set pieces and materials on the same stream after the drops, so a seed's
//   draws differ from the game's (src/game/game/listeners.ts).
// - A fight's chest is not laid on the floor: on a clear the party gets a
//   potion stack of 2, one pile of gold, the chest-side pile and the Gold
//   reward's multiplier, without the chest's item, the Arms and Cards and
//   Materials fills, the Vault's extra items or the bonus challenge's
//   upgrade (src/game/game/pickups.ts, rewards.ts).
// - Every drop and chest is picked up, and a full pack refuses an item.
// - Towns sell healing draughts only, and sell nothing of the party's.
import { EventPriority } from '../../src/core/event-emitter';
import type RNG from '../../src/core/rng';
import { RunStreams, Stream } from '../../src/core/seed';
import { BOSS_ROLL, rollBoss } from '../../src/content/bosses/index';
import { reveal } from '../../src/content/creditor';
import { BASE_BY_ID, STARTER_PACK } from '../../src/content/items';
import Footing from '../../src/game/footing';
import { Pack, packToBelt } from '../../src/game/inventory';
import { buy, raiseCost, raise as raiseMerc } from '../../src/game/town';
import { ItemType } from '../../src/sim/item';
import { potionStack, rollDrops, rollGold, rollPotion } from '../../src/gen/loot';
import { type JobKind, isJobKind } from '../../src/content/jobs';
import { type MiniBossId, miniBossesOf } from '../../src/content/minibosses';
import { spawnBearer, spawnMerc } from '../../src/content/roster';
import ObjectiveRun from '../../src/game/objective';
import { bossGives, clearTier } from '../../src/game/offers';
import { START_LEVEL, carryParty, enterStage, wakeBoss } from '../../src/game/stage';
import {
  type LayerMap,
  type MapNode,
  type Objective,
  type Reward,
  generateLayerMap,
} from '../../src/gen/graph';
import { AREAS_PER_LAYER, LAYERS, TOMB_PHASE, itemLevel, typicalLevel } from '../../src/gen/layers';
import { MAP_ROLLS } from '../../src/gen/map-rolls';
import {
  type AreaPlan,
  type Stage,
  areaBudget,
  generateStage,
  generateTomb,
} from '../../src/gen/stage';
import {
  type Upgrade,
  type Tier as UpgradeTier,
  cannotRaise,
  legendariesOf,
  offerTier,
  pickUpgrade,
  raise,
} from '../../src/sim/builds';
import { DEFAULT_TOGGLES, Stance, setToggles } from '../../src/sim/ai/orders';
import { SimEvents } from '../../src/sim/events';
import { gainShare, topUp } from '../../src/sim/progress';
import { areaDrained, closeArea, takeKillShare } from '../../src/game/spawn-steps/xp';
import { fellTurned } from '../../src/sim/control';
import Sim, { TICK } from '../../src/sim/sim';
import { restoreAll } from '../../src/sim/strip';
import { Rank, Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';
import dodge from './dodge';

/**
 * How a merc picks 1 of its 3 cards: `random` takes any card, `focus` takes
 * the card for the spell that holds the most legendaries, as the intended
 * play builds one spell.
 */
export type PickMode = 'random' | 'focus';

/** What one simulated run is asked to do. */
export interface RunOptions {
  seed: string;
  // 1 to 4 jobs
  party: readonly JobKind[];
  phases: number;
  areasPerPhase: number;
  // Default `random`
  pick?: PickMode;
  // Gets a line for each fight area as it ends, to follow a run
  trace?: (line: string) => void;
  // Told each time the party heals by a road reward or a Town: `respite` or `town`
  notes?: (what: 'respite' | 'town') => void;
  // Gets the trace of a lost run, as a block of lines
  losses?: (block: string) => void;
  // Sim-only overrides, none of them a game number
  levers?: Levers;
}

/**
 * Overrides the sim applies over the game's numbers, to measure what would
 * make a party fit for the Creditor. None changes `src/`.
 */
export interface Levers {
  // The last phase ends in the tomb at the Creditor instead of a pool boss,
  // and every pool boss gives a legendary
  final?: boolean;
  // The share of today's threat budget growth per area an area keeps: 1 is
  // the game's, 0 holds every area to the first area's budget (default 1)
  threat?: number;
  // Heals the living to full before every area, as an upper bound on the
  // Life road rewards, potions and Towns the sim leaves out
  rest?: boolean;
}

// The columns of the story's last phase: the map has no boss and ends on a
// Camp, two columns short of a full phase (TOMB_SHORT, src/gen/graph.ts:419), and its areas
// stand one index higher, after the Waystation (src/game/game/route.ts)
const TOMB_COLUMNS = AREAS_PER_LAYER - 2;
// Towns stand in the first phases only (TOWN_LAYERS, src/game/game/route.ts:21)
const TOWN_PHASES = 2;

/**
 * The tomb's stage index: 31 after the 4 phases of the story, as the game has
 * it. With fewer phases, the index after the last arena.
 */
export const tombIndexOf = (phases: number): number =>
  phases > TOMB_PHASE
    ? TOMB_PHASE * AREAS_PER_LAYER + AREAS_PER_LAYER - 1
    : phases * AREAS_PER_LAYER;

/** The areas a phase walks: the story's last phase has fewer columns. */
export function areasOf(phase: number, areasPerPhase: number): number {
  return phase === TOMB_PHASE ? Math.min(areasPerPhase, TOMB_COLUMNS) : areasPerPhase;
}

/** The stage index of an area of a phase, by its map column. */
export const indexOf = (phase: number, column: number): number =>
  phase * AREAS_PER_LAYER + column + (phase === TOMB_PHASE ? 1 : 0);

/**
 * The share of its usual threat an area holds when the budget grows by
 * `threat` of today's step per area, as the level director's scale sets it.
 */
export function threatScale(index: number, threat = 1): number {
  if (threat === 1) {
    return 1;
  }
  const first = areaBudget(0, false);
  return (first + (areaBudget(index, false) - first) * threat) / areaBudget(index, false);
}

/** What happened at the Creditor, for a run that reached the tomb. */
export interface FinalResult {
  beat: boolean;
  // Mean level of the living mercs as the seal breaks, and how many
  mercLevel: number;
  alive: number;
  // Mercs that died over the run, and of those the ones that rose for it
  souls: number;
  raised: number;
  // Seconds from the seal breaking to the end
  time: number;
}

/** How a fight area's objective came to be cleared. */
export type Cleared = 'played' | 'cap' | 'skipped';

/** What happened in one phase of one run. */
export interface PhaseResult {
  phase: number;
  reachedBoss: boolean;
  beatBoss: boolean;
  bossId: string;
  // Mean level of the living mercs as the boss fight begins
  mercLevelAtBoss: number | null;
  // Share of the party's mercs alive as the boss fight begins
  aliveAtBoss: number | null;
  mercsLost: number;
  // The bearer's lowest health share over the phase
  bearerLow: number;
  // Seconds of sim time spent in fight areas and the boss arena
  fightTime: number;
  // Fight areas by objective and how each was cleared
  objectives: { objective: Objective | 'boss'; cleared: Cleared }[];
}

/** One run: its phases, as far as it got, and why it ended. */
export interface RunResult {
  seed: string;
  party: readonly JobKind[];
  phases: PhaseResult[];
  won: boolean;
  end: 'won' | 'bearer' | 'party' | 'boss-time';
  // Where a lost run ended: the phase from 1 and the area's objective
  endAt: { phase: number; objective: Objective | 'boss' } | null;
  // The Creditor fight, when the run had one and reached it
  final: FinalResult | null;
  // Where and why a lost run was lost, null for a win
  loss: LossTrace | null;
}

// How long a fight area or a boss fight may last before the sim gives up
const AREA_CAP = 180;
const BOSS_CAP = 300;
// Streams of the path choices and the upgrade picks, apart from the game's
const PATH_STREAM = 9000;
const UPGRADE_STREAM = 9100;
const MINI_STREAM = 9200;
// The chance an ordinary fight from the Rift Road down holds a mini-boss,
// as the game has it
const MINI_BOSS_CHANCE = 0.25;
// How far from the boss the bearer keeps, as bosses.test.ts does
const BOSS_DISTANCE = 5;
// A Gold reward's chest pile is this many times a monster's, and an Elite area
// pays its road reward this many times over (GOLD_PILE and ELITE_TIMES in
// src/game/game/rewards.ts, not exported)
const GOLD_PILE = 4;
const ELITE_TIMES = 2;
// A loss shows attrition when the mercs came in below this share of their
// health, and underleveling when they were this many levels under `typicalLevel`
const ATTRITION_BELOW = 0.6;
const UNDERLEVELED_BY = 3;
// The bearer drinks from the pack below this share of its health
const DRINK_BELOW = 0.4;
// The tomb's layout stream and how near the sarcophagus the seal breaks, as
// src/game/game/areas.ts and tomb.ts have them. The Creditor drinks from
// the pack below the same share as the bearer.
const TOMB_STREAM = 2000;
const TOMB_REACH = 2.4;
// How long the bearer may walk to the sarcophagus before the seal breaks
const TOMB_WALK_CAP = 30;

/**
 * Gives a merc an upgrade of a tier: it takes 1 card of the 3 the game
 * offers, by `mode`. A merc with no card to take gets nothing. Every call
 * into the upgrade rules stays in here.
 */
export function pickUpgrades(
  merc: Unit,
  tier: UpgradeTier,
  rng: RNG,
  mode: PickMode = 'random',
): void {
  const offer = offerTier(merc, tier, rng);
  if (offer.length > 0) {
    pickUpgrade(merc, mode === 'focus' ? focusCard(merc, offer) : rng.pick(offer));
  }
  spendShards(merc);
}

// The card for the spell holding the most legendaries, the first spell on
// a tie or when none holds one. A spell with no card gives way to the next.
function focusCard(merc: Unit, offer: readonly Upgrade[]): Upgrade {
  let best = offer[0];
  let bestScore = -Infinity;
  for (const card of offer) {
    const order = merc.spells.findIndex((s) => s.id === card.spell);
    // More legendaries first, then the earlier spell
    const score = legendariesOf(merc, card.spell).length * 100 - order;
    if (score > bestScore) {
      best = card;
      bestScore = score;
    }
  }
  return best;
}

/** Spends every shard, each on the first spell below the rank cap. */
export function spendShards(merc: Unit): void {
  while (merc.shards > 0) {
    const spell = merc.spells.find((s) => cannotRaise(merc, s.id) === null);
    if (!spell) {
      return;
    }
    raise(merc, spell.id);
  }
}

/**
 * The map column an area of a phase stands for: the boss's last, the rest
 * spread over the columns before it. With 8 areas each area is its column;
 * with fewer some columns are skipped, with more some are met twice. Monster
 * levels follow the column, so the boss's level does not move with the count.
 * `columns` is 6 for the story's last phase.
 */
export function columnOf(area: number, areas: number, columns = AREAS_PER_LAYER): number {
  const last = columns - 1;
  if (area >= areas - 1) {
    return last;
  }
  return Math.min(last - 1, Math.floor((area * last) / Math.max(1, areas - 1)));
}

// The path through a phase's map: one node per area, the next picked at
// random among the roads on, or among the column when columns repeat or skip.
function walkPath(map: LayerMap, areas: number, rng: RNG): MapNode[] {
  const path: MapNode[] = [];
  let prev: { col: number; node: MapNode } | null = null;
  for (let a = 0; a < areas; a++) {
    const col = columnOf(a, areas, map.columns.length);
    const column = map.columns[col];
    let node: MapNode;
    if (prev && col === prev.col + 1) {
      node = column[rng.pick(prev.node.next)];
    } else {
      node = rng.pick(column);
    }
    path.push(node);
    prev = { col, node };
  }
  return path;
}

// Where the bearer heads in a fight, by its objective, or null to hold.
function goalOf(sim: Sim, stage: Stage, objective: Objective): { x: number; z: number } | null {
  const bearer = sim.bearer!;
  const nearest = (units: Unit[]): Unit | null =>
    units.sort((a, b) => a.distanceTo(bearer) - b.distanceTo(bearer)).at(0) ?? null;
  const middle = {
    x: (stage.entrance.x + stage.exit.x) / 2,
    z: (stage.entrance.z + stage.exit.z) / 2,
  };
  switch (objective) {
    case 'hunt':
      return nearest([...sim.units].filter((u) => u.marked && u.alive));
    case 'silence':
      return nearest(sim.living(Side.Monster).filter((u) => u.kind === 'hornPost'));
    case 'ritual':
      return (stage.rites ?? []).find((r) => r.broken !== true) ?? null;
    case 'vault':
      if (stage.vault?.key) {
        return stage.vault.door;
      }
      return nearest([...sim.units].filter((u) => u.bearsKey && u.alive)) ?? middle;
    case 'ambush':
      return stage.rest ?? middle;
    case 'horde':
      return middle;
    default:
      // Escort and Collapse: on to the exit
      return stage.exit;
  }
}

// How far behind the party's front the bearer keeps while monsters are up,
// and how far from the mercs it may stray, so they still guard it (a merc
// chases only what is near the bearer)
const BEHIND = 4;
const STRAY = 6;
// A monster up within this many tiles of the bearer keeps it behind the
// mercs, who chase what is within 7 tiles of the bearer
const GUARD_RANGE = 14;
// A monster going for the bearer from within this many tiles sends the bearer
// running, to the best of this many directions, this many tiles a step
const CLOSE = 6;
const FLEE_DIRECTIONS = 12;
const FLEE_STEP = 4;
// The party heads for a blossom when it is below this share of its health
const HURT_BELOW = 0.65;
// How far off a blossom may be and still be worth the walk
const BLOSSOM_WALK = 24;

// The unburst blossom nearest the bearer in reach, if any.
function nearestBlossom(stage: Stage, bearer: Unit): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null;
  let bestD = BLOSSOM_WALK;
  for (const p of stage.props) {
    const d = Math.hypot(p.x - bearer.x, p.z - bearer.z);
    if (p.kind === 'blossom' && p.open !== true && d < bestD) {
      best = p;
      bestD = d;
    }
  }
  return best;
}

// Steers the bearer for a tick. While a monster is up, the bearer stands
// behind the mercs, on the far side of them from the monsters and near
// enough that they guard it. Otherwise it walks to the goal, with the mercs
// on Advance ahead of it, or to a blossom when the party is hurt. Out of any
// warning on the ground either way.
function steer(sim: Sim, stage: Stage, goal: { x: number; z: number } | null): void {
  const bearer = sim.bearer!;
  const mercs = sim.living(Side.Party).filter((m) => m !== bearer);
  const up = sim.living(Side.Monster).filter((m) => m.aware && !m.still);
  const foe = up.sort((a, b) => a.distanceTo(bearer) - b.distanceTo(bearer)).at(0);
  // A monster on the bearer: step away from it, to the open spot farthest
  // from every monster up, so it must cross the mercs to follow
  if (up.some((m) => m.target === bearer && m.distanceTo(bearer) < CLOSE)) {
    let best: { x: number; z: number } | null = null;
    let bestD = -Infinity;
    for (let i = 0; i < FLEE_DIRECTIONS; i++) {
      const a = (i / FLEE_DIRECTIONS) * Math.PI * 2;
      const at = sim.clamp({
        x: bearer.x + Math.cos(a) * FLEE_STEP,
        z: bearer.z + Math.sin(a) * FLEE_STEP,
      });
      if (sim.nav?.walkable(at.x, at.z) === false) {
        continue;
      }
      let near = Infinity;
      for (const m of up) {
        near = Math.min(near, Math.hypot(m.x - at.x, m.z - at.z));
      }
      // A little pull toward the mercs, who are the wall
      for (const m of mercs) {
        near -= 0.15 * Math.hypot(m.x - at.x, m.z - at.z);
      }
      if (near > bestD) {
        best = at;
        bestD = near;
      }
    }
    if (best) {
      dodge(sim, bearer, best);
      return;
    }
  }
  if (foe && mercs.length > 0 && foe.distanceTo(bearer) < GUARD_RANGE) {
    // Behind the mercs' middle, on the line from the monster through it
    const cx = mercs.reduce((n, m) => n + m.x, 0) / mercs.length;
    const cz = mercs.reduce((n, m) => n + m.z, 0) / mercs.length;
    const dx = cx - foe.x;
    const dz = cz - foe.z;
    const d = Math.hypot(dx, dz) || 1;
    let near = Infinity;
    for (const m of mercs) {
      near = Math.min(near, m.distanceTo(bearer));
    }
    const reach = near > STRAY ? 0.5 : BEHIND;
    dodge(sim, bearer, { x: cx + (dx / d) * reach, z: cz + (dz / d) * reach });
    return;
  }
  const party = sim.living(Side.Party);
  let hp = 0;
  let max = 0;
  for (const u of party) {
    hp += u.hp;
    max += u.derived.maxHp;
  }
  if (max > 0 && hp / max < HURT_BELOW) {
    const blossom = nearestBlossom(stage, bearer);
    if (blossom) {
      dodge(sim, bearer, blossom);
      return;
    }
  }
  dodge(sim, bearer, goal ?? { x: bearer.x, z: bearer.z });
}

// A mini-boss for a fight, as the game picks one: always in an Elite fight,
// a quarter of ordinary fights from the Rift Road down, none met twice, and
// none in a Labyrinth, an Ambush, a Ritual or an ordinary Horde.
function pickMiniBoss(
  streams: RunStreams,
  plan: AreaPlan,
  layer: number,
  area: number,
  met: Set<MiniBossId>,
): MiniBossId | undefined {
  const o = plan.objective;
  if (!o || o === 'maze' || o === 'ambush' || o === 'ritual') {
    return undefined;
  }
  const elite = plan.kind === 'elite';
  if (!elite && o === 'horde') {
    return undefined;
  }
  const rng = streams.area(1, Stream.Director, MINI_STREAM + area);
  if (!elite && (layer < 1 || !rng.chance(MINI_BOSS_CHANCE))) {
    return undefined;
  }
  const left = miniBossesOf(layer).filter((m) => !met.has(m.id));
  if (left.length === 0) {
    return undefined;
  }
  const pick = rng.pick(left);
  met.add(pick.id);
  return pick.id;
}

// A fight area as it ended: where, how long, whether it was done, the
// monsters left and each of the party's level and health.
function traceLine(
  phase: number,
  area: number,
  node: MapNode,
  t: number,
  done: boolean,
  sim: Sim,
  party: readonly Unit[],
): string {
  const units = party.map(
    (u) => `${u.kind} L${u.level} ${Math.round(Math.max(0, u.hp))}/${Math.round(u.derived.maxHp)}`,
  );
  const monsters = sim.living(Side.Monster);
  const what = node.objective ?? node.kind;
  // On a wipe, the monsters still up that had seen the party, by kind
  const kinds = new Map<string, number>();
  for (const m of monsters) {
    if (m.aware && !m.still) {
      kinds.set(m.kind, (kinds.get(m.kind) ?? 0) + 1);
    }
  }
  const wiped = party.slice(1).every((u) => !u.alive);
  const by = wiped ? ` (up and aware: ${[...kinds].map(([k, n]) => `${k} ${n}`).join(', ')})` : '';
  return `phase ${phase + 1} area ${area + 1} ${what}: ${Math.round(t)} s, ${done ? 'done' : 'not done'}, ${monsters.length} monsters left${by} | ${units.join(', ')}`;
}

// The tomb, as the game plays it: the bearer walks to the sarcophagus, the
// seal breaks, the bearer becomes the Creditor with the run's souls, the
// dead that were not torn rise on its side, and the living mercs fight it.
// The Creditor drinks what the pack still holds below 40% health.
function playFinal(
  sim: Sim,
  streams: RunStreams,
  phases: number,
  souls: number,
  pack: Pack,
  mercs: readonly Unit[],
): { result: FinalResult; t: number; capped: boolean } {
  const bearer = sim.bearer!;
  const stage = generateTomb(streams.area(1, Stream.Layout, TOMB_STREAM), tombIndexOf(phases));
  carryParty(sim, stage);
  restoreAll(sim);
  enterStage(sim, stage);
  const tomb = stage.tomb!;
  let t = 0;
  for (; t < TOMB_WALK_CAP && bearer.distanceTo(tomb) > TOMB_REACH; t += TICK) {
    dodge(sim, bearer, tomb);
    sim.tick();
  }
  const living = mercs.filter((m) => m.alive);
  const r = reveal(sim, bearer, souls);
  const c = r.creditor;
  let fight = 0;
  for (; fight < BOSS_CAP && c.alive && sim.living(Side.Party).length > 0; fight += TICK) {
    if (c.hp < c.derived.maxHp * DRINK_BELOW) {
      const potion = pack.healingPotion();
      if (potion && c.drink(potion)) {
        pack.tidy();
      }
    }
    sim.tick();
  }
  return {
    result: {
      beat: !c.alive,
      mercLevel: living.reduce((n, m) => n + m.level, 0) / Math.max(1, living.length),
      alive: living.length,
      souls,
      raised: r.raised.length,
      time: fight,
    },
    t: t + fight,
    capped: c.alive && sim.living(Side.Party).length > 0,
  };
}

// The potions the party holds: the pack's and every merc's belt.
function potionsLeft(pack: Pack, mercs: readonly Unit[]): number {
  let n = 0;
  for (const i of pack.items) {
    n += i.base.potion ? i.quantity : 0;
  }
  for (const m of mercs) {
    for (const i of m.belt) {
      n += i?.quantity ?? 0;
    }
  }
  return n;
}

// Hands the pack's potions to the living mercs' belts, as a player does
// between areas, so they drink by their own rules. One healing potion stays
// in the pack for the bearer, who drinks from there.
export function stockBelts(sim: Sim, bearer: Unit, pack: Pack, mercs: readonly Unit[]): void {
  const stacks = pack.items
    .filter((i) => i.base.potion !== undefined)
    .sort((a, b) => (b.base.potion?.health ?? 0) - (a.base.potion?.health ?? 0));
  let kept = false;
  for (const stack of stacks) {
    // The first healing stack leaves one for the bearer
    const heals = (stack.base.potion?.health ?? 0) > 0;
    const keep: number = !kept && heals ? Math.min(1, stack.quantity) : 0;
    kept = kept || keep > 0;
    stack.quantity -= keep;
    for (const m of mercs) {
      if (stack.quantity > 0 && m.alive) {
        packToBelt(sim, bearer, pack, m, stack.uid);
      }
    }
    stack.quantity += keep;
    if (!pack.items.includes(stack) && stack.quantity > 0) {
      pack.items.push(stack);
    }
  }
  pack.tidy();
}

// A Town: the Temple raises the dead the gold allows, the highest level
// first, and the Market sells healing draughts for what is left.
export function visitTown(pack: Pack, mercs: readonly Unit[]): void {
  const dead = mercs.filter((m) => !m.alive).sort((a, b) => b.level - a.level);
  for (const m of dead) {
    if (pack.gold >= raiseCost(m)) {
      raiseMerc(pack, m);
    }
  }
  while (buy(pack, 'healingDraught') === null) {
    // Buys until the gold or the pack runs out
  }
}

// The living back to full health and mana, as a Camp's fire does in `rest`
// (src/game/game/station.ts, line 79) and the Respite reward does in `done`
// (src/game/game/rewards.ts, REWARDS.respite).
function mend(sim: Sim): void {
  for (const u of sim.living(Side.Party)) {
    u.hp = u.derived.maxHp;
    u.mana = u.derived.maxMana;
  }
}

/**
 * What a road reward does the moment its objective is done, as the game has
 * it: Respite mends the living. The bonus challenge's raising of the dead
 * is left out, since the sim plays no challenges. The chest's gold and
 * potions are the sim's own to roll.
 */
export function payReward(sim: Sim, reward: Reward | undefined): void {
  if (reward === 'respite') {
    mend(sim);
  }
}

/** Why a run was lost, for the maintainer to read: one per lost run. */
export interface LossTrace {
  seed: string;
  phase: number;
  // The area's place on the phase's walk, from 1, and its stage index
  area: number;
  index: number;
  objective: Objective | 'boss';
  // The level the game expects of a party here (`typicalLevel`)
  typical: number;
  // Who dealt the last blow to the unit that ended the run, and whether it
  // was going for the bearer
  killer: string;
  aimedAtBearer: boolean;
  // The party as it entered the area: the bearer first
  entering: { kind: string; level: number; hp: number; max: number }[];
  // Healing potions and all potions left when it ended
  potions: number;
  // When the bearer fell: the living mercs and the nearest one's distance,
  // null when none lived
  guard: { mercs: number; nearest: number | null } | null;
  // Whether the loss was the Creditor's fight in the tomb
  creditor: boolean;
  // Which faults it shows: bearer-killed, attrition, dry, underleveled, timeout
  faults: string[];
}

/** A lost run's trace as lines of text. */
export function formatLoss(t: LossTrace): string {
  const party = t.entering
    .map((u) => `${u.kind} L${u.level} ${Math.round(u.hp)}/${Math.round(u.max)}`)
    .join(', ');
  const guard = t.guard
    ? `, ${t.guard.mercs} mercs alive${t.guard.nearest === null ? '' : ` and the nearest ${t.guard.nearest.toFixed(1)} tiles off`}`
    : '';
  const where = t.creditor
    ? `phase ${t.phase} the Creditor in the tomb (index ${t.index})`
    : `phase ${t.phase} area ${t.area} (index ${t.index}) ${t.objective}`;
  return [
    `lost seed ${t.seed}: ${where}, a typical party at L${t.typical}`,
    `  killer: ${t.killer}${t.aimedAtBearer ? ', going for the bearer' : ''}${guard}`,
    `  entering: ${party}`,
    `  potions left: ${t.potions}`,
    `  faults: ${t.faults.length > 0 ? t.faults.join(', ') : 'none'}`,
  ].join('\n');
}

// The last of the party to fall, for the trace.
interface Fall {
  unit: Unit;
  killer: Unit | null;
  guard: LossTrace['guard'];
}

// The trace of a lost run: where, who killed, how the party came in, and
// which faults show.
function traceLoss(o: {
  seed: string;
  phase: number;
  area: number;
  index: number;
  objective: LossTrace['objective'];
  level: number;
  fall: Fall | null;
  entering: LossTrace['entering'];
  potions: number;
  end: RunResult['end'];
  timeout: boolean;
  creditor: boolean;
}): LossTrace {
  const mercs = o.entering.slice(1);
  let hp = 0;
  let max = 0;
  let level = 0;
  for (const u of mercs) {
    hp += u.hp;
    max += u.max;
    level += u.level;
  }
  level /= Math.max(1, mercs.length);
  const faults: string[] = [];
  if (o.end === 'bearer') {
    faults.push('bearer-killed');
  }
  if (max > 0 && hp / max < ATTRITION_BELOW) {
    faults.push('attrition');
  }
  if (o.potions === 0) {
    faults.push('dry');
  }
  if (level + UNDERLEVELED_BY <= o.level) {
    faults.push('underleveled');
  }
  if (o.timeout) {
    faults.push('timeout');
  }
  const { fall } = o;
  const killer = fall?.killer;
  return {
    seed: o.seed,
    phase: o.phase,
    area: o.area,
    index: o.index,
    objective: o.objective,
    typical: o.level,
    killer: killer ? `${killer.kind} L${killer.level}` : 'none (the ground or a trap)',
    aimedAtBearer: fall?.guard != null && killer?.target === fall.unit,
    entering: o.entering,
    potions: o.potions,
    guard: fall?.guard ?? null,
    creditor: o.creditor,
    faults,
  };
}

/** Plays one run through and reports each phase it reached. */
export function simulateRun(options: RunOptions): RunResult {
  const { party, areasPerPhase } = options;
  const mode = options.pick ?? 'random';
  const levers = options.levers ?? {};
  const phases = Math.min(options.phases, LAYERS.length);
  let souls = 0;
  let final: FinalResult | null = null;
  const streams = new RunStreams(options.seed);
  const sim = new Sim(streams.get(1, Stream.Combat));
  const upgradeRng = streams.area(1, Stream.Director, UPGRADE_STREAM);
  const lootRng = streams.get(1, Stream.Loot);
  const bearer = spawnBearer(sim, 2, 2);
  const mercs = party.map((job, i) => {
    const m = spawnMerc(sim, job, START_LEVEL, 3, 2 + i);
    spendShards(m);
    // The mercs walk ahead of the bearer, so the monsters meet them first
    setToggles(m, { ...DEFAULT_TOGGLES, stance: Stance.Advance });
    return m;
  });
  const living = (): Unit[] => mercs.filter((m) => m.alive);
  // The starter pack's potions: one healing potion stays for the bearer and
  // the rest go on the mercs' belts
  const pack = new Pack();
  for (const [id, n] of STARTER_PACK) {
    pack.add(potionStack(BASE_BY_ID.get(id)!, n));
  }
  stockBelts(sim, bearer, pack, mercs);
  // The fight area the party is in, for the Vault's key
  let current: Stage | null = null;
  // The index of that area, for the level its loot rolls at
  let areaIndex = 0;
  // The last unit of the party to fall, for the loss trace
  const fall: { last: Fall | null } = { last: null };
  // A kill's share of a level to every living merc, as the game does
  sim.on(SimEvents.UnitDies, EventPriority.Post, (e) => {
    const dead = e.source;
    if (dead.bearsKey && current?.vault) {
      current.vault.key = true;
    }
    // Every merc that dies over the run is a soul for the Creditor.
    if (dead.side === Side.Party) {
      const near = sim
        .living(Side.Party)
        .filter((m) => m !== bearer)
        .map((m) => m.distanceTo(bearer));
      fall.last = {
        unit: dead,
        killer: e.killer,
        guard:
          dead === bearer
            ? { mercs: near.length, nearest: near.length > 0 ? Math.min(...near) : null }
            : null,
      };
      if (dead !== bearer) {
        souls++;
      }
    }
    if (dead.side !== Side.Monster || dead.still) {
      return;
    }
    // Potions and gold drop as the game rolls them, and the party picks
    // them up. The equipment they roll alongside is left out.
    if (!fellTurned(dead)) {
      for (const item of rollDrops(
        lootRng,
        itemLevel(areaIndex) + (dead.rank === Rank.Boss || dead.named ? 1 : 0),
        dead.rank,
        dead.bounty,
        sim,
      )) {
        if (item.base.type === ItemType.Gold || item.base.potion) {
          pack.add(item);
        }
      }
    }
    const share = takeKillShare(dead);
    for (const m of share > 0 ? living() : []) {
      if (gainShare(m, share) > 0) {
        spendShards(m);
      }
    }
  });
  // The clear tops each merc up to its next level, as the game does
  const levelUp = (group: readonly Unit[]): void => {
    for (const m of group) {
      if (topUp(m) > 0) {
        spendShards(m);
      }
    }
  };
  const footing = new Footing();
  const met = new Set<MiniBossId>();
  const results: PhaseResult[] = [];
  let end: RunResult['end'] = 'won';
  let endAt: RunResult['endAt'] = null;
  let loss: LossTrace | null = null;
  const over = (): boolean => !bearer.alive || living().length === 0;
  // The party as it stands, and the trace of a run lost now
  const snapshot = (): LossTrace['entering'] =>
    [bearer, ...mercs].map((u) => ({
      kind: u.kind,
      level: u.level,
      hp: Math.max(0, u.hp),
      max: u.derived.maxHp,
    }));
  const lose = (
    phase: number,
    area: number,
    index: number,
    what: LossTrace['objective'],
    entering: LossTrace['entering'],
    timeout: boolean,
    creditor = false,
  ): LossTrace =>
    traceLoss({
      seed: options.seed,
      phase: phase + 1,
      area: area + 1,
      index,
      objective: what,
      level: typicalLevel(index),
      fall: fall.last,
      entering,
      potions: potionsLeft(pack, mercs),
      end,
      timeout,
      creditor,
    });

  for (let phase = 0; phase < phases && end === 'won'; phase++) {
    // The story's last phase has no boss: its map ends on a Camp, and the
    // tomb lies below it
    const inTomb = phase === TOMB_PHASE;
    const mapRng = streams.area(1, Stream.Map, phase);
    const map = generateLayerMap(mapRng, phase === 0 ? 1 : 2, phase < TOWN_PHASES, phase, inTomb);
    for (const roll of MAP_ROLLS) {
      roll(mapRng, map, { phase, rating: 1, endless: false });
    }
    const bossId = inTomb
      ? 'creditor'
      : rollBoss(streams.area(1, Stream.Map, BOSS_ROLL + phase), phase, false);
    const areas = areasOf(phase, areasPerPhase);
    const path = walkPath(map, areas, streams.area(1, Stream.Map, PATH_STREAM + phase));
    // With `final` before the last phase, the last phase ends at the
    // Creditor, not a pool boss.
    const atTomb = levers.final === true && phase === phases - 1 && !inTomb;
    const result: PhaseResult = {
      phase,
      reachedBoss: false,
      beatBoss: false,
      bossId: atTomb ? 'creditor' : bossId,
      mercLevelAtBoss: null,
      aliveAtBoss: null,
      mercsLost: 0,
      bearerLow: bearer.hp / bearer.derived.maxHp,
      fightTime: 0,
      objectives: [],
    };
    results.push(result);
    const soulsBefore = souls;
    // The run's start gives each living merc a legendary.
    if (phase === 0) {
      for (const m of living()) {
        pickUpgrades(m, 'legendary', upgradeRng, mode);
      }
    }
    for (const [a, node] of path.entries()) {
      const col = columnOf(a, areas, map.columns.length);
      const index = indexOf(phase, col);
      if (levers.rest === true) {
        mend(sim);
      }
      if (node.kind === 'camp') {
        // The living rest back to full health and mana. The dead stay dead.
        mend(sim);
        stockBelts(sim, bearer, pack, mercs);
        continue;
      }
      if (node.kind === 'town') {
        visitTown(pack, mercs);
        options.notes?.('town');
        stockBelts(sim, bearer, pack, mercs);
        continue;
      }
      if (node.kind === 'event') {
        continue;
      }
      const isBoss = node.kind === 'boss';
      if (isBoss) {
        result.reachedBoss = true;
        const lv = living();
        result.mercLevelAtBoss = lv.reduce((n, m) => n + m.level, 0) / Math.max(1, lv.length);
        result.aliveAtBoss = lv.length / Math.max(1, mercs.length);
      }
      if (isBoss && atTomb) {
        const entering = snapshot();
        const f = playFinal(sim, streams, phases, souls, pack, mercs);
        final = f.result;
        result.fightTime += f.t;
        options.trace?.(
          `phase ${phase + 1} tomb: ${Math.round(f.result.time)} s, ${f.result.beat ? 'sealed' : 'risen'}, ${f.result.souls} souls, ${f.result.raised} raised`,
        );
        if (f.result.beat) {
          result.beatBoss = true;
          result.objectives.push({ objective: 'boss', cleared: 'played' });
        } else {
          end = f.capped ? 'boss-time' : 'party';
          endAt = { phase: phase + 1, objective: 'boss' };
          loss = lose(phase, a, index, 'boss', entering, f.capped, true);
        }
        break;
      }
      // A Labyrinth needs the bearer through its traps and gates: counted
      // as cleared without play. It holds no packs.
      if (node.objective === 'maze') {
        result.objectives.push({ objective: 'maze', cleared: 'skipped' });
        levelUp(living());
        for (const m of living()) {
          pickUpgrades(m, 'elite', upgradeRng, mode);
        }
        continue;
      }
      const plan: AreaPlan = {
        kind: node.kind,
        ahead: isBoss ? ['down'] : ['combat'],
        objective: node.objective,
        biome: phase,
        mutators: node.mutators,
        boss: isBoss ? bossId : undefined,
        encounter: node.encounter,
        effects: node.effects,
      };
      const area = index + 100 * node.row;
      plan.miniBoss = pickMiniBoss(streams, plan, phase, area, met);
      if (levers.threat !== undefined && levers.threat !== 1) {
        plan.scale = threatScale(index, levers.threat);
      }
      const stage = generateStage(streams.area(1, Stream.Layout, area), index, plan);
      current = stage;
      areaIndex = index;
      // What the party is as it enters, for the loss trace
      const entering = snapshot();
      stockBelts(sim, bearer, pack, mercs);
      carryParty(sim, stage);
      restoreAll(sim);
      const boss = enterStage(sim, stage);
      // A Respite area spares the party's dead from being torn apart
      sim.spared = node.reward === 'respite' && stage.objective !== undefined;
      const objective = stage.objective ? new ObjectiveRun(stage.objective, stage) : null;
      const cap = isBoss ? BOSS_CAP : AREA_CAP;
      let t = 0;
      let done = false;
      for (; t < cap && !over(); t += TICK) {
        if (boss) {
          const d = bearer.distanceTo(boss) || 1;
          const home = {
            x: boss.x - ((boss.x - bearer.x) / d) * BOSS_DISTANCE,
            z: boss.z - ((boss.z - bearer.z) / d) * BOSS_DISTANCE,
          };
          dodge(sim, bearer, home);
          wakeBoss(sim, boss);
        } else if (objective) {
          steer(sim, stage, goalOf(sim, stage, objective.kind));
        }
        if (objective?.update(sim, TICK, null) === true) {
          done = true;
        }
        const potion =
          bearer.hp < bearer.derived.maxHp * DRINK_BELOW ? pack.healingPotion() : undefined;
        if (potion && bearer.drink(potion)) {
          pack.tidy();
        }
        footing.update(sim, TICK, [stage]);
        sim.tick();
        result.bearerLow = Math.min(
          result.bearerLow,
          Math.max(0, bearer.hp) / bearer.derived.maxHp,
        );
        if (boss ? !boss.alive : done) {
          break;
        }
      }
      result.fightTime += t;
      current = null;
      // A failed Escort still levels the party when every monster the area rolled died
      const drained = areaDrained(stage);
      // Given up or cleared, the area pays no more kills
      closeArea(stage);
      sim.spared = false;
      options.trace?.(
        traceLine(phase, a, node, t, boss ? !boss.alive : done, sim, [bearer, ...mercs]),
      );
      if (over()) {
        end = bearer.alive ? 'party' : 'bearer';
        const what = isBoss ? 'boss' : (node.objective ?? 'hunt');
        endAt = { phase: phase + 1, objective: what };
        loss = lose(phase, a, index, what, entering, false);
        break;
      }
      if (isBoss) {
        if (boss?.alive) {
          end = 'boss-time';
          endAt = { phase: phase + 1, objective: 'boss' };
          loss = lose(phase, a, index, 'boss', entering, true);
          break;
        }
        result.beatBoss = true;
        result.objectives.push({ objective: 'boss', cleared: 'played' });
        levelUp(living());
        // With `final`, every pool boss gives a legendary: the last phase
        // has none, as the Creditor ends it.
        const gives = levers.final === true || bossGives(index);
        for (const m of gives ? living() : []) {
          pickUpgrades(m, 'legendary', upgradeRng, mode);
        }
        continue;
      }
      result.objectives.push({
        objective: node.objective ?? 'hunt',
        cleared: done ? 'played' : 'cap',
      });
      // A cleared area gives each living merc a level; a capped one does not. A
      // failed Escort gives one only when the kills filled the area (fight.ts).
      levelUp(done && (objective?.failed !== true || drained) ? living() : []);
      if (done && objective?.failed !== true) {
        // The road reward's Respite mends the party, and the chest holds
        // potions and gold
        payReward(sim, node.reward);
        if (node.reward === 'respite') {
          options.notes?.('respite');
        }
        // The chest's potions and gold: a stack of 2 and a pile at the chest's
        // level 4 + index (src/game/game/pickups.ts, spoilsOf in rewards.ts),
        // and the pile laid beside it at 6 + index, two in a Vault
        // (layChest in rewards.ts). The Gold reward multiplies the chest's
        // pile by GOLD_PILE, and an Elite area doubles it (ELITE_TIMES).
        const times = node.kind === 'elite' ? ELITE_TIMES : 1;
        const chestGold = rollGold(lootRng, 4 + index);
        if (node.reward === 'gold') {
          chestGold.quantity *= GOLD_PILE * times;
        }
        const piles = node.objective === 'vault' ? 2 : 1;
        const beside = Array.from({ length: piles }, () => rollGold(lootRng, 6 + index));
        for (const item of [rollPotion(lootRng, 4 + index, 2), chestGold, ...beside]) {
          pack.add(item);
        }
      }
      for (const m of living()) {
        pickUpgrades(m, clearTier(node.kind, node.objective ?? 'hunt'), upgradeRng, mode);
      }
    }
    // The story's last phase ends on its Camp: the stair to the tomb
    if (inTomb && end === 'won') {
      result.reachedBoss = true;
      const lv = living();
      result.mercLevelAtBoss = lv.reduce((n, m) => n + m.level, 0) / Math.max(1, lv.length);
      result.aliveAtBoss = lv.length / Math.max(1, mercs.length);
      if (levers.final === true) {
        const entering = snapshot();
        const f = playFinal(sim, streams, phases, souls, pack, mercs);
        final = f.result;
        result.fightTime += f.t;
        options.trace?.(
          `phase ${phase + 1} tomb: ${Math.round(f.result.time)} s, ${f.result.beat ? 'sealed' : 'risen'}, ${f.result.souls} souls, ${f.result.raised} raised`,
        );
        if (f.result.beat) {
          result.beatBoss = true;
          result.objectives.push({ objective: 'boss', cleared: 'played' });
        } else {
          end = f.capped ? 'boss-time' : 'party';
          endAt = { phase: phase + 1, objective: 'boss' };
          loss = lose(phase, areas, tombIndexOf(phases), 'boss', entering, f.capped, true);
        }
      } else {
        result.beatBoss = true;
      }
    }
    result.mercsLost = souls - soulsBefore;
  }
  if (loss) {
    options.losses?.(formatLoss(loss));
  }
  return {
    seed: options.seed,
    party,
    phases: results,
    won: end === 'won',
    end,
    endAt,
    final,
    loss,
  };
}

/** One row of a report: a phase over every run of a set that entered it. */
export interface PhaseRow {
  phase: number;
  // Runs that entered the phase, reached its boss and beat it
  entered: number;
  reached: number;
  beat: number;
  // Over the runs that reached the boss: the living mercs' mean level and
  // the share of the party alive
  meanMercLevel: number | null;
  meanAliveAtBoss: number | null;
  // Means over the runs that entered the phase, null if none did
  meanMercsLost: number | null;
  meanBearerLow: number | null;
  meanFightTime: number | null;
}

/** A run set's report: a row per phase, and how each objective was cleared. */
export interface Report {
  runs: number;
  won: number;
  ends: Record<RunResult['end'], number>;
  rows: PhaseRow[];
  objectives: Record<string, Record<Cleared, number>>;
  // Lost runs by where they ended, as `phase:objective`
  losses: Record<string, number>;
  // The Creditor fight, when the set had `final`
  final: FinalRow | null;
  // Areas a whole run walks, and the mean fight time of a run in seconds:
  // over every run, and over the runs that reached the last boss
  runAreas: number;
  meanRunTime: number;
  meanFullRunTime: number | null;
}

/** The Creditor fight over a run set. */
export interface FinalRow {
  // Runs that reached the tomb, and that sealed the Creditor
  reached: number;
  beat: number;
  // Means over the runs that reached it, null if none did
  meanMercLevel: number | null;
  meanAlive: number | null;
  meanSouls: number | null;
  meanRaised: number | null;
  meanTime: number | null;
}

const mean = (xs: number[]): number | null =>
  xs.length > 0 ? xs.reduce((n, x) => n + x, 0) / xs.length : null;

/** Sums a set of runs into one report. */
export function report(
  runs: readonly RunResult[],
  phases: number,
  areasPerPhase: number = AREAS_PER_LAYER,
  levers: Levers = {},
): Report {
  const last = Math.min(phases, LAYERS.length) - 1;
  const rows: PhaseRow[] = [];
  const objectives: Report['objectives'] = {};
  const losses: Report['losses'] = {};
  const ends: Report['ends'] = { won: 0, bearer: 0, party: 0, 'boss-time': 0 };
  for (const r of runs) {
    ends[r.end]++;
    if (r.endAt) {
      const key = `${r.endAt.phase}:${r.endAt.objective}`;
      losses[key] = (losses[key] ?? 0) + 1;
    }
    for (const p of r.phases) {
      for (const o of p.objectives) {
        objectives[o.objective] ??= { played: 0, cap: 0, skipped: 0 };
        objectives[o.objective][o.cleared]++;
      }
    }
  }
  for (let phase = 0; phase < Math.min(phases, LAYERS.length); phase++) {
    const here = runs.flatMap((r) => r.phases.filter((p) => p.phase === phase));
    const atBoss = here.filter((p) => p.reachedBoss);
    rows.push({
      phase: phase + 1,
      entered: here.length,
      reached: atBoss.length,
      beat: here.filter((p) => p.beatBoss).length,
      meanMercLevel: mean(
        atBoss.flatMap((p) => (p.mercLevelAtBoss === null ? [] : [p.mercLevelAtBoss])),
      ),
      meanAliveAtBoss: mean(atBoss.flatMap((p) => (p.aliveAtBoss === null ? [] : [p.aliveAtBoss]))),
      meanMercsLost: mean(here.map((p) => p.mercsLost)),
      meanBearerLow: mean(here.map((p) => p.bearerLow)),
      meanFightTime: mean(here.map((p) => p.fightTime)),
    });
  }
  const finals = runs.flatMap((r) => (r.final ? [r.final] : []));
  const final: FinalRow | null =
    levers.final === true
      ? {
          reached: finals.length,
          beat: finals.filter((f) => f.beat).length,
          meanMercLevel: mean(finals.map((f) => f.mercLevel)),
          meanAlive: mean(finals.map((f) => f.alive)),
          meanSouls: mean(finals.map((f) => f.souls)),
          meanRaised: mean(finals.map((f) => f.raised)),
          meanTime: mean(finals.map((f) => f.time)),
        }
      : null;
  const runTime = (r: RunResult): number => r.phases.reduce((n, p) => n + p.fightTime, 0);
  const full = runs.filter((r) => r.phases.some((p) => p.phase === last && p.reachedBoss));
  return {
    runs: runs.length,
    won: ends.won,
    ends,
    rows,
    objectives,
    losses,
    final,
    runAreas: Math.min(phases, LAYERS.length) * areasPerPhase,
    meanRunTime: mean(runs.map(runTime)) ?? 0,
    meanFullRunTime: mean(full.map(runTime)),
  };
}

/** A party from a list of job kinds such as `vanguard,ranger,cleric`. Throws on any other word. */
export function parseParty(text: string): JobKind[] {
  const party: JobKind[] = [];
  for (const word of text.split(',')) {
    const kind = word.trim();
    if (!isJobKind(kind)) {
      throw new Error(`${kind} is not a job.`);
    }
    party.push(kind);
  }
  return party;
}

/** Runs a set of seeds and reports them. Seeds are `S1`, `S2` and on. */
export function runSet(
  party: readonly JobKind[],
  seeds: number,
  phases: number,
  areasPerPhase: number,
  trace?: (line: string) => void,
  pick: PickMode = 'random',
  levers: Levers = {},
  losses?: (block: string) => void,
): Report {
  const runs: RunResult[] = [];
  for (let s = 1; s <= seeds; s++) {
    trace?.(`seed S${s}`);
    runs.push(
      simulateRun({ seed: `S${s}`, party, phases, areasPerPhase, trace, losses, pick, levers }),
    );
  }
  return report(runs, phases, areasPerPhase, levers);
}

const pct = (n: number | null, of: number): string =>
  n !== null && of > 0 ? `${Math.round((n / of) * 100)}%` : '-';
const fixed = (n: number | null, d = 1): string => (n === null ? '-' : n.toFixed(d));

/**
 * A report as a Markdown table, with its title. Shares of runs are of every
 * run in the set; the other columns are means over the runs in the phase.
 */
export function formatReport(title: string, r: Report): string {
  const lines = [
    `### ${title}`,
    '',
    `${r.runs} runs, ${r.won} won. Ends: bearer died ${r.ends.bearer}, party died ${r.ends.party}, boss outlasted ${r.ends['boss-time']}.`,
    '',
    '| Phase | Enter | Reach boss | Beat boss | Living merc level at boss | Mercs alive at boss | Mercs lost | Bearer low | Fight time (s) |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const row of r.rows) {
    lines.push(
      `| ${row.phase} | ${pct(row.entered, r.runs)} | ${pct(row.reached, r.runs)} | ${pct(row.beat, r.runs)} | ${fixed(row.meanMercLevel)} | ${pct(row.meanAliveAtBoss, 1)} | ${fixed(row.meanMercsLost, 2)} | ${pct(row.meanBearerLow, 1)} | ${fixed(row.meanFightTime, 0)} |`,
    );
  }
  const cleared = Object.entries(r.objectives)
    .map(([o, c]) => `${o} ${c.played}/${c.cap}/${c.skipped}`)
    .join(', ');
  const lost = Object.entries(r.losses)
    .map(([at, n]) => `${at} ${n}`)
    .join(', ');
  const f = r.final;
  if (f) {
    lines.push(
      '',
      `Creditor: reached ${pct(f.reached, r.runs)}, beaten ${pct(f.beat, r.runs)} (${f.beat} of ${f.reached} that reached it). At the seal: living merc level ${fixed(f.meanMercLevel)}, mercs alive ${fixed(f.meanAlive)}, souls ${fixed(f.meanSouls)}, raised ${fixed(f.meanRaised)}, fight ${fixed(f.meanTime, 0)} s.`,
    );
  }
  lines.push(
    '',
    `Run length: ${r.runAreas} areas. Fight time per run: ${fixed(r.meanRunTime / 60)} min over every run, ${r.meanFullRunTime === null ? '-' : `${fixed(r.meanFullRunTime / 60)} min`} over runs reaching the last boss.`,
  );
  lines.push('', `Objectives played/at cap/skipped: ${cleared}`);
  lines.push(`Lost at phase:area: ${lost || 'none'}`);
  return lines.join('\n');
}
