import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A hood over the head and a great axe held in the right hand, taller than the hand
function drawKeeper({ parts, proj, sk, C, flash }: RigParts): void {
  const ink = C.ink;
  const cloth = flash ? '#ffffff' : C.cloth;
  const steel = flash ? '#ffffff' : C.bone;
  // The hood: a point over the head
  const top = proj([sk.head[0], sk.head[1], sk.head[2] + 12]);
  const left = proj([sk.head[0], sk.head[1] - 7, sk.head[2] - 4]);
  const right = proj([sk.head[0], sk.head[1] + 7, sk.head[2] - 4]);
  parts.push({
    depth: top.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, [pt(top.x, top.y), pt(right.x, right.y), pt(left.x, left.y)], cloth, ink);
    },
  });
  // The axe: a long haft and a broad blade at its head
  const butt = proj([sk.handR[0], sk.handR[1], sk.handR[2] - 30]);
  const tip = proj([sk.handR[0] + 4, sk.handR[1], sk.handR[2] + 40]);
  const edge = proj([sk.handR[0] + 4, sk.handR[1] + 16, sk.handR[2] + 34]);
  const heel = proj([sk.handR[0] + 4, sk.handR[1] + 16, sk.handR[2] + 18]);
  const mid = proj([sk.handR[0] + 4, sk.handR[1], sk.handR[2] + 22]);
  parts.push({
    depth: tip.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(butt.x, butt.y), pt(tip.x, tip.y), 1.2, 1.2), C.wood, ink);
      fillPoly(
        c,
        [pt(tip.x, tip.y), pt(edge.x, edge.y), pt(heel.x, heel.y), pt(mid.x, mid.y)],
        steel,
        ink,
      );
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 1.05,
  hitFraction: 0.65,
  draw: drawKeeper,
};

export default LOOK;
