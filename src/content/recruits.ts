import type RNG from '../core/rng';
import { JOBS, JOB_KINDS, type JobDef, type JobKind, type Role } from './jobs';
import { rollTraits } from './traits';

/** A merc offered for hire, before it joins. */
export interface Offer {
  kind: JobKind;
  level: number;
  traits: string[];
}

// The hireable jobs, in registry order, that pass a test
function hireable(test: (def: JobDef) => boolean): JobKind[] {
  const kinds: JobKind[] = [];
  for (const kind of JOB_KINDS) {
    if (JOBS[kind].hireable && test(JOBS[kind])) {
      kinds.push(kind);
    }
  }
  return kinds;
}

/** The jobs offered at the Guild House. */
export const HIREABLE: readonly JobKind[] = hireable(() => true);

/**
 * The hireable jobs that can fight alone. The first merc is one of them: a
 * Cleric alone cannot kill what attacks the bearer.
 */
export const FIGHTERS: readonly JobKind[] = hireable((def) => def.fighter);

// Mercs have no personal names: they go by their job. The list stays only so
// the draws of old seeds are the same (see drawOffer).
const NAMES = [
  'Odo',
  'Maren',
  'Hask',
  'Ysolde',
  'Corvin',
  'Bran',
  'Edda',
  'Tamsin',
  'Wulf',
  'Agnes',
  'Rook',
  'Sabine',
  'Garrick',
  'Ilse',
  'Fenn',
  'Mott',
  'Oriel',
  'Brisk',
  'Hale',
  'Petra',
];

/**
 * Rolls a recruit and the name it would once have borne. The name draw is kept
 * so a seed's later rolls do not move; the name is never shown or stored. The
 * starting offers still re-roll on a repeated name, for the same reason.
 */
function drawOffer(
  rng: RNG,
  level: number,
  jobs: readonly Offer['kind'][],
): { offer: Offer; name: string } {
  const kind = rng.pick(jobs);
  const name = rng.pick(NAMES);
  return { offer: { kind, level, traits: rollTraits(rng) }, name };
}

/** Rolls a recruit: a job and its traits. */
export function rollOffer(
  rng: RNG,
  level: number,
  jobs: readonly Offer['kind'][] = HIREABLE,
): Offer {
  return drawOffer(rng, level, jobs).offer;
}

/** How many recruits wait at the Guild House at the start of a run. */
export const STARTING_OFFERS = 6;

/** The slots drawn first at the Guild House, one job each. */
export const SLOTS: readonly Role[] = ['guard', 'striker', 'support'];

/**
 * The jobs of the Guild House recruits: one per slot, then any others up to
 * STARTING_OFFERS, no job twice. If none of them is a fighter, the last
 * one drawn gives way to one.
 */
export function rollStartingJobs(rng: RNG): JobKind[] {
  const jobs: JobKind[] = [];
  const free = (kind: JobKind): boolean => !jobs.includes(kind);
  // One job for each slot
  for (const role of SLOTS) {
    const kinds = hireable((def) => def.role === role).filter(free);
    if (kinds.length > 0) {
      jobs.push(rng.pick(kinds));
    }
  }
  // Then any job not drawn yet
  while (jobs.length < STARTING_OFFERS) {
    const kinds = HIREABLE.filter(free);
    if (kinds.length === 0) {
      break;
    }
    jobs.push(rng.pick(kinds));
  }
  // A Cleric alone cannot kill what attacks the bearer.
  const fighters = FIGHTERS.filter(free);
  if (!jobs.some((kind) => JOBS[kind].fighter) && fighters.length > 0) {
    jobs[jobs.length - 1] = rng.pick(fighters);
  }
  return rng.shuffle(jobs);
}

/**
 * The recruits at the Guild House at the start of a run, drawn by slot
 * (rollStartingJobs).
 */
export function rollStartingOffers(rng: RNG, level: number): Offer[] {
  const jobs = rollStartingJobs(rng);
  const offers: Offer[] = [];
  const names: string[] = [];
  for (const kind of jobs) {
    let drawn = drawOffer(rng, level, [kind]);
    // Kept for the seed: a repeated old name re-rolled, so the stream moves the same.
    for (let i = 0; i < 20 && names.includes(drawn.name); i++) {
      drawn = drawOffer(rng, level, [kind]);
    }
    names.push(drawn.name);
    offers.push(drawn.offer);
  }
  return offers;
}
