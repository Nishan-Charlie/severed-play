/* Areas and paths. A run is a string of areas of five chambers each; the fifth chamber of an area holds its boss.
   Each chamber is a freshly built map in the area's region. No gate exists during the fight; when it is cleared one to three gates rise from the ground at its edges and light,
   each showing what the next chamber will give once it is cleared. Walk to one and hold the talk key to open it.
   Add a reward: a row in REWARDS, and what it does in grant(). */
import {
  THREE,
  scene,
  V,
  TAU,
  rnd,
  dist,
  yawTo,
  angd,
  toon,
  inked,
  box,
  weld,
  RB,
  cam,
  $,
} from '../core/core.js';
import { G, P, L, gainAura, keys } from '../core/state.js';
import {
  bounds,
  room,
  flat,
  spotNear,
  regionName,
  home,
  open,
  reflow,
  steps,
  raster,
  solidDisc,
  solidBox,
  dropSolid,
  mow,
  marks,
  resetHooks,
  gen,
  paint,
  worldInk,
} from '../world/world.js';
import { glyph, pad } from '../ui/gamepad.js';
import { ICON, banner, num, toast } from '../ui/ui.js';
import { puff, ringFx, sfx, tone } from '../effects/fx.js';
import { heal } from '../combat/combat.js';
import { spill } from './loot.js';
import { loopOf } from './waves.js';
export const REWARDS = {
  boon: { name: 'Keepsake', say: 'Choose one of three', icon: 'charm', color: '#8fd8ff', w: 4 },
  weapon: { name: 'Weapon', say: 'A weapon falls', icon: 'slash', color: '#ffd27a', w: 1.4 },
  heart: { name: 'Vigour', say: '15 more health', icon: 'heart', color: '#ff6a74', w: 1.4 },
  flask: { name: 'Flask', say: 'One more flask', icon: 'flask', color: '#9fe07a', w: 1.4 },
  insight: { name: 'Insight', say: 'A rush of Aura', icon: 'star', color: '#d9b8ff', w: 1.4 },
};
export const area = (r) => loopOf(r) + 1,
  chamber = (r) => ((r - 1) % 5) + 1;
// what the chamber just cleared gives. Returns true when the reward is something to go and pick up first.
export function grant(k) {
  const R = REWARDS[k];
  if (!R || k === 'boon') return false;
  const x = P.pos.x,
    z = P.pos.z;
  if (k === 'weapon') {
    spill(x + rnd(-1.5, 1.5), z + rnd(-1.5, 1.5), 0.25, true);
    return true;
  }
  if (k === 'heart') {
    P.max += 15;
    heal(15, 1);
    sfx.heal();
  }
  if (k === 'flask') {
    P.flask++;
    heal(30, 1);
    sfx.heal();
  }
  if (k === 'insight') {
    gainAura(70 + G.round * 4);
    sfx.pick();
  }
  num(x, 3, z, R.name, R.color, 30);
  puff(24, x, 1, z, new THREE.Color(R.color).getHex(), { spd: 3, up: 4, size: 0.7 });
  return false;
}
/* gates. Each chamber holds one to three of them, built sealed at its edges when the chamber starts: a tall carved arch with a
   dim stone door and cracks. Nothing shows which way on they lead. When the chamber is cleared they light (runes, a beam into the sky,
   a chime, a minimap marker, a pointer at the screen edge). Walk up and hold the talk key: the doors part on a swirling portal and the chamber ends. */
const H2 = Math.PI / 2,
  GY = 0.55,
  SPR = 3.5,
  HOLD = 0.6;
