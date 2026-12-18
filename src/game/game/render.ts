// Draws the run as it stands, and exposes what browser tests need on the
// canvas.
import { MARKER_TIME } from './orders';
import type GameState from './state';
import { COLLAPSE_FADE } from './areas';
import { figures } from './encounter';
import { exitsOpen } from './fight';
import { postsOf } from './posts';
import { region } from './route';

export default function render(g: GameState, alpha: number): void {
  // Nothing is drawn before the party is confirmed: the title and the pick
  // stand on their own screens. Tests still read the recruits on offer.
  if (g.title || g.picking) {
    g.canvas.dataset.recruits = g.starting.map((o) => `${o.kind}:0,0`).join(';');
    return;
  }
  g.renderer.render({
    sim: g.sim,
    stage: g.stage,
    areas: [
      { stage: g.stage, alpha: 1 },
      ...(g.ahead ? [{ stage: g.ahead.stage, alpha: 1 }] : []),
      ...(g.behind ? [{ stage: g.behind.stage, alpha: 1 }] : []),
      ...(g.fading ? [{ stage: g.fading.stage, alpha: 1 - g.fading.t / COLLAPSE_FADE }] : []),
    ],
    views: g.views,
    effects: g.effects,
    alpha,
    time: g.time,
    slain: g.slain,
    ground: g.ground,
    figures: figures(g),
    over: g.over,
    ending: g.finale?.ending ?? null,
    region: region(g),
    hoverExit: g.hoverExit,
    hoverPost: g.hoverPost,
    exitsShut: !exitsOpen(g),
    spots: g.options.director === true,
    dark: g.mutators.has('darkness'),
    leaving: g.leaving,
    seed: g.streams.seed,
    paused: g.paused,
    selected: g.selected,
    shake: g.shake,
    boss: g.boss,
    notice: g.notice && g.notice.until > g.time ? g.notice.text : null,
    callout: g.callout && g.callout.until > g.time ? g.callout.text : null,
    marker:
      g.marker && g.marker.until > g.time
        ? { ...g.marker, left: (g.marker.until - g.time) / MARKER_TIME }
        : null,
  });
  const canvas = g.canvas;
  // Exposed for browser tests, which cannot see inside the canvas.
  canvas.dataset.bearer = `${g.bearer.x.toFixed(2)},${g.bearer.z.toFixed(2)}`;
  const cam = g.renderer.camera;
  canvas.dataset.camera = `${cam.x},${cam.y}`;
  // How the final fight stands: not begun, under way, or how it ended.
  canvas.dataset.finale = g.finale ? (g.finale.ending ?? 'fighting') : 'none';
  canvas.dataset.recruits = '';
  // Each exit's plate, north first, as shares of the canvas, so tests can click them.
  canvas.dataset.exits = g.stage.exits
    .map((e) => {
      const p = g.renderer.shareOnScreen(e.x, e.z);
      return `${p.x.toFixed(4)},${p.y.toFixed(4)}`;
    })
    .join(';');
  // Each Guild House post, as shares of the canvas, so tests can click them.
  canvas.dataset.posts = postsOf(g)
    .map(({ kind, at }) => {
      const p = g.renderer.shareOnScreen(at.x, at.z);
      return `${kind}:${p.x.toFixed(4)},${p.y.toFixed(4)}`;
    })
    .join(';');
  // Each merc's feet, as shares of the canvas, so tests can click them.
  canvas.dataset.mercs = g
    .mercs()
    .map((m) => {
      const p = g.renderer.shareOnScreen(m.x, m.z);
      return `${m.name}:${p.x.toFixed(4)},${p.y.toFixed(4)}`;
    })
    .join(';');
}
