// The Guild House's three posts, the item merchant, the market stall and the
// vault, which open their panel when clicked, from anywhere in the house.
import type { Spot } from '../../sim/nav';
import type GameState from './state';

export type PostKind = 'merchant' | 'town' | 'station';

// How near a click must land to a post, in tiles, to open it
export const POST_PICK = 2.2;

/** The posts the stage has, with where each stands. */
export function postsOf(g: GameState): { kind: PostKind; at: Spot }[] {
  const posts: { kind: PostKind; at: Spot }[] = [];
  const { merchant, town, station } = g.stage;
  if (merchant) {
    posts.push({ kind: 'merchant', at: merchant });
  }
  if (town) {
    posts.push({ kind: 'town', at: town });
  }
  if (station) {
    posts.push({ kind: 'station', at: station });
  }
  return posts;
}

/** The post nearest to a floor point, within a click's reach, if any. */
export function postNear(g: GameState, x: number, z: number): { kind: PostKind; at: Spot } | null {
  let best: { kind: PostKind; at: Spot } | null = null;
  let bestDistance = POST_PICK;
  for (const post of postsOf(g)) {
    const d = Math.hypot(post.at.x - x, post.at.z - z);
    if (d <= bestDistance) {
      best = post;
      bestDistance = d;
    }
  }
  return best;
}

/** The post under a point on the screen, if any. */
export function postAt(
  g: GameState,
  clientX: number,
  clientY: number,
): { kind: PostKind; at: Spot } | null {
  const p = g.renderer.unproject(clientX, clientY);
  return postNear(g, p.x, p.z);
}

/** Opens a post's panel. The bearer stops, and the game pauses. */
export function openPost(g: GameState, kind: PostKind): void {
  if (g.paused || g.over || g.finale) {
    return;
  }
  g.keys.clear();
  g.bearer.order = null;
  g.goFor({});
  g.hoverPost = null;
  if (kind === 'merchant') {
    g.merchantOpen = true;
    g.hooks.onMerchant?.(true);
  } else if (kind === 'town') {
    g.townOpen = true;
    g.hooks.onTown?.(true);
  } else {
    g.stationOpen = true;
    g.hooks.onStation?.(true);
  }
}

/** Handles a click on a post: opens it. Returns whether a post took the click. */
export function clickPost(g: GameState, clientX: number, clientY: number): boolean {
  const post = postAt(g, clientX, clientY);
  if (!post) {
    return false;
  }
  openPost(g, post.kind);
  return true;
}
