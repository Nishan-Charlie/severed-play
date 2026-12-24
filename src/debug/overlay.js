// Draws what the rules see, on a 2D canvas over the game: hit shapes, body sizes, states, walking directions, colliders.
import { cam, V } from '../core/core.js';
import { P, L } from '../core/state.js';
import { dev } from '../core/dev.js';
import { world, toward, groundAt } from '../world/world.js';

export const show = { hits: true, bodies: false, labels: true, paths: false, physics: false };
const FLASH = 0.35, // seconds a landed swing stays drawn
  REACH = 22, // metres around the hero that colliders are drawn in
  HERO = 0.4; // the hero's size in the enemies' hit test (strike in foeAttacks.js)
const cv = document.createElement('canvas'),
  c = cv.getContext('2d'),
  v = V(),
  landed = [];
cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:97';
document.body.append(cv);
dev.shape = (s, x, z, yaw, side) => {
  if (show.hits) landed.push({ s: { ...s }, x, z, yaw, side, t: FLASH });
};

// world point to screen, or null behind the camera
function at(x, y, z) {
  v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
  if (v.z > -cam.near) return null;
  v.applyMatrix4(cam.projectionMatrix);
  return [((v.x + 1) / 2) * cv.width, ((1 - v.y) / 2) * cv.height];
}
function path(pts, stroke, fill) {
  if (pts.some((p) => !p)) return;
  c.beginPath();
  for (const p of pts) c.lineTo(...p);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  c.strokeStyle = stroke;
  c.stroke();
}
// the outline of the area inside() tests (combat.js), before the size of whoever is hit
function outline(s, x, z, yaw) {
  const y = groundAt(x, z) + 0.06,
    sn = Math.sin(yaw),
    cs = Math.cos(yaw);
  if (s.shape === 'line')
    return [
      [0, -1],
      [s.len, -1],
      [s.len, 1],
      [0, 1],
    ].map(([f, q]) => at(x + sn * f + (cs * q * s.w) / 2, y, z + cs * f - (sn * q * s.w) / 2));
  const arc = s.shape === 'arc',
    w = arc ? Math.min(s.a, 6.28) : Math.PI * 2,
    pts = arc ? [at(x, y, z)] : [];
  for (let i = 0; i <= 28; i++) {
    const a = yaw - w / 2 + (w * i) / 28;
    pts.push(at(x + Math.sin(a) * s.r, y, z + Math.cos(a) * s.r));
  }
  return pts;
}
const ring = (x, z, r, col) => path(outline({ shape: 'circle', r }, x, z, 0), col);

function label(x, y, z, lines, col) {
  const p = at(x, y, z);
  if (!p) return;
  lines.forEach((l, i) => {
    const h = p[1] + (i - lines.length) * 13;
    c.fillStyle = 'rgba(0,0,0,.6)';
    c.fillRect(p[0] - c.measureText(l).width / 2 - 3, h - 10, c.measureText(l).width + 6, 13);
    c.fillStyle = col;
    c.fillText(l, p[0], h);
  });
}
function colliders() {
  const { vertices: a } = world.debugRender();
  c.strokeStyle = 'rgba(120,220,255,.55)';
  c.beginPath();
  for (let i = 0; i < a.length; i += 6) {
    if (Math.hypot(a[i] - P.pos.x, a[i + 2] - P.pos.z) > REACH) continue;
    if (Math.hypot(a[i + 3] - P.pos.x, a[i + 5] - P.pos.z) > REACH) continue;
    const p = at(a[i], a[i + 1], a[i + 2]),
      q = at(a[i + 3], a[i + 4], a[i + 5]);
    if (!p || !q) continue;
    c.moveTo(...p);
    c.lineTo(...q);
  }
  c.stroke();
}

export function drawOverlay(dt, paused) {
  if (cv.width !== innerWidth || cv.height !== innerHeight) {
    cv.width = innerWidth;
    cv.height = innerHeight;
  }
  c.clearRect(0, 0, cv.width, cv.height);
  c.font = '11px monospace';
  c.textAlign = 'center';
  c.lineWidth = 1.5;
  if (show.physics) colliders();
  // landed swings: teal for the hero, white for enemies. They hold still while the game is paused
  for (let i = landed.length - 1; i >= 0; i--) {
    const l = landed[i];
    if (!paused) l.t -= dt;
    if (l.t <= 0) {
      landed.splice(i, 1);
      continue;
    }
    const k = l.t / FLASH,
      col = l.side === 'hero' ? '79,224,210' : '255,255,255';
    path(outline(l.s, l.x, l.z, l.yaw), `rgba(${col},${k})`, `rgba(${col},${k * 0.25})`);
  }
  if (P.hero && show.bodies) ring(P.pos.x, P.pos.z, HERO, '#4fe0d2');
  for (const e of L.enemies) {
    if (e.dead) continue;
    const { x, y, z } = e.pos;
    if (show.bodies) ring(x, z, e.r, '#ffb070');
    if (show.hits && e.st === 'wind' && e.atk) {
      const a = e.atk,
        col = a.np ? '#ff5a3a' : '#ffd35a',
        d = a.ahead || 0;
      if (a.shape) path(outline(a, x + Math.sin(e.yaw) * d, z + Math.cos(e.yaw) * d, e.yaw), col);
      else if (a.kind === 'leap' && e.to) ring(e.to.x, e.to.z, a.r, col);
    }
    if (show.paths) {
      const w = toward(e.pos),
        g = groundAt(x, z) + 0.1,
        p = at(x, g, z),
        q = at(x + w.x * 1.8, g, z + w.z * 1.8);
      if (p && q) {
        c.strokeStyle = '#8f8';
        c.beginPath();
        c.moveTo(...p);
        c.lineTo(...q);
        c.stroke();
        c.fillStyle = '#8f8';
        c.fillRect(q[0] - 2.5, q[1] - 2.5, 5, 5);
      }
    }
    if (show.labels)
      label(
        x,
        y + 2.7 * (e.f?.s || 1),
        z,
        [
          `${e.type}${e.host ? ' HOST' : ''}  ${Math.ceil(e.hp)}`,
          `${e.st}${e.st === 'idle' ? '' : ' ' + (e.an || '')} ${e.t.toFixed(2)}`,
          ...(e.post > 0 ? [`posture ${Math.round(e.post)}/${e.pmax}`] : []),
        ],
        e.st === 'wind' ? '#ffd35a' : '#f1ead8',
      );
  }
  if (P.hero && show.labels)
    label(
      P.pos.x,
      P.pos.y + 2.5,
      P.pos.z,
      [
        `${P.st} ${P.t.toFixed(2)}`,
        ...(P.parry > 0 ? [`PARRY ${P.parry.toFixed(2)}`] : []),
        ...(P.inv > 0 ? [`safe ${P.inv.toFixed(2)}`] : []),
      ],
      '#4fe0d2',
    );
  if (paused) {
    c.font = '14px monospace';
    c.fillStyle = '#ffd35a';
    c.fillText('PAUSED: F9 one step, F8 go on', cv.width / 2, cv.height - 18);
  }
}
