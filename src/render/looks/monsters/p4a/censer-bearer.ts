import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A censer on a long chain from the right hand: a chain and a round iron bowl
function drawCenser({ parts, proj, sk, C, flash }: RigParts): void {
  const iron = flash ? '#ffffff' : C.bone;
  const r = sk.handR;
  const hand = proj([r[0] + 2, r[1], r[2]]);
  const bowl = proj([r[0] + 6, r[1] + 6, r[2] - 36]);
  parts.push({
    depth: bowl.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(hand.x, hand.y), pt(bowl.x, bowl.y), 0.9, 0.9), C.ink, null);
      fillPoly(
        c,
        [
          pt(bowl.x - 4, bowl.y - 3),
          pt(bowl.x + 4, bowl.y - 3),
          pt(bowl.x + 3, bowl.y + 4),
          pt(bowl.x - 3, bowl.y + 4),
        ],
        iron,
        C.ink,
      );
    },
  });
}

const LOOK: MonsterLook = {
  base: 'penitent',
  size: 1.05,
  hitFraction: 0.6,
  draw: drawCenser,
};

export default LOOK;
