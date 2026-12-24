// The minimap: the floor's outline, trails, ledges and chasms, the plaza and map marks.
import { TAU, clamp } from '../core/core.js';
import { G } from '../core/state.js';
import { trail } from './terrainNoise.js';
import { PLAZA, marks } from './worldPhysics.js';
import { bound, ROOM, cliffs } from './stage.js';
import { chunks } from './chunks.js';

export function drawMini(g, p, S, range) {
  if (G.stage) return G.stage.mini(g, p, S, range);
  const s = S / 2 / range,
    q = (x, z, f) => {
      const a = (x - p.x) * s + S / 2,
        b = (z - p.z) * s + S / 2;
      if (a > -20 && b > -20 && a < S + 20 && b < S + 20) f(a, b);
    },
    B = bound,
    tr = () =>
      B.trace(
        g,
        (x) => (x - p.x) * s + S / 2,
        (z) => (z - p.z) * s + S / 2,
      );
  if (B) {
    tr();
    g.fillStyle = 'rgba(60,78,52,.55)';
    g.fill();
    g.save();
    tr();
    g.clip();
  }
  g.fillStyle = '#e2cf9e';
  for (let a = 0; a < S; a += 6)
    for (let b = 0; b < S; b += 6) {
      const t = trail(p.x + (a + 3 - S / 2) / s, p.z + (b + 3 - S / 2) / s);
      if (t > 0.4) g.fillRect(a, b, 6.5, 6.5);
    }
  if (ROOM) {
    const R = ROOM,
      G = R.GW,
      c = s * R.BS,
      m = (x, z) => [(x - p.x) * s + S / 2, (z - p.z) * s + S / 2];
    for (let k = 0; k < G * G; k++) {
      const t = R.T[k];
      if (!t) continue;
      const [a, b] = m(((k % G) - R.ox) * R.BS, (((k / G) | 0) - R.oy) * R.BS);
      g.fillStyle =
        t === 3
          ? 'rgba(236,220,178,.6)'
          : t === 4
            ? 'rgba(236,220,178,.38)'
            : t === 8
              ? 'rgba(176,64,44,.65)'
              : t === 9
                ? 'rgba(40,96,100,.65)'
                : ((k % G) + ((k / G) | 0)) % 2
                  ? 'rgba(255,240,200,.07)'
                  : 'rgba(0,0,0,.06)';
      g.fillRect(a, b, c + 0.4, c + 0.4);
    } // the block layout: ledges pale, hazards tinted, chasms black, ledge sides drawn
    g.fillStyle = '#0b0a0d';
    for (const q of R.pits) {
      const [a, b] = m(q.x - q.hw, q.z - q.hd);
      g.fillRect(a, b, q.hw * 2 * s, q.hd * 2 * s);
    }
    g.strokeStyle = 'rgba(40,30,22,.85)';
    g.lineWidth = 1.5;
    g.beginPath();
    for (const [x0, x1, z0, z1] of cliffs(R)) {
      g.moveTo(...m(x0, z0));
      g.lineTo(...m(x1, z1));
    }
    g.stroke();
    g.fillStyle = '#4a3b33';
    for (const o of R.obst)
      if (o.type === 5) {
        const [a, b] = m(o.x, o.z);
        g.beginPath();
        g.arc(a, b, Math.max(1.8, 0.9 * s), 0, TAU);
        g.fill();
      }
  }
  if (!B)
    for (const c of chunks.values()) {
      if (c.plaza)
        q(c.X, c.Z, (a, b) => {
          g.beginPath();
          g.arc(a, b, PLAZA * s, 0, TAU);
          g.fill();
        });
    }
  g.fillStyle = '#4a3b33';
  for (const c of chunks.values()) {
    for (const w of c.walls)
      q(w.x, w.z, (a, b) =>
        g.fillRect(
          a - (w.w * s) / 2,
          b - (w.d * s) / 2,
          Math.max(2.5, w.w * s),
          Math.max(2.5, w.d * s),
        ),
      );
    g.fillStyle = '#7f9a62';
    for (const w of c.rocks)
      q(w.x, w.z, (a, b) => {
        g.beginPath();
        g.arc(a, b, Math.max(1.6, w.r * s * 1.1), 0, TAU);
        g.fill();
      });
    g.fillStyle = '#4a3b33';
  }
  if (B) {
    g.restore();
    tr();
    g.strokeStyle = '#f0e2b4';
    g.lineWidth = 2.4;
    g.lineJoin = 'round';
    g.stroke();
  }
  const T = performance.now() / 1000;
  for (const m of marks) {
    const x = clamp((m.x - p.x) * s + S / 2, 11, S - 11),
      y = clamp((m.z - p.z) * s + S / 2, 11, S - 11),
      r = 6 + Math.sin(T * 4) * 1.2;
    g.fillStyle = m.c;
    g.strokeStyle = '#fff6df';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y - r - 2);
    g.lineTo(x + r, y);
    g.lineTo(x, y + r + 2);
    g.lineTo(x - r, y);
    g.closePath();
    g.fill();
    g.stroke();
  }
}
