import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A swollen belly hung under the body, and two tusks at the head
function drawGorger({ parts, proj, C, flash }: RigParts): void {
  const skin = flash ? '#ffffff' : C.skin;
  const bone = flash ? '#ffffff' : C.bone;
  // The belly: a round shape low and wide, over the legs
  const belly: ReturnType<RigParts['proj']>[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    belly.push(proj([-4 + Math.cos(a) * 24, Math.sin(a) * 20, 18 + Math.sin(a) * 14]));
  }
  parts.push({
    depth: belly[0].depth + 1,
    draw: (c) => {
      fillPoly(
        c,
        belly.map((p) => pt(p.x, p.y)),
        skin,
        C.ink,
      );
    },
  });
  // Two tusks, curving up from the jaw
  for (const side of [-1, 1]) {
    const root = proj([30, side * 5, 8]);
    const tip = proj([38, side * 8, 22]);
    parts.push({
      depth: tip.depth + 0.0006,
      draw: (c) => {
        fillPoly(c, quad(pt(root.x, root.y), pt(tip.x, tip.y), 1.8, 0.3), bone, C.ink);
      },
    });
  }
}

const LOOK: MonsterLook = {
  base: 'crawler',
  size: 1.1,
  hitFraction: 0.5,
  draw: drawGorger,
};

export default LOOK;