const stoneP = (() => {
  const P = [],
    B = (w, h, d, c, p, r = [0, 0, 0], rad = 0.06) => P.push([RB(w, h, d, rad), c, p, r]),
    sc = ['#8a8478', '#7d776c', '#938d80', '#767167'];
  B(5.4, 0.35, 2.1, '#6b665c', [0, 0.17, 0]);
  B(4.8, 0.2, 1.8, '#7d776c', [0, 0.45, 0]);
  B(3.2, 0.16, 0.8, '#8a8478', [0, 0.5, 1.35]);
  for (const s of [-1, 1]) {
    B(0.95, SPR - GY, 1, '#8a8478', [s * 1.7, (SPR + GY) / 2, 0]);
    B(1.2, 0.4, 1.25, '#6f6a60', [s * 1.7, GY + 0.2, 0]);
    B(1.12, 0.16, 1.18, '#6f6a60', [s * 1.7, 1.9, 0]);
    B(1.12, 0.16, 1.18, '#6f6a60', [s * 1.7, 2.9, 0]);
    B(0.5, 2.6, 0.7, '#767167', [s * 2.4, 1.7, -0.12]);
    B(0.62, 0.3, 0.84, '#938d80', [s * 2.4, 3.1, -0.12]);
    P.push([new THREE.CylinderGeometry(0.26, 0.38, 0.7, 6), '#9a9488', [s * 2.4, 3.5, -0.12]]);
    P.push([
      new THREE.SphereGeometry(0.34, 6, 5),
      '#5f7a48',
      [s * 2.2, 0.55, 0.9],
      [0, 0, 0],
      [1.5, 0.35, 1],
    ]);
    P.push([
      new THREE.SphereGeometry(0.3, 6, 5),
      '#6a8650',
      [s * 1.3, 0.5, 1.0],
      [0, 0, 0],
      [1.2, 0.3, 0.9],
    ]);
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI - ((i + 0.5) * Math.PI) / 9,
      x = Math.cos(a) * 1.7,
      y = SPR + Math.sin(a) * 1.7;
    if (i === 4) B(0.9, 1.1, 1.25, '#a29c8e', [x, y + 0.02, 0.05], [0, 0, 0], 0.08);
    else B(0.66, 0.95, 1.04, sc[i % 4], [x, y, 0], [0, 0, a - H2]);
  }
  B(0.5, 0.3, 0.7, '#6f6a60', [0, SPR + 2.3, -0.05]);
  P.push([new THREE.ConeGeometry(0.3, 0.8, 6), '#9a9488', [0, SPR + 2.75, -0.05]]);
  P.push(
    [
      new THREE.DodecahedronGeometry(0.4),
      '#6a6258',
      [-2.9, 0.3, 0.6],
      [0.3, 0.5, 0],
      [1.3, 0.8, 1],
    ],
    [
      new THREE.DodecahedronGeometry(0.3),
      '#7d776c',
      [3.0, 0.25, 0.8],
      [0.4, 0.2, 0],
      [1.2, 0.8, 1],
    ],
  );
  return weld(P);
})();
const runeP = (() => {
  const P = [],
    B = (w, h, d, p, r = [0, 0, 0]) => P.push([box(w, h, d), '#ffffff', p, r]),
    Z = 0.53;
  for (const s of [-1, 1]) {
    const x = s * 1.7;
    B(0.07, 2.0, 0.05, [x, 2.4, Z]);
    B(0.34, 0.06, 0.05, [x - s * 0.2, 1.55, Z]);
    B(0.06, 0.5, 0.05, [x - s * 0.37, 1.8, Z]);
    B(0.3, 0.06, 0.05, [x + s * 0.22, 2.9, Z]);
    for (let i = 0; i < 5; i++)
      B(0.13, 0.08, 0.05, [x + s * (i % 2 ? 0.22 : -0.22), 1.15 + i * 0.14, Z]);
    P.push([new THREE.TorusGeometry(0.2, 0.035, 6, 16), '#ffffff', [x, 2.15, Z], [0, 0, 0]]);
    B(0.07, 0.07, 0.05, [x, 2.15, Z + 0.02]);
  }
  for (let i = 0; i < 9; i++) {
    if (i === 4) continue;
    const a = Math.PI - ((i + 0.5) * Math.PI) / 9;
    for (const [r, w] of [
      [1.98, 0.4],
      [1.45, 0.3],
    ])
      B(w, 0.055, 0.05, [Math.cos(a) * r, SPR + Math.sin(a) * r, Z], [0, 0, a - H2 + H2 * 0]);
  }
  P.push(
    [new THREE.TorusGeometry(0.28, 0.045, 6, 18), '#ffffff', [0, SPR + 1.72, 0.7]],
    [new THREE.SphereGeometry(0.12, 8, 6), '#ffffff', [0, SPR + 1.72, 0.72]],
  );
  B(3.4, 0.05, 0.05, [0, 0.47, 0.9]);
  return weld(P);
})();
const doorShape = (() => {
  const s = new THREE.Shape(),
    w = 1.24;
  s.moveTo(0, 0);
  s.lineTo(w, 0);
  s.lineTo(w, SPR - GY);
  s.absarc(0, SPR - GY, w, 0, H2, false);
  s.lineTo(0, 0);
  return s;
})();
const cracks = [
  [0.5, 1.1, 0.05, 1.0, 0.35],
  [0.62, 1.9, 0.05, 0.7, -0.4],
  [0.3, 2.6, 0.05, 0.8, 0.2],
  [0.9, 0.8, 0.05, 0.6, -0.2],
  [0.75, 3.2, 0.05, 0.5, 0.5],
  [0.22, 0.5, 0.05, 0.5, -0.3],
];
const doorP = (() => {
  const g = new THREE.ExtrudeGeometry(doorShape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 1,
    curveSegments: 8,
  });
  g.translate(0, 0, -0.15);
  return weld([
    [g, '#6c675d'],
    [box(0.06, 3.4, 0.34), '#5a564e', [0.02, 1.9, 0]],
    ...cracks.map((c) => [box(c[2], c[3], 0.34), '#2a262c', [c[0], c[1], 0.01], [0, 0, c[4]]]),
  ]);
})();
const crackP = weld(
  cracks.map((c) => [
    box(c[2] * 0.55, c[3] * 0.92, 0.34),
    '#ffffff',
    [c[0], c[1], 0.015],
    [0, 0, c[4]],
  ]),
);
const portalG = (() => {
  const s = new THREE.Shape(),
    w = 1.225;
  s.moveTo(-w, 0);
  s.lineTo(w, 0);
  s.lineTo(w, SPR - GY);
  s.absarc(0, SPR - GY, w, 0, Math.PI, false);
  s.lineTo(-w, 0);
  const g = new THREE.ShapeGeometry(s, 16),
    p = g.attributes.position,
    u = g.attributes.uv,
    S = 4.2;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / S + 0.5, p.getY(i) / S);
  return g;
})();
const swirl = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#000';
    g.fillRect(0, 0, 256, 256);
    const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    rg.addColorStop(0, 'rgba(255,255,255,.9)');
    rg.addColorStop(0.35, 'rgba(255,255,255,.28)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 256, 256);
    g.lineCap = 'round';
    for (let arm = 0; arm < 4; arm++) {
      for (let t = 0.05; t < 1; t += 0.012) {
        const r = t * 118,
          a = arm * H2 + t * 6.4;
        g.fillStyle = `rgba(255,255,255,${0.75 * (1 - t * 0.7)})`;
        g.beginPath();
        g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 2 + 5 * (1 - t), 0, TAU);
        g.fill();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.center.set(0.5, 0.5);
    return t;
  })(),
  swirl2 = swirl.clone();
