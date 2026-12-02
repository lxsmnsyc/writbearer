import { EventPriority } from '../../../core/event-emitter';
import { Hunt } from '../../../sim/ai';
import { SimEvents } from '../../../sim/events';
import { ItemType } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import { strike } from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { BLEED } from '../../../sim/statuses';
import { DamageFlags, Race, Range, Side } from '../../../sim/types';
import { warn } from '../../../sim/warning';
import { aimAt, lineEndAtWall, seesAcross } from '../aim';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const CLEAVER_LENGTH = 5;
const CLEAVER_WIDTH = 1.2;
const CLEAVER_WARN = 1;
const CLEAVER_RATIO = 110;
const CLEAVER_COOLDOWN = 8;
const BLEED_TIME = 4;
// Percent of max health lost each second
const BLEED_POWER = 2;

const WATCHED = new WeakSet<Sim>();

// The bleeding the Butcher gave ends with him
function watch(sim: Sim): void {
  if (WATCHED.has(sim)) {
    return;
  }
  WATCHED.add(sim);
  sim.on(SimEvents.UnitDies, EventPriority.Post, (event) => {
    if (event.source.kind !== 'hollowedButcher') {
      return;
    }
    for (const m of sim.units) {
      if (m.statuses.get(BLEED.id)?.source === event.source) {
        m.removeStatus(BLEED.id);
      }
    }
  });
}

/**
 * Hollowed Butcher. Throws a cleaver along a 5 tile line, shown first.
 * Whoever it hits bleeds.
 */
export const CLEAVER: Skill = {
  id: 'butcherCleaver',
  name: 'Cleaver',
  describe: () =>
    `Throws a cleaver along a ${CLEAVER_LENGTH} tile line, shown ${CLEAVER_WARN} second first. Whoever it hits bleeds for ${BLEED_TIME} seconds.`,
  cost: 0,
  cooldown: CLEAVER_COOLDOWN,
  windup: 0.4,
  recovery: 0.5,
  targeting: Targeting.Enemy,
  wants(u, target) {
    const at = aimAt(u, target);
    return at !== null && at.alive && u.distanceTo(at) <= CLEAVER_LENGTH && seesAcross(u, at);
  },
  elite() {
    return false;
  },
  release(u, target, sim) {
    // Step 1: aim at the bearer while it lives, else the current target
    const at = aimAt(u, target);
    if (!at) {
      return;
    }
    u.face(at);
    watch(sim);
    // Step 2: show the line, then strike whoever stands on it
    warn(sim, {
      x: u.x,
      z: u.z,
      shape: { kind: 'line', ...lineEndAtWall(u, at, CLEAVER_LENGTH), width: CLEAVER_WIDTH },
      windup: CLEAVER_WARN,
      spare: Side.Monster,
      source: u,
      strike: (v) => {
        strike(u, v, {
          ratio: CLEAVER_RATIO,
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
        // Step 3: the cut bleeds
        v.addStatus(BLEED, u, BLEED_TIME, BLEED_POWER);
      },
    });
  },
};

// One of the first Hollowed, a butcher still in his apron, a cleaver in hand.
// Phase 3, large: the Hollowed Market.
const HOLLOWED_BUTCHER: MonsterDef = {
  kind: 'hollowedButcher',
  name: 'Hollowed Butcher',
  phase: 2,
  size: 'large',
  faction: 'hollowed',
  template: fixedStats(
    { hp: 2100, attack: [118, 140], armor: 80, accuracy: 37, evasion: 25 },
    {
      name: 'Hollowed Butcher',
      range: Range.Melee,
      kit: { reach: 1.4, interval: 2, hitAt: 0.6, moveSpeed: 1.7, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Bearer,
      skills: [CLEAVER],
    },
  ),
  threat: 8,
  card: monsterCard('hollowedButcher', 'Hollowed Butcher', 3, {
    fits: [ItemType.Weapon],
    describe: '+6 STR.',
    modifiers: [{ base: 'str', add: 6 }],
  }),
  bestiary: {
    who: 'A butcher of the market who was Hollowed at his block, and kept his cleaver.',
    how: 'Throws a cleaver at the bearer along a 5 tile line, shown 1 second first. Whoever it hits bleeds for 4 seconds. Step off the line.',
  },
  icon: 'hollowSoldier',
};

export default HOLLOWED_BUTCHER;
