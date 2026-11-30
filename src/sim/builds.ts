import { JOBS, JOB_KINDS, isJobKind } from '../content/jobs';
import type RNG from '../core/rng';
import { SimEvents } from './events';
import { type Passive, type Skill, Targeting } from './skill';
import { forbids } from './targeting';
import type Unit from './unit';
import { MAX_RANK } from './stats';
import { RANK_LISTENERS } from './unit/gear';
import { effectiveRank } from './unit/casting';

// The build model of docs/design/16-builds.md: each job has 4 spells, known
// from level 1. Shards raise a spell's rank, 1 per merc level. Upgrades come
// in three tiers (docs/roadmaps/writbearer/GOAL.md, "Upgrade tiers"):
// commons and elites are scaling lines that stack with no cap, and a spell
// holds up to 3 legendaries, which change what it does.

/** An upgrade's tier. */
export type Tier = 'common' | 'elite' | 'legendary';

/** A spell holds at most this many legendaries. */
export const LEGENDARY_CAP = 3;

/** The cards in an offer, unless the caller asks for another number. */
export const TIER_CARDS = 3;

/** A line or a legendary on one of the job's spells. */
export interface Upgrade {
  id: string;
  // Id of the spell it changes, one of the job's 4
  spell: string;
  // Upgrades written before the tiers have none and count as elites
  tier?: Tier;
  name: string;
  // What it does, at the spell's rank, with `count` of it held (1 if left out)
  describe: (rank: number, count?: number) => string;
  // The spell cast is `{ ...spell, ...patch, id }`. A function gets the spell
  // as the lines before it left it, and how many of this line it holds.
  patch?: Partial<Skill> | ((spell: Skill, count: number) => Partial<Skill>);
  // A passive the upgrade starts, set up at the spell's rank, again on each
  // raise and each pick of the same line. Read the count with `countOf`.
  effect?: Passive;
  // A damage line, or the damage legendary of a spell that deals no damage
  damage?: boolean;
  // Id of a legendary on the same spell: the line grows a number only that
  // legendary has, so it is not offered or picked before the legendary
  requires?: string;
}

/** What a job brings to the build model. */
export interface Build {
  // The job's 4 spells, in cast priority order
  spells: Skill[];
  upgrades: Upgrade[];
}

export { MAX_RANK };

/** The highest rank a spell may reach at a merc level. */
export const rankCap = (level: number): number => Math.min(MAX_RANK, 1 + Math.floor(level / 2));

/** An upgrade's tier: elite for upgrades written before the tiers. */
export const tierOf = (upgrade: Upgrade): Tier => upgrade.tier ?? 'elite';

/** A merc kind's spells and upgrades, from its job, or undefined for any other kind. */
export function buildFor(kind: string): Build | undefined {
  if (!isJobKind(kind)) {
    return undefined;
  }
  const def = JOBS[kind];
  return { spells: [...def.spells], upgrades: def.upgrades };
}

/**
 * An upgrade by id, if a job has it. It reads the jobs each time, so a test
 * that swaps a job's upgrades sees the new ones.
 */
export function upgradeById(id: string): Upgrade | undefined {
  for (const kind of JOB_KINDS) {
    for (const upgrade of JOBS[kind].upgrades) {
      if (upgrade.id === id) {
        return upgrade;
      }
    }
  }
  return undefined;
}

/** Whether an upgrade does anything yet. Ones that do not are never offered. */
export const isBuilt = (upgrade: Upgrade): boolean =>
  upgrade.patch !== undefined || upgrade.effect !== undefined;

/**
 * Gives a merc its job's spells at rank 1, and turns the skill points it
 * arrived with into shards: a recruit comes with `level - 1`, unspent.
 * `unit.skills`, which the AI and the orders read, follows the spell order.
 * Call it after `spawnMerc` sets `skillPoints` to `level - 1`
 * (src/content/roster.ts), or the recruit gets no shards. It replaces
 * whatever was in `unit.skills`.
 */
export function giveSpells(unit: Unit, spells: readonly Skill[]): void {
  unit.spells = [...spells];
  unit.skills.length = 0;
  for (const spell of spells) {
    unit.skillRanks.set(spell.id, 1);
    unit.skills.push(spellOf(unit, spell));
  }
  unit.shards += unit.skillPoints;
  unit.skillPoints = 0;
}

