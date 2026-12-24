// Draws a stage map (map.js): faceted ground in tiles, grass, a few trees and rocks for scale, the sea, the lamps and the map picture.
// Everything uses the materials the world already has, so no shader is built for it.
import RAPIER from 'rapier';
import { THREE, scene, TAU, gfx } from '../core/core.js';
import { fix, world } from '../world/worldPhysics.js';
import {
  paint,
  batch,
  baked,
  raw,
  tuft,
  gm,
  trunkG,
  mT,
  leafG,
  mL,
  inkLeaf,
  rockG,
  mR,
} from '../world/sceneryKit.js';
import { lamps } from '../world/daylight.js';
import { HALF, N, BASE, STEEP, cut } from './map.js';

const TILE = 30,
  C = (h) => new THREE.Color(h),
  GRASS = [C('#66744f'), C('#72805a'), C('#5b6847')],
  HIGH = C('#8f9180'), // the ground pales towards the summit
  ROCK = [C('#77716a'), C('#655f59'), C('#878077')],
  PATH = C('#a08f70'),
  BLADE = ['#6f8052', '#7d8f5c', '#5f7046', '#8a9560'];
let g = null,
  bodies = [];

function clear() {
  if (!g) return;
  g.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    else if (o.userData.own) o.geometry.dispose();
  });
  g.removeFromParent();
  for (const b of bodies) world.removeRigidBody(b);
  bodies = [];
  g = null;
}
// the same everywhere on the map for one seed, whatever order it is asked in
const hash = (i, j, k = 0) => {
  let h =
    Math.imul(i + 911, 374761393) ^ Math.imul(j + 337, 668265263) ^ Math.imul(k + 7, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export function draw(m) {
  clear();
  g = new THREE.Group();
  scene.add(g);
  const c = { g },
    H = m.h,
    o = { x: 0, z: 0 },
    col = new THREE.Color(),
    // trodden ground: from the start towards each place, and on every ramp and the long slope
    roads = [m.summit, m.gate, m.mesa, m.hosts[0], m.hosts[1], m.hosts[2]].map((p) => [m.start, p]),
    road = (x, z, y) => {
      const w = Math.sin(x * 0.31 + z * 0.17) * 1.3;
      let k = 0;
      for (const [a, b] of roads) {
        const dx = b.x - a.x,
          dz = b.z - a.z,
          t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))),
          d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
        if (y < BASE + 3) k = Math.max(k, 1.9 + w * 0.4 - d);
      }
      const s = m.slide,
        u = (x - s.from.x) * s.dx + (z - s.from.z) * s.dz,
        v = Math.abs((x - s.from.x) * s.dz - (z - s.from.z) * s.dx);
      if (u > 1 && u < 50) k = Math.max(k, 2.8 - v);
      return Math.min(1, k); // 1 on the path, fading to 0 beside it
    };
  for (let tj = 0; tj < N - 1; tj += TILE)
    for (let ti = 0; ti < N - 1; ti += TILE) {
      const P = [],
        K = [],
        Q = [],
        // colour by corner, so grass runs softly into paths and pales as it climbs
        tint = (x, y, z) => {
          col
            .copy(GRASS[0])
            .lerp(GRASS[1], hash(x, z))
            .lerp(GRASS[2], hash(z, x) * 0.6);
          col.lerp(HIGH, Math.min(0.85, Math.max(0, (y - BASE - 3) / 20)));
          col.lerp(PATH, road(x, z, y));
        },
        tri = (a, b, d) => {
          const hi = Math.max(a[1], b[1], d[1]);
          if (hi < BASE - 1) return;
          const ux = b[0] - a[0],
            uy = b[1] - a[1],
            uz = b[2] - a[2],
            wx = d[0] - a[0],
            wy = d[1] - a[1],
            wz = d[2] - a[2];
          let nx = uy * wz - uz * wy,
            ny = uz * wx - ux * wz,
            nz = ux * wy - uy * wx;
          const l = Math.hypot(nx, ny, nz);
          nx /= l;
          ny /= l;
          nz /= l;
          const x = (a[0] + b[0] + d[0]) / 3,
            z = (a[2] + b[2] + d[2]) / 3,
            f = hash(Math.round(x * 3), Math.round(z * 3));
          const cliff = Math.hypot(nx, nz) / ny > STEEP;
          for (const p of [a, b, d]) {
            P.push(...p);
            Q.push(nx, ny, nz);
            if (cliff) col.copy(ROCK[(f * 3) | 0]);
            else tint(...p);
            K.push(col.r, col.g, col.b);
          }
        };
      for (let j = tj; j < Math.min(N - 1, tj + TILE); j++)
        for (let i = ti; i < Math.min(N - 1, ti + TILE); i++) {
          const v = (a, b) => [i + a - HALF, H[(j + b) * N + i + a], j + b - HALF],
            p = v(0, 0),
            w = v(1, 1);
          const q = v(1, 0),
            s = v(0, 1);
          if (cut(p[1], q[1], s[1], w[1])) {
            tri(p, s, q);
            tri(q, s, w);
          } else {
            tri(p, w, q);
            tri(p, s, w);
          }
        }
      if (!P.length) continue;
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      q.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3));
      q.setAttribute('color', new THREE.Float32BufferAttribute(K, 3));
      const t = new THREE.Mesh(q, paint);
      t.userData.own = 1;
      t.receiveShadow = t.castShadow = true;
      g.add(t);
      grow(m, c, ti - HALF, tj - HALF, road, o);
    }
  scatter(m, c, road, o);
  const spots = [m.start, m.gate, m.mesa, m.summit];
  lamps.forEach((l, i) => {
    const s = spots[i],
      x = s.x + (i === 3 ? -6 : 4),
      z = s.z - (i === 3 ? 6 : 4),
      y = m.ground(x, z);
    Object.assign(l, { x, z });
    l.m.position.set(x, y, z);
    l.f.position.set(x, y + 1.88, z);
    l.l.position.set(x, y + 2.4, z + 0.9);
    l.b.setTranslation({ x, y: y + 1.2, z }, true);
  });
  picture(m);
}
/** draws every part of the map once, behind the start-up, so nothing is built when he first sees it */
export function warm() {
  const l = [];
  g.traverse((o) => o.isMesh && o.frustumCulled && l.push(o));
  for (const o of l) o.frustumCulled = false;
  gfx.render();
  for (const o of l) o.frustumCulled = true;
}
const open = (m, x, z, o, road) => {
  const y = m.ground(x, z);
  return y > BASE - 0.5 && m.slope(x, z, o) < 0.6 && road(x, z, y) < 0.3 ? y : 0;
};
function grow(m, c, x0, z0, road, o) {
  const it = [];
  for (let k = 0; k < 520; k++) {
    const cx = x0 + hash(x0, z0, k) * TILE,
      cz = z0 + hash(z0, x0, k + 900) * TILE,
      y = open(m, cx, cz, o, road);
    if (!y || y > BASE + 14) continue;
    for (let q = 0; q < 3; q++) {
      const x = cx + Math.sin(k + q * 2.1) * 0.5,
        z = cz + Math.cos(k * 1.7 + q * 2.1) * 0.5,
        s = 0.7 + 0.7 * hash(k, q, x0);
      if (m.slope(x, z, o) < 0.6)
        it.push([x, m.ground(x, z) - 0.03, z, s, s, s, 0, k + q, 0, BLADE[(k + q) % 4]]);
    }
  }
  batch(c, tuft, gm, it, false, false);
}
// trees and rocks: sparse, clear of the places where fights will be, and solid
function scatter(m, c, road, o) {
  const trees = ['pineS', 'pineM', 'pineT', 'oakA', 'oakC'].filter((n) => raw?.[n]),
    deco = {},
    lv = [],
    tk = [],
    rk = [],
    solid = (x, y, z, r, h) =>
      bodies.push(fix(RAPIER.ColliderDesc.cylinder(h / 2, r).setFriction(0.2), x, y + h / 2, z)),
    clear = [m.start, m.gate, m.summit, ...m.hosts];
  for (let j = -HALF + 4; j < HALF - 4; j += 5)
    for (let i = -HALF + 4; i < HALF - 4; i += 5) {
      const f = hash(i, j, m.seed),
        x = i + (hash(i, j, 3) - 0.5) * 4,
        z = j + (hash(i, j, 4) - 0.5) * 4,
        y = open(m, x, z, o, road);
      if (!y || f > 0.16 || clear.some((p) => Math.hypot(p.x - x, p.z - z) < 12)) continue;
      if (
        [0, 1, 2, 3].some(
          (k) =>
            Math.abs(m.ground(x + Math.sin(k * 1.57) * 1.6, z + Math.cos(k * 1.57) * 1.6) - y) > 1,
        )
      )
        continue;
      const s = 0.8 + hash(i, j, 5) * 0.5;
      if (f < 0.1 && y < BASE + 9) {
        if (trees.length)
          (deco[trees[(hash(i, j, 6) * trees.length) | 0]] ??= []).push([
            x,
            y,
            z,
            s,
            s,
            s,
            0,
            f * 60,
            0,
            f < 0.05 ? '#4f6b40' : '#5c7848',
          ]);
        else {
          tk.push([x, y + 1.5 * s, z, 0.34 * s, 3 * s, 0.34 * s, 0, 0, 0, '#5d4634']);
          lv.push([x, y + 3.3 * s, z, 1.6 * s, 1.4 * s, 1.6 * s, 0, f * 50, 0, '#4f6b40']);
          lv.push([
            x + 0.6 * s,
            y + 2.6 * s,
            z + 0.4 * s,
            1.1 * s,
            s,
            1.1 * s,
            0,
            f * 90,
            0,
            '#5b7a49',
          ]);
        }
        solid(x, y, z, 0.4, 4);
      } else if (f > 0.1) {
        rk.push([
          x,
          y + 0.25 * s,
          z,
          s,
          0.75 * s,
          s * 0.9,
          0,
          f * 70,
          0,
          f > 0.13 ? '#87837a' : '#76726a',
        ]);
        solid(x, y, z, 0.85 * s, 1.1 * s);
      }
    }
  for (const n in deco) batch(c, baked(n), paint, deco[n]);
  batch(c, leafG, mL, lv, inkLeaf);
  batch(c, trunkG, mT, tk);
  batch(c, rockG, mR, rk);
}

