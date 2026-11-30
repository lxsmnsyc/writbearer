// A naive whole-run simulation, headless and with no DOM: a party walks one
// path through each phase's map, fights each fight area, rests at Camps and
// ends each phase on its boss. It reports how hard each phase was. See
// docs/roadmaps/writbearer/nodes/run-sim/brief.md.
//
// What it leaves out, as the brief allows: Events, Towns, loot (so no
// potions past the starter pack), gold, wages, morale, mutators' effects,
// the level director (every fight at its usual threat) and Horn-Bearers'
// alarms. A Labyrinth is counted as cleared without play. A Vault's key is
// taken the moment its holder dies.
import { EventPriority } from '../../src/core/event-emitter';
import type RNG from '../../src/core/rng';
import { RunStreams, Stream } from '../../src/core/seed';
import { BOSS_ROLL, rollBoss } from '../../src/content/bosses/index';
import { BASE_BY_ID, STARTER_PACK } from '../../src/content/items';
import { Pack } from '../../src/game/inventory';
import { potionStack } from '../../src/gen/loot';
import { type JobKind, isJobKind } from '../../src/content/jobs';
import { type MiniBossId, miniBossesOf } from '../../src/content/minibosses';
import { spawnBearer, spawnMerc } from '../../src/content/roster';
import ObjectiveRun from '../../src/game/objective';
import { bossGives, clearTier } from '../../src/game/offers';
import { START_LEVEL, carryParty, enterStage, wakeBoss } from '../../src/game/stage';
import { type LayerMap, type MapNode, type Objective, generateLayerMap } from '../../src/gen/graph';
import { AREAS_PER_LAYER, LAYERS } from '../../src/gen/layers';
import { type AreaPlan, type Stage, generateStage, monsterLevel } from '../../src/gen/stage';
import {
  type Upgrade,
  type Tier as UpgradeTier,
  cannotRaise,
  legendariesOf,
  offerTier,
  pickUpgrade,
  raise,
} from '../../src/sim/builds';
import { SimEvents } from '../../src/sim/events';
import { gainXp, killXp } from '../../src/sim/progress';
import Sim, { TICK } from '../../src/sim/sim';
import { restoreAll } from '../../src/sim/strip';
import { Side } from '../../src/sim/types';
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
}

/** How a fight area's objective came to be cleared. */
export type Cleared = 'played' | 'cap' | 'skipped';

