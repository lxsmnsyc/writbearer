// A fight area's objective, its bonus challenge, the level director's view
// of it, and what wakes or joins the fight as it goes.
import { TICK } from '../../sim/sim';
import { Side } from '../../sim/types';
import type { Item } from '../../sim/item';
import type { Stage } from '../../gen/stage';
import { typicalLevel } from '../../gen/layers';
import { levelAtEntry, topUp } from '../../sim/progress';
import { areaDrained, closeArea } from '../spawn-steps/xp';
import {
  CHALLENGE_NAME,
  MUTATOR_NAME,
  MUTATOR_TEXT,
  OBJECTIVE_NAME,
  REWARD_NAME,
  type RunKind,
} from '../../gen/graph';
import { MINI_BOSSES } from '../../content/minibosses';
import { templateOf } from '../../content/roster';
import { type BonusState, SWIFT_TIME } from '../bonus';
import { type AreaScore, PHASE_NAME, type Phase } from '../director';
import type GameState from './state';
import type { BonusStatus, ComingGroup } from './types';
import { bossGives } from '../offers';
import { BONUS_PAYS, REWARDS, owe, oweBoss, pay } from './rewards';
import { here } from './route';
import { standAtClear } from '../lives';

// An objective's usual time, against its Swift bonus's, for the director
const USUAL_PER_SWIFT = 1.2;
// How many of an area's key points are of a kind
const spotsOf = (stage: Stage, kind: 'spawn' | 'boss' | 'relief'): number =>
  (stage.spots ?? []).filter((s) => s.kind === kind).length;

/** What this area asks of the party, and how far along it is, for the HUD. */
export function objectiveStatus(g: GameState): {
  kind: RunKind;
  title: string;
  detail: string;
  done: boolean;
  bonus: BonusStatus | null;
  coming: ComingGroup[];
  mutators: { name: string; text: string }[];
} | null {
  const o = g.objective;
  if (!o) {
    return null;
  }
  const elite = g.stage.kind === 'elite' ? 'Elite ' : '';
  const title = `${elite}${OBJECTIVE_NAME[o.kind]}`;
  const b = g.bonus;
  let bonus: BonusStatus | null = null;
  if (b) {
    let state: BonusState = b.state;
    let detail = b.status(g.sim);
    if (g.bonusMet !== null) {
      state = g.bonusMet ? 'met' : 'failed';
      detail = g.bonusMet ? `Met. ${BONUS_PAYS[g.prize ?? 'gold']}` : 'Failed.';
    }
    bonus = { title: CHALLENGE_NAME[b.kind], detail, state };
  }
  const gold = g.labyrinthGold;
  if (gold) {
    const share = Math.round(gold.share * 100);
    bonus = {
      title: 'Bonus gold',
      detail: o.done ? `Paid: +${share}% gold.` : gold.status(),
      state: o.done ? 'met' : gold.state,
    };
  }
  // A Horde's next wave, by kind, for the badge
  const coming: ComingGroup[] = [];
  for (const kind of o.coming()) {
    const group = coming.find((c) => c.kind === kind);
    if (group) {
      group.count++;
    } else {
      coming.push({ kind, name: templateOf(kind)?.job.name ?? kind, count: 1 });
    }
  }
  const mutators = (here(g)?.mutators ?? []).map((m) => ({
    name: MUTATOR_NAME[m],
    text: MUTATOR_TEXT[m],
  }));
  return {
    kind: o.kind,
    title,
    detail: o.status(g.sim),
    done: o.done,
    bonus,
    coming,
    mutators,
  };
}

// Whether the exits are open: once the objective is done, if there is one,
// and out of the Guild House once a fighter has been hired.
export function exitsOpen(g: GameState): boolean {
  if (g.stage.kind === 'guild') {
    return g.hasFighter;
  }
  // A fork room's Event must be finished before the roads on
  if (g.stage.kind === 'fork' && g.encounter?.outcome === null) {
    return false;
  }
  return g.objective?.done ?? true;
}

// Finishes the objective once its condition is met: the exits open, and
// its spoils appear before them.
export function checkObjective(g: GameState): void {
  const o = g.objective;
  if (o && !o.done) {
    g.bonus?.tick(TICK);
  }
  const done = o?.update(g.sim, TICK, g.director) === true;
  // After a failed Escort the kills keep paying; the last one tops the party up.
  if (o?.failed && g.bearer.alive && areaDrained(g.stage)) {
    levelMercs(g);
  }
  if (!o || !g.bearer.alive || !done) {
    return;
  }
  g.views.snap(g.sim);
  if (o.failed) {
    // A failed Escort opens the way on, with no chest and no offers. Its kills
    // still pay, and the last one fills the level (above).
    g.bonusMet = g.bonus ? false : null;
    reportArea(g, o.kind, false);
    g.say('Too many refugees were lost. The way on is open, but nothing is owed.');
    return;
  }
  if (o.kind === 'escort') {
    g.say('The refugees go on their way, thankful.');
  }
  const better = g.bonus?.met(g.sim) ?? false;
  if (g.labyrinthGold && g.labyrinthGold.share > 0) {
    g.say(`Bonus gold: +${Math.round(g.labyrinthGold.share * 100)}% on the road gold.`);
  }
  g.bonusMet = g.bonus ? better : null;
  reportArea(g, o.kind, g.bonusMet);
  // The fork room beyond holds the offers and the chest; a save from before it
  // has no fork room, and they are paid here.
  const forkAhead = g.stage.exits.some((e) => e.ahead === 'fork');
  const chest = g.prize ? `the ${REWARD_NAME[g.prize]} chest` : 'the spoils';
  g.say(
    `${OBJECTIVE_NAME[o.kind]} done. The way on is open, and ${chest} waits ${forkAhead ? 'in the fork room' : 'before it'}.`,
  );
  if (g.prize) {
    REWARDS[g.prize].done?.(g, better);
  }
  // Clearing gives each living merc a level, before the offers.
  levelMercs(g);
  const owed = owe(g, o.kind, better);
  if (g.bonus) {
    const name = CHALLENGE_NAME[g.bonus.kind];
    g.say(better ? `${name}: met. The reward is better for it.` : `${name}: failed.`);
  }
  // Each living merc picks an upgrade, and the chest drops, in the fork room:
  // a common for a Fight area, an elite for an Elite area and the Labyrinth.
  if (forkAhead) {
    g.owed = owed;
  } else {
    pay(g, owed);
  }
}

