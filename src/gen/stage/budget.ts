// The threat budget of an area.
import { columnOf } from '../layers';

// What an elite costs from the budget, on top of its kind
export const ELITE_THREAT = 6;

// An elite leads the lair's pack from this column of a phase on.
export const ELITE_FROM = 4;
export const BUDGET_BASE = 24;
export const BUDGET_STEP = 6;
export const ELITE_BUDGET = 1.4;

/**
 * The threat an area's monsters add up to: 24 in column 1, 6 more each column,
 * so 60 in column 7, and again from 24 in each phase. An Elite area holds
 * more. Takes the area's index in the run and reads its column.
 */
export function areaBudget(index: number, elite: boolean, scale = 1): number {
  return (BUDGET_BASE + (columnOf(index) - 1) * BUDGET_STEP) * (elite ? ELITE_BUDGET : 1) * scale;
}

/** Whether the lair's large monster is an elite: from column 4 of a phase, or in an Elite area. */
export const leadsElite = (index: number, elite: boolean): boolean =>
  elite || columnOf(index) >= ELITE_FROM;
