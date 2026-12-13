import type { BaseEvent } from '../../core/event-emitter';
import type {
  StatusEvent,
  UnitDamageEvent,
  UnitHealEvent,
  UnitSkillWindupEvent,
} from '../../sim/events';
import type { ItemAbility } from '../../sim/item';
import { HEXED, SLOWED, STUN } from '../../sim/statuses';
import { DamageFlags, DamageKind } from '../../sim/types';
import { alliesWithin, fillBar, foesAround } from './near';

type Passive = Extract<ItemAbility, { kind: 'passive' }>;

// The runner passes the event that set the proc off; each script checks its kind by id.
const isDamage = (e: BaseEvent): e is UnitDamageEvent => e.id === 'UnitDamage';
const isHeal = (e: BaseEvent): e is UnitHealEvent => e.id === 'UnitHeal';
const isWindup = (e: BaseEvent): e is UnitSkillWindupEvent => e.id === 'UnitSkillWindup';
const isStatus = (e: BaseEvent): e is StatusEvent => e.id === 'StatusApplied';

// An extra hit of a proc never counts as a basic attack or a spell, so it sets off no proc.
// Pierce because the original hit already met the defense; Sure so a physical share cannot miss.
const EXTRA = DamageFlags.AoE | DamageFlags.Pierce | DamageFlags.Sure;
// A reflected hit sets off nothing and ignores the attacker's armor but not its flat defense.
const REFLECT = DamageFlags.Reflected | DamageFlags.Pierce | DamageFlags.Sure | DamageFlags.Flank;

const CLEAVE_SHARE = 0.3;
const ARC_SHARE = 0.3;
const ECHO_SHARE = 0.3;
const BRIAR_SHARE = 0.25;
const LAST_OATH_SHARE = 0.25;

/** Hymnal. A heal spell the wearer casts also heals the most hurt other ally within 4 tiles for 30% of it. */
export const ECHO: Passive = {
  kind: 'passive',
  id: 'echo',
  name: 'Echo',
  describe: 'A heal spell also heals the most hurt other ally within 4 tiles for 30% of it.',
  trigger: 'healCast',
  chance: 1,
  cooldown: 4,
  fire(unit, event) {
    if (!isHeal(event)) {
      return;
    }
    const heal = event;
    let best = null;
    let bestShare = 1;
    for (const ally of alliesWithin(unit, 4)) {
      const share = ally.hp / ally.derived.maxHp;
      if (ally !== unit && share < bestShare) {
        best = ally;
        bestShare = share;
      }
    }
    if (best) {
      unit.heal(best, heal.value * ECHO_SHARE);
    }
  },
};

/** Reaver's Fang. A melee basic attack hits foes within 1.5 tiles of the target for 30% of the hit. */
export const CLEAVE: Passive = {
  kind: 'passive',
  id: 'cleave',
  name: 'Cleave',
  describe: 'A melee attack hits foes within 1.5 tiles of the target for 30% of the hit.',
  trigger: 'attackHit',
  chance: 1,
  cooldown: 0,
  melee: true,
  fire(unit, event) {
    if (!isDamage(event)) {
      return;
    }
    const hit = event;
    const fixed = Math.round(hit.value * CLEAVE_SHARE);
    if (fixed <= 0) {
      return;
    }
    for (const foe of foesAround(unit, hit.target, 1.5)) {
      unit.hit(foe, {
        kind: DamageKind.Physical,
        range: hit.range,
        element: hit.element,
        fixed,
        flags: EXTRA,
      });
    }
  },
};

/** Executioner's Edge. A basic attack has a 15% chance to fill the target's stun bar. */
export const BASH: Passive = {
  kind: 'passive',
  id: 'bash',
  name: 'Bash',
  describe: 'A basic attack has a 15% chance to fill the target stun bar, once per 2 seconds.',
  trigger: 'attackHit',
  chance: 0.15,
  cooldown: 2,
  fire(unit, event) {
    if (isDamage(event)) {
      fillBar(event.target, STUN, unit, 1);
    }
  },
};

