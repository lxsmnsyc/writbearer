import type { Toggles } from '../sim/ai';
import { giveSpells } from '../sim/builds';
import type Sim from '../sim/sim';
import type { Modifier } from '../sim/stats';
import { Range, Rank, Side } from '../sim/types';
import Unit from '../sim/unit';
import { potionStack } from '../gen/loot';
import { hasWeapon } from '../sim/weapon';
import { BASE_BY_ID } from './items';
import { JOBS, type JobKind, type Template } from './jobs';
import { job, stats } from './jobs/stats';
import { contextOf } from '../game/area-spawn';
import { AREA_SPAWN_STEPS } from '../game/spawn-steps';
import { SPAWN_STEPS } from './monsters/spawn-steps';
import { MONSTER_DEFS } from './monsters/defs';
import { isPairKind } from './monsters/defs/kinds';
import { MONSTERS, type MonsterKind, templateOf } from './monsters/table';
import { placeOf, rescaleToPhase } from './monsters/place';
import { setSpawner } from './monsters/summon';
import { phaseOf } from '../gen/layers';
import { applyTraits } from './traits';

// The bearer cannot fight. Its stats only decide how much it can take.
const BEARER: Template = {
  job: job('Bearer', 190, 8, 0, Range.Melee),
  base: stats(1, 5, 5, 5, 5, 5),
  weapon: { min: 0, max: 0, matk: 0 },
  kit: { reach: 0, interval: 0, moveSpeed: 2.4 },
};

function spawn(
  sim: Sim,
  kind: string,
  t: Template,
  side: Side,
  level: number,
  x: number,
  z: number,
  toggles?: Toggles,
  name?: string,
): Unit {
  return sim.add(
    new Unit(sim, {
      kind,
      name: name ?? t.job.name,
      side,
      job: t.job,
      level,
      base: t.base,
      weapon: t.weapon,
      kit: t.kit,
      modifiers: t.modifiers,
      race: t.race,
      rank: t.rank,
      element: t.element,
      elementLevel: t.elementLevel,
      attackElement: t.attackElement,
      hunt: t.hunt,
      skills: t.skills,
      toggles,
      x,
      z,
    }),
  );
}

// A refugee on the road: it cannot fight, only follow the bearer and run.
const REFUGEE: Template = {
  job: job('Refugee', 110, 6, 0, Range.Melee),
  base: stats(1, 4, 4, 1, 4, 1),
  weapon: { min: 0, max: 0, matk: 0 },
  kit: { reach: 0, interval: 0, moveSpeed: 2.3 },
};

/** A refugee, one of those an Escort keeps safe. */
export function spawnRefugee(sim: Sim, level: number, x: number, z: number): Unit {
  const at = sim.nav?.free(x, z) ?? { x, z };
  return spawn(sim, 'refugee', REFUGEE, Side.Ward, level, at.x, at.z);
}

// How long a disguised assassin walks with the refugees before it strikes
const ASSASSIN_FUSE = 12;

/**
 * A refugee that is a Hollowed in disguise. It joins the bearer like the
 * others, then turns on it: revealed, it changes sides and hunts the bearer.
 * It meets the party at the strength of the area's phase, not the Hollowed's.
 */
export function spawnDisguisedAssassin(sim: Sim, x: number, z: number): Unit {
  const at = sim.nav?.free(x, z) ?? { x, z };
  // A Hollowed with its written stats, so it has no level.
  const unit = spawn(
    sim,
    'hollowed',
    MONSTERS.hollowed,
    Side.Ward,
    0,
    at.x,
    at.z,
    undefined,
    'Refugee',
  );
  unit.phase = placeOf('hollowed')?.phase ?? null;
  const stage = contextOf(sim).stage;
  if (stage) {
    rescaleToPhase(unit, phaseOf(stage.index));
  }
  unit.disguise = 'refugee';
  unit.fuse = ASSASSIN_FUSE;
  unit.onReveal = () => {
    unit.side = Side.Monster;
    unit.name = 'Assassin';
    unit.aware = true;
  };
  return unit;
}

export function spawnBearer(sim: Sim, x: number, z: number): Unit {
  const unit = spawn(sim, 'bearer', BEARER, Side.Party, 1, x, z);
  sim.bearer = unit;
  return unit;
}

const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/**
 * A merc's name is its job. The second of a job in the party is "II", the
 * third "III", in hire order. The number stays for the run.
 */
