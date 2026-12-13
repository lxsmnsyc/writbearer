// A naive whole-run simulation, headless and with no DOM: a party walks one
// path through each of the three phases' maps, plays each area (a fight, a
// Labyrinth, or a boss), meets the Events between columns and ends the story at
// the Creditor in the tomb. It reports how hard each phase was. See
// docs/roadmaps/writbearer/nodes/run-sim-3/brief.md.
//
// It plays the game's own rules wherever it can call them: the map rolls, the
// stage and objective code, the Labyrinth's traps, levers and gates, the
// lives and stand-up rules of merc-lives, the clear's level top-up for every
// merc, the Camp's rating share of healing, and the story Events' own choices.
// The mercs go ahead of the bearer, which keeps behind them.
//
// What it leaves out: equipment from loot and morale (the gold the party
// holds at each Guild House is reported), mutators'
// effects, the level director (every fight at its usual threat, and no relief
// blossoms), the bonus challenges and Horn-Bearers' alarms. A Vault's key is
// taken the moment its holder dies.
//
// Choices the sim makes, as a fixed policy:
// - Road: a Labyrinth when one is offered and the rating's traps are under a
//   full health bar, else a Lives road, else at random.
// - Event: the first choice the party can afford. A Camp heals the rating's
//   share of missing health and mana.
// - Phase start: at the Guild House the item merchant first sells by the
//   buy rule of items-v2 "Gauging start gold" (`visitShop`): each merc aims
//   at one finished item by its job, then weapon tier 2, buying the cheapest
//   missing part, merc by merc. Then the market sells healing draughts for
//   the gold left.
// - Lives chest: each life to the merc with the fewest.
//
// A lost seed is replayed from the area it failed in, with the party as it
// entered (the run is deterministic, so the sim plays it again to that
// point), under other choices: target priority, spacing around the bearer,
// upgrade picks and the Labyrinth road. It counts as unbeatable only when
// every variation loses.
//
// Loot it skips or orders differently from the game:
// - Monster drops roll `rollGoldDrop` and `rollCardDrop` once per kill on the
//   run's loot stream, as the game does (src/game/game/listeners.ts). Only the
//   gold is kept: the sim holds no cards.
// - A fight's chest is not laid on the floor: on a clear the party gets a
//   potion stack of 2, one pile of gold, the chest-side pile and the Gold
//   reward's multiplier, without the Cards fill (the sim holds no cards)
//   (src/game/game/pickups.ts, rewards.ts).
// - Every drop and chest is picked up, and a full pack refuses an item.
import { EventPriority } from '../../src/core/event-emitter';
import type RNG from '../../src/core/rng';
import { RunStreams, Stream } from '../../src/core/seed';
import { BOSS_ROLL, rollBoss } from '../../src/content/bosses/index';
import { reveal } from '../../src/content/creditor';
import { pickEvent } from '../../src/content/events';
import { BASE_BY_ID, STARTER_PACK } from '../../src/content/items';
import Footing from '../../src/game/footing';
import Hazards from '../../src/game/hazards';
import { LabyrinthGold } from '../../src/game/bonus';
import { startLives } from '../../src/game/lives';
import { Pack, packToBelt } from '../../src/game/inventory';
import { DEFAULT_RATING, type Rating, rulesFor, setRating } from '../../src/game/rating';
import { START_GOLD } from '../../src/game/game/state';
import { LIVES_CHEST } from '../../src/game/game/rewards';
import { workWalkUps } from '../../src/game/game/walkups';
import type GameState from '../../src/game/game/state';
import { buy } from '../../src/game/town';
import {
  buildItem,
  buyComponent,
  buyWeaponTier,
  nextWeapon,
  partsOf,
  poolItem,
  priceOf,
} from '../../src/game/recipes';
import { type ItemBase, ItemType } from '../../src/sim/item';
import {
  plainItem,
  potionStack,
  rollCardDrop,
  rollGold,
  rollGoldDrop,
  rollPotion,
} from '../../src/gen/loot';
import { type JobKind, isJobKind } from '../../src/content/jobs';
import { type MiniBossId, miniBossesOf } from '../../src/content/minibosses';
import { spawnBearer, spawnMerc } from '../../src/content/roster';
import ObjectiveRun from '../../src/game/objective';
import { bossGives, clearTier } from '../../src/game/offers';
import { type RarityCard, offerCards, pickCard } from '../../src/sim/rarity';
import { START_LEVEL, carryParty, enterStage, wakeBoss } from '../../src/game/stage';
import { type EventKind, type MapNode, type RunKind, generateLayerMap } from '../../src/gen/graph';
import { AREAS_PER_LAYER, LAYERS, TOMB_PHASE, itemLevel, typicalLevel } from '../../src/gen/layers';
import { MAP_ROLLS } from '../../src/gen/map-rolls';
import {
  type AreaPlan,
  type Stage,
  areaBudget,
  floorOf,
  generateStage,
  generateTomb,
} from '../../src/gen/stage';
import {
  type Tier as UpgradeTier,
  cannotRaise,
  covenantsOf,
  offerTier,
  raise,
} from '../../src/sim/builds';
import { Shout, cry } from '../../src/sim/shout';
import { DEFAULT_TOGGLES, Priority, Stance, setToggles } from '../../src/sim/ai/orders';
import { SimEvents } from '../../src/sim/events';
import { gainShare, topUp } from '../../src/sim/progress';
import { areaDrained, closeArea, takeKillShare } from '../../src/game/spawn-steps/xp';
import { fellTurned } from '../../src/sim/control';
import Sim, { TICK } from '../../src/sim/sim';
import { restoreAll } from '../../src/sim/strip';
import { DamageFlags, DamagePriority, Rank, Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';
import dodge from './dodge';

/**
 * How a merc picks 1 of its 3 cards: `random` takes any card, `focus` takes
 * the card for the spell that holds the most covenants, as the intended
 * play builds one spell.
 */
export type PickMode = 'random' | 'focus';

/** What one simulated run is asked to do. */
export interface RunOptions {
  seed: string;
  // 1 to 4 jobs
  party: readonly JobKind[];
  // Phases to play, 1 to 3. The tomb follows the third.
  phases: number;
  // The difficulty rating, 0 to 8 (default 1)
  rating?: Rating;
  // Default `random`
  pick?: PickMode;
  // Replays a lost seed under other choices (default true)
  replay?: boolean;
  // Sets the Labyrinth policy of the first try: always, never, or by health (default)
  labyrinth?: Choice['labyrinth'];
  // Gets a line for each fight area as it ends, to follow a run
  trace?: (line: string) => void;
  // Gets the trace of a lost run, as a block of lines
  losses?: (block: string) => void;
  // Told of every hit on the bearer in the first try: the attacker's kind,
  // the damage, and how far off the nearest living merc stood
  hits?: (kind: string, damage: number, nearest: number | null) => void;
  // Sim-only overrides, none of them a game number
  levers?: Levers;
  // Gold at the run's start in place of START_GOLD, to gauge it
  startGold?: number;
  // `v1`: the start before the item rework, to gauge START_GOLD against:
  // each merc wears its job's old starter body armor, and no item is bought
  startKit?: 'v1';
}

/**
 * Overrides the sim applies over the game's numbers, to measure what would
 * make a party fit for the Creditor. None changes `src/`.
 */
export interface Levers {
  // The share of today's threat budget growth per area an area keeps: 1 is
  // the game's, 0 holds every area to the first area's budget (default 1)
  threat?: number;
  // Heals every merc and the bearer to full before every area, as an upper
  // bound on the Life road rewards and potions the sim leaves out
  rest?: boolean;
}

/**
 * The choices a run makes where the game leaves them to the player. The base
 * choice plays first; a lost seed is replayed under each variation in turn.
 */
export interface Choice {
  name: string;
  // The mercs' target priorities and stance
  priorities: Priority[];
  stance: Stance;
  // How far behind the mercs the bearer stands, and how far from them it may stray
  behind: number;
  stray: number;
  // How a merc picks its upgrade card, or null for the run's own mode, and
  // which upgrade stream it draws from (0 is the run's first)
  pick: PickMode | null;
  stream: number;
  // Whether the party takes a Labyrinth when one is offered: always, never,
  // or by the base policy (when the party is under half its health, at any rating)
  labyrinth: 'always' | 'never' | null;
}

// How far behind the party's front the bearer keeps while monsters are up,
// and how far from the mercs it may stray, so they still guard it (a merc
// chases only what is near the bearer)
const BEHIND = 7;
const STRAY = 9;

// The base policy takes a Labyrinth when the party is below this share of its
// health: the Labyrinth holds no monsters, so it is the way to go on hurt
const LABYRINTH_BELOW = 0.5;

const BASE: Choice = {
  name: 'base',
  priorities: DEFAULT_TOGGLES.priorities,
  stance: Stance.Advance,
  behind: BEHIND,
  stray: STRAY,
  pick: null,
  stream: 0,
  labyrinth: null,
};

const LOWEST: Priority[] = [Priority.AttackingBearer, Priority.LowestHealth, Priority.Nearest];
const CASTERS: Priority[] = [
  Priority.AttackingBearer,
  Priority.Casters,
  Priority.LowestHealth,
  Priority.Nearest,
];

/** The other choices a lost seed is replayed under, in order. */
export const VARIATIONS: readonly Choice[] = [
  { ...BASE, name: 'target the lowest health', priorities: LOWEST },
  { ...BASE, name: 'target casters, then the lowest health', priorities: CASTERS },
  { ...BASE, name: 'tight guard around the bearer', stance: Stance.Guard, behind: 2, stray: 3 },
  { ...BASE, name: 'near spacing behind the mercs', behind: 4, stray: 6 },
  { ...BASE, name: 'other upgrade picks', pick: 'focus', stream: 1 },
  { ...BASE, name: 'always take the Labyrinth', labyrinth: 'always' },
  { ...BASE, name: 'never take the Labyrinth', labyrinth: 'never' },
  {
    ...BASE,
    name: 'lowest health, tight guard, other picks',
    priorities: LOWEST,
    stance: Stance.Guard,
    behind: 2,
    stray: 3,
    pick: 'focus',
    stream: 2,
  },
];

/**
 * The tomb's stage index: 14 after the 3 phases of the story, as the game has
 * it. With fewer phases, the index after the last arena.
 */
export const tombIndexOf = (phases: number): number =>
  phases > TOMB_PHASE
    ? TOMB_PHASE * AREAS_PER_LAYER + AREAS_PER_LAYER - 1
    : phases * AREAS_PER_LAYER;

/** The stage index of an area of a phase, by its map column. */
export const indexOf = (phase: number, column: number): number => phase * AREAS_PER_LAYER + column;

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
  // Mean level of the mercs as the seal breaks, how many stand, and the lives left
  mercLevel: number;
  alive: number;
  lives: number;
  // Falls over the run, each a soul for the Creditor
  souls: number;
  // Seconds from the seal breaking to the end
  time: number;
}

