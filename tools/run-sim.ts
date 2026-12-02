// Runs the naive whole-run simulation (test/support/run-sim.ts) and prints
// one table per run set. Run it as `pnpm sim:run`.
//
//   --seeds N      seeds per set, S1 to SN (default 8)
//   --phases N     phases per run, 1 to 3 (default 3). The tomb follows
//                  the third, and the Creditor ends the run.
//   --rating N     the difficulty rating, 0 to 8 (default 1)
//   --no-replay    do not replay a lost seed under other choices
//   --party a,b,c  the jobs of one party; repeat for more sets. Without it,
//                  the parties of test/sim/bosses.test.ts.
//   --pick MODE    how a merc picks its card: random (default), or focus on
//                  the spell holding the most legendaries
//   --parties SET  without --party: standard (vanguard, ranger, cleric; the
//                  default), guard (vanguard, warden, ranger, cleric), boss
//                  (the bosses.test.ts parties), four (4-merc parties, as
//                  the Guild hires 4), nowarden (every 4-merc party of the
//                  six jobs other than the Warden, then the guard party) or all
//   --trace        print a block for each lost seed: the area, the killer,
//                  how the party came in, the potions left and the faults
//   --follow       print a line for each fight area as it ends
//   --hits         print the hits on the bearer in the first tries, by the
//                  attacker's kind, and how near the nearest merc stood
//
// Sim-only overrides, none of them a game number:
//
//   --threat T     the share of today's threat budget growth per area each
//                  area keeps, through the director's scale (default 1)
//   --rest         heal the party to full before every area, an upper
//                  bound on the Life rewards, potions and Towns left out
//
// The sim's code uses const enums and imports without extensions, which Node
// cannot run as it is, so it is loaded through Vite's module runner.
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { runnerImport } from 'vite';
import type { Rating } from '../src/game/rating.ts';
import type * as RunSimModule from '../test/support/run-sim.ts';

type RunSim = typeof RunSimModule;

// The parties of test/sim/bosses.test.ts
const BOSS_TEST_PARTIES = [
  'vanguard,ranger,cleric',
  'vanguard,ranger',
  'warden,duelist,arcanist',
  'warden,ranger,cleric',
  'vanguard,sellsword,cleric',
  'vanguard,duelist,cleric',
  'vanguard,arcanist,cleric',
];

// Parties of 4, a guard, a striker and a support and one more, as the Guild
// House draws them
const FOUR_PARTIES = [
  'vanguard,ranger,cleric,arcanist',
  'vanguard,sellsword,cleric,ranger',
  'warden,duelist,cleric,arcanist',
  'vanguard,warden,ranger,cleric',
];
// Every 4-merc party from the six jobs other than the Warden, then one Warden
// party to compare: about 1 run in 7 offers no Warden among its recruits
const NO_WARDEN_JOBS = ['vanguard', 'duelist', 'ranger', 'sellsword', 'cleric', 'arcanist'];
const NO_WARDEN_PARTIES: string[] = [];
for (let a = 0; a < NO_WARDEN_JOBS.length; a++) {
  for (let b = a + 1; b < NO_WARDEN_JOBS.length; b++) {
    for (let c = b + 1; c < NO_WARDEN_JOBS.length; c++) {
      for (let d = c + 1; d < NO_WARDEN_JOBS.length; d++) {
        NO_WARDEN_PARTIES.push(
          [NO_WARDEN_JOBS[a], NO_WARDEN_JOBS[b], NO_WARDEN_JOBS[c], NO_WARDEN_JOBS[d]].join(','),
        );
      }
    }
  }
}
const PARTY_SETS: Record<string, string[]> = {
  standard: ['vanguard,ranger,cleric'],
  // A guard that covers the bearer with the Warden's Living Shield: the party fit-story fits
  guard: ['vanguard,warden,ranger,cleric'],
  boss: BOSS_TEST_PARTIES,
  four: FOUR_PARTIES,
  // The 15 parties without a Warden, then the guard party
  nowarden: [...NO_WARDEN_PARTIES, 'vanguard,warden,ranger,cleric'],
  all: [...BOSS_TEST_PARTIES, ...FOUR_PARTIES],
};

