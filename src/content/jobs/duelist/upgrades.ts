import type { Lifecycle } from '../../../core/lifecycle';
import { EventPriority } from '../../../core/event-emitter';
import type { Upgrade } from '../../../sim/builds';
import { SimEvents, type UnitDamageEvent } from '../../../sim/events';
import { castLinked, countOf, isLinkedCast } from '../../../sim/links';
import { strike } from '../../../sim/sim';
import { type Passive, type Skill, areaVictims } from '../../../sim/skill';
import type { ActiveStatus, StatusDef } from '../../../sim/status';
import { allowed, canTarget } from '../../../sim/targeting';
import {
  DamageFlags,
  DamageKind,
  DamagePriority,
  Range,
  Side,
  ValuePriority,
} from '../../../sim/types';
import type Unit from '../../../sim/unit';
import listen from '../../passives';
import { isElite, rankOf } from '../../skills';
import {
  DUELING,
  FLURRY,
  KINGSLAYING,
  LINE_STEP,
  RIPOSTE_CHANCE,
  casterFor,
  flurryRatio,
  lungeRatio,
  partnerOf,
  shadowstepRatio,
  thrustRange,
} from './spells';

// The Duelist's 12 legendaries, 3 a spell, and its common and elite lines,
// from docs/design/16-builds.md. Numbers are first guesses. A legendary
// wraps the release of the spell as the lines before it left it, so the
// lines keep working. A link legendary fires its spell through `castLinked`.

type Release = Skill['release'];

// Starts and stops several lifecycles as one.
function together(...lives: Lifecycle[]): Lifecycle {
  return {
    start: () => {
      for (const life of lives) {
        life.start();
      }
    },
    stop: () => {
      for (const life of lives) {
        life.stop();
      }
    },
  };
}

// Runs a spell's release with the caster marked in `during`, so a listener
// can tell the spell's own hits from the rest.
function marked(during: WeakSet<Unit>, prev: Release): Release {
  return (u, target, sim) => {
    during.add(u);
    try {
      prev(u, target, sim);
    } finally {
      during.delete(u);
    }
  };
}

// Read through a call, so a check after a strike is not narrowed away
const isAlive = (u: Unit | null): boolean => u?.alive === true;

// Whether a hit is one blow, not a tick of damage over time
const isBlow = (flags: number): boolean => (flags & DamageFlags.DoT) === 0;

// A line that only grows a number the spell code reads from the lines held
const NUMBER: Partial<Skill> = {};

// ---------- Lines ----------

const pct = (n: number): string => `${n}%`;

interface LineSpec {
  id: string;
  spell: string;
  tier: 'common' | 'elite';
  name: string;
  text: string;
  patch?: Upgrade['patch'];
  damage?: boolean;
  requires?: string;
}

// A common or elite line
function line(spec: LineSpec): Upgrade {
  return {
    id: spec.id,
    spell: spec.spell,
    tier: spec.tier,
    name: spec.name,
    describe: () => spec.text,
    patch: spec.patch ?? NUMBER,
    damage: spec.damage,
    requires: spec.requires,
  };
}

// Takes `share` off the cooldown for each copy held
const cooldownLine =
  (share: number) =>
  (spell: Skill, count: number): Partial<Skill> => ({
    cooldown: spell.cooldown * (1 - share) ** count,
  });

// Takes `share` off the mana cost for each copy held
const manaLine =
  (share: number) =>
  (spell: Skill, count: number): Partial<Skill> => ({
    cost: spell.cost * (1 - share) ** count,
  });

// Percent points each damage line adds to its spell's damage, per copy
const DAMAGE_STEP: Record<string, Record<string, number>> = {
  shadowstep: { dlBackstab: 11, dlDeepBackstab: 22 },
  lunge: { dlKeenPoint: 10, dlKeenerPoint: 21 },
  flurry: { dlQuickBlades: 4, dlQuickerBlades: 7 },
};

// A spell's damage percent at a rank
const BASE_RATIO: Record<string, (rank: number) => number> = {
  shadowstep: shadowstepRatio,
  lunge: lungeRatio,
  flurry: flurryRatio,
};

