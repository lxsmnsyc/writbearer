// Saving the run as it stands, and ending it.
import type { Ending } from '../compendium';
import { type RunSave, SAVE_VERSION, deleteSave, saveItem, saveMerc, writeSave } from '../save';
import { freeControlled } from '../../sim/control';
import { DEFAULT_RATING } from '../rating';
import type GameState from './state';

/** The run as it stands, for the save. Taken on entering an area. */
export function snapshot(g: GameState): RunSave {
  freeControlled(g.sim);
  const e = g.encounter;
  return {
    version: SAVE_VERSION,
    seed: g.streams.seed,
    streams: g.streams.save(),
    stageIndex: g.stageIndex,
    node: g.node && { ...g.node },
    path: g.path.map((p) => ({ ...p })),
    stage: structuredClone(g.stage),
    event: e && { id: e.def.id, state: e.state },
    eventsSeen: [...g.eventsSeen],
    souls: g.souls,
    slain: g.slain,
    bearer: { hp: g.bearer.hp, mana: g.bearer.mana },
    mercs: g.mercs().map((m) => saveMerc(m)),
    gold: g.pack.gold,
    pack: g.pack.items.map((i) => saveItem(i)),
    vault: g.vault.items.map((i) => saveItem(i)),
    standing: g.director.standing,
    miniBosses: [...g.metMiniBosses],
    ...(g.rating === DEFAULT_RATING ? {} : { rating: g.rating }),
    ...(g.spareLives > 0 ? { spareLives: g.spareLives } : {}),
    ...(g.regionKeys > 0 ? { keys: g.regionKeys } : {}),
    ...(g.offers.length > 0 ? { offers: structuredClone(g.offers) } : {}),
  };
}

// Writes the run as it stands at this area's entrance.
export function persist(g: GameState): void {
  if (g.saving && !g.over) {
    writeSave(snapshot(g));
  }
}

// The run is over, won or lost: its save goes with it, and the
// compendium notes how it ended.
export function endRun(g: GameState, ending: Ending): void {
  if (g.saving) {
    deleteSave();
  }
  g.compendium.end(ending, g.rating);
}
