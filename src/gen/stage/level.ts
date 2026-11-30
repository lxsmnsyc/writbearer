// The level of an area's monsters.

/** The level of a stage's monsters: low near the surface, one more each stage. */
export const monsterLevel = (index: number): number => 2 + index;

export default monsterLevel;
