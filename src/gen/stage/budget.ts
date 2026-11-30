// The threat budget of an area.

// What an elite costs from the budget, on top of its kind
export const ELITE_THREAT = 6;

// An elite leads the lair's pack from this stage on.
export const ELITE_FROM = 4;
export const BUDGET_BASE = 24;
export const BUDGET_STEP = 6;
export const ELITE_BUDGET = 1.4;

/**
 * The threat an area's monsters add up to: much more than a few small packs,
 * so the field can swarm, and more each area. An Elite area holds more.
 */
export function areaBudget(index: number, elite: boolean, scale = 1): number {
  return (BUDGET_BASE + index * BUDGET_STEP) * (elite ? ELITE_BUDGET : 1) * scale;
}
