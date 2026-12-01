import type { MonsterLook } from '../types';

// Drawn apart, as a horn post is (src/render/draw/figures.ts). The base is
// a stand-in the rig never draws.
const LOOK: MonsterLook = {
  base: 'crawler',
  size: 0.5,
  hitFraction: 0.5,
};

export default LOOK;
