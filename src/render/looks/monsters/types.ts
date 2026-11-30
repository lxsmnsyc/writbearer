import type { Kind, Palette, Part, Projected, RigUnit, Skeleton, V3 } from '../../rig';

/**
 * What a look's `draw` is given: the figure's paper pieces so far, before
 * they are sorted back to front, and what it needs to add one.
 */
export interface RigParts {
  // Push the added shape here. Its `depth` places it among the others.
  parts: Part[];
  // Local figure space to the screen
  proj: (p: V3) => Projected;
  // The base figure's joints. A crawler base is not drawn from them: use `proj` directly.
  sk: Skeleton;
  C: Palette;
  // The paper color of the figure, white while it flashes
  color: string;
  flash: boolean;
}

/**
 * How a new monster is drawn: a built figure as its base, plus one shape.
 * One entry per kind in a group file under src/render/looks/monsters,
 * registered in MONSTER_LOOKS. The base is a figure drawn from a skeleton or
 * a crawler; hornPost and drownedBell are drawn apart and cannot be a base.
 * Group files import only types from '../../rig': rig reads the registry while
 * it loads, so a runtime import of it makes a cycle that crashes at load. Take
 * runtime helpers from '../../draw' or from the `RigParts` argument.
 */
export interface MonsterLook {
  // The built figure it is drawn on (doc 13 "Art for the pairs", "Built on")
  base: Kind;
  // Drawn size before the large factor
  size: number;
  // Where in its drawn attack (0 to 1) the blow lands
  hitFraction: number;
  // A palette key, when not the base's. Skeleton bases only: a crawler body is C.monster.
  paper?: keyof Palette;
  // The one added shape
  draw?: (parts: RigParts, u: RigUnit, time: number) => void;
}
