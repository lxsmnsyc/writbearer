import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A halberd taller than the figure in the right hand: a long shaft, a broad blade and a spike
function drawHalberdier({ parts, proj, sk, C, flash }: RigParts): void {
  const steel = flash ? '#ffffff' : C.bone;
  const r = sk.handR;
  const butt = proj([r[0], r[1], r[2] - 40]);
  const neck = proj([r[0] + 4, r[1], r[2] + 110]);
  const spike = proj([r[0] + 4, r[1], r[2] + 130]);
  const blade = proj([r[0] + 4, r[1] + 16, r[2] + 104]);
  const top = proj([r[0] + 4, r[1] + 4, r[2] + 114]);
  const base = proj([r[0] + 4, r[1] + 4, r[2] + 94]);
  parts.push({
    depth: spike.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(butt.x, butt.y), pt(neck.x, neck.y), 1.3, 1.3), C.wood, C.ink);
      fillPoly(c, [pt(top.x, top.y), pt(blade.x, blade.y), pt(base.x, base.y)], steel, C.ink);
      fillPoly(c, quad(pt(neck.x, neck.y), pt(spike.x, spike.y), 1.4, 0.4), steel, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 1.0,
  hitFraction: 0.55,
  draw: drawHalberdier,
};

export default LOOK;