// The percent points the damage lines of a spell add for a unit
function damagePoints(spell: string, u: Unit): number {
  let points = 0;
  for (const [id, step] of Object.entries(DAMAGE_STEP[spell])) {
    points += step * countOf(u, id);
  }
  return points;
}

// Release functions that already carry the damage lines of their spell
const BOOSTED = new WeakSet<Release>();

// Wraps a release so the blows it deals grow with the damage lines held.
// One wrapper reads every damage line of the spell, so the lines add.
function boost(spell: string, prev: Release): Release {
  const wrapped: Release = (u, target, sim) => {
    const points = damagePoints(spell, u);
    if (points === 0) {
      prev(u, target, sim);
      return;
    }
    const factor = 1 + points / BASE_RATIO[spell](rankOf(u, spell));
    const grow = (event: UnitDamageEvent): void => {
      if (event.source === u && isBlow(event.flags)) {
        event.value *= factor;
      }
    };
    sim.on(SimEvents.UnitDamage, DamagePriority.Amplify, grow);
    try {
      prev(u, target, sim);
    } finally {
      sim.off(SimEvents.UnitDamage, DamagePriority.Amplify, grow);
    }
  };
  BOOSTED.add(wrapped);
  return wrapped;
}

const damagePatch =
  (spell: string) =>
  (base: Skill): Partial<Skill> =>
    BOOSTED.has(base.release) ? {} : { release: boost(spell, base.release) };

// ---------- Duel legendaries ----------

const SPECTACLE_RADIUS = 8;
const LINE_STEP_CROWD = 0.6;
const SPOOK_TIME = 4;

/** Watching the Duel: cannot act. */
export const WATCHING: StatusDef = {
  id: 'watching',
  name: 'Watching',
  duration: 4,
  immunity: 0,
  disables: true,
  endsWithSource: true,
};

/** Terrified by a fallen champion: runs from the Duelist. */
export const SPOOKED: StatusDef = {
  id: 'spooked',
  name: 'Spooked',
  duration: SPOOK_TIME,
  immunity: 0,
  flees: true,
};

// Each spectator and the elite it watches
const WATCHED = new WeakMap<Unit, Unit>();

/** Every non-elite within the watch stops to watch the Duel. */
const spectacle = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    const had = partnerOf(u);
    spell.release(u, target, sim);
    const bond = u.statuses.get(DUELING.id);
    if (had || !bond || !target) {
      return;
    }
    const radius = SPECTACLE_RADIUS + LINE_STEP_CROWD * countOf(u, 'dlBigCrowd');
    for (const e of sim.living(Side.Monster)) {
      if (e !== target && !isElite(e) && u.distanceTo(e) <= radius && !partnerOf(e)) {
        if (e.addStatus(WATCHING, u, bond.remaining)) {
          WATCHED.set(e, target);
        }
      }
    }
  },
});

/** When the elite falls, the watchers flee. */
const SPECTACLE: Passive = {
  id: 'dlSpectacle',
  setup: (unit) =>
    listen(unit.sim, SimEvents.UnitDies, EventPriority.Post, (event) => {
      for (const e of unit.sim.living(Side.Monster)) {
        if (WATCHED.get(e) === event.source && e.statuses.has(WATCHING.id)) {
          WATCHED.delete(e);
          e.removeStatus(WATCHING.id);
          e.addStatus(SPOOKED, unit, SPOOK_TIME);
        }
      }
    }),
};

/**
 * Duel works on a boss: the party may still hit it, but it can attack only
 * the Duelist. The base release reads the mark, so the other Duel
 * legendaries wrap it in any order.
 */
const kingslayer = (spell: Skill): Partial<Skill> => ({
  release: marked(KINGSLAYING, spell.release),
});

const GARDE_BASE = 120;
const GARDE_PER_RANK = 10;
const GARDE_STEP = { sharpReply: 10, sharperReply: 21 };

