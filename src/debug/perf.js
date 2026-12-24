// Frame graph and counts. "Work" is the time our code takes; the graphics card's own time is not in it.
import Stats from 'three/addons/libs/stats.module.js';
import { renderer, gfx } from '../core/core.js';
import { G, L } from '../core/state.js';

export const perf = {
  on: true,
  tick: 0,
  draw: 0,
  worst: 0,
  fps: 0,
  calls: 0,
  tris: 0,
  programs: 0,
  grown: 0,
};
const st = new Stats(),
  box = document.createElement('div'),
  text = document.createElement('div');
st.dom.style.cssText = 'cursor:pointer';
box.style.cssText = 'position:fixed;left:8px;top:48%;z-index:98';
text.style.cssText =
  'white-space:pre;font:11px/1.35 monospace;color:#cfe;background:rgba(0,8,16,.75);padding:4px 6px;min-width:128px';
box.append(st.dom, text);
document.body.append(box);
renderer.info.autoReset = false; // the picture is drawn in several passes: count them all

let t0 = 0,
  first = 0,
  since = 0,
  n = 0,
  worst = 0,
  sum = 0;
export function begin() {
  st.begin();
  renderer.info.reset();
  t0 = performance.now();
}
export function end(render, raw) {
  const t1 = performance.now();
  render();
  const t2 = performance.now(),
    i = renderer.info;
  st.end();
  perf.tick += (t1 - t0 - perf.tick) * 0.1;
  perf.draw += (t2 - t1 - perf.draw) * 0.1;
  perf.calls = i.render.calls;
  perf.tris = i.render.triangles;
  perf.programs = i.programs.length;
  // shaders built after the first second of play each cost a stutter (CLAUDE.md, hard rules)
  if (G.mode === 'play' && !first && G.time > 1) first = perf.programs;
  perf.grown = first ? perf.programs - first : 0;
  n++;
  sum += raw;
  worst = Math.max(worst, raw);
  since += raw;
  if (since < 0.5) return;
  perf.fps = n / sum;
  perf.worst = worst * 1000;
  since = n = sum = worst = 0;
  box.hidden = !perf.on;
  if (!perf.on) return;
  text.textContent =
    `${perf.fps.toFixed(0)} fps, worst ${perf.worst.toFixed(0)} ms\n` +
    `rules  ${perf.tick.toFixed(1)} ms\ndraw   ${perf.draw.toFixed(1)} ms\n` +
    `calls  ${perf.calls}\ntris   ${(perf.tris / 1000).toFixed(0)}k\n` +
    `foes   ${L.enemies.length}\npicture x${gfx.q.toFixed(2)} (${gfx.quality})\nshaders ${perf.programs}${perf.grown ? ` (+${perf.grown}!)` : ''}`;
  text.style.color = perf.grown ? '#ff9a7a' : '#cfe';
}