const { values } = parseArgs({
  // pnpm passes a lone `--` through to the script
  args: process.argv.slice(2).filter((a) => a !== '--'),
  options: {
    seeds: { type: 'string', default: '8' },
    phases: { type: 'string', default: '3' },
    rating: { type: 'string', default: '1' },
    'no-replay': { type: 'boolean', default: false },
    party: { type: 'string', multiple: true },
    pick: { type: 'string', default: 'random' },
    parties: { type: 'string', default: 'standard' },
    trace: { type: 'boolean', default: false },
    follow: { type: 'boolean', default: false },
    hits: { type: 'boolean', default: false },
    threat: { type: 'string', default: '1' },
    rest: { type: 'boolean', default: false },
  },
});

// A whole number from an option, or an error naming the option
function wholeNumber(name: string, text: string): number {
  const n = Number(text);
  if (!Number.isInteger(n)) {
    throw new Error(`--${name} must be a whole number, not ${text}.`);
  }
  return n;
}

const seeds = wholeNumber('seeds', values.seeds);
const phases = wholeNumber('phases', values.phases);
const rating = wholeNumber('rating', values.rating);
if (!(seeds >= 1 && phases >= 1 && phases <= 3 && rating >= 0 && rating <= 8)) {
  throw new Error('Needs --seeds >= 1, --phases 1 to 3 and --rating 0 to 8.');
}
const pick = values.pick;
if (pick !== 'random' && pick !== 'focus') {
  throw new Error(`--pick must be random or focus, not ${pick}.`);
}

const levers = {
  threat: Number(values.threat),
  rest: values.rest,
};
if (!(levers.threat >= 0)) {
  throw new Error(`--threat must be a number from 0, not ${values.threat}.`);
}
const set = PARTY_SETS[values.parties];
if (!set) {
  throw new Error(
    `--parties must be standard, guard, boss, four, nowarden or all, not ${values.parties}.`,
  );
}

const entry = fileURLToPath(new URL('../test/support/run-sim.ts', import.meta.url));
// Job modules bring their own spell icons. The sim never draws them, so
// they resolve to the tests' stand-in, as vitest.config.ts does.
const icon = fileURLToPath(new URL('../test/support/icon.ts', import.meta.url));
const { module: sim } = await runnerImport<RunSim>(entry, {
  configFile: false,
  logLevel: 'error',
  resolve: { alias: [{ find: /^~icons\/.*$/, replacement: icon }] },
});

function print(line: string): void {
  process.stdout.write(`${line}\n`);
}

const parties = values.party ?? set;
const tomb = phases === 3 ? ', ending at the Creditor' : '';
print(
  `Run sim: ${seeds} seeds, ${phases} phases of 5 areas${tomb}, rating ${rating}, ${pick} picks, threat ${levers.threat}${levers.rest ? ', rest before every area' : ''}${values['no-replay'] ? ', no replay' : ''}\n`,
);
for (const party of parties) {
  const jobs = sim.parseParty(party);
  const started = performance.now();
  // Hits on the bearer by kind: count, damage, and hits with no merc within 2 tiles
  const tally = new Map<string, { n: number; damage: number; open: number }>();
  const hits = values.hits
    ? (kind: string, damage: number, nearest: number | null): void => {
        const row = tally.get(kind) ?? { n: 0, damage: 0, open: 0 };
        row.n++;
        row.damage += damage;
        row.open += nearest === null || nearest > 2 ? 1 : 0;
        tally.set(kind, row);
      }
    : undefined;
  const report = sim.runSet(jobs, seeds, phases, {
    hits,
    rating: rating as Rating,
    pick,
    levers,
    replay: !values['no-replay'],
    trace: values.follow ? print : undefined,
    losses: values.trace ? print : undefined,
  });
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  if (hits) {
    print(
      'Hits on the bearer, first tries (kind: hits, damage, hits with no merc within 2 tiles):',
    );
    for (const [kind, row] of [...tally].sort((a, b) => b[1].damage - a[1].damage)) {
      print(`  ${kind}: ${row.n}, ${Math.round(row.damage)}, ${row.open}`);
    }
  }
  print(`${sim.formatReport(jobs.join(', '), report)}\n(${seconds} s)\n`);
}