/** How a fight area's objective came to be cleared. */
export type Cleared = 'played' | 'cap' | 'skipped';

/** What happened in one phase of one run. */
export interface PhaseResult {
  phase: number;
  // Whether it reached the boss (the Creditor, for the last phase) and beat it
  reachedBoss: boolean;
  beatBoss: boolean;
  bossId: string;
  // Mean level of the mercs as the boss fight begins
  mercLevelAtBoss: number | null;
  // Lives the mercs hold as the boss fight begins
  livesAtBoss: number | null;
  // Falls in the phase, each spending a life or staying down
  mercsLost: number;
  // The bearer's lowest health share over the phase
  bearerLow: number;
  // Seconds of sim time spent in areas, Events and the boss arena
  fightTime: number;
  // Gold in the pack as the phase's Guild House opens
  goldIn: number | null;
  // Fight areas by objective and how each was cleared
  objectives: { objective: RunKind | 'boss'; cleared: Cleared }[];
}

/** A lost seed's replay: where it was lost and which choice, if any, won it. */
export interface Replay {
  phase: number;
  area: number;
  objective: RunKind | 'boss';
  // The variations tried, and the one that won, or null when none did
  tried: string[];
  won: string | null;
}

/** One run: its phases, as far as it got, and why it ended. */
export interface RunResult {
  seed: string;
  party: readonly JobKind[];
  rating: Rating;
  phases: PhaseResult[];
  // Whether the run was won, on its first try or under a variation
  won: boolean;
  // Whether it was won on the first try
  firstTry: boolean;
  end: 'won' | 'bearer' | 'party' | 'boss-time';
  // Where a lost run ended: the phase from 1 and the area's objective
  endAt: { phase: number; objective: RunKind | 'boss' } | null;
  // The Creditor fight, when the run reached it
  final: FinalResult | null;
  // Where and why a lost run was lost, null for a win
  loss: LossTrace | null;
  // Set for a seed lost on its first try
  replay: Replay | null;
  // Fight areas that hit the cap with the objective not done. These are sim
  // faults: the party could not finish the area.
  capped: { phase: number; area: number; objective: RunKind }[];
  // Gold in the pack when the run ended, which a next phase's Guild House
  // would open with
  goldLeft: number;
}

// How long a fight area or a boss fight may last before the sim gives up
const AREA_CAP = 900;
const BOSS_CAP = 300;
// The Creditor's fight may run longer: it heals itself and the party cannot flee it
const TOMB_CAP = 600;
// Streams of the path choices and the upgrade picks, apart from the game's
const PATH_STREAM = 9000;
const UPGRADE_STREAM = 9100;
const MINI_STREAM = 9200;
// The chance an ordinary fight from the Rift Road down holds a mini-boss,
// as the game has it
const MINI_BOSS_CHANCE = 0.25;
// How far from the boss the bearer keeps, as bosses.test.ts does
const BOSS_DISTANCE = 5;
// After this long in an area, or this long with no change in health on either
// side while an enemy is awake, the player widens the mercs' leash so they go
// after a caster that keeps its distance, and the bearer follows behind them
const PUSH_AFTER = 90;
const STALL_TIME = 20;
const PUSH_CHASE = 16;
// The bearer's reaction time to what it sees, flee and dodge included
const REACTION = 0.4;
// The potions the pack keeps beyond the mercs' belts; a player carries about this many
const POTION_KEEP = 12;
// The Creditor drinks the pack's healing potions below 40% (tomb.ts), so a party
// that knows it carries few into the tomb
const TOMB_KEEP = 4;
// The boss's adds this near the bearer send it back behind the mercs
const BOSS_ADDS = 9;
// A Gold reward's chest pile is this many times a monster's (GOLD_PILE in
// src/game/game/rewards.ts, not exported)
const GOLD_PILE = 4;
// A loss shows attrition when the mercs came in below this share of their
// health, and underleveling when they were this many levels under `typicalLevel`
const ATTRITION_BELOW = 0.6;
const UNDERLEVELED_BY = 3;
// The stream ids an area's row and an Event add to its index, as route.ts has
// them, and how long an Event's fight may last
const AREA_ROW_STREAM = 100;
const EVENT_STREAM = 50;
const EVENT_CAP = 60;
// The bearer drinks from the pack below this share of its health
const DRINK_BELOW = 0.6;
// The Creditor drinks from the pack below this share, as src/game/game/tomb.ts has it
const CREDITOR_DRINKS = 0.4;
// The tomb's layout stream and how near the sarcophagus the seal breaks, as
// src/game/game/areas.ts and tomb.ts have them.
const TOMB_STREAM = 2000;
const TOMB_REACH = 2.4;
// How long the bearer may walk to the sarcophagus before the seal breaks
const TOMB_WALK_CAP = 30;

/**
 * Gives a merc an upgrade of a tier: it takes 1 card of the 3 the game
 * offers, by `mode`. A covenant offer holds covenants; any other rolls each
 * card's rarity at `rating`, an elite offer one step up. A merc with no card
 * to take gets nothing. Every call into the upgrade rules stays in here.
 */
