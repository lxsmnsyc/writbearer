// Helpers job modules call from their upgrades. This module must not import
// the job registry (src/content/jobs): builds.ts does, and a job module that
// imported builds.ts would close an import cycle.
import { SimEvents } from './events';
import { Targeting } from './skill';
import { forbids } from './targeting';
import type Unit from './unit';

/**
 * An entry of `unit.upgrades` is an upgrade id, which counts 1, or `id*w`,
 * a part of a pick that counts `w` (a rarity's x1.5 saves as `id` and `id*0.5`).
 */
export function splitHeld(entry: string): { id: string; weight: number } {
  const at = entry.lastIndexOf('*');
  const weight = at > 0 ? Number(entry.slice(at + 1)) : Number.NaN;
  if (Number.isFinite(weight) && weight > 0) {
    return { id: entry.slice(0, at), weight };
  }
  return { id: entry, weight: 1 };
}

/** How many of an upgrade the unit holds, 0 if none. A card above x1 holds a part more. */
export function countOf(unit: Unit, upgrade: string): number {
  let n = 0;
  for (const ids of unit.upgrades.values()) {
    for (const entry of ids) {
      const held = splitHeld(entry);
      if (held.id === upgrade) {
        n += held.weight;
      }
    }
  }
  return n;
}

// The spells of each unit inside a linked release now, so a link back to
// a spell still releasing does not recurse.
const LINKING = new WeakMap<Unit, Set<string>>();

/**
 * Fires one of the unit's spells for a link covenant: free, at the
 * spell's own rank, with every line it holds. It spends no mana, starts no
 * cooldown and does not stop the cast in progress. It emits only
 * `UnitSkillRelease`, at once: there is no windup.
 *
 * The target is `target`, else the spell's own `aim`, else whom the unit
 * fights. Returns false when nothing fired: the unit is dead, the spell is
 * not one of its 4, the aim found nobody, the rules forbid the target, or
 * the spell is already inside a linked release of this unit.
 */
export function castLinked(unit: Unit, spell: string, target: Unit | null = null): boolean {
  const base = unit.spells.find((s) => s.id === spell);
  const busy = LINKING.get(unit) ?? new Set<string>();
  if (!unit.alive || !base || busy.has(spell)) {
    return false;
  }
  // unit.skills holds the spell with every line applied, at its own rank.
  const skill = unit.skills.find((s) => s.id === spell) ?? base;
  // Aim as the AI would, when the caller names nobody.
  const aimed = target ?? (skill.aim ? skill.aim(unit, unit.sim) : unit.target);
  if (skill.aim && !aimed) {
    return false;
  }
  if (skill.targeting === Targeting.Enemy && aimed && forbids(unit, aimed)) {
    return false;
  }
  // Release at once, marked so a link back to this spell is refused.
  busy.add(spell);
  LINKING.set(unit, busy);
  try {
    unit.sim.emit(SimEvents.UnitSkillRelease, {
      id: 'UnitSkillRelease',
      disabled: false,
      source: unit,
      skill,
      target: aimed,
    });
  } finally {
    busy.delete(spell);
  }
  return true;
}

/** Whether a spell of the unit is releasing now through `castLinked`. */
export const isLinkedCast = (unit: Unit, spell: string): boolean =>
  LINKING.get(unit)?.has(spell) === true;