/** A line a spell holds, and how many times. */
export interface Held {
  upgrade: Upgrade;
  count: number;
}

/**
 * The upgrades a spell holds, each once with its count, in the order they
 * fold: commons and elites in the order first picked, then legendaries.
 * Ids no job has are left out.
 */
export function heldOn(unit: Unit, spell: string): Held[] {
  const lines: Held[] = [];
  const legendaries: Held[] = [];
  const seen = new Map<string, Held>();
  for (const id of unit.upgrades.get(spell) ?? []) {
    const known = seen.get(id);
    if (known) {
      known.count++;
      continue;
    }
    const upgrade = upgradeById(id);
    if (!upgrade) {
      continue;
    }
    const held = { upgrade, count: 1 };
    seen.set(id, held);
    (tierOf(upgrade) === 'legendary' ? legendaries : lines).push(held);
  }
  return [...lines, ...legendaries];
}

/** How many of an upgrade the unit holds, 0 if none. */
export function countOf(unit: Unit, upgrade: string): number {
  let n = 0;
  for (const ids of unit.upgrades.values()) {
    for (const id of ids) {
      if (id === upgrade) {
        n++;
      }
    }
  }
  return n;
}

/** The legendaries a unit holds, on one spell or on all, in the order picked. */
export function legendariesOf(unit: Unit, spell?: string): Upgrade[] {
  const out: Upgrade[] = [];
  for (const [on, ids] of unit.upgrades) {
    if (spell !== undefined && on !== spell) {
      continue;
    }
    for (const id of ids) {
      const upgrade = upgradeById(id);
      if (upgrade && tierOf(upgrade) === 'legendary' && !out.includes(upgrade)) {
        out.push(upgrade);
      }
    }
  }
  return out;
}

/** The spell a unit casts, with every line it holds folded in. */
export function spellOf(unit: Unit, base: Skill): Skill {
  let spell = base;
  for (const { upgrade, count } of heldOn(unit, base.id)) {
    const patch = typeof upgrade.patch === 'function' ? upgrade.patch(spell, count) : upgrade.patch;
    if (patch) {
      spell = { ...spell, ...patch, id: base.id };
    }
  }
  return spell;
}

// Puts the upgraded spell in the cast list, where the base one stood.
function refresh(unit: Unit, spell: string): void {
  const base = unit.spells.find((s) => s.id === spell);
  const i = unit.skills.findIndex((s) => s.id === spell);
  if (base && i >= 0) {
    unit.skills[i] = spellOf(unit, base);
  }
}

// Sets up an upgrade's passive again at the spell's rank.
function startEffect(unit: Unit, upgrade: Upgrade): void {
  if (!upgrade.effect) {
    return;
  }
  unit.passives.get(upgrade.id)?.stop();
  const life = upgrade.effect.setup(unit, effectiveRank(unit, upgrade.spell));
  unit.passives.set(upgrade.id, life);
  life.start();
}

// Restarts the passive of every upgrade a spell holds.
function startEffects(unit: Unit, spell: string): void {
  for (const { upgrade } of heldOn(unit, spell)) {
    startEffect(unit, upgrade);
  }
}

// Gear that changes a spell's rank restarts the passive upgrades on that spell only.
RANK_LISTENERS.push((unit, spells) => {
  for (const spell of unit.upgrades.keys()) {
    if (spells.includes(spell)) {
      startEffects(unit, spell);
    }
  }
});

/** Why a unit cannot raise a spell now, or null if it can. */
export function cannotRaise(unit: Unit, spell: string): string | null {
  if (!unit.spells.some((s) => s.id === spell)) {
    return 'Not one of its spells.';
  }
  const rank = unit.skillRank(spell);
  if (rank >= MAX_RANK) {
    return 'Mastered.';
  }
  if (rank >= rankCap(unit.level)) {
    return `Needs level ${2 * rank}.`;
  }
  if (unit.shards <= 0) {
    return 'No shards.';
  }
  return null;
}

