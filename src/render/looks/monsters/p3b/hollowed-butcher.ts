import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A pale apron hung from the chest and a broad cleaver in the right hand
function drawButcher({ parts, proj, sk, C, flash }: RigParts): void {
  const apron = flash ? '#ffffff' : C.cloth;
  const steel = flash ? '#ffffff' : C.bone;
  const a = proj([sk.head[0] + 5, sk.head[1] - 9, sk.head[2] - 14]);
  const b = proj([sk.head[0] + 5, sk.head[1] + 9, sk.head[2] - 14]);
  const c = proj([sk.head[0] + 5, sk.head[1] + 8, sk.head[2] - 52]);
  const d = proj([sk.head[0] + 5, sk.head[1] - 8, sk.head[2] - 52]);
  parts.push({
    depth: a.depth + 0.0006,
    draw: (ctx) => {
      fillPoly(ctx, [pt(a.x, a.y), pt(b.x, b.y), pt(c.x, c.y), pt(d.x, d.y)], apron, C.ink);
    },
  });
  const r = sk.handR;
  const grip = proj([r[0], r[1], r[2] - 4]);
  const blade = proj([r[0] + 4, r[1], r[2] + 20]);
  parts.push({
    depth: blade.depth + 0.0006,
    draw: (ctx) => {
      fillPoly(ctx, quad(pt(grip.x, grip.y), pt(blade.x, blade.y), 1, 1), C.wood, C.ink);
      fillPoly(ctx, quad(pt(blade.x, blade.y + 4), pt(blade.x, blade.y - 6), 5, 5), steel, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 1.05,
  hitFraction: 0.6,
  draw: drawButcher,
};

export default LOOK;