export function pickUpgrades(
  merc: Unit,
  tier: UpgradeTier,
  rng: RNG,
  mode: PickMode = 'random',
  rating: number = DEFAULT_RATING,
): void {
  const cards: RarityCard[] =
    tier === 'covenant'
      ? offerTier(merc, tier, rng).map((u) => ({ spell: u.spell, lines: [u.id] }))
      : offerCards(merc, rng, rating, tier === 'elite' ? 1 : 0);
  if (cards.length > 0) {
    pickCard(merc, mode === 'focus' ? focusCard(merc, cards) : rng.pick(cards));
  }
  spendShards(merc);
}

// The card for the spell holding the most covenants, the first spell on
// a tie or when none holds one. A spell with no card gives way to the next.
function focusCard(merc: Unit, offer: readonly RarityCard[]): RarityCard {
  let best = offer[0];
  let bestScore = -Infinity;
  for (const card of offer) {
    const order = merc.spells.findIndex((s) => s.id === card.spell);
    // More covenants first, then the earlier spell
    const score = covenantsOf(merc, card.spell).length * 100 - order;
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
 * The road the party takes from `from` into the next column, or into the first
 * column when `from` is null. One draw is always taken from `rng`, so a choice
 * never moves the draws after it. The policy: a Labyrinth when one is offered
 * and `labyrinth` says so, else a Lives road, else the draw.
 */
export function chooseRoad(
  column: readonly MapNode[],
  from: MapNode | null,
  rng: RNG,
  labyrinth: boolean,
): MapNode {
  const rows = from ? from.next : column.map((_, row) => row);
  // Without the policy, a Labyrinth is left alone when a fight stands beside it
  const fights: number[] = [];
  for (const row of rows) {
    if (column[row].kind !== 'labyrinth') {
      fights.push(row);
    }
  }
  const open = labyrinth || fights.length === 0 ? rows : fights;
  const drawn = open[rng.pick(open.map((_, i) => i))];
  if (labyrinth) {
    for (const row of rows) {
      if (column[row].kind === 'labyrinth') {
        return column[row];
      }
    }
  }
  for (const row of fights) {
    if (column[row].reward === 'lives') {
      return column[row];
    }
  }
  return column[drawn];
}

// Whether the bearer can walk to a spot now: a key behind a gate whose lever
// is not yet pulled cannot be reached, and the bearer would stand before it
function canWalkTo(sim: Sim, bearer: Unit, at: { x: number; z: number }): boolean {
  const end = sim.nav?.path({ x: bearer.x, z: bearer.z }, at).at(-1);
  return end === undefined ? false : Math.hypot(end.x - at.x, end.z - at.z) < 2;
}

// Where the bearer goes in a Labyrinth: the nearer of the key on the way and
// a lever not yet pulled, among those it can reach, then the hall at the far end.
function labyrinthGoal(sim: Sim, bearer: Unit, stage: Stage): { x: number; z: number } {
  const wanted: { x: number; z: number }[] = [];
  for (const p of stage.props) {
    if (p.kind === 'key' && p.open !== true) {
      wanted.push(p);
    }
  }
  for (const gate of stage.gates ?? []) {
    if (gate.open !== true && gate.lever) {
      wanted.push(gate.lever);
    }
  }
  let best: { x: number; z: number } | null = null;
  let bestD = Infinity;
  for (const at of wanted) {
    const d = Math.hypot(at.x - bearer.x, at.z - bearer.z);
    if (d < bestD && canWalkTo(sim, bearer, at)) {
      best = at;
      bestD = d;
    }
  }
  const hall = stage.goal;
  if (best) {
    return best;
  }
  return hall ? { x: (hall.x0 + hall.x1) / 2, z: (hall.z0 + hall.z1) / 2 } : stage.exit;
}

// Where the bearer heads in a fight, by its objective, or null to hold.
function goalOf(
  sim: Sim,
  stage: Stage,
  objective: RunKind,
  pushing = false,
): { x: number; z: number } | null {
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
    case 'ritual':
      return (stage.rites ?? []).find((r) => r.broken !== true) ?? null;
    case 'vault':
      if (stage.vault?.key) {
        return stage.vault.door;
      }
      return nearest([...sim.units].filter((u) => u.bearsKey && u.alive)) ?? middle;
    case 'horde':
      // The middle while the waves come, then the last of them, wherever a
      // caster that does not come to the party stands
      return (pushing ? nearest(sim.living(Side.Monster)) : null) ?? middle;
    case 'labyrinth':
      return labyrinthGoal(sim, bearer, stage);
    default:
      // Escort and Collapse: on to the exit
      return stage.exit;
  }
}

// A monster up within this many tiles of the bearer keeps it behind the
// mercs, who chase what is within 7 tiles of the bearer
const GUARD_RANGE = 14;
// A monster going for the bearer from within this many tiles sends the bearer
// running, to the best of this many directions, this many tiles a step
const CLOSE = 10;
const FLEE_DIRECTIONS = 12;
const FLEE_STEP = 6;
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

// A monster this close to the bearer, going for it, makes the bearer call
// the mercs: Focus on the one nearest it, or Rally when they stand far off
const SHOUT_RANGE = 9;
const RALLY_FAR = 6;

// The bearer's shouts, as a player gives them: it marks the monster on it
// that is nearest, and gathers the mercs when none is near the bearer.
function shoutOrders(sim: Sim): void {
  const bearer = sim.bearer;
  if (!bearer?.alive) {
    return;
  }
  const on = sim
    .living(Side.Monster)
    .filter((m) => m.aware && !m.still && m.target === bearer && m.distanceTo(bearer) < SHOUT_RANGE)
    .sort((a, b) => a.distanceTo(bearer) - b.distanceTo(bearer));
  if (on.length === 0) {
    return;
  }
  // Step 1: mark the nearest monster that goes for the bearer
  if (cry(sim, Shout.Focus, on[0]) === null) {
    return;
  }
  // Step 2: with Focus spent, gather the mercs if they stand far from the bearer
  let far = 0;
  const mercs = sim.living(Side.Party).filter((m) => m !== bearer);
  for (const m of mercs) {
    far += m.distanceTo(bearer) > RALLY_FAR ? 1 : 0;
  }
  if (far > 0) {
    cry(sim, Shout.Rally);
  }
}

// The bearer leaves a warning by the shortest open way, and leaves a
// monster's burning ground too
const SHORTEST = { shortest: true };

// How far ahead of a Collapse's falling edge the bearer keeps, in tiles: the
// edge takes a tile every 2 seconds, and a player sees it coming
const COLLAPSE_MARGIN = 3;

// A spot moved onto the floor a Collapse leaves standing, this margin clear
// of its edge. Any other area leaves the spot as it is.
function keepAhead(stage: Stage, at: { x: number; z: number }): { x: number; z: number } {
  const c = stage.collapse;
  if (!c) {
    return at;
  }
  const r = floorOf(stage);
  const out = { x: at.x, z: at.z };
  if (c.dir.x > 0) {
    out.x = Math.max(out.x, r.x0 + COLLAPSE_MARGIN);
  } else if (c.dir.x < 0) {
    out.x = Math.min(out.x, r.x1 - COLLAPSE_MARGIN);
  } else if (c.dir.z > 0) {
    out.z = Math.max(out.z, r.z0 + COLLAPSE_MARGIN);
  } else {
    out.z = Math.min(out.z, r.z1 - COLLAPSE_MARGIN);
  }
  return out;
}

// Steers the bearer for a tick. While a monster is up, the bearer stands
// behind the mercs, on the far side of them from the monsters and near
// enough that they guard it. Otherwise it walks to the goal, with the mercs
// on Advance ahead of it, or to a blossom when the party is hurt. Out of any
// warning on the ground either way.
function steer(
  sim: Sim,
  stage: Stage,
  goal: { x: number; z: number } | null,
  choice: Choice,
  push = false,
): void {
  const bearer = sim.bearer!;
  // In a Collapse the bearer keeps ahead of the falling edge, wherever it goes
  function go(at: { x: number; z: number }): void {
    dodge(sim, bearer, keepAhead(stage, at), SHORTEST);
  }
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
      go(best);
      return;
    }
  }
  // In a stalled fight the bearer does not hold behind the mercs: it walks on
  // to the goal, or to the nearest awake enemy, and the mercs ahead of it
  // meet whatever waits there. The flee above still applies.
  if (push) {
    const at = goal ?? foe;
    go(at ? { x: at.x, z: at.z } : { x: bearer.x, z: bearer.z });
    return;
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
    const reach = near > choice.stray ? 0.5 : choice.behind;
    go({ x: cx + (dx / d) * reach, z: cz + (dz / d) * reach });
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
      go(blossom);
      return;
    }
  }
  go(goal ?? { x: bearer.x, z: bearer.z });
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
  if (!o || o === 'labyrinth' || o === 'ritual') {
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
// seal breaks, the bearer becomes the Creditor with the run's souls, and the
// mercs fight it. A merc with a life stands up after its wait; one with none
// stays down. The Creditor drinks what the pack still holds below 40% health.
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
    dodge(sim, bearer, tomb, SHORTEST);
    sim.tick();
  }
  const r = reveal(sim, bearer, souls);
  const c = r.creditor;
  let fight = 0;
  for (; fight < TOMB_CAP && c.alive && mercsStanding(mercs); fight += TICK) {
    if (c.hp < c.derived.maxHp * CREDITOR_DRINKS) {
      const potion = pack.healingPotion();
      if (potion && c.drink(potion)) {
        pack.tidy();
      }
    }
    sim.tick();
  }
  const standing = mercs.filter((m) => m.alive);
  return {
    result: {
      beat: !c.alive,
      mercLevel: meanLevel(mercs),
      alive: standing.length,
      lives: livesOf(mercs),
      souls,
      time: fight,
    },
    t: t + fight,
    capped: c.alive && mercsStanding(mercs),
  };
}

