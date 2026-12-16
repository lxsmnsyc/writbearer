// Starting a run, or resuming one from its save, and choosing its seed and
// mode before it begins.
import { RunStreams, Stream, normalizeSeed, randomSeed } from '../../core/seed';
import RNG from '../../core/rng';
import Sim from '../../sim/sim';
import { Effects } from '../../render/effects';
import { Views } from '../../render/view';
import type { Stage } from '../../gen/stage';
import { AREAS_PER_LAYER, PHASES, phaseOf } from '../../gen/layers';
import { EVENT_BY_ID } from '../../content/events';
import { BASE_BY_ID, STARTER_PACK } from '../../content/items';
import { potionStack } from '../../gen/loot';
import { FIGHTERS, rollStartingOffers } from '../../content/recruits';
import { Pack } from '../inventory';
import { type RunSave, loadMerc, loadPack } from '../save';
import { START_LEVEL, carryParty, spawnParty } from '../stage';
import MutatorRun from '../mutators';
import Director from '../director';
import { loadOffers } from '../offers';
import { DEFAULT_RATING, type Rating, savedRating, setRating } from '../rating';
import type GameState from './state';
import { PARTY_SIZE, START_GOLD } from './state';
import { buildStage, columnAt, goTo, rollMap } from './route';
import { buildGuild, buildTomb, enter } from './areas';
import watchSim from './listeners';
import { startLives } from '../lives';

// The tomb is the last area of the last phase.
const TOMB_INDEX = PHASES.length * AREAS_PER_LAYER - 1;

// Lays out the saved area again, as it stood when the party entered it.
// A save from before the Town was removed may hold a Town stage, or an exit
// whose road leads to one. The Town becomes a Camp without a fire.
function dropTown(stage: Stage): void {
  // The kinds below are gone from the types, so compare as strings
  const kind: string = stage.kind;
  if (kind === 'town') {
    stage.kind = 'camp';
    delete stage.town;
  }
  for (const exit of stage.exits) {
    const ahead: string = exit.ahead;
    if (ahead === 'town') {
      exit.ahead = 'camp';
    }
  }
}

function resumeArea(g: GameState, save: RunSave): void {
  g.node = save.node && { ...save.node };
  // A save from the old fourth layer holds a column past the last phase's
  // shorter map: it resumes in the map's last area, and its own stage plays on.
  if (g.node) {
    g.node.column = Math.min(g.node.column, g.map.columns.length - 1);
    g.node.row = Math.min(g.node.row, g.map.columns[g.node.column].length - 1);
  }
  g.path = save.path.map((p) => ({ ...p }));
  g.stage = structuredClone(save.stage);
  dropTown(g.stage);
  // The Guild House is laid out again as the hub. A save at an old Waystation
  // (the kind is gone from the types) stands in the Guild House between
  // phases, with the keys the finished phases gave.
  const kind: string = g.stage.kind;
  if (kind === 'waystation') {
    g.stageIndex = phaseOf(g.stageIndex) * AREAS_PER_LAYER;
    g.regionKeys = Math.max(g.regionKeys, phaseOf(g.stageIndex));
    g.node = null;
    g.path = [];
  }
  if (kind === 'waystation' || kind === 'guild') {
    g.stage = buildGuild(g);
  }
  for (const id of save.eventsSeen) {
    g.eventsSeen.add(id);
  }
  const def = save.event && EVENT_BY_ID.get(save.event.id);
  g.pendingEvent =
    save.event && def ? { def, rng: new RNG(save.event.state), state: save.event.state } : null;
  g.rested = false;
}

