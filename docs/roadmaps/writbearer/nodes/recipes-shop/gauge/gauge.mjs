// Gauges START_GOLD by items-v2 "Gauging start gold". Run from the repo root:
//   node <this file> <repo>
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const repo = process.argv[2];
const req = createRequire(`${repo}/package.json`);
const { runnerImport } = await import(pathToFileURL(req.resolve('vite')).href);
const { module: sim } = await runnerImport(`${repo}/test/support/run-sim.ts`, {
  configFile: false,
  logLevel: 'error',
  root: repo,
  resolve: { alias: [{ find: /^~icons\/.*$/, replacement: `${repo}/test/support/icon.ts` }] },
});

// The parties of test/sim/run-sim.test.ts
const PARTIES = [
  ['vanguard', 'ranger', 'cleric'],
  ['warden', 'duelist'],
  ['vanguard', 'ranger', 'cleric', 'arcanist'],
  ['vanguard', 'warden', 'ranger', 'cleric'],
];
const SEEDS = Number(process.argv[3] ?? 48);
const only = process.argv[4];
const CANDIDATES = [
  { name: 'baseline v1 (180)', startGold: 180, startKit: 'v1' },
  ...[100, 200, 300, 400, 500, 600, 800, 1000].map((g) => ({ name: String(g), startGold: g })),
].filter((c) => !only || only.split(',').includes(c.name.split(' ')[0]));

console.log('| Candidate | Runs | Phase 1 beaten | Mercs lost (mean) | Gold >= 400 at visit 2 (of beaten) | Gold >= 400 (of all) | Mean gold at visit 2 |');
console.log('| --- | --- | --- | --- | --- | --- | --- |');
for (const c of CANDIDATES) {
  let runs = 0;
  let beat = 0;
  let lost = 0;
  let rich = 0;
  let richAll = 0;
  let goldSum = 0;
  for (const party of PARTIES) {
    for (let i = 1; i <= SEEDS; i++) {
      const r = sim.simulateRun({
        seed: `S${i}`,
        party,
        phases: 1,
        rating: 1,
        replay: false,
        startGold: c.startGold,
        startKit: c.startKit,
      });
      runs++;
      const p = r.phases[0];
      lost += p.mercsLost;
      if (p.beatBoss) {
        beat++;
        goldSum += r.goldLeft;
        if (r.goldLeft >= 400) {
          rich++;
        }
      }
      if (p.beatBoss && r.goldLeft >= 400) {
        richAll++;
      }
    }
  }
  const pct = (n, d) => (d === 0 ? '-' : `${((100 * n) / d).toFixed(1)}%`);
  console.log(
    `| ${c.name} | ${runs} | ${pct(beat, runs)} | ${(lost / runs).toFixed(2)} | ${pct(rich, beat)} | ${pct(richAll, runs)} | ${beat ? Math.round(goldSum / beat) : '-'} |`,
  );
}