function mercName(sim: Sim, unit: Unit): string {
  const title = unit.job.name;
  let same = 0;
  for (const u of sim.units) {
    if (u !== unit && u.side === Side.Party && u.kind === unit.kind) {
      same++;
    }
  }
  return same === 0 ? title : `${title} ${NUMERALS[same] ?? same + 1}`;
}

export function spawnMerc(
  sim: Sim,
  kind: JobKind,
  level: number,
  x: number,
  z: number,
  toggles?: Toggles,
  profile: { traits?: readonly string[] } = {},
): Unit {
  const def = JOBS[kind];
  const unit = spawn(sim, kind, def.template, Side.Party, level, x, z, toggles);
  unit.name = mercName(sim, unit);
  // Discipline starts from the job, one more per level, then the traits.
  unit.discipline = def.discipline + level;
  applyTraits(unit, profile.traits ?? []);
  // It starts with its tier-1 weapon and 4 empty item slots.
  if (hasWeapon(kind)) {
    unit.weaponLevel = 1;
    unit.recalc();
  }
  for (const [i, [id, count]] of def.starterBelt.entries()) {
    const base = BASE_BY_ID.get(id);
    if (base) {
      unit.belt[i] = potionStack(base, count);
    }
  }
  // It knows its 4 spells at rank 1, and arrives with a shard per level
  // past the first, unspent. giveSpells turns the points into shards.
  unit.skillPoints = level - 1;
  giveSpells(unit, def.spells);
  // The innate passive is known from the start, at rank 1.
  const innate = def.innate.effect.setup(unit, 1);
  unit.passives.set(def.innate.effect.id, innate);
  innate.start();
  unit.hp = unit.derived.maxHp;
  unit.mana = unit.derived.maxMana;
  return unit;
}

// An elite has far more health, hits harder and is better armored.
const ELITE: Modifier[] = [
  { stat: 'maxHp', percent: 150 },
  { stat: 'atkMin', percent: 30 },
  { stat: 'atkMax', percent: 30 },
  { stat: 'armor', add: 25 },
];

/** How a monster is spawned, past its kind and place. */
export interface MonsterOptions {
  // An elite: more health, attack and armor, and the elite rank
  elite?: boolean;
  // Its rank without the elite's stats, such as a mini-boss's
  rank?: Rank;
  name?: string;
  // Added on top of its written stats, such as a mini-boss's bonus
  modifiers?: readonly Modifier[];
  // A kind met outside its own phase, such as an Event's ambush: its stats
  // move to the live area's phase (rescaleToPhase)
  atAreaPhase?: boolean;
}

/**
 * Spawns a monster at its written stats. A monster has no level: its
 * template holds its stats for its phase.
 */
export function spawnMonster(
  sim: Sim,
  kind: MonsterKind,
  x: number,
  z: number,
  options: MonsterOptions = {},
): Unit {
  const t = templateOf(kind);
  // An unbuilt PairKind has no template and never spawns (pairOf gives a stand-in).
  if (!t) {
    throw new Error(`No monster built for kind "${kind}"`);
  }
  // Never inside something solid or shut in among it, where nothing could
  // reach it.
  const at = sim.nav?.free(x, z) ?? { x, z };
  x = at.x;
  z = at.z;
  const unit = spawn(
    sim,
    kind,
    {
      ...t,
      rank: options.elite ? Rank.Elite : (options.rank ?? t.rank),
      modifiers: [
        ...(t.modifiers ?? []),
        ...(options.elite ? ELITE : []),
        ...(options.modifiers ?? []),
      ],
    },
    Side.Monster,
    // Level 0 leaves written stats as they are: deriveStats adds nothing for it.
    0,
    x,
    z,
    undefined,
    options.name,
  );
  unit.phase = placeOf(kind)?.phase ?? null;
  // Template-flag steps, in their order.
  for (const step of SPAWN_STEPS) {
    step(unit, t, sim);
  }
  const ctx = contextOf(sim);
  if (options.atAreaPhase && ctx.stage) {
    rescaleToPhase(unit, phaseOf(ctx.stage.index));
  }
  // Area steps, in their order.
  for (const step of AREA_SPAWN_STEPS) {
    step(unit, ctx, sim);
  }
  // Then the monster's own steps, when it is a registered def.
  for (const step of (isPairKind(kind) ? MONSTER_DEFS.get(kind)?.steps : undefined) ?? []) {
    step(unit, t, sim);
  }
  return unit;
}

// Lets a monster's def summon through this function without importing this file
setSpawner(spawnMonster);