/** What happened in one phase of one run. */
export interface PhaseResult {
  phase: number;
  reachedBoss: boolean;
  beatBoss: boolean;
  bossId: string;
  bossLevel: number;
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
// How near a seen monster must be before the bearer steps behind a merc
const THREAT_REACH = 7;
// The bearer drinks from the pack below this share of its health
const DRINK_BELOW = 0.4;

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

/** A phase's boss level: one above the monsters of its last column. */
export function bossLevelOf(phase: number): number {
  return monsterLevel(phase * AREAS_PER_LAYER + AREAS_PER_LAYER - 1) + 1;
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
 */
export function columnOf(area: number, areas: number): number {
  const last = AREAS_PER_LAYER - 1;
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
    const col = columnOf(a, areas);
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

// Steers the bearer for a tick: behind the nearest merc while a monster
// that sees it is near, as balance.test.ts does, else toward the goal, and
// out of any warning on the ground either way.
function steer(sim: Sim, goal: { x: number; z: number } | null): void {
  const bearer = sim.bearer!;
  const threat = sim
    .living(Side.Monster)
    .filter(
      (m) => m.aware && !m.still && m.distanceTo(bearer) < THREAT_REACH && sim.sees(m, bearer),
    )
    .sort((a, b) => a.distanceTo(bearer) - b.distanceTo(bearer))
    .at(0);
  const merc = sim
    .living(Side.Party)
    .filter((m) => m !== bearer)
    .sort((a, b) => a.distanceTo(bearer) - b.distanceTo(bearer))
    .at(0);
  if (threat && merc) {
    const dx = merc.x - threat.x;
    const dz = merc.z - threat.z;
    const d = Math.hypot(dx, dz) || 1;
    dodge(sim, bearer, { x: merc.x + (dx / d) * 1.5, z: merc.z + (dz / d) * 1.5 });
    return;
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
  const left = sim.living(Side.Monster).length;
  const what = node.objective ?? node.kind;
  return `phase ${phase + 1} area ${area + 1} ${what}: ${Math.round(t)} s, ${done ? 'done' : 'not done'}, ${left} monsters left | ${units.join(', ')}`;
}

/** Plays one run through and reports each phase it reached. */
export function simulateRun(options: RunOptions): RunResult {
  const { party, areasPerPhase } = options;
  const mode = options.pick ?? 'random';
  const phases = Math.min(options.phases, LAYERS.length);
  const streams = new RunStreams(options.seed);
  const sim = new Sim(streams.get(1, Stream.Combat));
  const upgradeRng = streams.area(1, Stream.Director, UPGRADE_STREAM);
  const bearer = spawnBearer(sim, 2, 2);
  const mercs = party.map((job, i) => {
    const m = spawnMerc(sim, job, START_LEVEL, 3, 2 + i);
    spendShards(m);
    return m;
  });
  const living = (): Unit[] => mercs.filter((m) => m.alive);
  // The starter pack's potions, for the bearer to drink, as balance.test.ts does
  const pack = new Pack();
  for (const [id, n] of STARTER_PACK) {
    pack.add(potionStack(BASE_BY_ID.get(id)!, n));
  }
  // The fight area the party is in, for the Vault's key
  let current: Stage | null = null;
  // A kill's experience, shared evenly by the living mercs, as the game does
  sim.on(SimEvents.UnitDies, EventPriority.Post, (e) => {
    const dead = e.source;
    if (dead.bearsKey && current?.vault) {
      current.vault.key = true;
    }
    if (dead.side !== Side.Monster || dead.still) {
      return;
    }
    const share = living();
    const each = Math.round(killXp(dead) / Math.max(1, share.length));
    for (const m of share) {
      if (gainXp(m, each) > 0) {
        spendShards(m);
      }
    }
  });
  const met = new Set<MiniBossId>();
  const results: PhaseResult[] = [];
  let end: RunResult['end'] = 'won';
  let endAt: RunResult['endAt'] = null;
  const over = (): boolean => !bearer.alive || living().length === 0;

  for (let phase = 0; phase < phases && end === 'won'; phase++) {
    const map = generateLayerMap(
      streams.area(1, Stream.Map, phase),
      phase === 0 ? 1 : 2,
      false,
      phase,
    );
    const bossId = rollBoss(streams.area(1, Stream.Map, BOSS_ROLL + phase), phase, false);
    const path = walkPath(map, areasPerPhase, streams.area(1, Stream.Map, PATH_STREAM + phase));
    const result: PhaseResult = {
      phase,
      reachedBoss: false,
      beatBoss: false,
      bossId,
      bossLevel: bossLevelOf(phase),
      mercLevelAtBoss: null,
      aliveAtBoss: null,
      mercsLost: 0,
      bearerLow: bearer.hp / bearer.derived.maxHp,
      fightTime: 0,
      objectives: [],
    };
    results.push(result);
    const aliveBefore = living().length;
    // The run's start gives each living merc a legendary.
    if (phase === 0) {
      for (const m of living()) {
        pickUpgrades(m, 'legendary', upgradeRng, mode);
      }
    }
    for (const [a, node] of path.entries()) {
      const col = columnOf(a, areasPerPhase);
      const index = phase * AREAS_PER_LAYER + col;
      if (node.kind === 'camp') {
        // The living rest back to full health and mana. The dead stay dead.
        for (const u of sim.living(Side.Party)) {
          u.hp = u.derived.maxHp;
          u.mana = u.derived.maxMana;
        }
        continue;
      }
      if (node.kind === 'event' || node.kind === 'town') {
        continue;
      }
      const isBoss = node.kind === 'boss';
      if (isBoss) {
        result.reachedBoss = true;
        const lv = living();
        result.mercLevelAtBoss = lv.reduce((n, m) => n + m.level, 0) / Math.max(1, lv.length);
        result.aliveAtBoss = lv.length / Math.max(1, mercs.length);
      }
      // A Labyrinth needs the bearer through its traps and gates: counted
      // as cleared without play. It holds no packs.
      if (node.objective === 'maze') {
        result.objectives.push({ objective: 'maze', cleared: 'skipped' });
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
      };
      const area = index + 100 * node.row;
      plan.miniBoss = pickMiniBoss(streams, plan, phase, area, met);
      const stage = generateStage(streams.area(1, Stream.Layout, area), index, plan);
      current = stage;
      carryParty(sim, stage);
      restoreAll(sim);
      const boss = enterStage(sim, stage);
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
          steer(sim, goalOf(sim, stage, objective.kind));
        }
        if (objective?.update(sim, TICK, monsterLevel(index), null) === true) {
          done = true;
        }
        const potion =
          bearer.hp < bearer.derived.maxHp * DRINK_BELOW ? pack.healingPotion() : undefined;
        if (potion && bearer.drink(potion)) {
          pack.tidy();
        }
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
      options.trace?.(
        traceLine(phase, a, node, t, boss ? !boss.alive : done, sim, [bearer, ...mercs]),
      );
      if (over()) {
        end = bearer.alive ? 'party' : 'bearer';
        endAt = { phase: phase + 1, objective: isBoss ? 'boss' : (node.objective ?? 'hunt') };
        break;
      }
      if (isBoss) {
        if (boss?.alive) {
          end = 'boss-time';
          endAt = { phase: phase + 1, objective: 'boss' };
          break;
        }
        result.beatBoss = true;
        result.objectives.push({ objective: 'boss', cleared: 'played' });
        for (const m of bossGives(index) ? living() : []) {
          pickUpgrades(m, 'legendary', upgradeRng, mode);
        }
        continue;
      }
      result.objectives.push({
        objective: node.objective ?? 'hunt',
        cleared: done ? 'played' : 'cap',
      });
      for (const m of living()) {
        pickUpgrades(m, clearTier(node.kind, node.objective ?? 'hunt'), upgradeRng, mode);
      }
    }
    result.mercsLost = aliveBefore - living().length;
  }
  return { seed: options.seed, party, phases: results, won: end === 'won', end, endAt };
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
  bossLevel: number;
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
}

const mean = (xs: number[]): number | null =>
  xs.length > 0 ? xs.reduce((n, x) => n + x, 0) / xs.length : null;

/** Sums a set of runs into one report. */
export function report(runs: readonly RunResult[], phases: number): Report {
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
      bossLevel: bossLevelOf(phase),
      meanMercsLost: mean(here.map((p) => p.mercsLost)),
      meanBearerLow: mean(here.map((p) => p.bearerLow)),
      meanFightTime: mean(here.map((p) => p.fightTime)),
    });
  }
  return { runs: runs.length, won: ends.won, ends, rows, objectives, losses };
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
): Report {
  const runs: RunResult[] = [];
  for (let s = 1; s <= seeds; s++) {
    trace?.(`seed S${s}`);
    runs.push(simulateRun({ seed: `S${s}`, party, phases, areasPerPhase, trace, pick }));
  }
  return report(runs, phases);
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
    '| Phase | Enter | Reach boss | Beat boss | Living merc level at boss | Mercs alive at boss | Boss level | Mercs lost | Bearer low | Fight time (s) |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ];
  for (const row of r.rows) {
    lines.push(
      `| ${row.phase} | ${pct(row.entered, r.runs)} | ${pct(row.reached, r.runs)} | ${pct(row.beat, r.runs)} | ${fixed(row.meanMercLevel)} | ${pct(row.meanAliveAtBoss, 1)} | ${row.bossLevel} | ${fixed(row.meanMercsLost, 2)} | ${pct(row.meanBearerLow, 1)} | ${fixed(row.meanFightTime, 0)} |`,
    );
  }
  const cleared = Object.entries(r.objectives)
    .map(([o, c]) => `${o} ${c.played}/${c.cap}/${c.skipped}`)
    .join(', ');
  const lost = Object.entries(r.losses)
    .map(([at, n]) => `${at} ${n}`)
    .join(', ');
  lines.push('', `Objectives played/at cap/skipped: ${cleared}`);
  lines.push(`Lost at phase:area: ${lost || 'none'}`);
  return lines.join('\n');
}