/** Briar Plate. A foe that damages the wearer takes 25% of it back, as the same kind of damage. */
export const BRIAR_RETURN: Passive = {
  kind: 'passive',
  id: 'briarReturn',
  name: 'Briar Return',
  describe: 'The attacker takes 25% of the damage taken, as the same kind of damage.',
  trigger: 'attacked',
  chance: 1,
  cooldown: 0,
  fire(unit, event) {
    if (!isDamage(event)) {
      return;
    }
    const hit = event;
    const fixed = Math.round(hit.value * BRIAR_SHARE);
    if (fixed > 0 && hit.source.alive) {
      unit.hit(hit.source, {
        kind: hit.kind,
        range: hit.range,
        element: hit.element,
        fixed,
        flags: REFLECT,
      });
    }
  },
};

/** Oath Ring. Falling below 30% health heals the wearer for 25% of max health, once per minute. */
export const LAST_OATH: Passive = {
  kind: 'passive',
  id: 'lastOath',
  name: 'Last Oath',
  describe: 'Below 30% health, heals the wearer for 25% of max health. Once per 60 seconds.',
  trigger: 'lowHealth',
  below: 0.3,
  chance: 1,
  cooldown: 60,
  fire(unit) {
    unit.heal(unit, unit.derived.maxHp * LAST_OATH_SHARE);
  },
};

/** Sorcerer's Crown. A spell hit has a 25% chance to jump to 2 other foes within 4 tiles for 30%, as magic. */
export const ARC: Passive = {
  kind: 'passive',
  id: 'arc',
  name: 'Arc',
  describe:
    'A spell hit may jump to 2 other foes within 4 tiles for 30% of the hit as magic damage.',
  trigger: 'spellHit',
  chance: 0.25,
  cooldown: 2,
  fire(unit, event) {
    if (!isDamage(event)) {
      return;
    }
    const hit = event;
    const fixed = Math.round(hit.value * ARC_SHARE);
    if (fixed <= 0) {
      return;
    }
    for (const foe of foesAround(unit, hit.target, 4).slice(0, 2)) {
      unit.hit(foe, { kind: DamageKind.Magical, element: hit.element, fixed, flags: EXTRA });
    }
  },
};

/** Hourglass. Starting a spell has a 15% chance to reset that spell's cooldown. */
export const REWIND: Passive = {
  kind: 'passive',
  id: 'rewind',
  name: 'Rewind',
  describe: 'Starting a spell has a 15% chance to reset its cooldown, once per 8 seconds.',
  trigger: 'windup',
  chance: 0.15,
  cooldown: 8,
  fire(unit, event) {
    if (isWindup(event)) {
      unit.skillCooldowns.set(event.skill.id, 0);
    }
  },
};

/** Binder's Chain. A basic attack has a 25% chance to fill half the target's slowed bar. */
export const MAIM: Passive = {
  kind: 'passive',
  id: 'maim',
  name: 'Maim',
  describe: 'A basic attack has a 25% chance to fill half the target slowed bar.',
  trigger: 'attackHit',
  chance: 0.25,
  cooldown: 0,
  fire(unit, event) {
    if (isDamage(event)) {
      fillBar(event.target, SLOWED, unit, 0.5);
    }
  },
};

/** Hexing Lens. A control status from the wearer starts on a foe: it takes 15% more damage for 4 s. */
export const HEX_MARK: Passive = {
  kind: 'passive',
  id: 'hexMark',
  name: 'Hex Mark',
  describe: 'A foe afflicted by the wearer takes 15% more damage from every source for 4 seconds.',
  trigger: 'controlApplied',
  chance: 1,
  cooldown: 4,
  fire(unit, event) {
    if (isStatus(event)) {
      event.status.unit.addStatus(HEXED, unit);
    }
  },
};