/** Starts a new run, or resumes a saved one at its area's entrance. */
export function reset(
  g: GameState,
  save: RunSave | null,
  seed: string | undefined,
  rating?: Rating,
): void {
  g.streams = save
    ? RunStreams.load(save.seed, save.streams)
    : new RunStreams(seed ?? randomSeed());
  // The pack comes first: an Event the run starts at deals with it.
  g.pack = new Pack();
  g.pack.gold = START_GOLD;
  g.vault.items.length = 0;
  if (save) {
    loadPack(save, g.pack, g.vault);
  } else {
    for (const [id, count] of STARTER_PACK) {
      const base = BASE_BY_ID.get(id);
      if (base) {
        g.pack.add(potionStack(base, count));
      }
    }
  }
  g.rating = save ? savedRating(save) : (rating ?? g.options.rating ?? DEFAULT_RATING);
  g.sim = new Sim(g.streams.get(1, Stream.Combat));
  setRating(g.sim, g.rating);
  g.director = new Director(g.sim, g.streams.get(1, Stream.Director));
  g.director.standing = save?.standing ?? 0;
  g.metMiniBosses.clear();
  for (const id of save?.miniBosses ?? []) {
    g.metMiniBosses.add(id);
  }
  g.mutators = new MutatorRun(g.sim);
  g.stageIndex = save?.stageIndex ?? Math.max(0, (g.options.area ?? 1) - 1);
  g.mapOpen = false;
  g.souls = 0;
  g.finale = null;
  g.eventsSeen.clear();
  g.eventOpen = false;
  g.owed = null;
  g.regionKeys = save?.keys ?? 0;
  g.resolutionOpen = false;
  rollMap(g);
  if (save) {
    resumeArea(g, save);
  } else if (g.options.tomb) {
    g.stageIndex = TOMB_INDEX;
    g.node = null;
    g.stage = buildTomb(g);
  } else if (g.options.event) {
    goTo(g, columnAt(g), 0);
    // The party stands in the Event after the area, so its exits are the area's
    g.node = g.node && { ...g.node, inEvent: true };
    g.stage = buildStage(g, 'event');
  } else if (g.options.station) {
    g.stageIndex -= g.stageIndex % AREAS_PER_LAYER;
    g.node = null;
    // The phases before this one are finished, and gave a key each
    g.regionKeys = Math.max(g.regionKeys, phaseOf(g.stageIndex));
    g.stage = buildGuild(g);
  } else if (g.startsAtGuild) {
    g.node = null;
    g.stage = buildGuild(g);
  } else {
    goTo(g, columnAt(g), 0);
    g.stage = buildStage(g);
  }
  g.views = new Views();
  g.effects = new Effects(g.sim, g.views);
  // A Guild House save whose party is not a full one with a fighter (made
  // before the pick screen, or before the pick was confirmed) picks again: no
  // area was entered, so the partial party is dropped.
  const repick =
    !!save &&
    g.stage.kind === 'guild' &&
    save.stageIndex === 0 &&
    (save.mercs.length < PARTY_SIZE || !save.mercs.some((m) => FIGHTERS.includes(m.kind)));
  g.bearer = spawnParty(g.sim, g.stage, g.options.party ?? [], g.options.level);
  if (save) {
    g.bearer.hp = save.bearer.hp;
    g.bearer.mana = save.bearer.mana;
    for (const m of repick ? [] : save.mercs) {
      loadMerc(g.sim, m, g.stage.entrance.x, g.stage.entrance.z, startLives(g.sim));
    }
    carryParty(g.sim, g.stage);
    g.views.snap(g.sim);
  }
  g.starting =
    g.stage.kind === 'guild'
      ? rollStartingOffers(g.streams.get(1, Stream.Recruits), START_LEVEL)
      : [];
  // Only a new run opens on the title: a run placed at the Guild House
  // (`station`, as tests do) starts in it.
  g.title = !save && g.startsAtGuild;
  // Any other save skips the pick screen.
  g.picking = repick;
  g.hooks.onTitle?.(g.title, g.streams.seed);
  g.hooks.onPick?.(g.picking);
  enter(g);
  watchSim(g);
  g.slain = save?.slain ?? 0;
  g.souls = save?.souls ?? 0;
  g.over = false;
  g.ground = [];
  g.goFor();
  g.inventory = false;
  g.stationOpen = false;
  g.notice = null;
  g.hooks.onStation?.(false);
  // An offer open at the save opens again, and its fork room draws no more.
  g.offers = loadOffers(save?.offers ?? [], g.mercs());
  g.offeredAt = g.offers.length > 0 ? g.stageIndex : -1;
  g.spareLives = save?.spareLives ?? 0;
  g.livesOpen = g.spareLives > 0;
  g.hooks.onEvent?.(null);
  g.select(null);
  g.acc = 0;
  g.hooks.onInventory?.(false);
  g.itemsChanged();
}

/**
 * Rolls the run the setup screen chose, on a seed (a random one when blank)
 * and a rating, and opens the pick screen.
 */
export function begin(g: GameState, seed: string, rating: Rating): void {
  if (!g.title) {
    return;
  }
  const clean = normalizeSeed(seed);
  reset(g, null, clean === '' ? randomSeed() : clean, rating);
  g.title = false;
  g.picking = true;
  g.hooks.onTitle?.(false, g.streams.seed);
  g.hooks.onPick?.(true);
}

/** Leaves the pick screen for the title, before the party is confirmed. */
export function backToTitle(g: GameState): void {
  if (!g.picking) {
    return;
  }
  g.picking = false;
  g.title = true;
  g.hooks.onPick?.(false);
  g.hooks.onTitle?.(true, g.streams.seed);
}

/** A link that starts this run's seed, for another player. */
export function shareLink(g: GameState): string {
  const seed = encodeURIComponent(g.streams.seed);
  return `${location.origin}${location.pathname}?seed=${seed}${g.rating === DEFAULT_RATING ? '' : `&rating=${g.rating}`}`;
}
