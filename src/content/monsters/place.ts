import type { DerivedStat } from '../../sim/stats';
import type Unit from '../../sim/unit';
import { MONSTER_DEFS } from './defs';
import { isPairKind } from './defs/kinds';
import type { Size } from './defs/types';
import { type Band, STAT_BANDS, type StatBand } from './stats';
import { type BuiltKind, isBuilt, templateOf } from './table';

/** The phase, from 0, a monster's stats are written for, and its size. */
export interface Place {
  phase: 0 | 1 | 2;
  size: Size;
}

// The bosses and the Creditor: their phase is their pool's (BossDef.phase)
type BossKind = 'broodMother' | 'gatekeeper' | 'abbess' | 'hollowedSaint' | 'creditor';

// Where each built monster's encounter stands in doc 18's pair tables. The
// Horn-Bearer and its posts are out of the pairs; they keep the Siege
// Lines' phase, where the posts stand.
const BUILT_PLACES: ReadonlyMap<string, Place> = new Map(
  Object.entries({
    hollowSoldier: { phase: 0, size: 'small' },
    hollowArcher: { phase: 1, size: 'small' },
    penitentSlinger: { phase: 0, size: 'small' },
    hollowShieldbearer: { phase: 1, size: 'large' },
    hornBearer: { phase: 1, size: 'small' },
    hornPost: { phase: 1, size: 'small' },
    penitent: { phase: 2, size: 'small' },
    cantor: { phase: 0, size: 'large' },
    hollowed: { phase: 2, size: 'small' },
    husk: { phase: 0, size: 'small' },
    mite: { phase: 0, size: 'small' },
    crawler: { phase: 1, size: 'small' },
    bloat: { phase: 0, size: 'small' },
    ossuaryPriest: { phase: 1, size: 'large' },
    titheTaker: { phase: 0, size: 'small' },
    confessor: { phase: 2, size: 'large' },
    flagellant: { phase: 2, size: 'large' },
    revenantKnight: { phase: 2, size: 'large' },
    gildedEffigy: { phase: 2, size: 'large' },
    drownedBell: { phase: 2, size: 'large' },
    whisperer: { phase: 2, size: 'large' },
    skulker: { phase: 2, size: 'large' },
  } satisfies Record<Exclude<BuiltKind, BossKind>, Place>),
);

/**
 * A monster's phase and size, from its def or the built table. Undefined
 * for a boss and an unbuilt kind.
 */
export function placeOf(kind: string): Place | undefined {
  if (isPairKind(kind)) {
    const def = MONSTER_DEFS.get(kind);
    return def && { phase: def.phase, size: def.size };
  }
  return BUILT_PLACES.get(kind);
}

// The band of a phase, the last phase's past the story
function bandAt(phase: number, size: Size): StatBand {
  return STAT_BANDS[Math.min(Math.max(phase, 0), STAT_BANDS.length - 1)][size];
}

/**
 * The stat band a monster's written stats sit in: its phase's band for
 * `size`, by default its own. A large stand-in asks for 'large'.
 */
export function bandOf(kind: string, size?: Size): StatBand | undefined {
  const place = placeOf(kind);
  return place && bandAt(place.phase, size ?? place.size);
}

// The stats a monster's numbers are written for, as the band names them
type Written = Record<'hp' | 'atkMin' | 'atkMax' | 'armor' | 'accuracy' | 'evasion', number>;

/** How much each written stat is multiplied by. */
export type StatFactors = Readonly<Record<keyof Written, number>>;

const KEYS: readonly (keyof Written)[] = ['hp', 'atkMin', 'atkMax', 'armor', 'accuracy', 'evasion'];

const DERIVED: Readonly<Record<keyof Written, DerivedStat>> = {
  hp: 'maxHp',
  atkMin: 'atkMin',
  atkMax: 'atkMax',
  armor: 'armor',
  accuracy: 'accuracy',
  evasion: 'evasion',
};

// What each monster's written stats stand at now, once scaled
const WRITTEN = new WeakMap<Unit, Written>();

// The numbers a monster's template is written with (fixedStats)
function writtenOf(unit: Unit): Written | undefined {
  const known = WRITTEN.get(unit);
  if (known) {
    return known;
  }
  const t = isBuilt(unit.kind) ? templateOf(unit.kind) : undefined;
  if (!t) {
    return undefined;
  }
  const out: Written = {
    hp: t.job.baseHp,
    atkMin: t.weapon.min,
    atkMax: t.weapon.max,
    armor: 0,
    accuracy: 0,
    evasion: 0,
  };
  for (const m of t.modifiers ?? []) {
    if ('stat' in m && (m.stat === 'armor' || m.stat === 'accuracy' || m.stat === 'evasion')) {
      out[m.stat] += m.add ?? 0;
    }
  }
  return out;
}

/**
 * Multiplies a monster's written stats, as flat additions to them, so that
 * percent bonuses such as an elite's or a mini-boss's multiply on top. Calls
 * compose: each one multiplies what the last left.
 */
export function scaleWritten(unit: Unit, factors: StatFactors): void {
  const written = writtenOf(unit);
  if (!written) {
    return;
  }
  const next = { ...written };
  for (const key of KEYS) {
    const add = Math.round(written[key] * (factors[key] - 1));
    next[key] = written[key] + add;
    if (add !== 0) {
      unit.modifiers.push({ stat: DERIVED[key], add });
    }
  }
  WRITTEN.set(unit, next);
  unit.recalc();
  unit.hp = unit.derived.maxHp;
}

// The middle of a band
const mid = (band: readonly [number, number]): number => (band[0] + band[1]) / 2;

/**
 * Moves a monster written for one phase to another, for a kind that turns up
 * outside its own phase (an Event's ambush, a horn's fallback pack, the
 * disguised assassin). Each stat moves by the ratio of the two bands'
 * middles for its size. The unit then counts as of the new phase.
 */
export function rescaleToPhase(unit: Unit, phase: number): void {
  const place = placeOf(unit.kind);
  if (!place || unit.phase === null || unit.phase === phase) {
    return;
  }
  const from = bandAt(unit.phase, place.size);
  const to = bandAt(phase, place.size);
  const written = writtenOf(unit);
  // A ratio of the middles, held inside the new band
  const factor = (value: number, was: Band, now: Band): number =>
    value > 0 ? Math.min(Math.max((value * mid(now)) / mid(was), now[0]), now[1]) / value : 1;
  scaleWritten(unit, {
    hp: factor(written?.hp ?? 0, from.hp, to.hp),
    atkMin: factor(written?.atkMin ?? 0, from.attack, to.attack),
    atkMax: factor(written?.atkMax ?? 0, from.attack, to.attack),
    armor: factor(written?.armor ?? 0, from.armor, to.armor),
    accuracy: factor(written?.accuracy ?? 0, from.accuracy, to.accuracy),
    evasion: factor(written?.evasion ?? 0, from.evasion, to.evasion),
  });
  unit.phase = phase;
}