// The En Garde counter's damage percent
const gardeRatio = (u: Unit, rank: number): number =>
  GARDE_BASE +
  GARDE_PER_RANK * rank +
  GARDE_STEP.sharpReply * countOf(u, 'dlSharpReply') +
  GARDE_STEP.sharperReply * countOf(u, 'dlSharperReply');

/**
 * During a Duel, Riposte parries twice as often, and each parry counters
 * for more. It runs after Riposte's own listener, so it only adds a second
 * chance when Riposte did not parry.
 */
const EN_GARDE: Passive = {
  id: 'dlEnGarde',
  setup: (unit, rank) => {
    const second = listen(unit.sim, SimEvents.CheckHit, ValuePriority.Post, (event) => {
      if (
        event.target !== unit ||
        !unit.alive ||
        !event.hit ||
        event.range !== Range.Melee ||
        event.source !== partnerOf(unit) ||
        event.flags & (DamageFlags.Sure | DamageFlags.Reflected) ||
        unit.disabled
      ) {
        return;
      }
      // Riposte took its 15%. This roll tops the chance up to 30%.
      const extra = (RIPOSTE_CHANCE / (100 - RIPOSTE_CHANCE)) * 100;
      if (unit.sim.rng.random() * 100 >= extra) {
        return;
      }
      event.hit = false;
      event.critical = false;
      unit.face(event.source);
      strike(unit, event.source, { flags: DamageFlags.BasicAttack | DamageFlags.Sure });
    });
    // Every counter on the partner during the Duel is a Riposte counter
    const counter = listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Amplify, (event) => {
      const parry = DamageFlags.BasicAttack | DamageFlags.Sure;
      if (
        event.source === unit &&
        event.target === partnerOf(unit) &&
        (event.flags & parry) === parry &&
        event.ratio > 0
      ) {
        event.value *= gardeRatio(unit, rank) / event.ratio;
      }
    });
    return together(second, counter);
  },
};

// ---------- Shadowstep legendaries ----------

const CHAIN_MAX = 30;

/** A kill steps to the next caster or healer, with no limit. */
const murderChain = (spell: Skill): Partial<Skill> => ({
  release(u, target) {
    let next = target;
    for (let i = 0; i < CHAIN_MAX && next; i++) {
      spell.release(u, next, u.sim);
      if (isAlive(next)) {
        return;
      }
      next = casterFor(u);
    }
  },
});

const SHADOW_TIME = 5;
const LINE_STEP_SHADOW = 0.4;

// Seconds a Duelist's copy has left, and the area it was made in
const COPY = new WeakMap<Unit, { left: number; area: number }>();

// Whether the Duelist's copy is out now
const copyOut = (u: Unit): boolean => {
  const copy = COPY.get(u);
  return copy !== undefined && copy.area === u.sim.area && copy.left > 0;
};
// Duelists whose copy is repeating a blow now
const echoing = new WeakSet<Unit>();

/** Shadowstep leaves a copy for 5 seconds. */
const shadow = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    if (u.alive) {
      COPY.set(u, {
        left: SHADOW_TIME + LINE_STEP_SHADOW * countOf(u, 'dlLongShadow'),
        area: sim.area,
      });
    }
  },
});

/** The copy repeats every blow the Duelist deals while it lasts. */
const SHADOW: Passive = {
  id: 'dlShadow',
  setup: (unit) => {
    const tick = listen(unit.sim, SimEvents.Tick, EventPriority.Post, (event) => {
      const copy = COPY.get(unit);
      if (copy) {
        copy.left -= event.dt;
      }
    });
    const repeat = listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      const kind = event.flags & (DamageFlags.BasicAttack | DamageFlags.Skill);
      if (
        event.source !== unit ||
        echoing.has(unit) ||
        !copyOut(unit) ||
        kind === 0 ||
        !isBlow(event.flags) ||
        !event.target.alive
      ) {
        return;
      }
      echoing.add(unit);
      try {
        strike(unit, event.target, {
          ratio: event.ratio,
          flat: event.flat,
          flags: kind | (event.flags & DamageFlags.AoE),
        });
      } finally {
        echoing.delete(unit);
      }
    });
    return together(tick, repeat);
  },
};