/** Spends one shard on a spell. Returns why it failed, or null. */
export function raise(unit: Unit, spell: string): string | null {
  const why = cannotRaise(unit, spell);
  if (why) {
    return why;
  }
  unit.skillRanks.set(spell, unit.skillRank(spell) + 1);
  unit.shards--;
  startEffects(unit, spell);
  return null;
}

// The built damage legendary the job gives this spell, if any: the mark of
// a spell that deals no damage. An unbuilt one is never offered, so it
// must not hold back the spell's damage lines.
function findDamageLegendary(unit: Unit, spell: string): Upgrade | undefined {
  for (const upgrade of buildFor(unit.kind)?.upgrades ?? []) {
    const isKey = upgrade.spell === spell && upgrade.damage && tierOf(upgrade) === 'legendary';
    if (isKey && isBuilt(upgrade)) {
      return upgrade;
    }
  }
  return undefined;
}

/**
 * Why a unit cannot pick an upgrade of any tier, or null if it can. Commons
 * and elites stack with no cap. A legendary is held once, up to 3 a spell. A
 * damage line on a spell that deals no damage waits for its damage legendary,
 * and a line that `requires` a legendary waits for that one.
 */
export function cannotPick(unit: Unit, upgrade: Upgrade): string | null {
  if (!unit.spells.some((s) => s.id === upgrade.spell)) {
    return 'Not one of its spells.';
  }
  if (tierOf(upgrade) === 'legendary') {
    if (countOf(unit, upgrade.id) > 0) {
      return 'Already held.';
    }
    if (legendariesOf(unit, upgrade.spell).length >= LEGENDARY_CAP) {
      return `The spell holds ${LEGENDARY_CAP} legendaries.`;
    }
    return null;
  }
  if (upgrade.damage) {
    const key = findDamageLegendary(unit, upgrade.spell);
    if (key && countOf(unit, key.id) === 0) {
      return `Needs ${key.name} first.`;
    }
  }
  if (upgrade.requires !== undefined && countOf(unit, upgrade.requires) === 0) {
    return `Needs ${upgradeById(upgrade.requires)?.name ?? upgrade.requires} first.`;
  }
  return null;
}

/** Adds an upgrade of any tier to its spell. Returns why it failed, or null. */
export function pickUpgrade(unit: Unit, upgrade: Upgrade): string | null {
  const why = cannotPick(unit, upgrade);
  if (why) {
    return why;
  }
  hold(unit, upgrade.spell, upgrade.id);
  refresh(unit, upgrade.spell);
  startEffect(unit, upgrade);
  return null;
}

// Adds one id to a spell's list.
function hold(unit: Unit, spell: string, id: string): void {
  const ids = unit.upgrades.get(spell);
  if (ids) {
    ids.push(id);
  } else {
    unit.upgrades.set(spell, [id]);
  }
}

/**
 * Sets the ids a spell holds, as a save had them, then rebuilds the spell
 * and starts its passives. Ids no job has are kept, so the next save writes
 * them back.
 */
export function restoreUpgrades(unit: Unit, spell: string, ids: readonly string[]): void {
  if (ids.length === 0) {
    unit.upgrades.delete(spell);
    return;
  }
  unit.upgrades.set(spell, [...ids]);
  refresh(unit, spell);
  startEffects(unit, spell);
}

/**
 * Up to `n` cards of one tier for a unit, from its job's built upgrades it
 * can pick. When the unit holds a legendary, a common or elite offer has a
 * card for a spell holding one: that spell is drawn first, each such spell
 * with equal weight. The rest are drawn at random. The same seed gives the
 * same offer, and only `rng` is drawn from.
 */
export function offerTier(unit: Unit, tier: Tier, rng: RNG, n = TIER_CARDS): Upgrade[] {
  const open: Upgrade[] = [];
  for (const upgrade of buildFor(unit.kind)?.upgrades ?? []) {
    if (tierOf(upgrade) === tier && isBuilt(upgrade) && cannotPick(unit, upgrade) === null) {
      open.push(upgrade);
    }
  }
  if (n <= 0 || open.length === 0) {
    return [];
  }
  // The spells that pull: they hold a legendary and have a card open.
  const pulling: string[] = [];
  if (tier !== 'legendary') {
    for (const spell of unit.spells) {
      const pulls =
        legendariesOf(unit, spell.id).length > 0 && open.some((u) => u.spell === spell.id);
      if (pulls) {
        pulling.push(spell.id);
      }
    }
  }
  if (pulling.length === 0) {
    return rng.shuffle(open).slice(0, n);
  }
  const spell = rng.pick(pulling);
  const first = rng.pick(open.filter((u) => u.spell === spell));
  const rest = rng.shuffle(open.filter((u) => u !== first)).slice(0, n - 1);
  return rng.shuffle([first, ...rest]);
}