/* ── the minimap ── */
const pic = document.createElement('canvas'),
  px = 4;
pic.width = pic.height = HALF * 2 * px;
function picture(m) {
  const p = pic.getContext('2d'),
    im = p.createImageData(pic.width, pic.width),
    o = { x: 0, z: 0 };
  for (let j = 0; j < pic.width; j++)
    for (let i = 0; i < pic.width; i++) {
      const x = i / px - HALF,
        z = j / px - HALF,
        y = m.ground(x, z),
        k = (j * pic.width + i) * 4;
      if (y < BASE - 1) continue;
      const cliff = m.slope(x, z, o) > STEEP,
        l = cliff ? 60 : 120 + (y - BASE) * 5.5;
      im.data[k] = l;
      im.data[k + 1] = l * (cliff ? 0.85 : 1.04);
      im.data[k + 2] = l * 0.72;
      im.data[k + 3] = 255;
    }
  p.putImageData(im, 0, 0);
}
/** pins: [{x, z, c}]; off the edge they wait on the rim, so they always point the way */
export function mini(q, p, S, range, pins) {
  const s = S / 2 / range;
  q.imageSmoothingEnabled = true;
  q.drawImage(pic, S / 2 - (p.x + HALF) * s, S / 2 - (p.z + HALF) * s, HALF * 2 * s, HALF * 2 * s);
  for (const t of pins) {
    let dx = (t.x - p.x) * s,
      dz = (t.z - p.z) * s;
    const l = Math.hypot(dx, dz),
      R = S / 2 - 13;
    if (l > R) ((dx *= R / l), (dz *= R / l));
    q.beginPath();
    q.arc(S / 2 + dx, S / 2 + dz, l > R ? 5 : 6.5, 0, TAU);
    q.fillStyle = t.c;
    q.fill();
    q.lineWidth = 2;
    q.strokeStyle = '#2a2118';
    q.stroke();
  }
}

/* ── beams of light over the places worth going to, seen from far off ── */
const beamG = new THREE.CylinderGeometry(0.5, 0.9, 60, 10, 1, true).translate(0, 30, 0),
  beams = [...Array(10)].map(() => {
    const b = new THREE.Mesh(
      beamG,
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: 2,
        fog: false,
      }),
    );
    b.frustumCulled = false; // drawn once at start-up with everything else
    b.position.y = -200;
    scene.add(b);
    return b;
  });
export function light(i, p, c, on = true) {
  const b = beams[i];
  b.visible = on;
  if (p) b.position.set(p.x, p.y, p.z);
  b.material.color.set(c);
}