const LINE_WIDTH = 1.5;
const LINE_MAX = 3;

/**
 * The arrival Lunges through the enemy back rows: the line runs from the
 * target through the arrival point and on.
 */
const cutThrough = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    if (!target || !u.alive) {
      return;
    }
    // The line starts at the Duelist and points away from the target
    const dx = u.x - target.x;
    const dz = u.z - target.z;
    const len = Math.hypot(dx, dz) || 1;
    const behind: { e: Unit; along: number }[] = [];
    for (const e of allowed(u, sim.living(Side.Monster))) {
      const along = ((e.x - u.x) * dx + (e.z - u.z) * dz) / len;
      const off = Math.abs(((e.x - u.x) * dz - (e.z - u.z) * dx) / len);
      if (e !== target && along > 0 && off <= LINE_WIDTH && u.distanceTo(e) <= thrustRange(u)) {
        behind.push({ e, along });
      }
    }
    behind.sort((a, b) => a.along - b.along);
    for (const { e } of behind.slice(0, LINE_MAX)) {
      if (e.alive) {
        castLinked(u, 'lunge', e);
      }
    }
  },
});

// ---------- Lunge legendaries ----------

const DISARM_TIME = 4;
const LINE_STEP_DISARM = 0.3;

/**
 * The engine has no disarm status. Stand-in: the target's physical blows
 * and physical spells miss while it lasts. Magic still lands.
 */
export const DISARMED: StatusDef = {
  id: 'disarmed',
  name: 'Disarmed',
  duration: DISARM_TIME,
  immunity: 0,
  setup: (status) =>
    listen(status.unit.sim, SimEvents.CheckHit, ValuePriority.Post, (event) => {
      if (event.source === status.unit) {
        event.hit = false;
        event.critical = false;
      }
    }),
};

// Duelists whose Lunge is answering an evade or a parry
const answering = new WeakSet<Unit>();
// Duelists whose answering Lunge has not yet struck its critical blow
const armed = new WeakSet<Unit>();

/**
 * Every evade or parry fires Lunge at the attacker: free, with no cooldown
 * started, and its thrust is a critical. A parry is a miss too, so one
 * listener sees both. A miss by a disarmed attacker is not answered.
 */
const UNTOUCHABLE: Passive = {
  id: 'dlUntouchable',
  setup: (unit) => {
    const evade = listen(unit.sim, SimEvents.UnitMiss, EventPriority.Post, (event) => {
      const foe = event.source;
      if (
        answering.has(unit) ||
        event.target !== unit ||
        !unit.alive ||
        unit.disabled ||
        foe.statuses.has(DISARMED.id) ||
        !canTarget(unit, foe) ||
        unit.distanceTo(foe) > thrustRange(unit)
      ) {
        return;
      }
      answering.add(unit);
      armed.add(unit);
      try {
        castLinked(unit, 'lunge', foe);
      } finally {
        armed.delete(unit);
        answering.delete(unit);
      }
    });
    // Only the first blow of the answer, the Lunge itself, is a critical
    const crit = listen(unit.sim, SimEvents.CheckHit, ValuePriority.Post, (event) => {
      if (armed.has(unit) && event.source === unit) {
        armed.delete(unit);
        event.hit = true;
        event.critical = true;
      }
    });
    return together(evade, crit);
  },
};

/** The target cannot attack for 4 seconds. */
const disarm = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    if (target?.alive) {
      target.addStatus(DISARMED, u, DISARM_TIME + LINE_STEP_DISARM * countOf(u, 'dlLongDisarm'));
    }
  },
});

/** Lunge casts Flurry on arrival. */
const flurryStep = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    if (target?.alive && u.alive) {
      castLinked(u, 'flurry', target);
    }
  },
});

// ---------- Flurry legendaries ----------

