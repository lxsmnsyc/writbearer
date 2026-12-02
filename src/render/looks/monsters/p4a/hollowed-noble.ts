import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A high collar that stands up behind the head and a long coat that hangs to the ground
function drawNoble({ parts, proj, sk, C, flash }: RigParts): void {
  const cloth = flash ? '#ffffff' : C.cloth;
  const left = proj([sk.head[0], sk.head[1] - 11, sk.head[2] + 8]);
  const right = proj([sk.head[0], sk.head[1] + 11, sk.head[2] + 8]);
  const neck = proj([sk.head[0], sk.head[1], sk.head[2] - 8]);
  parts.push({
    depth: neck.depth - 0.0006,
    draw: (c) => {
      fillPoly(c, [pt(left.x, left.y), pt(right.x, right.y), pt(neck.x, neck.y)], cloth, C.ink);
    },
  });
  const top = proj([sk.head[0], sk.head[1], sk.head[2] - 14]);
  const hem = proj([sk.head[0], sk.head[1], sk.head[2] - 78]);
  parts.push({
    depth: top.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(top.x, top.y), pt(hem.x, hem.y), 4.5, 8), cloth, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowed',
  size: 1.0,
  hitFraction: 0.5,
  draw: drawNoble,
};

export default LOOK;
