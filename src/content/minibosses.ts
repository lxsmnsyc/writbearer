import type { Patch } from '../gen/stage';
import type Sim from '../sim/sim';
import type { Skill } from '../sim/skill';
import type { Modifier } from '../sim/stats';
import { Rank } from '../sim/types';
import type Unit from '../sim/unit';
import { spawnPlain } from '../game/spawn-steps/large';
import {
  CLOSE_RANKS,
  COLD_TIDE,
  HORN_BLINK,
  RALLY_CRY,
  TOLL,
  VIGIL_OF_KEEPERS,
  VOLLEY_OF_ARROWS,
} from './miniboss-skills';
import { type MonsterKind, spawnMonster } from './roster';

// Mini-bosses, from the bestiary, after Diablo 2's Bishibosh and
// Rakanishu: named monsters with a skill of their own, an escort and a gimmick.
// Each is built on a monster already in the game. A run meets each at most
// once.
//
// So far seven of the sixteen, those the monsters in the game can carry:
// the Bell-Ringer and the First Keeper in the Marches, the Shield-Oath, the
// Bone Quartermaster and the Horn of the Road on the Rift Road, the
// Drowned Cantor in the Undercroft and the Last Herald in the Sunken Crown.

export type MiniBossId =
  | 'bellRinger'
  | 'firstKeeper'
  | 'shieldOath'
  | 'boneQuartermaster'
  | 'hornOfTheRoad'
  | 'drownedCantor'
  | 'lastHerald';

export interface MiniBoss {
  id: MiniBossId;
  name: string;
  // The layer it is met in, from 0
  layer: number;
  // The monster it is built on, and those with it
  kind: MonsterKind;
  escort: MonsterKind[];
  // The skill it has in place of a fixed modifier
  skill: Skill;
  // What a captain's calls it makes, if it calls more to its side
  calls?: MonsterKind[];
  // Its gimmick, in a line, for its floor label and the log
  text: string;
}

export const MINI_BOSSES: Record<MiniBossId, MiniBoss> = {
  bellRinger: {
    id: 'bellRinger',
    name: 'The Bell-Ringer',
    layer: 0,
    kind: 'penitent',
    escort: ['penitent', 'penitent', 'penitent'],
    skill: TOLL,
    text: 'A Penitent with a hand bell. Every ten seconds it wakes the next pack.',
  },
  firstKeeper: {
    id: 'firstKeeper',
    name: 'The First Keeper',
    layer: 0,
    kind: 'penitent',
    escort: ['cantor', 'cantor', 'penitent', 'penitent'],
    skill: VIGIL_OF_KEEPERS,
    text: 'The oldest Penitent of the Marches. Its Vigil mends it only while its Cantors live.',
  },
  shieldOath: {
    id: 'shieldOath',
    name: 'The Shield-Oath',
    layer: 1,
    kind: 'hollowShieldbearer',
    escort: ['hollowShieldbearer', 'hollowShieldbearer', 'hollowSoldier', 'hollowSoldier'],
    skill: CLOSE_RANKS,
    text: 'A Shieldbearer that calls its pack to close ranks, for armor on all of them. Wait out the call, or use magic.',
  },
  boneQuartermaster: {
    id: 'boneQuartermaster',
    name: 'The Bone Quartermaster',
    layer: 1,
    kind: 'hollowArcher',
    escort: ['hollowArcher', 'hollowArcher', 'hollowSoldier', 'hollowSoldier'],
    skill: VOLLEY_OF_ARROWS,
    text: 'A Hollow Archer captain. Its volley of three arrows shows on the ground first. Barriers stop them.',
  },
  hornOfTheRoad: {
    id: 'hornOfTheRoad',
    name: 'The Horn of the Road',
    layer: 1,
    kind: 'hornBearer',
    escort: ['hollowSoldier', 'hollowSoldier', 'hollowSoldier'],
    skill: HORN_BLINK,
    text: 'A Horn-Bearer that runs from post to post. Each horn blown sends a pack. It blinks to the party.',
  },
  drownedCantor: {
    id: 'drownedCantor',
    name: 'The Drowned Cantor',
    layer: 2,
    kind: 'cantor',
    escort: ['penitent', 'penitent', 'penitent', 'husk', 'husk'],
    skill: COLD_TIDE,
    text: 'It sings, and the floor floods round it. The water slows the party until it is silenced.',
  },
  lastHerald: {
    id: 'lastHerald',
    name: 'The Last Herald',
    layer: 2,
    kind: 'hollowed',
    escort: ['hollowed', 'hollowed', 'hollowed'],
    skill: RALLY_CRY,
    calls: ['hollowed', 'hollowed'],
    text: 'The Crown’s last guard captain. It calls the dead from the ruins.',
  },
};