const STORM_TIME = 3;
const STORM_RADIUS = 2;
const STORM_BEAT = 0.5;
const LINE_STEP_WIDE = 0.2;
const LINE_STEP_LONG = 0.25;

// Seconds of spin left and the time to the next sweep, per Duelist
const SPIN = new WeakMap<Unit, { left: number; beat: number; area: number }>();

/** Flurry starts 3 seconds of spinning on the move. */
const bladeStorm = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    if (u.alive) {
      SPIN.set(u, {
        left: STORM_TIME + LINE_STEP_LONG * countOf(u, 'dlLongSpin'),
        beat: STORM_BEAT,
        area: sim.area,
      });
    }
  },
});

/** While it spins, every enemy within 2 tiles takes a hit twice a second. */
const BLADE_STORM: Passive = {
  id: 'dlBladeStorm',
  setup: (unit) =>
    listen(unit.sim, SimEvents.Tick, EventPriority.Post, (event) => {
      const spin = SPIN.get(unit);
      if (!spin || spin.left <= 0 || spin.area !== unit.sim.area || !unit.alive) {
        return;
      }
      spin.left -= event.dt;
      spin.beat -= event.dt;
      while (spin.beat <= 0) {
        spin.beat += STORM_BEAT;
        const radius = STORM_RADIUS + LINE_STEP_WIDE * countOf(unit, 'dlWideSpin');
        // Flurry's damage lines add their points to the spin too
        const ratio = flurryRatio(rankOf(unit, 'flurry')) + damagePoints('flurry', unit);
        for (const v of areaVictims(unit, FLURRY, unit, radius)) {
          if (v.target.alive) {
            strike(unit, v.target, { ratio, flags: DamageFlags.Skill | v.flags });
          }
        }
      }
    }),
};

// Duelists whose Flurry is being released with Hemorrhage
const bleeding = new WeakSet<Unit>();

// Each stack bleeds this share of the Flurry hit that applied it, a second
const BLEED_SHARE = 0.05;
// Stacks a target holds from one Duelist
const BLEED_STACKS = 10;
const SPREAD_RADIUS = 3;

// What a Flurry hit dealt before defense, by the hit
const BEFORE_DEFENSE = new WeakMap<object, number>();

// The damage each stack of a bleed holds a second, by the bleed it is on
const DRIPS = new WeakMap<ActiveStatus, number[]>();

/**
 * Bleeding from a Hemorrhage. Each stack drips 5% of the Flurry hit that
 * made it, a second, as Physical damage over time. At most 10 stacks.
 */
export const HEMORRHAGE: StatusDef = {
  id: 'dlBleed',
  name: 'Hemorrhage',
  duration: 4,
  immunity: 0,
  maxStacks: BLEED_STACKS,
  tick: (s, dt) => {
    if (Math.floor(s.elapsed) > Math.floor(s.elapsed - dt) && s.elapsed >= 1) {
      let drip = 0;
      for (const d of DRIPS.get(s) ?? []) {
        drip += d;
      }
      s.source.hit(s.unit, {
        kind: DamageKind.Physical,
        fixed: Math.max(1, Math.round(drip)),
        flags: DamageFlags.DoT,
      });
    }
  },
};

// Puts stacks on a target's bleed, up to the cap, and refreshes it
function bleed(target: Unit, source: Unit, drips: readonly number[]): void {
  const status = target.addStatus(HEMORRHAGE, source);
  if (!status) {
    return;
  }
  const list = DRIPS.get(status) ?? [];
  DRIPS.set(status, list);
  for (const d of drips) {
    if (list.length < BLEED_STACKS) {
      list.push(d);
    }
  }
  status.stacks = list.length;
}

/** Flurry hits make the target bleed, stacking up to 10. */
const hemorrhage = (spell: Skill): Partial<Skill> => ({ release: marked(bleeding, spell.release) });

