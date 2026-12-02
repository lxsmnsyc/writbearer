// What the run hears from the simulation: heavy hits, deaths and kills.
import { EventPriority } from '../../core/event-emitter';
import { Stream } from '../../core/seed';
import { fellTurned } from '../../sim/control';
import { SimEvents } from '../../sim/events';
import { DamageFlags, DamagePriority, Rank, Side } from '../../sim/types';
import type Unit from '../../sim/unit';
import { gainShare } from '../../sim/progress';
import { rollCards, rollDrops, rollSetPiece, rollUnique } from '../../gen/loot';
import { gather, materialsFrom } from '../../content/materials';
import { countWeaponUse, survivePhase } from '../../content/jobs/sellsword/upgrades';
import { AREAS_PER_LAYER, itemLevel } from '../../gen/layers';
import { applySets } from '../../content/sets';
import { takeKillShare } from '../spawn-steps/xp';
import type GameState from './state';
import { endRun } from './saving';
import watchTheft from './theft';

// Impact: hits at least this heavy freeze the world briefly and shake it.
const HEAVY_HIT = 14;
const HIT_STOP = 0.06;
const MAX_SHAKE = 3;

// Hangs the run's listeners on a fresh sim.
export default function watchSim(g: GameState): void {
  // Spells that cost gold, such as Bribe, pay from the pack.
  g.sim.purse = {
    get gold() {
      return g.pack.gold;
    },
    set gold(value: number) {
      g.pack.gold = value;
    },
  };
  watchTheft(g);
  // Run-long counts: the phases each Sellsword survives, and how long it
  // fights with each kind of weapon.
  let phase: number | null = null;
  g.sim.on(SimEvents.Tick, EventPriority.Post, (event) => {
    const now = Math.floor(g.stageIndex / AREAS_PER_LAYER);
    if (phase !== null && now > phase) {
      survivePhase(g.sim);
    }
    phase = now;
    countWeaponUse(g.sim, event.dt);
  });
  g.sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    if (event.target === g.bearer && event.value > 0) {
      g.bonus?.hurt();
    }
    if (event.value < HEAVY_HIT || event.flags & DamageFlags.DoT) {
      return;
    }
    g.hitStop = Math.max(g.hitStop, HIT_STOP);
    g.shake = Math.max(g.shake, Math.min(MAX_SHAKE, event.value / 12));
  });
  // A merc that rises puts its set pieces back into the count.
  g.sim.on(SimEvents.UnitRevived, EventPriority.Post, () => {
    applySets(g.sim);
  });
  g.sim.on(SimEvents.UnitDies, EventPriority.Post, (event) => {
    // The key to a Labyrinth's hall falls where its bearer dies.
    if (event.source.bearsKey) {
      const { x, z } = event.source;
      g.stage.props.push({ kind: 'key', x, z, seed: 0.5 });
      g.say(
        g.stage.vault
          ? 'The vault’s key falls from the dead.'
          : 'The key to the hall falls from the dead.',
      );
    }
    // A broken horn post is no kill: it pays nothing and drops nothing.
    if (event.source.side === Side.Monster && !event.source.still && !fellTurned(event.source)) {
      g.slain++;
      g.compendium.beat(event.source.kind);
      shareXp(g, event.source);
      g.scatter(
        [
          ...rollDrops(
            g.streams.get(1, Stream.Loot),
            lootLevel(g),
            event.source.rank,
            event.source.bounty,
            g.sim,
            purseLevel(g, event.source),
          ),
          ...rollCards(g.streams.get(1, Stream.Loot), event.source.kind, event.source.rank),
          ...[
            rollUnique(g.streams.get(1, Stream.Loot), lootLevel(g), event.source.rank),
            rollSetPiece(g.streams.get(1, Stream.Loot), lootLevel(g), event.source.rank),
          ].filter((i) => i !== null),
        ],
        event.source,
      );
      gather(g.pack.materials, materialsFrom(g.streams.get(1, Stream.Loot), event.source));
    }
    // A merc's death takes its set pieces out of the count.
    if (event.source.side === Side.Party) {
      applySets(g.sim);
    }
    if (event.source === g.bearer) {
      g.over = true;
      endRun(g, 'fallen');
    } else if (event.source.side === Side.Party) {
      // Every fall feeds the Creditor a soul, with a life to stand up with or
      // without, and counts against the bonuses for no merc down.
      g.souls++;
      g.bonus?.lost();
      g.labyrinthGold?.lost();
    } else if (event.source.side === Side.Ward) {
      const left = g.sim.living(Side.Ward).length;
      g.say(`A refugee falls. ${left} ${left === 1 ? 'is' : 'are'} left.`);
    }
  });
}

/**
 * The item level of every item dropped or found in a chest in the area
 * the party is in: the fight area's level, whatever dropped it.
 */
export function lootLevel(g: Pick<GameState, 'stageIndex'>): number {
  return itemLevel(g.stageIndex);
}

// The level of a monster's gold and potions: the area's, and a level more
// for a boss or a mini-boss
export function purseLevel(g: Pick<GameState, 'stageIndex'>, monster: Unit): number {
  return itemLevel(g.stageIndex) + (monster.rank === Rank.Boss || monster.named ? 1 : 0);
}

// A kill's experience: the kill's share of a level, to every living merc
function shareXp(g: GameState, monster: Unit): void {
  const share = takeKillShare(monster);
  if (share <= 0) {
    return;
  }
  for (const m of g.mercs()) {
    if (m.alive && gainShare(m, share) > 0) {
      g.effects.levelUp(m);
      g.hooks.onChange?.();
    }
  }
}