/** The mini-bosses a layer may hold. */
export const miniBossesOf = (layer: number): MiniBoss[] =>
  Object.values(MINI_BOSSES).filter((m) => m.layer === layer);

/** The mini-bosses built on a monster of an encounter's pair: it lands by its base monster alone. */
export const miniBossesBy = (kinds: readonly string[]): MiniBoss[] =>
  Object.values(MINI_BOSSES).filter((m) => kinds.includes(m.kind));

// A mini-boss is much stronger than its base monster (doc 18, "Sizes").
const MINI: Modifier[] = [
  { stat: 'maxHp', percent: 250 },
  { stat: 'atkMin', percent: 40 },
  { stat: 'atkMax', percent: 40 },
  { stat: 'armor', add: 20 },
];
// How far round it its escort stands
const ESCORT_RING = 1.4;

/**
 * A mini-boss and its escort, standing at a spot. The mini-boss is its base
 * monster's written stats with its bonus on top, at the elite rank; the
 * escort is written stats alone.
 */
export function spawnMiniBoss(
  sim: Sim,
  def: MiniBoss,
  x: number,
  z: number,
): { boss: Unit; escort: Unit[] } {
  // Neither it nor its escort is a large monster, whatever the kind
  const boss = spawnPlain(() =>
    spawnMonster(sim, def.kind, x, z, {
      rank: Rank.Elite,
      name: def.name,
      modifiers: MINI,
    }),
  );
  boss.named = true;
  const escort = def.escort.map((kind, i) => {
    const a = (i / def.escort.length) * Math.PI * 2;
    return spawnPlain(() =>
      spawnMonster(sim, kind, x + Math.cos(a) * ESCORT_RING, z + Math.sin(a) * ESCORT_RING),
    );
  });
  boss.skills.push(def.skill);
  if (def.calls) {
    boss.calls = def.calls;
  }
  return { boss, escort };
}

// The Drowned Cantor's flood: how often a pool rises, how big, how far from
// it, and how many at most
const FLOOD_EVERY = 6;
const FLOOD_R = 2.5;
const FLOOD_REACH = 7;
const FLOOD_MOST = 4;

/**
 * Mini-bosses' gimmicks that change the ground: the Drowned Cantor floods
 * the floor round it while it sings, and the water drains once it is dead.
 */
export class Floods {
  private readonly pools = new Map<Unit, { patches: Patch[]; clock: number }>();

  /** Works each Drowned Cantor in the fight, on the patches of its area. */
  update(sim: Sim, dt: number, patches: Patch[]): void {
    for (const u of sim.units) {
      if (u.name !== MINI_BOSSES.drownedCantor.name || !u.named) {
        continue;
      }
      let f = this.pools.get(u);
      if (!f) {
        f = { patches: [], clock: 0 };
        this.pools.set(u, f);
      }
      if (!u.alive) {
        for (const p of f.patches) {
          const i = patches.indexOf(p);
          if (i >= 0) {
            patches.splice(i, 1);
          }
        }
        f.patches.length = 0;
        continue;
      }
      if (!u.aware) {
        continue;
      }
      f.clock += dt;
      if (f.clock < FLOOD_EVERY || f.patches.length >= FLOOD_MOST) {
        continue;
      }
      f.clock = 0;
      const a = f.patches.length * 2.4;
      const d = FLOOD_REACH * (0.4 + 0.15 * f.patches.length);
      const at = sim.nav?.free(u.x + Math.cos(a) * d, u.z + Math.sin(a) * d) ?? u;
      const pool: Patch = { kind: 'water', x: at.x, z: at.z, r: FLOOD_R };
      f.patches.push(pool);
      patches.push(pool);
    }
  }
}
