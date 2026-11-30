// Runs the naive whole-run simulation (test/support/run-sim.ts) and prints
// one table per run set. Run it as `pnpm sim:run`.
//
//   --seeds N      seeds per set, S1 to SN (default 8)
//   --phases N     phases per run, 1 to 4 (default 3)
//   --areas N      areas per phase, the boss's included (default 8)
//   --party a,b,c  the jobs of one party; repeat for more sets. Without it,
//                  the parties of test/sim/bosses.test.ts.
//   --pick MODE    how a merc picks its card: random (default), or focus on
//                  the spell holding the most legendaries
//   --parties SET  without --party: boss (the bosses.test.ts parties),
//                  four (4-merc parties, as the Guild hires 4) or all (default)
//   --trace        print a line for each fight area as it ends
//
// Sim-only overrides, none of them a game number:
//
//   --final        the last phase ends in the tomb at the Creditor, and
//                  every pool boss gives a legendary
//   --xp X         multiply every kill's experience by X (default 1)
//   --curve E      a level needs 20 x level^E experience (default 1.5)
//   --growth G     monster levels per area index (default 1)
//   --creditor N   the Creditor's level (default 2 above the tomb's monsters)
//   --threat T     the share of today's threat budget growth per area each
//                  area keeps, through the director's scale (default 1)
//   --rest         heal the living to full before every area, an upper
//                  bound on the Life rewards, potions and Towns left out
//
// The sim's code uses const enums and imports without extensions, which Node
// cannot run as it is, so it is loaded through Vite's module runner.
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { runnerImport } from 'vite';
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
const PARTY_SETS: Record<string, string[]> = {
  boss: BOSS_TEST_PARTIES,
  four: FOUR_PARTIES,
  all: [...BOSS_TEST_PARTIES, ...FOUR_PARTIES],
};

const { values } = parseArgs({
  // pnpm passes a lone `--` through to the script
  args: process.argv.slice(2).filter((a) => a !== '--'),
  options: {
    seeds: { type: 'string', default: '8' },
    phases: { type: 'string', default: '3' },
    areas: { type: 'string', default: '8' },
    party: { type: 'string', multiple: true },
    pick: { type: 'string', default: 'random' },
    parties: { type: 'string', default: 'all' },
    trace: { type: 'boolean', default: false },
    final: { type: 'boolean', default: false },
    xp: { type: 'string', default: '1' },
    curve: { type: 'string', default: '1.5' },
    growth: { type: 'string', default: '1' },
    creditor: { type: 'string' },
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
const areas = wholeNumber('areas', values.areas);
if (!(seeds >= 1 && phases >= 1 && phases <= 4 && areas >= 2)) {
  throw new Error('Needs --seeds >= 1, --phases 1 to 4 and --areas >= 2.');
}
const pick = values.pick;
if (pick !== 'random' && pick !== 'focus') {
  throw new Error(`--pick must be random or focus, not ${pick}.`);
}

// A positive number from an option, or an error naming the option
function positive(name: string, text: string): number {
  const n = Number(text);
  if (!(Number.isFinite(n) && n > 0)) {
    throw new Error(`--${name} must be a number above 0, not ${text}.`);
  }
  return n;
}

const levers = {
  final: values.final,
  xpScale: positive('xp', values.xp),
  curve: positive('curve', values.curve),
  growth: positive('growth', values.growth),
  threat: Number(values.threat),
  rest: values.rest,
  creditorLevel:
    values.creditor === undefined ? undefined : wholeNumber('creditor', values.creditor),
};
if (!(levers.threat >= 0)) {
  throw new Error(`--threat must be a number from 0, not ${values.threat}.`);
}
const set = PARTY_SETS[values.parties];
if (!set) {
  throw new Error(`--parties must be boss, four or all, not ${values.parties}.`);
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
const final = levers.final ? ', ending at the Creditor' : '';
print(
  `Run sim: ${seeds} seeds, ${phases} phases of ${areas} areas${final}, ${pick} picks, xp x${levers.xpScale}, curve ${levers.curve}, growth ${levers.growth}, threat ${levers.threat}${levers.rest ? ', rest before every area' : ''}${levers.creditorLevel === undefined ? '' : `, Creditor level ${levers.creditorLevel}`}\n`,
);
for (const party of parties) {
  const jobs = sim.parseParty(party);
  const started = performance.now();
  const report = sim.runSet(
    jobs,
    seeds,
    phases,
    areas,
    values.trace ? print : undefined,
    pick,
    levers,
  );
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  print(`${sim.formatReport(jobs.join(', '), report)}\n(${seconds} s)\n`);
}