/**
 * Stands up every merc still down, at full health: those with no life, which
 * stay down until an area is cleared, and those still waiting on one. As
 * `standAtClear` does in src/game/lives.ts. Returns how many rose.
 */
export function standUpAll(mercs: readonly Unit[]): number {
  let rose = 0;
  for (const m of mercs) {
    if (!m.alive && m.standUp()) {
      rose++;
    }
  }
  return rose;
}

// Whether any merc is up or on its way up, so the fight is not lost yet.
function mercsStanding(mercs: readonly Unit[]): boolean {
  for (const m of mercs) {
    if (m.alive || m.standIn >= 0) {
      return true;
    }
  }
  return false;
}

// The mean level of the mercs, down or not.
function meanLevel(mercs: readonly Unit[]): number {
  let n = 0;
  for (const m of mercs) {
    n += m.level;
  }
  return n / Math.max(1, mercs.length);
}

// The lives the mercs hold between them.
function livesOf(mercs: readonly Unit[]): number {
  let n = 0;
  for (const m of mercs) {
    n += m.lives;
  }
  return n;
}

// The health of every unit on both sides, to see whether a fight moves.
function healthOf(sim: Sim): number {
  let n = 0;
  for (const u of sim.units) {
    if (u.alive && u.side !== Side.Ward) {
      n += u.hp;
    }
  }
  return n;
}