/** A bleeding enemy that dies passes its stacks to the enemies near it. */
const HEMORRHAGE_EFFECT: Passive = {
  id: 'dlHemorrhage',
  setup: (unit) => {
    // The hit before defense, so the drip meets the target's armor once
    const read = listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Amplify, (event) => {
      if (event.source === unit && bleeding.has(unit)) {
        BEFORE_DEFENSE.set(event, event.value);
      }
    });
    const add = listen(unit.sim, SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      // Hits of a spell linked in from Flurry do not make stacks
      if (
        event.source === unit &&
        bleeding.has(unit) &&
        !isLinkedCast(unit, 'shadowstep') &&
        !isLinkedCast(unit, 'lunge') &&
        event.target.alive &&
        event.value > 0
      ) {
        bleed(event.target, unit, [(BEFORE_DEFENSE.get(event) ?? event.value) * BLEED_SHARE]);
      }
    });
    const spread = listen(unit.sim, SimEvents.UnitDies, EventPriority.Pre, (event) => {
      const dying = event.source.statuses.get(HEMORRHAGE.id);
      if (!dying || dying.source !== unit) {
        return;
      }
      const drips = DRIPS.get(dying) ?? [];
      for (const e of allowed(unit, unit.sim.living(Side.Monster))) {
        if (e !== event.source && e.distanceTo(event.source) <= SPREAD_RADIUS) {
          bleed(e, unit, drips);
        }
      }
    });
    return together(read, add, spread);
  },
};

/** The last hit Shadowsteps to the next caster or healer. */
const vanishingEdge = (spell: Skill): Partial<Skill> => ({
  release(u, target, sim) {
    spell.release(u, target, sim);
    if (u.alive) {
      castLinked(u, 'shadowstep');
    }
  },
});

// ---------- The list ----------