swirl2.needsUpdate = true;
const beamG = (() => {
    const g = new THREE.CylinderGeometry(0.3, 0.6, 36, 12, 1, true);
    g.translate(0, 18, 0);
    const p = g.attributes.position,
      c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const t = Math.min(1, p.getY(i) / 36),
        v = Math.pow(1 - t, 1.4);
      c.set([v, v, v], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  })(),
  coreG = beamG.clone().scale(0.3, 1, 0.3);
const mC = {};
const colM = (k, c, f) => mC[k] || (mC[k] = f(new THREE.Color(c)));
const runeM = (c) => colM('r' + c, c, (q) => toon(0x25222b, { emissive: q, emissiveIntensity: 1 })),
  runeDim = toon(0x2d2a30),
  portalM = (c, t) =>
    colM(
      'p' + c + t,
      c,
      (q) =>
        new THREE.MeshBasicMaterial({
          map: t ? swirl2 : swirl,
          color: q.clone().multiplyScalar(t ? 0.8 : 1.25),
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
    ),
  beamM = (c, t) =>
    colM(
      'b' + c + t,
      c,
      (q) =>
        new THREE.MeshBasicMaterial({
          color: q.clone().multiplyScalar(t ? 1.4 : 0.9),
          vertexColors: true,
          transparent: true,
          opacity: t ? 0.55 : 0.32,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
        }),
    );
function plate(k, line) {
  const R = REWARDS[k],
    c = document.createElement('canvas');
  c.width = 360;
  c.height = 170;
  const g = c.getContext('2d');
  g.fillStyle = '#120d14e8';
  g.strokeStyle = R.color;
  g.lineWidth = 6;
  g.beginPath();
  g.roundRect(6, 6, 348, 158, 22);
  g.fill();
  g.stroke();
  g.fillStyle = R.color + '33';
  g.beginPath();
  g.arc(82, 85, 58, 0, TAU);
  g.fill();
  g.stroke();
  g.save();
  g.translate(82 - 44, 85 - 44);
  g.scale(88 / 512, 88 / 512);
  g.fillStyle = '#f6ecd8';
  g.fill(new Path2D(ICON[R.icon] || ICON.common));
  g.restore();
  g.textAlign = 'left';
  g.font = '700 40px Grenze, Georgia, serif';
  g.fillStyle = '#f6ecd8';
  g.fillText(R.name, 156, 78);
  g.font = '600 25px Grenze, Georgia, serif';
  g.fillStyle = R.color;
  g.fillText(R.say.length > 22 ? R.say.slice(0, 21) + '…' : R.say, 156, 108);
  g.font = '700 22px Grenze, Georgia, serif';
  g.fillStyle = '#bfb3a0';
  g.fillText(line, 156, 140);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.SpriteMaterial({
    map: t,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
}
export let paths = [];
export const gates = [];
let built = '',
  opening = null,
  hold = 0,
  asked = false,
  ipK = '';
function make() {
  const g = new THREE.Group(),
    m = { g };
  m.stone = inked(stoneP, paint, 0, 0, 0, g, worldInk);
  m.runes = new THREE.Mesh(runeP, runeDim);
  g.add(m.runes);
  m.doors = [1, -1].map((s) => {
    const d = new THREE.Group();
    d.position.set(0, GY, -0.02);
    d.scale.x = s;
    inked(doorP, paint, 0, 0, 0, d, worldInk);
    const cr = new THREE.Mesh(crackP, runeDim);
    cr.position.z = 0;
    d.add(cr);
    g.add(d);
    return { d, cr };
  });
  m.p1 = new THREE.Mesh(portalG, portalM('#ffffff', 0));
  m.p2 = new THREE.Mesh(portalG, portalM('#ffffff', 1));
  m.p1.position.set(0, GY, 0.06);
  m.p2.position.set(0, GY, 0.1);
  m.p2.scale.setScalar(1.001);
  for (const p of [m.p1, m.p2]) {
    p.visible = false;
    p.renderOrder = 2;
    g.add(p);
  }
  m.b1 = new THREE.Mesh(beamG, beamM('#ffffff', 0));
  m.b2 = new THREE.Mesh(coreG, beamM('#ffffff', 1));
  m.b1.position.y = m.b2.position.y = 0.2;
  m.b1.visible = m.b2.visible = false;
  m.b1.renderOrder = 3;
  m.b2.renderOrder = 3;
  g.add(m.b1, m.b2);
  m.s = new THREE.Sprite(plate('boon', ''));
  m.s.scale.set(3.4, 1.6, 1);
  m.s.position.y = 7.4;
  m.s.visible = false;
  g.add(m.s);
  return m;
}
// built once at start-up below the ground so every material here is compiled before the first gate rises
{
  const w = make();
  w.g.position.y = -80;
  scene.add(w.g);
  w.g.traverse((o) => {
    o.frustumCulled = false;
    o.visible = true;
  });
  w.s.scale.setScalar(1e-4);
  for (const k in REWARDS) {
    w.p1.material = portalM(REWARDS[k].color, 0);
    w.runes.material = runeM(REWARDS[k].color);
  }
  setTimeout(() => w.g.removeFromParent(), 5000);
}
function roll(n) {
  const ks = Object.keys(REWARDS),
    out = [];
  while (out.length < n) {
    let r = Math.random() * ks.reduce((s, k) => s + (out.includes(k) ? 0 : REWARDS[k].w), 0);
    for (const k of ks) {
      if (out.includes(k)) continue;
      if ((r -= REWARDS[k].w) <= 0) {
        out.push(k);
        break;
      }
    }
  }
  return out;
}
// somewhere open and reachable at a distance from `from`, with elbow room all round; avoid is a list of {x,z,r}
// edge: aim for a point that deep inside the edge of the bounded floor (the angle a is then measured from `from`); deep: at least that far from the edge
export function findSpot({
  a = null,
  w = 0.9,
  rmin = 0,
  rmax = 60,
  clear = 2.6,
  from = P.pos,
  avoid = [],
  tries = 300,
  edge = null,
  deep = 0,
}) {
  reflow(P.pos.x, P.pos.z);
  const B = bounds(),
    ok = (x, z) => open(x, z) && steps(x, z) < 20000 && (!B || B.depth(x, z) >= deep) && flat(x, z);
  for (let i = 0; i < tries; i++) {
    let x, z;
    if (edge !== null && B) {
      const q = B.at(rnd(B.per)),
        dd = edge + rnd(-0.5, 0.8);
      x = q.x - q.nx * dd;
      z = q.z - q.nz * dd;
      if (a !== null && Math.abs(angd(Math.atan2(x - from.x, z - from.z), a)) > w * (1 + i / 60))
        continue;
    } else {
      const an = a === null ? rnd(TAU) : a + rnd(-w, w) * (1 + i / 120),
        d = rnd(rmin, rmax);
      x = from.x + Math.sin(an) * d;
      z = from.z + Math.cos(an) * d;
    }
    if (!ok(x, z) || avoid.some((q) => Math.hypot(q.x - x, q.z - z) < q.r)) continue;
    let f = true;
    for (let k = 0; k < 8 && f; k++)
      f = ok(x + Math.sin(k * 0.785) * clear, z + Math.cos(k * 0.785) * clear);
    if (f) return { x, z };
  }
  return null;
}
const rot = (g, lx, lz) => ({
  x: g.x + lx * Math.cos(g.yaw) + lz * Math.sin(g.yaw),
  z: g.z - lx * Math.sin(g.yaw) + lz * Math.cos(g.yaw),
});
function fit(g, x, z, yaw) {
  g.x = x;
  g.z = z;
  g.yaw = yaw ?? yawTo({ x, z }, home);
  g.g.position.set(x, 0, z);
  g.g.rotation.y = g.yaw;
  for (const e of g.col) dropSolid(e);
  g.col = [];
  for (const s of [-1, 1]) {
    const q = rot(g, s * 1.7, 0);
    g.col.push(solidDisc(q.x, q.z, 0.6, 4));
  }
  g.col.push(solidDisc(x, z, 0.9, 4, true, false));
  g.door = solidBox(x, z, 1.25, 0.2, g.yaw, 5);
  g.col.push(g.door);
  mow(x, z, 3.8);
}
function prep() {
  teardown();
  const last = G.round % 5 === 0,
    n = last ? 1 : [1, 2, 2, 3, 3][(Math.random() * 5) | 0],
    base = rnd(TAU),
    c = G.boss ? home : { x: home.x, z: home.z },
    R = !G.boss && room();
  if (R) {
    const ds = R.doors
      .slice()
      .sort(() => Math.random() - 0.5)
      .slice(0, n);
    for (const d of ds) {
      const m = make();
      m.k = null;
      m.state = 'sealed';
      m.t = rnd(9);
      m.lit = 0;
      m.openT = 0;
      m.col = [];
      m.fixed = true;
      scene.add(m.g);
      gates.push(m);
      fit(m, d.x, d.z, d.yaw);
    }
    if (gates.length) {
      raster();
      return;
    }
  } // a chamber of blocks: the gates stand in its doorways, facing in
  for (let i = 0; i < n; i++) {
    const a = base + (i * TAU) / n + rnd(-0.3, 0.3);
    let q =
      findSpot({
        a,
        w: 0.35,
        from: c,
        edge: G.boss ? 4.2 : 3.6,
        clear: 2.8,
        avoid: [
          { x: P.pos.x, z: P.pos.z, r: G.boss ? 4 : 10 },
          ...gates.map((g) => ({ x: g.x, z: g.z, r: G.boss ? 7 : 12 })),
        ],
      }) ||
      findSpot({
        from: c,
        edge: G.boss ? 4.2 : 3.6,
        clear: 2.2,
        avoid: gates.map((g) => ({ x: g.x, z: g.z, r: 7 })),
      }) ||
      findSpot({
        rmin: 6,
        rmax: 34,
        from: c,
        clear: 2.2,
        deep: 3,
        avoid: gates.map((g) => ({ x: g.x, z: g.z, r: 7 })),
      });
    if (!q) q = spotNear(P.pos, 12, 20);
    const m = make();
    m.k = null;
    m.state = 'sealed';
    m.t = rnd(9);
    m.lit = 0;
    m.openT = 0;
    m.col = [];
    scene.add(m.g);
    gates.push(m);
    fit(m, q.x, q.z);
  }
  raster();
}
function teardown() {
  for (const g of gates) {
    g.g.removeFromParent();
    for (const e of g.col) dropSolid(e);
    g.s.material.map?.dispose();
    g.s.material.dispose();
  }
  gates.length = 0;
  paths = [];
  opening = null;
  hold = 0;
  marks.length = 0;
}
resetHooks.push(() => {
  teardown();
  built = '';
});
const dest = (r) =>
  G.boss || r % 5 === 0
    ? `Area ${loopOf(r) + 2}: ${regionName(loopOf(r) + 1)}`
    : `Wave ${r + 1}: ${regionName(loopOf(r))}`;
function light(g, k) {
  g.k = k;
  const c = REWARDS[k].color;
  g.state = 'lit';
  g.runes.material = runeM(c);
  for (const d of g.doors) d.cr.material = runeM(c);
  g.p1.material = portalM(c, 0);
  g.p2.material = portalM(c, 1);
  g.b1.material = beamM(c, 0);
  g.b2.material = beamM(c, 1);
  g.b1.visible = g.b2.visible = true;
  g.s.material.map?.dispose();
  g.s.material.dispose();
  g.s.material = plate(k, dest(G.round));
  g.s.visible = true;
  ringFx(g.x, g.z, 3.2, new THREE.Color(c).getHex(), 0.9);
  puff(40, g.x, 0.6, g.z, new THREE.Color(c).getHex(), { spd: 3.5, up: 5, size: 0.8, life: 1 });
  marks.push({ x: g.x, z: g.z, c });
  g.mark = marks.at(-1);
  g.rise = 0;
  g.g.position.y = -7;
}
export function openPaths() {
  if (!gates.length) prep();
  const ks = G.round % 5 === 0 ? ['boon'] : roll(gates.length);
  gates.forEach((g, i) => {
    const min = G.boss ? 5 : 15;
    if (!g.fixed && dist(g, P.pos) < min) {
      const q = findSpot({
        edge: G.boss ? 4.2 : 3.6,
        from: home,
        clear: 2.8,
        avoid: [
          { x: P.pos.x, z: P.pos.z, r: min },
          ...gates.filter((o) => o !== g).map((o) => ({ x: o.x, z: o.z, r: 9 })),
        ],
      });
      if (q) {
        fit(g, q.x, q.z);
        raster();
      }
    }
    light(g, ks[i]);
  });
  paths = gates.slice();
  tone(1.3, 784, 784, 0.16, 'sine');
  tone(1.5, 1175, 1175, 0.12, 'sine', 0.14);
  tone(1.8, 1568, 1568, 0.09, 'sine', 0.3);
  G.gateAt = G.t;
  if (G.boss)
    banner(
      `Onward to ${regionName(loopOf(G.round) + 1)}`,
      'A gate has opened somewhere. Find the light',
      3.6,
    );
  else
    toast(
      'A gate has opened somewhere…',
      paths.length > 1 ? `${paths.length} ways on. Follow the light` : 'Follow the light',
    );
}
export function clearPaths() {
  teardown();
  built = '';
}
// a gate stays lit once opened until the next chamber builds; the pointer and prompt are drawn here
const ip = document.createElement('div');
ip.id = 'iprompt';
$('hud').append(ip);
const pip = document.createElement('div');
pip.id = 'gpip';
pip.innerHTML = '<i></i><b></b>';
$('hud').append(pip);
const pv = V();
export function ask(id, html, p = 0) {
  asked = true;
  const k = id + html;
  if (k !== ipK) {
    ipK = k;
    ip.innerHTML = html;
  }
  ip.style.setProperty('--p', p.toFixed(3));
  ip.classList.add('on');
}
export const holding = () =>
  !!keys.KeyT ||
  (pad.active && !!(pad.gp?.buttons[0]?.pressed || pad.gp?.buttons[pad.cfg.bind.talk]?.pressed));
export const nearGate = () => paths.some((p) => p.state === 'lit' && dist(p, P.pos) < 2.5);
function stepGate(g, dt) {
  g.t += dt;
  if (g.rise != null && g.rise < 1) {
    g.rise = Math.min(1, g.rise + dt / 1.3);
    const e = g.rise * g.rise * (3 - 2 * g.rise);
    g.g.position.y = -7 * (1 - e);
  }
  const on = g.state !== 'sealed';
  g.lit += ((on ? 1 : 0) - g.lit) * Math.min(1, dt * 3);
  if (g.state === 'opening') g.openT = Math.min(1, g.openT + dt / 0.55);
  const T = g.t;
  if (on) {
    const c = REWARDS[g.k].color,
      pu = 0.7 + 0.3 * Math.sin(T * 3.2);
    g.runes.material.emissiveIntensity = (1.1 + 0.8 * pu) * g.lit;
    for (const d of g.doors)
      d.cr.material.emissiveIntensity = (0.9 + 0.9 * pu) * g.lit * (1 - g.openT);
    g.b1.material.opacity = 0.24 + 0.1 * pu + g.openT * 0.25;
    g.b2.material.opacity = 0.4 + 0.15 * pu;
    g.b1.scale.set(1 + 0.06 * Math.sin(T * 2), 1, 1 + 0.06 * Math.sin(T * 2));
    g.s.position.y = 7.4 + Math.sin(T * 2.2) * 0.15;
    if (Math.random() < dt * 7)
      puff(
        1,
        g.x + rnd(-1.8, 1.8),
        rnd(0.3, 5),
        g.z + rnd(-1.8, 1.8),
        new THREE.Color(c).getHex(),
        { up: 1.8, size: 0.4, life: 0.9, spd: 0.3 },
      );
    if (g.state === 'opening') {
      const e = g.openT * g.openT * (3 - 2 * g.openT);
      g.doors.forEach((d, i) => {
        d.d.position.x = (i ? -1 : 1) * e * 1.35;
        d.d.scale.x = (i ? -1 : 1) * (1 - 0.65 * e);
      });
      g.p1.visible = g.p2.visible = true;
      g.p1.material.opacity = Math.min(1, g.openT * 1.6) * 0.95;
      g.p2.material.opacity = Math.min(1, g.openT * 1.6) * 0.75;
      swirl.rotation = T * 0.9;
      swirl2.rotation = -T * 1.5;
    }
  }
}
export function stepPaths(dt, go) {
  const tag = gen + ':' + G.round;
  if (tag !== built && G.round > 0 && !G.busy) {
    built = tag;
    teardown();
  }
  if (!asked) ip.classList.remove('on');
  asked = false;
  for (const g of gates) stepGate(g, dt);
  let near = null,
    nd = 2.5,
    best = null,
    bd = 1e9;
  for (const p of paths) {
    const d = dist(p, P.pos);
    if (p.state === 'lit' && d < nd) {
      near = p;
      nd = d;
    }
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  if (opening) {
    if (opening.openT >= 1) {
      const p = opening;
      opening = null;
      G.exitA = Math.atan2(p.x - home.x, p.z - home.z);
      return go(paths.indexOf(p));
    }
  } else if (near && P.st !== 'dead' && !G.busy) {
    if (holding()) {
      hold += dt;
    } else hold = Math.max(0, hold - dt * 3);
    const R = REWARDS[near.k];
    ask(
      'g',
      `${glyph('talk')} <span>Hold to open</span> <b style="color:${R.color}">${R.name}</b> <i>${dest(G.round)}</i>`,
      hold / HOLD,
    );
    if (hold >= HOLD) {
      hold = 0;
      near.state = 'opening';
      near.openT = 0;
      opening = near;
      dropSolid(near.door);
      near.col.splice(near.col.indexOf(near.door), 1);
      const c = new THREE.Color(R.color).getHex();
      ringFx(near.x, near.z, 4, c, 0.8);
      puff(50, near.x, 1.5, near.z, c, { spd: 4, up: 4, size: 0.9, life: 1 });
      sfx.dash();
      tone(0.9, 523, 1046, 0.18, 'triangle');
      near.lit = 1;
    }
  } else hold = 0;
  // a pointer to the nearest lit gate, until it is on screen
  let show = false;
  if (best && P.st !== 'dead' && !opening) {
    pv.set(best.x, 2.6, best.z).project(cam);
    const beh = pv.z > 1;
    let x = pv.x * (beh ? -1 : 1),
      y = pv.y * (beh ? -1 : 1);
    const m = Math.max(Math.abs(x) / 0.84, Math.abs(y) / 0.76, beh ? 1.01 : 0);
    show = m > 1 || bd > 34;
    if (show) {
      const k = m > 1 ? 1 / m : 1;
      x *= k;
      y *= k;
      pip.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px,${(-y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%)`;
      pip.firstChild.style.transform = `rotate(${Math.atan2(x * cam.aspect, y) * 57.3}deg)`;
      pip.lastChild.textContent = Math.round(bd) + ' m';
      pip.style.setProperty('--c', REWARDS[best.k].color);
    }
  }
  pip.classList.toggle('on', show);
}
export const askedNow = () => asked;
