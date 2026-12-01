import { fillPoly, pt } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A pale, drawn husk with its mouth open in a long wail: a dark oval under the head
function drawWailer({ parts, proj, sk, C, flash }: RigParts): void {
  const mouth = proj([sk.head[0] + 5, sk.head[1], sk.head[2] - 3]);
  const w = 4;
  const h = 7;
  parts.push({
    depth: mouth.depth + 0.0007,
    draw: (c) => {
      fillPoly(
        c,
        [
          pt(mouth.x, mouth.y - h),
          pt(mouth.x + w, mouth.y),
          pt(mouth.x, mouth.y + h),
          pt(mouth.x - w, mouth.y),
        ],
        flash ? '#ffffff' : C.ink,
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
  draw: drawWailer,
};

export default LOOK;