const DUELIST_UPGRADES: Upgrade[] = [
  // Duel legendaries
  {
    id: 'dlSpectacle',
    spell: 'duel',
    tier: 'legendary',
    name: 'Spectacle',
    describe: () =>
      `Every non-elite within ${SPECTACLE_RADIUS} tiles stops to watch the Duel, and flees when the elite falls.`,
    patch: spectacle,
    effect: SPECTACLE,
  },
  {
    id: 'dlKingslayer',
    spell: 'duel',
    tier: 'legendary',
    name: 'Kingslayer',
    describe: () =>
      'Works on bosses. The party can still hit the boss, but it can attack only the Duelist.',
    patch: kingslayer,
  },
  {
    id: 'dlEnGarde',
    spell: 'duel',
    tier: 'legendary',
    name: 'En Garde',
    damage: true,
    describe: (rank) =>
      `Riposte's parry chance doubles during the Duel, and each parry counters for ${GARDE_BASE + GARDE_PER_RANK * rank}%.`,
    effect: EN_GARDE,
  },
  // Shadowstep legendaries
  {
    id: 'dlMurderChain',
    spell: 'shadowstep',
    tier: 'legendary',
    name: 'Murder Chain',
    describe: () => 'A kill steps to the next caster or healer, with no limit.',
    patch: murderChain,
  },
  {
    id: 'dlShadow',
    spell: 'shadowstep',
    tier: 'legendary',
    name: 'Shadow',
    describe: () => `Leaves a copy that repeats the Duelist's attacks for ${SHADOW_TIME} seconds.`,
    patch: shadow,
    effect: SHADOW,
  },
  {
    id: 'dlCutThrough',
    spell: 'shadowstep',
    tier: 'legendary',
    name: 'Cut Through',
    describe: () => 'The arrival Lunges through the line behind the target, free.',
    patch: cutThrough,
  },
  // Lunge legendaries
  {
    id: 'dlUntouchable',
    spell: 'lunge',
    tier: 'legendary',
    name: 'Untouchable',
    describe: () => 'Every evade or parry fires Lunge at the attacker as a critical.',
    effect: UNTOUCHABLE,
  },
  {
    id: 'dlDisarm',
    spell: 'lunge',
    tier: 'legendary',
    name: 'Disarm',
    describe: () => `The target cannot attack for ${DISARM_TIME} seconds.`,
    patch: disarm,
  },
  {
    id: 'dlFlurryStep',
    spell: 'lunge',
    tier: 'legendary',
    name: 'Flurry Step',
    describe: () => 'Casts Flurry on arrival, free.',
    patch: flurryStep,
  },
  // Flurry legendaries
  {
    id: 'dlBladeStorm',
    spell: 'flurry',
    tier: 'legendary',
    name: 'Blade Storm',
    describe: () =>
      `${STORM_TIME} seconds of spinning on the move, hitting everything within ${STORM_RADIUS} tiles.`,
    patch: bladeStorm,
    effect: BLADE_STORM,
  },
  {
    id: 'dlHemorrhage',
    spell: 'flurry',
    tier: 'legendary',
    name: 'Hemorrhage',
    describe: () =>
      'Each hit adds a bleed stack, with no limit. A bleeding enemy that dies spreads its stacks.',
    patch: hemorrhage,
    effect: HEMORRHAGE_EFFECT,
  },
  {
    id: 'dlVanishingEdge',
    spell: 'flurry',
    tier: 'legendary',
    name: 'Vanishing Edge',
    describe: () => 'The last hit Shadowsteps to the next caster or healer, free.',
    patch: vanishingEdge,
  },

  // Duel lines
  line({
    id: 'dlLongDuel',
    spell: 'duel',
    tier: 'common',
    name: 'Long Duel',
    text: `+${LINE_STEP.longDuel} s of bind.`,
  }),
  line({
    id: 'dlLongCall',
    spell: 'duel',
    tier: 'common',
    name: 'Long Call',
    text: `+${LINE_STEP.longCall} tiles of cast range.`,
  }),
  line({
    id: 'dlQuickChallenge',
    spell: 'duel',
    tier: 'common',
    name: 'Quick Challenge',
    text: '-8% cooldown.',
    patch: cooldownLine(0.08),
  }),
  line({
    id: 'dlSharpReply',
    spell: 'duel',
    tier: 'common',
    name: 'Sharp Reply',
    text: `+${pct(GARDE_STEP.sharpReply)} En Garde counter damage.`,
    damage: true,
  }),
  line({
    id: 'dlBigCrowd',
    spell: 'duel',
    tier: 'common',
    name: 'Big Crowd',
    text: `+${LINE_STEP_CROWD} tiles to the ${SPECTACLE_RADIUS}-tile watch.`,
    requires: 'dlSpectacle',
  }),
  line({
    id: 'dlLongerDuel',
    spell: 'duel',
    tier: 'elite',
    name: 'Longer Duel',
    text: `+${LINE_STEP.longerDuel} s of bind.`,
  }),
  line({
    id: 'dlQuickerChallenge',
    spell: 'duel',
    tier: 'elite',
    name: 'Quicker Challenge',
    text: '-16% cooldown.',
    patch: cooldownLine(0.16),
  }),
  line({
    id: 'dlSharperReply',
    spell: 'duel',
    tier: 'elite',
    name: 'Sharper Reply',
    text: `+${pct(GARDE_STEP.sharperReply)} En Garde counter damage.`,
    damage: true,
  }),

  // Shadowstep lines
  line({
    id: 'dlBackstab',
    spell: 'shadowstep',
    tier: 'common',
    name: 'Backstab',
    text: `+${pct(DAMAGE_STEP.shadowstep.dlBackstab)} damage.`,
    patch: damagePatch('shadowstep'),
  }),
  line({
    id: 'dlFarStep',
    spell: 'shadowstep',
    tier: 'common',
    name: 'Far Step',
    text: `+${LINE_STEP.farStep} tiles of range.`,
  }),
  line({
    id: 'dlQuickStep',
    spell: 'shadowstep',
    tier: 'common',
    name: 'Quick Step',
    text: '-8% cooldown.',
    patch: cooldownLine(0.08),
  }),
  line({
    id: 'dlLongShadow',
    spell: 'shadowstep',
    tier: 'common',
    name: 'Long Shadow',
    text: `+${LINE_STEP_SHADOW} s of the copy.`,
    requires: 'dlShadow',
  }),
  line({
    id: 'dlDeepBackstab',
    spell: 'shadowstep',
    tier: 'elite',
    name: 'Deep Backstab',
    text: `+${pct(DAMAGE_STEP.shadowstep.dlDeepBackstab)} damage.`,
    patch: damagePatch('shadowstep'),
  }),
  line({
    id: 'dlFartherStep',
    spell: 'shadowstep',
    tier: 'elite',
    name: 'Farther Step',
    text: `+${LINE_STEP.fartherStep} tiles of range.`,
  }),
  line({
    id: 'dlQuickerStep',
    spell: 'shadowstep',
    tier: 'elite',
    name: 'Quicker Step',
    text: '-16% cooldown.',
    patch: cooldownLine(0.16),
  }),

  // Lunge lines
  line({
    id: 'dlKeenPoint',
    spell: 'lunge',
    tier: 'common',
    name: 'Keen Point',
    text: `+${pct(DAMAGE_STEP.lunge.dlKeenPoint)} damage.`,
    patch: damagePatch('lunge'),
  }),
  line({
    id: 'dlLongReach',
    spell: 'lunge',
    tier: 'common',
    name: 'Long Reach',
    text: `+${LINE_STEP.longReach} tiles of range.`,
  }),
  line({
    id: 'dlQuickThrust',
    spell: 'lunge',
    tier: 'common',
    name: 'Quick Thrust',
    text: '-8% cooldown.',
    patch: cooldownLine(0.08),
  }),
  line({
    id: 'dlLongDisarm',
    spell: 'lunge',
    tier: 'common',
    name: 'Long Disarm',
    text: `+${LINE_STEP_DISARM} s of disarm.`,
    requires: 'dlDisarm',
  }),
  line({
    id: 'dlKeenerPoint',
    spell: 'lunge',
    tier: 'elite',
    name: 'Keener Point',
    text: `+${pct(DAMAGE_STEP.lunge.dlKeenerPoint)} damage.`,
    patch: damagePatch('lunge'),
  }),
  line({
    id: 'dlLongerReach',
    spell: 'lunge',
    tier: 'elite',
    name: 'Longer Reach',
    text: `+${LINE_STEP.longerReach} tiles of range.`,
  }),

  // Flurry lines
  line({
    id: 'dlQuickBlades',
    spell: 'flurry',
    tier: 'common',
    name: 'Quick Blades',
    text: `+${pct(DAMAGE_STEP.flurry.dlQuickBlades)} damage per hit.`,
    patch: damagePatch('flurry'),
  }),
  line({
    id: 'dlFastHands',
    spell: 'flurry',
    tier: 'common',
    name: 'Fast Hands',
    text: '-8% cooldown.',
    patch: cooldownLine(0.08),
  }),
  line({
    id: 'dlLightHands',
    spell: 'flurry',
    tier: 'common',
    name: 'Light Hands',
    text: '-8% mana.',
    patch: manaLine(0.08),
  }),
  line({
    id: 'dlWideSpin',
    spell: 'flurry',
    tier: 'common',
    name: 'Wide Spin',
    text: `+${LINE_STEP_WIDE} tiles to the ${STORM_RADIUS}-tile spin.`,
    requires: 'dlBladeStorm',
  }),
  line({
    id: 'dlLongSpin',
    spell: 'flurry',
    tier: 'common',
    name: 'Long Spin',
    text: `+${LINE_STEP_LONG} s to the ${STORM_TIME} s spin.`,
    requires: 'dlBladeStorm',
  }),
  line({
    id: 'dlQuickerBlades',
    spell: 'flurry',
    tier: 'elite',
    name: 'Quicker Blades',
    text: `+${pct(DAMAGE_STEP.flurry.dlQuickerBlades)} damage per hit.`,
    patch: damagePatch('flurry'),
  }),
  line({
    id: 'dlFasterHands',
    spell: 'flurry',
    tier: 'elite',
    name: 'Faster Hands',
    text: '-16% cooldown.',
    patch: cooldownLine(0.16),
  }),
];

export default DUELIST_UPGRADES;