// Drops the potions the pack holds beyond `keep` units, the weakest healing
// first: a player carries only so many, and the Creditor drinks what is left.
function trimPotions(pack: Pack, keep: number): void {
  const stacks = pack.items
    .filter((i) => i.base.potion !== undefined)
    .sort((a, b) => (b.base.potion?.health ?? 0) - (a.base.potion?.health ?? 0));
  let room = keep;
  for (const stack of stacks) {
    stack.quantity = Math.min(stack.quantity, room);
    room -= stack.quantity;
  }
  pack.tidy();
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

// The finished item each job's merc aims at (items-v2 "Gauging start gold")
export const AIMS: Record<JobKind, string> = {
  vanguard: 'briarPlate',
  warden: 'briarPlate',
  sellsword: 'reaversFang',
  ranger: 'executionersEdge',
  duelist: 'executionersEdge',
  arcanist: 'sorcerersCrown',
  cleric: 'hymnal',
};

// How many copies of `base` the merc wears
function wornCount(merc: Unit, base: ItemBase): number {
  let n = 0;
  for (const item of merc.equipment.values()) {
    if (item.base === base) {
      n++;
    }
  }
  return n;
}

// The next purchase toward `target`: build it when every part is worn, else
// the next step toward its cheapest missing part. Null when it is worn.
function stepToward(
  merc: Unit,
  target: ItemBase,
  have = new Map<ItemBase, number>(),
): { build: boolean; base: ItemBase } | null {
  const spare = (b: ItemBase): number => wornCount(merc, b) - (have.get(b) ?? 0);
  if (spare(target) > 0) {
    have.set(target, (have.get(target) ?? 0) + 1);
    return null;
  }
  if (!target.recipe) {
    return { build: false, base: target };
  }
  const missing: ItemBase[] = [];
  for (const part of partsOf(target)) {
    if (spare(part) > 0) {
      have.set(part, (have.get(part) ?? 0) + 1);
    } else {
      missing.push(part);
    }
  }
  if (missing.length === 0) {
    return { build: true, base: target };
  }
  let cheapest = missing[0];
  for (const part of missing) {
    if (priceOf(part) < priceOf(cheapest)) {
      cheapest = part;
    }
  }
  return stepToward(merc, cheapest, have);
}

/**
 * The item merchant at a Guild House visit, by the buy rule: merc by merc,
 * each takes its next step toward its aim (a part, a build fee), then weapon
 * tier 2, one step a turn, until no merc can pay for its next step. Parts go
 * on the merc's free slots. Returns the gold spent.
 */
export function visitShop(pack: Pack, mercs: readonly Unit[], visit: number): number {
  const before = pack.gold;
  let bought = true;
  while (bought) {
    bought = false;
    for (const merc of mercs) {
      if (!isJobKind(merc.kind)) {
        continue;
      }
      const aim = poolItem(AIMS[merc.kind]);
      const step = aim ? stepToward(merc, aim) : null;
      const h = { pack, merc };
      let why: string | null;
      if (step) {
        why = step.build ? buildItem(h, step.base, visit) : buyComponent(h, step.base, visit);
      } else if (merc.weaponLevel === 1 && nextWeapon(merc)) {
        why = buyWeaponTier(pack, merc);
      } else {
        continue;
      }
      bought ||= why === null;
    }
  }
  return before - pack.gold;
}

// The v1 start's body armor per job, as its old starter gear listed it
const V1_BODY: Record<JobKind, string> = {
  vanguard: 'hauberk',
  warden: 'hauberk',
  sellsword: 'jerkin',
  ranger: 'jerkin',
  duelist: 'jerkin',
  arcanist: 'jerkin',
  cleric: 'vestments',
};

// The v1 start: each merc wears its job's old starter body armor
function wearV1Kit(mercs: readonly Unit[]): void {
  for (const merc of mercs) {
    if (!isJobKind(merc.kind)) {
      continue;
    }
    const base = BASE_BY_ID.get(V1_BODY[merc.kind]);
    if (base?.type === ItemType.Body) {
      merc.equip(0, plainItem(base));
    }
  }
}

// A phase start at the Guild House: the stall's market sells potions. The
// sim buys healing draughts for all its gold, until the pack refuses.
export function visitMarket(pack: Pack): void {
  while (buy(pack, 'healingDraught') === null) {
    // Buys until the gold or the pack runs out
  }
}

// The living regain `share` of their missing health and mana, as a Camp's
// fire does in `rest` (src/game/game/station.ts)
function mend(sim: Sim, share = 1): void {
  for (const u of sim.living(Side.Party)) {
    u.hp += Math.ceil((u.derived.maxHp - u.hp) * share);
    u.mana += Math.ceil((u.derived.maxMana - u.mana) * share);
  }
}

/** Why a run was lost, for the maintainer to read: one per lost run. */
export interface LossTrace {
  seed: string;
  phase: number;
  // The area's place on the phase's walk, from 1, and its stage index
  area: number;
  // How many areas the run had entered, the tomb's fight included: where a replay starts
  step: number;
  index: number;
  objective: RunKind | 'boss';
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
  step: number;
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
    step: o.step,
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

/**
 * Plays one run through and reports each phase it reached. A seed lost on its
 * first try is replayed from the area it failed in under each variation of the
 * choices (`VARIATIONS`), and is won if any of them wins it. `replay` on the
 * result says which choice won, or that none did.
 */
export function simulateRun(options: RunOptions): RunResult {
  const first = playRun(options, BASE, Infinity);
  if (first.won || options.replay === false || first.loss === null) {
    return first;
  }
  const { loss } = first;
  const replay: Replay = {
    phase: loss.phase,
    area: loss.area,
    objective: loss.objective,
    tried: [],
    won: null,
  };
  // The replays say nothing: the first try's trace stands for the seed
  const quiet: RunOptions = { ...options, trace: undefined, losses: undefined };
  for (const choice of VARIATIONS) {
    replay.tried.push(choice.name);
    const run = playRun(quiet, choice, loss.step);
    if (run.won) {
      replay.won = choice.name;
      return { ...run, firstTry: false, replay };
    }
  }
  return { ...first, replay };
}

// An Event the party owes a visit: after the area at this index and row
interface Owed {
  kind: EventKind;
  phase: number;
  index: number;
  row: number;
}

// Plays one run under `choice` from step `from` on: the base choice before
// that, so a replay is the first try up to the area it failed in.
function playRun(options: RunOptions, choice: Choice, from: number): RunResult {
  const { party } = options;
  const rating = options.rating ?? DEFAULT_RATING;
  const rules = rulesFor(rating);
  const mode = options.pick ?? 'random';
  const levers = options.levers ?? {};
  const phases = Math.min(options.phases, LAYERS.length);
  let souls = 0;
  let final: FinalResult | null = null;
  const streams = new RunStreams(options.seed);
  const sim = new Sim(streams.get(1, Stream.Combat));
  setRating(sim, rating);
  const upgradeRngs = [0, 1, 2].map((i) =>
    streams.area(1, Stream.Director, UPGRADE_STREAM + i * 10),
  );
  const lootRng = streams.get(1, Stream.Loot);
  const bearer = spawnBearer(sim, 2, 2);
  const mercs = party.map((job, i) => {
    const m = spawnMerc(sim, job, START_LEVEL, 3, 2 + i);
    m.lives = startLives(sim);
    spendShards(m);
    return m;
  });
  const living = (): Unit[] => mercs.filter((m) => m.alive);
  // The starter pack's potions: one healing potion stays for the bearer and
  // the rest go on the mercs' belts
  const pack = new Pack();
  pack.gold = options.startGold ?? START_GOLD;
  if (options.startKit === 'v1') {
    wearV1Kit(mercs);
  }
  for (const [id, n] of STARTER_PACK) {
    pack.add(potionStack(BASE_BY_ID.get(id)!, n));
  }
  stockBelts(sim, bearer, pack, mercs);
  // How many areas the run has entered, and the choice in force for the next
  let step = 0;
  const base: Choice = { ...BASE, labyrinth: options.labyrinth ?? null };
  const active = (): Choice => (step >= from ? choice : base);
  // The fight area the party is in, for the Vault's key
  let current: Stage | null = null;
  // The index of that area, for the level its loot rolls at
  let areaIndex = 0;
  // The Labyrinth the party is in, for its bonus gold
  let labyrinthGold: LabyrinthGold | null = null;
  // The last unit of the party to fall, for the loss trace
  const fall: { last: Fall | null } = { last: null };
  const { hits } = options;
  if (hits && choice === BASE) {
    sim.on(SimEvents.UnitDamage, DamagePriority.Post, (e) => {
      if (e.target !== bearer || e.value <= 0) {
        return;
      }
      let nearest: number | null = null;
      for (const m of mercs) {
        if (m.alive) {
          nearest = Math.min(nearest ?? Infinity, m.distanceTo(bearer));
        }
      }
      // An area hit is told apart from a blow, and one that burns or bleeds from both
      let kind = e.source === bearer ? 'ground' : e.source.kind;
      if (e.flags & DamageFlags.DoT) {
        kind += ' (over time)';
      } else if (e.flags & DamageFlags.AoE) {
        kind += ' (area)';
      }
      hits(kind, e.value, nearest);
    });
  }
  // A kill's share of a level to every living merc, as the game does
  sim.on(SimEvents.UnitDies, EventPriority.Post, (e) => {
    const dead = e.source;
    if (dead.bearsKey && current?.vault) {
      current.vault.key = true;
    }
    // Every merc that falls over the run is a soul for the Creditor, with a
    // life to stand up with or without.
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
        labyrinthGold?.lost();
      }
    }
    if (dead.side !== Side.Monster || dead.still) {
      return;
    }
    // Gold drops as the game rolls it, and the party picks it up.
    if (!fellTurned(dead)) {
      for (const item of rollGoldDrop(
        lootRng,
        itemLevel(areaIndex) + (dead.rank === Rank.Boss || dead.named ? 1 : 0),
        dead.bounty,
      )) {
        pack.add(item);
      }
      // The card roll takes its draw, as the game's does; the sim keeps no cards.
      rollCardDrop(lootRng, dead.kind, dead.rank);
    }
    const share = takeKillShare(dead);
    for (const m of share > 0 ? living() : []) {
      if (gainShare(m, share) > 0) {
        spendShards(m);
      }
    }
  });
  // Every merc still down stands up at full health, as the game does at a
  // clear and as an area is entered (src/game/lives.ts)
  const standAll = (): void => {
    standUpAll(mercs);
  };
  // The clear tops each merc up to its next level, the fallen too, and stands
  // up every merc still down, as `levelMercs` does in src/game/game/fight.ts
  const levelUp = (): void => {
    for (const m of mercs) {
      if (topUp(m) > 0) {
        spendShards(m);
      }
    }
    standAll();
  };
  // Each living merc takes a card of a tier, by the choice in force
  const offer = (tier: UpgradeTier): void => {
    const now = active();
    for (const m of living()) {
      pickUpgrades(m, tier, upgradeRngs[now.stream], now.pick ?? mode, rating);
    }
  };
  // A Lives chest's lives, each to the merc with the fewest
  const giveLives = (n: number): void => {
    for (let i = 0; i < n && mercs.length > 0; i++) {
      let fewest = mercs[0];
      for (const m of mercs) {
        if (m.lives < fewest.lives) {
          fewest = m;
        }
      }
      fewest.addLife();
    }
  };
  const footing = new Footing();
  const met = new Set<MiniBossId>();
  const eventsSeen = new Set<string>();
  const results: PhaseResult[] = [];
  const capped: RunResult['capped'] = [];
  let end: RunResult['end'] = 'won';
  let endAt: RunResult['endAt'] = null;
  let loss: LossTrace | null = null;
  // The run is over when the bearer falls, or every merc is down for good
  const over = (): boolean => !bearer.alive || !mercsStanding(mercs);
  // Whether the party takes a Labyrinth if one is offered: by the choice in
  // force, or when the party is under half its health
  const takesLabyrinth = (): boolean => {
    const now = active().labyrinth;
    if (now !== null) {
      return now === 'always';
    }
    let hp = 0;
    let max = 0;
    for (const u of [bearer, ...mercs]) {
      hp += Math.max(0, u.hp);
      max += u.derived.maxHp;
    }
    return hp / max < LABYRINTH_BELOW;
  };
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
      step,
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
  // The phase being played, for the bearer's low and the time
  let result: PhaseResult;

  // Puts the party into a stage as the game does: stand up, hand out the
  // potions, move the party, lay the stage into the sim.
  const enter = (stage: Stage): Unit | null => {
    const now = active();
    standAll();
    for (const m of mercs) {
      setToggles(m, { ...DEFAULT_TOGGLES, stance: now.stance, priorities: now.priorities });
    }
    stockBelts(sim, bearer, pack, mercs);
    trimPotions(pack, POTION_KEEP);
    carryParty(sim, stage);
    restoreAll(sim);
    return enterStage(sim, stage);
  };
  // Plays a stage on for a tick at a time until it is done, the boss is dead,
  // the run is over or the cap is reached: steering the bearer, drinking,
  // working the levers and keys, the traps and the ground as the game does.
  const play = (
    stage: Stage,
    objective: ObjectiveRun | null,
    boss: Unit | null,
    cap: number,
  ): { t: number; done: boolean } => {
    const hazards = stage.hazards
      ? new Hazards(
          stage,
          (h) => {
            // A floor that gave way stays a pit
            stage.props.push({ kind: 'pit', x: h.x, z: h.z, r: 1, seed: 0.5 });
            sim.obstacles.push({ x: h.x, z: h.z, r: 1 });
            sim.setWorld(sim.floor);
          },
          () => labyrinthGold?.struck(),
        )
      : null;
    // What the walk-ups read of the game's state: the bearer, the stage and the sim
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    const g = { bearer, stage, sim, say: () => undefined } as unknown as GameState;
    let t = 0;
    let done = false;
    // The health on both sides, and when it last changed
    let health = -1;
    let moved = 0;
    let widened = false;
    // What the bearer was ordered the last REACTION seconds, oldest first
    const orders: ({ x: number; z: number } | null)[] = [];
    for (let tick = 0; t < cap && !over(); t += TICK, tick++) {
      if (tick % 10 === 0) {
        const now = healthOf(sim);
        // A stall is a fight that does not move: nothing awake, nothing to wait out
        if (
          Math.abs(now - health) > 1 ||
          !sim.living(Side.Monster).some((m) => m.aware && !m.still)
        ) {
          health = now;
          moved = t;
        }
      }
      const stalled = t - moved > STALL_TIME;
      if (boss) {
        const d = bearer.distanceTo(boss) || 1;
        const home = {
          x: boss.x - ((boss.x - bearer.x) / d) * BOSS_DISTANCE,
          z: boss.z - ((boss.z - bearer.z) / d) * BOSS_DISTANCE,
        };
        // Behind the mercs while the boss's adds are on the bearer, else near the boss
        let adds = false;
        for (const m of sim.living(Side.Monster)) {
          adds = adds || (m !== boss && m.aware && !m.still && m.distanceTo(bearer) < BOSS_ADDS);
        }
        if (adds) {
          steer(sim, stage, home, active());
        } else {
          dodge(sim, bearer, home, SHORTEST);
        }
        wakeBoss(sim, boss);
      } else {
        // A stalled fight: the mercs' leash is widened until the area is done
        const pushing = (t > PUSH_AFTER || stalled) && objective !== null;
        const goal = objective ? goalOf(sim, stage, objective.kind, pushing) : null;
        steer(sim, stage, goal, active(), pushing);
        if (pushing && !widened) {
          widened = true;
          for (const m of mercs) {
            setToggles(m, {
              ...DEFAULT_TOGGLES,
              stance: active().stance,
              priorities: active().priorities,
              chase: PUSH_CHASE,
            });
          }
        }
      }
      shoutOrders(sim);
      // The bearer acts on what it saw a moment ago
      orders.push(bearer.order ? { ...bearer.order } : null);
      if (orders.length > REACTION / TICK) {
        bearer.order = orders.shift() ?? null;
      } else {
        bearer.order = null;
      }
      if (objective?.update(sim, TICK, null) === true) {
        done = true;
      }
      // In a Labyrinth the bearer drinks sooner, so a second trap does not
      // find it under what one trap takes
      const drinkBelow =
        stage.kind === 'labyrinth' ? Math.min(0.9, rules.trapShare + 0.2) : DRINK_BELOW;
      const potion =
        bearer.hp < bearer.derived.maxHp * drinkBelow ? pack.healingPotion() : undefined;
      if (potion && bearer.drink(potion)) {
        pack.tidy();
      }
      footing.update(sim, TICK, [stage]);
      sim.tick();
      workWalkUps(g);
      hazards?.update(sim, TICK);
      result.bearerLow = Math.min(result.bearerLow, Math.max(0, bearer.hp) / bearer.derived.maxHp);
      let finished = sim.living(Side.Monster).length === 0;
      if (boss) {
        finished = !boss.alive;
      } else if (objective) {
        finished = done;
      }
      if (finished) {
        break;
      }
    }
    return { t, done };
  };
  // A story Event, as the game plays it: the stage is entered, the Event rolls
  // from its own stream, the party takes the first choice it can, and fights
  // what comes out of it.
  const playEvent = (due: Owed): void => {
    const area = due.index + AREA_ROW_STREAM * due.row + EVENT_STREAM;
    const rng = streams.area(1, Stream.Events, area);
    const def = pickEvent(rng, due.phase, eventsSeen);
    eventsSeen.add(def.id);
    const stage = generateStage(streams.area(1, Stream.Layout, area), due.index, {
      kind: 'event',
      ahead: ['combat'],
      biome: due.phase,
      scene: def.props,
      rating,
    });
    enter(stage);
    const at = stage.event;
    if (!at) {
      return;
    }
    const scene = def.begin({
      rng,
      sim,
      pack,
      level: itemLevel(due.index),
      at,
      give: () => undefined,
    });
    for (const c of scene.choices) {
      if (c.why?.() ?? null) {
        continue;
      }
      c.pick();
      break;
    }
    result.fightTime += play(stage, null, null, EVENT_CAP).t;
  };
  // What the party does at the Event after an area
  const meet = (due: Owed | undefined): void => {
    if (!due) {
      return;
    }
    if (due.kind === 'camp') {
      // The living regain the rating's share of what they lack
      mend(sim, rules.campHeal);
      stockBelts(sim, bearer, pack, mercs);
    } else {
      playEvent(due);
    }
  };

  for (let phase = 0; phase < phases && end === 'won'; phase++) {
    // The story's last phase has no boss: its map ends on the way down, and the
    // tomb lies below it
    const inTomb = phase === TOMB_PHASE;
    const mapRng = streams.area(1, Stream.Map, phase);
    const map = generateLayerMap(mapRng, phase === 0 ? 1 : 2, phase, inTomb);
    for (const roll of MAP_ROLLS) {
      roll(mapRng, map, { phase, rating });
    }
    const bossId = inTomb
      ? 'creditor'
      : rollBoss(streams.area(1, Stream.Map, BOSS_ROLL + phase), phase);
    const pathRng = streams.area(1, Stream.Map, PATH_STREAM + phase);
    result = {
      phase,
      reachedBoss: false,
      beatBoss: false,
      bossId,
      mercLevelAtBoss: null,
      livesAtBoss: null,
      mercsLost: 0,
      bearerLow: bearer.hp / bearer.derived.maxHp,
      fightTime: 0,
      goldIn: phase > 0 ? pack.gold : null,
      objectives: [],
    };
    results.push(result);
    const soulsBefore = souls;
    // The run's start gives each merc a covenant.
    if (phase === 0) {
      offer('covenant');
    }
    if (options.startKit !== 'v1') {
      visitShop(pack, mercs, phase + 1);
    }
    visitMarket(pack);
    stockBelts(sim, bearer, pack, mercs);
    // The Event the party owes on leaving an area
    let owed: Owed | undefined;
    let prev: MapNode | null = null;
    for (const [col, column] of map.columns.entries()) {
      step++;
      const a = col;
      const index = indexOf(phase, col);
      if (levers.rest === true) {
        mend(sim);
      }
      // The Event after the area before this one holds the road choice
      meet(owed);
      const node = chooseRoad(column, prev, pathRng, takesLabyrinth());
      prev = node;
      owed = node.event && { kind: node.event, phase, index, row: node.row };
      if (over()) {
        end = bearer.alive ? 'party' : 'bearer';
        endAt = { phase: phase + 1, objective: 'hunt' };
        loss = lose(phase, a, index, 'hunt', snapshot(), false);
        break;
      }
      const isBoss = node.kind === 'boss';
      const isLabyrinth = node.kind === 'labyrinth';
      if (isBoss) {
        result.reachedBoss = true;
        result.mercLevelAtBoss = meanLevel(mercs);
        result.livesAtBoss = livesOf(mercs);
      }
      const plan: AreaPlan = {
        kind: node.kind,
        ahead: isBoss || (inTomb && col === map.columns.length - 1) ? ['down'] : ['combat'],
        objective: isLabyrinth ? 'labyrinth' : node.objective,
        biome: phase,
        mutators: node.mutators,
        boss: isBoss ? bossId : undefined,
        encounter: node.encounter,
        effects: node.effects,
        rating,
      };
      const area = index + AREA_ROW_STREAM * node.row;
      plan.miniBoss = pickMiniBoss(streams, plan, phase, area, met);
      if (levers.threat !== undefined && levers.threat !== 1) {
        plan.scale = threatScale(index, levers.threat);
      }
      const stage = generateStage(streams.area(1, Stream.Layout, area), index, plan);
      current = stage;
      areaIndex = index;
      labyrinthGold = isLabyrinth ? new LabyrinthGold() : null;
      // What the party is as it enters, for the loss trace
      const entering = snapshot();
      const boss = enter(stage);
      const objective = stage.objective ? new ObjectiveRun(stage.objective, stage) : null;
      const { t, done } = play(stage, objective, boss, isBoss ? BOSS_CAP : AREA_CAP);
      result.fightTime += t;
      current = null;
      // A failed Escort still levels the party when every monster the area rolled died
      const drained = areaDrained(stage);
      // Given up or cleared, the area pays no more kills
      closeArea(stage);
      options.trace?.(
        traceLine(phase, a, node, t, boss ? !boss.alive : done, sim, [bearer, ...mercs]),
      );
      if (over()) {
        end = bearer.alive ? 'party' : 'bearer';
        const what = isBoss ? 'boss' : (plan.objective ?? 'hunt');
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
        levelUp();
        if (bossGives(index)) {
          offer('covenant');
        }
        continue;
      }
      const kind = isLabyrinth ? 'labyrinth' : (node.objective ?? 'hunt');
      result.objectives.push({ objective: kind, cleared: done ? 'played' : 'cap' });
      if (!done) {
        capped.push({ phase: phase + 1, area: a + 1, objective: kind });
      }
      // A cleared area levels every merc and stands the fallen up; a capped one
      // does not. A failed Escort levels them only when the kills filled the
      // area (fight.ts).
      if (done && (objective?.failed !== true || drained)) {
        levelUp();
      }
      if (done && objective?.failed !== true) {
        // The chest's potions and gold: a stack of 2 and a pile at the chest's
        // level 4 + index (src/game/game/pickups.ts, spoilsOf in rewards.ts),
        // and the pile laid beside it at 6 + index, two in a Vault (layChest in
        // rewards.ts). The Gold reward multiplies the chest's pile by
        // GOLD_PILE. A Labyrinth pays more of the road gold for a clean run.
        const chestGold = rollGold(lootRng, 4 + index);
        if (node.reward === 'gold') {
          chestGold.quantity *= GOLD_PILE;
        }
        const piles = node.objective === 'vault' ? 2 : 1;
        const beside = Array.from({ length: piles }, () => rollGold(lootRng, 6 + index));
        for (const pile of beside) {
          pile.quantity = Math.round(pile.quantity * (1 + (labyrinthGold?.share ?? 0)));
        }
        for (const item of [rollPotion(lootRng, 4 + index, 2), chestGold, ...beside]) {
          pack.add(item);
        }
        if (node.reward === 'lives') {
          giveLives(LIVES_CHEST);
        }
        offer(clearTier(node.kind));
      }
    }
    // The Camp before the tomb, and the way down to it
    if (end === 'won') {
      meet(owed);
    }
    if (inTomb && end === 'won') {
      step++;
      result.reachedBoss = true;
      result.mercLevelAtBoss = meanLevel(mercs);
      result.livesAtBoss = livesOf(mercs);
      const entering = snapshot();
      trimPotions(pack, TOMB_KEEP);
      const f = playFinal(sim, streams, phases, souls, pack, mercs);
      final = f.result;
      result.fightTime += f.t;
      options.trace?.(
        `phase ${phase + 1} tomb: ${Math.round(f.result.time)} s, ${f.result.beat ? 'sealed' : 'risen'}, ${f.result.souls} souls`,
      );
      if (f.result.beat) {
        result.beatBoss = true;
        result.objectives.push({ objective: 'boss', cleared: 'played' });
      } else {
        end = f.capped ? 'boss-time' : 'party';
        endAt = { phase: phase + 1, objective: 'boss' };
        loss = lose(
          phase,
          map.columns.length,
          tombIndexOf(phases),
          'boss',
          entering,
          f.capped,
          true,
        );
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
    rating,
    phases: results,
    won: end === 'won',
    firstTry: end === 'won',
    end,
    endAt,
    final,
    loss,
    replay: null,
    capped,
    goldLeft: pack.gold,
  };
}

/** One row of a report: a phase over every run of a set that entered it. */
export interface PhaseRow {
  phase: number;
  // Runs that entered the phase, reached its boss and beat it
  entered: number;
  reached: number;
  beat: number;
  // Over the runs that reached the boss: the mercs' mean level and the lives
  // they held between them
  meanMercLevel: number | null;
  meanLives: number | null;
  // Means over the runs that entered the phase, null if none did
  meanMercsLost: number | null;
  meanBearerLow: number | null;
  meanFightTime: number | null;
  // Gold in the pack as the phase's Guild House opened
  meanGoldIn: number | null;
}

/** A run set's report: a row per phase, and how each objective was cleared. */
export interface Report {
  runs: number;
  // Runs won, on the first try or under a variation
  won: number;
  firstTryWon: number;
  // Seeds lost on the first try, won by a variation, and lost under all of them
  replayed: number;
  savedByReplay: number;
  unbeatable: number;
  // The variations that won a replayed seed, by name
  choices: Record<string, number>;
  // The seeds lost under every variation, as `seed phase:area objective`
  unbeatableAt: string[];
  // Areas that hit the cap, as `seed phase:area objective`: sim faults
  capped: string[];
  // Labyrinth areas over the areas played, over every run
  labyrinthShare: number;
  ends: Record<RunResult['end'], number>;
  rows: PhaseRow[];
  objectives: Record<string, Record<Cleared, number>>;
  // Lost runs by where they ended, as `phase:objective`
  losses: Record<string, number>;
  // The Creditor fight, over the runs that reached the tomb
  final: FinalRow | null;
  // The mean sim time of a run in seconds: over every run, and over the runs
  // that reached the last boss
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
  meanLives: number | null;
  meanSouls: number | null;
  meanTime: number | null;
}

const mean = (xs: number[]): number | null =>
  xs.length > 0 ? xs.reduce((n, x) => n + x, 0) / xs.length : null;

// The values of a field over the phases that have it
function present(here: readonly PhaseResult[], field: (p: PhaseResult) => number | null): number[] {
  const out: number[] = [];
  for (const p of here) {
    const v = field(p);
    if (v !== null) {
      out.push(v);
    }
  }
  return out;
}

/** Sums a set of runs into one report. */
export function report(runs: readonly RunResult[], phases: number): Report {
  const last = Math.min(phases, LAYERS.length) - 1;
  const rows: PhaseRow[] = [];
  const objectives: Report['objectives'] = {};
  const losses: Report['losses'] = {};
  const choices: Report['choices'] = {};
  const ends: Report['ends'] = { won: 0, bearer: 0, party: 0, 'boss-time': 0 };
  const capped: string[] = [];
  const unbeatableAt: string[] = [];
  let labyrinths = 0;
  let areas = 0;
  let firstTryWon = 0;
  let replayed = 0;
  let savedByReplay = 0;
  for (const r of runs) {
    ends[r.end]++;
    if (r.firstTry) {
      firstTryWon++;
    }
    if (r.replay) {
      replayed++;
      if (r.replay.won) {
        savedByReplay++;
        choices[r.replay.won] = (choices[r.replay.won] ?? 0) + 1;
      } else {
        unbeatableAt.push(`${r.seed} ${r.replay.phase}:${r.replay.area} ${r.replay.objective}`);
      }
    }
    for (const c of r.capped) {
      capped.push(`${r.seed} ${c.phase}:${c.area} ${c.objective}`);
    }
    if (r.endAt) {
      const key = `${r.endAt.phase}:${r.endAt.objective}`;
      losses[key] = (losses[key] ?? 0) + 1;
    }
    for (const p of r.phases) {
      for (const o of p.objectives) {
        areas++;
        labyrinths += o.objective === 'labyrinth' ? 1 : 0;
        objectives[o.objective] ??= { played: 0, cap: 0, skipped: 0 };
        objectives[o.objective][o.cleared]++;
      }
    }
  }
  for (let phase = 0; phase <= last; phase++) {
    const here: PhaseResult[] = [];
    for (const r of runs) {
      for (const p of r.phases) {
        if (p.phase === phase) {
          here.push(p);
        }
      }
    }
    const atBoss = here.filter((p) => p.reachedBoss);
    rows.push({
      phase: phase + 1,
      entered: here.length,
      reached: atBoss.length,
      beat: here.filter((p) => p.beatBoss).length,
      meanMercLevel: mean(present(atBoss, (p) => p.mercLevelAtBoss)),
      meanLives: mean(present(atBoss, (p) => p.livesAtBoss)),
      meanMercsLost: mean(here.map((p) => p.mercsLost)),
      meanBearerLow: mean(here.map((p) => p.bearerLow)),
      meanFightTime: mean(here.map((p) => p.fightTime)),
      meanGoldIn: mean(present(here, (p) => p.goldIn)),
    });
  }
  const finals: FinalResult[] = [];
  for (const r of runs) {
    if (r.final) {
      finals.push(r.final);
    }
  }
  const final: FinalRow | null =
    phases > TOMB_PHASE
      ? {
          reached: finals.length,
          beat: finals.filter((f) => f.beat).length,
          meanMercLevel: mean(finals.map((f) => f.mercLevel)),
          meanAlive: mean(finals.map((f) => f.alive)),
          meanLives: mean(finals.map((f) => f.lives)),
          meanSouls: mean(finals.map((f) => f.souls)),
          meanTime: mean(finals.map((f) => f.time)),
        }
      : null;
  const runTime = (r: RunResult): number => r.phases.reduce((n, p) => n + p.fightTime, 0);
  const full = runs.filter((r) => r.phases.some((p) => p.phase === last && p.reachedBoss));
  return {
    runs: runs.length,
    won: ends.won,
    firstTryWon,
    replayed,
    savedByReplay,
    unbeatable: replayed - savedByReplay,
    choices,
    unbeatableAt,
    capped,
    labyrinthShare: areas > 0 ? labyrinths / areas : 0,
    ends,
    rows,
    objectives,
    losses,
    final,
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

/** What a set of runs is asked to do, beyond its party, seed count and phases. */
export interface SetOptions {
  rating?: Rating;
  pick?: PickMode;
  levers?: Levers;
  replay?: boolean;
  trace?: (line: string) => void;
  losses?: (block: string) => void;
  hits?: RunOptions['hits'];
}

/** Runs a set of seeds and reports them. Seeds are `S1`, `S2` and on. */
export function runSet(
  party: readonly JobKind[],
  seeds: number,
  phases: number,
  extra: SetOptions = {},
): Report {
  const runs: RunResult[] = [];
  for (let s = 1; s <= seeds; s++) {
    extra.trace?.(`seed S${s}`);
    runs.push(simulateRun({ seed: `S${s}`, party, phases, ...extra }));
  }
  return report(runs, phases);
}

const pct = (n: number | null, of: number): string =>
  n !== null && of > 0 ? `${Math.round((n / of) * 100)}%` : '-';
const fixed = (n: number | null, d = 1): string => (n === null ? '-' : n.toFixed(d));

/**
 * A report as a Markdown table, with its title. Shares of runs are of every
 * run in the set; the other columns are means over the runs in the phase.
 * Every seed's result is its best: a lost seed counts as won when a variation
 * won it. The phase 3 boss is the Creditor.
 */
export function formatReport(title: string, r: Report): string {
  const lines = [
    `### ${title}`,
    '',
    `${r.runs} runs, ${r.won} won (${r.firstTryWon} on the first try, ${r.savedByReplay} by a replay under other choices). Ends: bearer died ${r.ends.bearer}, party died ${r.ends.party}, boss outlasted ${r.ends['boss-time']}.`,
    '',
    '| Phase | Enter | Reach boss | Beat boss | Merc level at boss | Lives at boss | Falls | Bearer low | Fight time (s) | Gold at Guild House |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const row of r.rows) {
    lines.push(
      `| ${row.phase} | ${pct(row.entered, r.runs)} | ${pct(row.reached, r.runs)} | ${pct(row.beat, r.runs)} | ${fixed(row.meanMercLevel)} | ${fixed(row.meanLives)} | ${fixed(row.meanMercsLost, 2)} | ${pct(row.meanBearerLow, 1)} | ${fixed(row.meanFightTime, 0)} | ${fixed(row.meanGoldIn, 0)} |`,
    );
  }
  const cleared = Object.entries(r.objectives)
    .map(([o, c]) => `${o} ${c.played}/${c.cap}/${c.skipped}`)
    .join(', ');
  const lost = Object.entries(r.losses)
    .map(([at, n]) => `${at} ${n}`)
    .join(', ');
  const won = Object.entries(r.choices)
    .map(([name, n]) => `${name} ${n}`)
    .join(', ');
  const f = r.final;
  if (f) {
    lines.push(
      '',
      `Creditor: reached ${pct(f.reached, r.runs)}, beaten ${pct(f.beat, r.runs)} (${f.beat} of ${f.reached} that reached it). At the seal: merc level ${fixed(f.meanMercLevel)}, mercs up ${fixed(f.meanAlive)}, lives left ${fixed(f.meanLives)}, falls ${fixed(f.meanSouls)}, fight ${fixed(f.meanTime, 0)} s.`,
    );
  }
  lines.push(
    '',
    `Replay: ${r.replayed} seeds lost on the first try; ${r.savedByReplay} won by a variation, ${r.unbeatable} unbeatable (every variation lost). Winning choices: ${won || 'none'}. A win by a variation can be combat luck: another choice only changes how the fights run. A seed lost under all 8 variations is the strong signal.`,
    `Sim time per run counts only fight, Labyrinth, Event and boss ticks (no walking, Guild House returns or menus): ${fixed(r.meanRunTime / 60)} min over every run, ${r.meanFullRunTime === null ? '-' : `${fixed(r.meanFullRunTime / 60)} min`} over runs reaching the last boss. The target is 45 to 60 minutes of play.`,
    `Unbeatable seeds (failed area, phase:area): ${r.unbeatableAt.length > 0 ? r.unbeatableAt.join(', ') : 'none'}.`,
    `Labyrinth share: ${pct(r.labyrinthShare, 1)} of the areas played.`,
    `Capped areas (sim faults, the party could not finish them within the cap): ${r.capped.length}${r.capped.length > 0 ? `: ${r.capped.join(', ')}` : ''}.`,
  );
  lines.push('', `Objectives played/at cap/skipped: ${cleared}`);
  lines.push(`Lost at phase:objective: ${lost || 'none'}`);
  return lines.join('\n');
}
