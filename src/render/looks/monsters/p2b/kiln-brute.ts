import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A leather apron over the chest and a pot of slag held in the left hand
function drawBrute({ parts, proj, sk, C, flash }: RigParts): void {
  const leather = flash ? '#ffffff' : C.wood;
  const slag = flash ? '#ffffff' : C.flame;
  // The apron: a long plate hung from the chest
  const a = proj([sk.head[0] + 5, sk.head[1] - 9, sk.head[2] - 14]);
  const b = proj([sk.head[0] + 5, sk.head[1] + 9, sk.head[2] - 14]);
  const c = proj([sk.head[0] + 5, sk.head[1] + 8, sk.head[2] - 52]);
  const d = proj([sk.head[0] + 5, sk.head[1] - 8, sk.head[2] - 52]);
  parts.push({
    depth: a.depth + 0.0006,
    draw: (ctx) => {
      fillPoly(ctx, [pt(a.x, a.y), pt(b.x, b.y), pt(c.x, c.y), pt(d.x, d.y)], leather, C.ink);
    },
  });
  // The pot: a wide bowl with glowing slag at its rim
  const l = sk.handL;
  const rim = proj([l[0], l[1], l[2] + 8]);
  const foot = proj([l[0], l[1], l[2] - 6]);
  parts.push({
    depth: rim.depth + 0.0006,
    draw: (ctx) => {
      fillPoly(ctx, quad(pt(foot.x, foot.y), pt(rim.x, rim.y), 7, 9), C.ink, C.ink);
      fillPoly(ctx, quad(pt(rim.x, rim.y + 1), pt(rim.x, rim.y - 1), 8, 8), slag, null);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 1.05,
  hitFraction: 0.6,
  draw: drawBrute,
};

export default LOOK;