// A cleared fight area tops every merc up to the area's levels, fallen ones too.
function levelMercs(g: GameState): void {
  // Kills after the clear pay nothing
  closeArea(g.stage);
  for (const m of g.mercs()) {
    // A fallen merc is topped up too: it stands up at the clear at the party's level
    if (topUp(m) > 0) {
      g.effects.levelUp(m);
      g.hooks.onChange?.();
    }
  }
  // Then every merc still down stands up, fully healed at its new level
  standAtClear(g);
}

// The boss of phase 1 or 2 falls: each living merc picks a covenant, once.
export function checkBoss(g: GameState): void {
  if (
    !g.boss ||
    g.boss.alive ||
    here(g)?.kind !== 'boss' ||
    g.offeredAt === g.stageIndex ||
    !g.bearer.alive
  ) {
    return;
  }
  g.offeredAt = g.stageIndex;
  levelMercs(g);
  if (bossGives(g.stageIndex)) {
    // The reward room beyond the field holds the covenant offers and the key. A
    // save from before it leads straight down, and they are paid here.
    if (g.stage.exits.some((e) => e.ahead === 'fork')) {
      g.owed = oweBoss(g);
    } else {
      pay(g, oweBoss(g));
    }
  }
}

// Horn-Bearers run for their posts; a horn blown calls a fresh pack.
export function soundAlarms(g: GameState): void {
  const blown = g.alarms.update(g.sim, TICK, g.stage.hornPack, g.director);
  if (blown > 0) {
    g.shake = Math.max(g.shake, 2);
    g.say('A horn sounds. A fresh pack marches in.');
  }
}

// After a hard stretch, the director may grow a blossom out of sight.
export function relieve(g: GameState): void {
  const at = g.director.takeRelief();
  if (at) {
    g.stage.props.push({ kind: 'blossom', x: at.x, z: at.z, seed: 0.5 });
  }
}

// Tells the director how the area went, once its objective is done.
function reportArea(g: GameState, kind: RunKind, bonus: boolean | null): void {
  const party = g.sim.living(Side.Party);
  const hp = party.reduce((n, u) => n + u.hp, 0);
  const max = party.reduce((n, u) => n + u.derived.maxHp, 0);
  const potion = (i: Item | null): number => (i?.base.potion ? i.quantity : 0);
  const potions =
    g.pack.items.reduce((n, i) => n + potion(i), 0) +
    g.mercs().reduce((n, m) => n + m.belt.reduce((k, i) => k + potion(i), 0), 0);
  const mercs = g.mercs().filter((m) => m.alive);
  // The level the party came in with, since kills in the area have paid since
  const level = mercs.reduce((n, m) => n + levelAtEntry(m), 0) / Math.max(1, mercs.length);
  g.director.endArea({
    health: max > 0 ? hp / max : 0,
    potions,
    usual: SWIFT_TIME[kind] * USUAL_PER_SWIFT,
    bonus,
    levelAhead: mercs.length > 0 ? level - typicalLevel(g.stageIndex) : 0,
  });
}

/** What the level director is reading, for its debug overlay. */
export function directorStatus(g: GameState): {
  phase: Phase;
  phaseName: string;
  left: number | null;
  pacing: number;
  standing: number;
  progress: number;
  scale: number;
  spots: { spawn: number; boss: number; relief: number };
  bosses: readonly string[];
  intensity: { name: string; value: number }[];
  last: AreaScore | null;
} {
  const d = g.director;
  return {
    phase: d.phase,
    phaseName: PHASE_NAME[d.phase],
    left: d.phaseLeft(),
    pacing: d.pacing(),
    standing: d.standing,
    progress: g.flow?.progress(g.bearer) ?? 0,
    scale: g.stage.scale ?? 1,
    spots: {
      spawn: spotsOf(g.stage, 'spawn'),
      boss: spotsOf(g.stage, 'boss'),
      relief: spotsOf(g.stage, 'relief'),
    },
    bosses: g.stage.bossCards ?? [],
    intensity: g.sim.living(Side.Party).map((u) => ({ name: u.name, value: d.intensityOf(u) })),
    last: d.last,
  };
}

// Monsters awake are seen, for the compendium.
export function noteMonsters(g: GameState): void {
  for (const m of g.sim.units) {
    if (m.side === Side.Monster && m.aware && m.alive) {
      g.compendium.see(m.kind);
      // A mini-boss is named as it joins the fight.
      if (m.named && !g.announced.has(m)) {
        g.announced.add(m);
        const def = Object.values(MINI_BOSSES).find((d) => d.name === m.name);
        g.say(def ? `${def.name}: ${def.text}` : `${m.name} joins the fight.`);
      }
    }
  }
}