// The spells of each unit inside a linked release now, so a link back to
// a spell still releasing does not recurse.
const LINKING = new WeakMap<Unit, Set<string>>();

/**
 * Fires one of the unit's spells for a link legendary: free, at the
 * spell's own rank, with every line it holds. It spends no mana, starts no
 * cooldown and does not stop the cast in progress. It emits only
 * `UnitSkillRelease`, at once: there is no windup.
 *
 * The target is `target`, else the spell's own `aim`, else whom the unit
 * fights. Returns false when nothing fired: the unit is dead, the spell is
 * not one of its 4, the aim found nobody, the rules forbid the target, or
 * the spell is already inside a linked release of this unit.
 */
export function castLinked(unit: Unit, spell: string, target: Unit | null = null): boolean {
  const base = unit.spells.find((s) => s.id === spell);
  const busy = LINKING.get(unit) ?? new Set<string>();
  if (!unit.alive || !base || busy.has(spell)) {
    return false;
  }
  // Aim as the AI would, when the caller names nobody.
  const skill = spellOf(unit, base);
  const aimed = target ?? (skill.aim ? skill.aim(unit, unit.sim) : unit.target);
  if (skill.aim && !aimed) {
    return false;
  }
  if (skill.targeting === Targeting.Enemy && aimed && forbids(unit, aimed)) {
    return false;
  }
  // Release at once, marked so a link back to this spell is refused.
  busy.add(spell);
  LINKING.set(unit, busy);
  try {
    unit.sim.emit(SimEvents.UnitSkillRelease, {
      id: 'UnitSkillRelease',
      disabled: false,
      source: unit,
      skill,
      target: aimed,
    });
  } finally {
    busy.delete(spell);
  }
  return true;
}

/** Whether a spell of the unit is releasing now through `castLinked`. */
export const isLinkedCast = (unit: Unit, spell: string): boolean =>
  LINKING.get(unit)?.has(spell) === true;

/** Deprecated, old one-per-spell rule: the old offers use it until ut-offers. */
export function cannotUpgrade(unit: Unit, upgrade: Upgrade): string | null {
  if (!unit.spells.some((s) => s.id === upgrade.spell)) {
    return 'Not one of its spells.';
  }
  if ((unit.upgrades.get(upgrade.spell)?.length ?? 0) > 0) {
    return 'The spell already holds an upgrade.';
  }
  return null;
}

/** Deprecated, use `pickUpgrade`. Old rule: fails if the spell holds any upgrade. */
export function applyUpgrade(unit: Unit, upgrade: Upgrade): string | null {
  const why = cannotUpgrade(unit, upgrade);
  if (why) {
    return why;
  }
  hold(unit, upgrade.spell, upgrade.id);
  refresh(unit, upgrade.spell);
  startEffect(unit, upgrade);
  return null;
}

/**
 * Deprecated, use `offerTier`. Old offers: up to `n` upgrades from spells
 * with none yet. Upgrades not in the game yet are skipped.
 */
export function offerUpgrades(
  unit: Unit,
  pool: readonly Upgrade[],
  rng: RNG,
  n: number,
): Upgrade[] {
  const open: Upgrade[] = [];
  for (const upgrade of pool) {
    if (isBuilt(upgrade) && cannotUpgrade(unit, upgrade) === null) {
      open.push(upgrade);
    }
  }
  return rng.shuffle(open).slice(0, n);
}

/** Deprecated, use `heldOn`. The first upgrade a spell holds. */
export function upgradeOf(unit: Unit, spell: string): Upgrade | undefined {
  const id = unit.upgrades.get(spell)?.[0];
  return id === undefined ? undefined : upgradeById(id);
}
