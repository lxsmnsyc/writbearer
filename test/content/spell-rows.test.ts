import { describe, expect, it } from 'vitest';
import {
  CHALLENGE,
  CRUSH,
  SUNDER_ROWS,
  challengeTime,
  crushRatio,
} from '../../src/content/vanguard';
import {
  CHAIN_SHARE,
  CHARGED_ARROW,
  SNARE,
  chargedRatio,
  snareTime,
} from '../../src/content/ranger';
import { HEAL, SMITE, healBase, smiteRatio } from '../../src/content/cleric';
import { JOBS, JOB_KINDS, type JobKind } from '../../src/content/jobs';
import { FROST_NOVA, novaRatio } from '../../src/content/jobs/arcanist/spells';
import {
  DUEL,
  RIPOSTE_CHANCE,
  RIPOSTE_ROWS,
  duelTime,
} from '../../src/content/jobs/duelist/spells';
import { HAMSTRING, RUSH, hamstringSlow, rushStun } from '../../src/content/jobs/sellsword/spells';
import { EXECUTE, TRIPWIRE, executeRatio, tripSlow } from '../../src/content/jobs/warden/spells';
import { MAX_RANK } from '../../src/sim/builds';
import { type Skill, type StatRow, listValues } from '../../src/sim/skill';
import { SUNDER_ARMOR } from '../../src/sim/statuses';

// The row of a spell with this label
function findRow(rows: readonly StatRow[] | undefined, label: string): StatRow {
  for (const row of rows ?? []) {
    if (row.label === label) {
      return row;
    }
  }
  throw new Error(`no row ${label}`);
}

// Checks a row against the sim's own function at every rank
function expectRow(spell: Skill, label: string, sim: (rank: number) => number): void {
  const row = findRow(spell.rows, label);
  for (let rank = 1; rank <= MAX_RANK; rank++) {
    expect(row.value(rank), `${spell.id} ${label} at ${rank}`).toBe(sim(rank));
  }
}

// A sample row per job, read against the function the spell's code calls
const SAMPLES: Record<JobKind, () => void> = {
  vanguard: () => {
    expectRow(CRUSH, 'Damage', crushRatio);
    expectRow(CHALLENGE, 'Taunt', challengeTime);
    expect(findRow(SUNDER_ROWS, 'Armor').value(1)).toBe(-SUNDER_ARMOR);
  },
  ranger: () => {
    expectRow(SNARE, 'Rooted', snareTime);
    expectRow(CHARGED_ARROW, 'Leap damage', (r) => chargedRatio(r) * CHAIN_SHARE);
  },
  cleric: () => {
    expectRow(HEAL, 'Heal', healBase);
    expectRow(SMITE, 'Damage', smiteRatio);
  },
  sellsword: () => {
    expectRow(RUSH, 'Stun buildup', rushStun);
    expectRow(HAMSTRING, 'Slow', hamstringSlow);
  },
  warden: () => {
    expectRow(EXECUTE, 'Damage', executeRatio);
    expectRow(TRIPWIRE, 'Slow', tripSlow);
  },
  duelist: () => {
    expectRow(DUEL, 'Duration', duelTime);
    expect(findRow(RIPOSTE_ROWS, 'Parry chance').value(1)).toBe(RIPOSTE_CHANCE);
  },
  arcanist: () => {
    expectRow(FROST_NOVA, 'Damage', novaRatio);
  },
};

describe('spell tooltip rows', () => {
  for (const kind of JOB_KINDS) {
    it(`gives every ${kind} spell rows that match the sim by rank`, () => {
      const job = JOBS[kind];
      for (const spell of job.spells) {
        expect(spell.rows?.length ?? 0, spell.id).toBeGreaterThan(0);
        // No number that grows by rank is left in the sentence
        expect(spell.describe(1), spell.id).toBe(spell.describe(MAX_RANK));
      }
      expect(job.innate.describe(), kind).not.toBe('');
      SAMPLES[kind]();
    });
  }

  it('prints one value for a number that does not grow, and every rank for one that does', () => {
    expect(listValues(findRow(DUEL.rows, 'Range'), MAX_RANK)).toHaveLength(1);
    expect(listValues(findRow(DUEL.rows, 'Duration'), MAX_RANK)).toEqual([
      4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9,
    ]);
  });
});
