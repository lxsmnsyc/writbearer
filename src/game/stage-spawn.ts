import RNG from '../core/rng';
import { giveAffixes } from '../content/affixes';
import { spawnBoss } from '../content/bosses';
import { MINI_BOSSES, spawnMiniBoss } from '../content/minibosses';
import { spawnDisguisedAssassin, spawnMonster, spawnRefugee } from '../content/roster';
import { type Stage, monsterLevel } from '../gen/stage';
import { phaseOf } from '../gen/layers';
import type Sim from '../sim/sim';
import type Unit from '../sim/unit';
import { spawnTagged } from './area-spawn';
import { followersOf } from './captains';

// How far apart a pack's monsters stand, and the turn between each, as a
// sunflower's seeds
const PACK_SPACING = 0.75;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

// Of every four Escorts, one hides an assassin among its refugees. Which
// refugee it is comes from a stream seeded by the stage, so the same seed
// always gives the same Escort. Returns its index, or -1.
const ASSASSIN_CHANCE = 0.25;

export function assassinAmong(stage: Stage, count: number): number {
  if (count === 0) {
    return -1;
  }
  const rng = new RNG(
    Math.imul(stage.index + 1, 0x9e3779b1) ^
      Math.imul(Math.round(stage.entrance.z * 100) + 7, 0x85ebca6b) ^
      Math.imul(stage.width * 31 + stage.depth, 0xc2b2ae35),
  );
  return rng.chance(ASSASSIN_CHANCE) ? rng.int(0, count - 1) : -1;
}

// Spawns a stage's packs, and its boss a level above them.
export function spawnStage(sim: Sim, stage: Stage): Unit | null {
  for (const pack of stage.packs) {
    // A mini-boss stands a level above the area's monsters, with its escort.
    if (pack.mini) {
      const def = MINI_BOSSES[pack.mini];
      let boss!: Unit;
      spawnTagged(
        'placed',
        () => {
          boss = spawnMiniBoss(sim, def, monsterLevel(stage.index) + 1, pack.x, pack.z).boss;
          return boss;
        },
        { pack },
      );
      boss.marked = pack.marked === 0;
      boss.bearsKey = pack.key === 0;
      continue;
    }
    const units: Unit[] = [];
    pack.kinds.forEach((kind, i) => {
      // Spread over a disc, the leader in the middle and the rest round it,
      // so a big pack stands as a crowd and not a heap.
      const a = i * GOLDEN_ANGLE;
      const r = PACK_SPACING * Math.sqrt(i);
      const x = pack.x + Math.cos(a) * r;
      const z = pack.z + Math.sin(a) * r;
      const u = spawnTagged(
        'placed',
        () => spawnMonster(sim, kind, monsterLevel(stage.index), x, z, { elite: i === pack.elite }),
        { pack, index: i },
      );
      u.marked = i === pack.marked;
      u.bearsKey = i === pack.key;
      if (i === pack.captain) {
        u.calls = followersOf(pack, stage.biome);
      }
      units.push(u);
    });
    const leader = units.at(pack.elite);
    if (leader && pack.affixes) {
      giveAffixes(
        sim,
        leader,
        units.filter((u) => u !== leader),
        pack.affixes,
      );
    }
  }
  // Horn posts stand where they were laid, doing nothing but standing.
  for (const p of stage.posts ?? []) {
    const post = spawnTagged('placed', () =>
      spawnMonster(sim, 'hornPost', monsterLevel(stage.index), p.x, p.z),
    );
    post.still = true;
    post.aware = true;
  }
  // An Escort's refugees wait by the entrance, as hardy as the area is deep.
  const refugees = stage.refugees ?? [];
  const assassin = assassinAmong(stage, refugees.length);
  refugees.forEach((r, i) => {
    const spawnOne = i === assassin ? spawnDisguisedAssassin : spawnRefugee;
    spawnOne(sim, monsterLevel(stage.index), r.x, r.z);
  });
  // A boss has fixed stats; endless scales it by its own phase's multiplier.
  const at = stage.boss;
  return at
    ? spawnTagged('placed', () =>
        spawnBoss(sim, stage.biome, at.x, at.z, stage.bossId, phaseOf(stage.index)),
      )
    : null;
}
