import { type Skill, Targeting } from '../sim/skill';
import { Morale, moraleOf } from '../sim/morale';
import type Sim from '../sim/sim';
import { strike } from '../sim/sim';
import { DREAD } from '../sim/statuses';
import { DamageFlags, Side } from '../sim/types';
import type Unit from '../sim/unit';
import { spawnMonster } from './roster';

// The end of the run, from the lore: the seal breaks at the tomb, and the
// bearer becomes the Creditor. The mercs fight it on their own.

// The most the souls add to the Creditor's health and damage, in percent,
// and how much of the rest each soul leaves.
export const SOUL_CAP = 60;
export const SOUL_KEEP = 0.96;

/**
 * The percent the Creditor's health and damage grow by for `souls` souls:
 * 60% x (1 - 0.96^souls). The first soul adds about 2.4%, 10 add 20%, and no
 * run passes 60%.
 */
export function soulShare(souls: number): number {
  return SOUL_CAP * (1 - SOUL_KEEP ** souls);
}

const COLLECT_RADIUS = 3;
const COLLECT_RATIO = 160;
const COLLECT_DREAD = 30;

const near = (u: Unit): Unit[] =>
  u.sim.living(Side.Party).filter((p) => u.distanceTo(p) <= COLLECT_RADIUS);

/**
 * The Creditor collects: an Occult blast around it, for 160% damage to
 * every merc within 3 tiles, with Dread building up in each.
 */
export const COLLECT: Skill = {
  id: 'collect',
  name: 'Collect',
  describe: () =>
    `An Occult blast around it for ${COLLECT_RATIO}% damage, with Dread, to every merc within ${COLLECT_RADIUS} tiles.`,
  cost: 30,
  cooldown: 9,
  windup: 1.6,
  recovery: 0.5,
  targeting: Targeting.Self,
  wants(u) {
    return near(u).length >= 2 || (near(u).length >= 1 && u.hp < u.derived.maxHp * 0.5);
  },
  elite() {
    return false;
  },
  release(u) {
    for (const p of near(u)) {
      strike(u, p, {
        ratio: COLLECT_RATIO,
        flags: DamageFlags.Skill,
        buildup: [{ status: DREAD, amount: COLLECT_DREAD }],
      });
    }
  },
};

/** Who stands where once the seal breaks. */
export interface Reveal {
  creditor: Unit;
  // Cowardly mercs whose nerve broke, gone from the fight
  fled: Unit[];
}

/**
 * The seal breaks. The bearer becomes the Creditor, with its fixed stats
 * and a share more for the souls the run fed it. No fallen merc is raised; a
 * Cowardly merc with low or broken morale runs. The living
 * fight on, with the orders and gear they were given; orders that guard the
 * bearer have nothing left to guard.
 */
export function reveal(sim: Sim, bearer: Unit, souls: number): Reveal {
  const creditor = spawnMonster(sim, 'creditor', bearer.x, bearer.z);
  creditor.angle = bearer.angle;
  const share = soulShare(souls);
  creditor.setBonus('souls', [
    { stat: 'maxHp', percent: share },
    { stat: 'atkMin', percent: share },
    { stat: 'atkMax', percent: share },
  ]);
  creditor.hp = creditor.derived.maxHp;
  creditor.mana = creditor.derived.maxMana;
  creditor.skills.push(COLLECT);
  creditor.aware = true;

  bearer.alive = false;
  sim.units.delete(bearer);
  sim.bearer = null;

  const mercs = [...sim.units].filter((u) => u.side === Side.Party);
  const fled = mercs.filter(
    (m) => m.alive && m.traits.includes('cowardly') && moraleOf(m) <= Morale.Low,
  );
  for (const m of fled) {
    sim.units.delete(m);
  }
  // A fallen merc is not raised and stays on the party's side. One with a
  // life stands up after its wait as anywhere else; one with none stays down
  // for the rest of the fight.
  return { creditor, fled };
}
