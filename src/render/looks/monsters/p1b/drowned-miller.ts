import { fillPoly, pt } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A round millstone on the back, with a hole through its middle
function drawMiller({ parts, proj, sk, C, flash }: RigParts): void {
  const stone = flash ? '#ffffff' : C.bone;
  const mid = sk.chest;
  const rim: ReturnType<RigParts['proj']>[] = [];
  const hole: ReturnType<RigParts['proj']>[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rim.push(proj([mid[0] - 10, mid[1] + Math.cos(a) * 20, mid[2] + 4 + Math.sin(a) * 20]));
    hole.push(proj([mid[0] - 10.5, mid[1] + Math.cos(a) * 5, mid[2] + 4 + Math.sin(a) * 5]));
  }
  parts.push({
    depth: rim[0].depth - 0.001,
    draw: (c) => {
      fillPoly(
        c,
        rim.map((p) => pt(p.x, p.y)),
        stone,
        C.ink,
      );
      fillPoly(
        c,
        hole.map((p) => pt(p.x, p.y)),
        C.ink,
        null,
      );
    },
  });
}

const LOOK: MonsterLook = {
  base: 'husk',
  size: 1.05,
  hitFraction: 0.6,
  paper: 'teal',
  draw: drawMiller,
};

export default LOOK;
