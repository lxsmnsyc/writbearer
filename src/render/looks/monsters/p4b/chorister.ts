import { fillPoly, hex, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A candle in the left hand, with a small flame
function drawCandle({ parts, proj, sk, C, flash }: RigParts): void {
  const wax = flash ? '#ffffff' : C.bone;
  const fire = flash ? '#ffffff' : C.flame;
  const l = sk.handL;
  const base = proj([l[0], l[1], l[2] - 2]);
  const top = proj([l[0], l[1], l[2] + 12]);
  const tip = proj([l[0], l[1], l[2] + 17]);
  parts.push({
    depth: top.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(base.x, base.y), pt(top.x, top.y), 1.6, 1.6), wax, C.ink);
      fillPoly(c, hex(pt(tip.x, tip.y), 2.2), fire, C.ink);
    },
  });
}

// The Penitent with a candle
const LOOK: MonsterLook = {
  base: 'penitent',
  size: 0.9,
  hitFraction: 0.55,
  draw: drawCandle,
};

export default LOOK;
