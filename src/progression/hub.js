// The Last Connection: the walkable hub between runs, a cave sanctuary under the dead Internet.
// A hand-shaped 30 m room built far from the endless map (so no chunk, prop or collider of the world can reach it) with the player's own hero walking in it.
// Each station is a landmark you walk up to; press the talk key (T / A) to use it. Screens: Mirror of Clout (per-hero stats, bought with banked Aura), Forge (placeholder),
// Weapon Rack, Item Shelf (keepsakes + Archive), Armour Stand; the Altar, Badge Wall, Hero Mirror, Gate and the talking NPCs reuse what the game already has.
// Hooks from main.js: enter() leave() step(dt) view(cp,ct) key(e) back() interact() near() hooks{run,hero}; progress.js keeps the bank (save.aura) and what was found.
import RAPIER from 'rapier';
import {
  THREE,
  scene,
  V,
  TAU,
  rnd,
  pickOne,
  clamp,
  dist,
  weld,
  inked,
  RB,
  toon,
  seeThrough,
  $,
  cam,
} from '../core/core.js';
import { G, P, S, aim } from '../core/state.js';
import { world, grp, G_S, baked, paint, lamps, phase } from '../world/world.js';
import { stepPlayer, moveDir } from '../player/player.js';
import { puff, sfx, ringFx } from '../effects/fx.js';
import { screen, toast, kicon, flaskSvg } from '../ui/ui.js';
import { glyph } from '../ui/gamepad.js';
import { WEAPONS, STATS, TIER, TIER_C } from '../player/weapons.js';
import { NPC as NPCM, WEAPON as WGEO } from '../animation/models.js';
import { npc } from '../story/npcs.js';
import { all } from '../player/upgrades.js';
import { gicon } from '../icons/gameicons.js';
import { Q } from '../story/quests.js';
import { POSTS } from '../story/story.js';
import { ach } from './achievements.js';
import * as META from './meta.js';
import * as PR from './progress.js';
const HX = 0,
  HZ = -320,
  WALL = 15.2,
  H = Math.PI / 2,
  esc = (t) =>
    String(t ?? '').replace(
      /[&<>"]/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
    ),
  fmt = (n) => Math.round(n).toLocaleString('en-US');
export const hub = { hooks: { run() {}, hero() {} } };
let active = false,
  built = false,
  ui = null,
  tab = 0,
  t = 0,
  root,
  fog0 = null,
  nearest = null,
  lastP = '',
  cardT = 0;
const save = PR.save,
  glows = [],
  rings = new Map(),
  npcs = {},
  statics = [],
  labels = new Map(),
  moteM = [];
let motes = null;
/* ── numbers: the Souls-like cost of the next stat level, steeper each time (about 400 for the first, about 9000 for the 21st) ── */
export const levelCost = (n) => Math.round((400 * 1.17 ** Math.max(0, n)) / 5) * 5;
export const heroLv = (id) => ({
  vig: 0,
  end: 0,
  str: 0,
  dex: 0,
  int: 0,
  arc: 0,
  ...(save.heroStats?.[id] || {}),
});
export const totalLv = (id) => Object.values(heroLv(id)).reduce((a, b) => a + b, 0);
export const bankAura = PR.bankAura;
// stats apply at the start of a run: the hero's own numbers plus every level bought at the Mirror of Clout
export function applyStats() {
  const h = P.hero;
  if (!h) return;
  const L = heroLv(h.id);
  for (const k in L) {
    if (!L[k]) continue;
    P.stats[k] = (P.stats[k] ?? 10) + L[k];
  }
  if (L.vig) {
    P.max += 8 * L.vig;
    P.hp = P.max;
  }
  if (L.end) {
    P.staM += 4 * L.end;
    P.sta = P.staM;
  }
}
const EFFECT = {
  vig: '+8 maximum health per level, a little more resistance',
  end: '+4 stamina per level, and it refills faster',
  str: 'Strong weapons and heavy blows hit harder',
  dex: 'Fast weapons and quick swings hit harder',
  int: 'Magic weapons and charms hit harder',
  arc: 'Ailments build faster, and chests roll better',
};

/* ── the places ── */
const ST = [
  {
    id: 'gate',
    name: 'Gate of Light',
    verb: 'Begin a run',
    x: 0,
    z: -12.4,
    r: 3.6,
    y: 5.4,
    c: '#ffe9a8',
  },
  {
    id: 'badges',
    name: 'Badge Wall',
    verb: 'Read the wall',
    x: -7.2,
    z: -12.5,
    r: 3.2,
    y: 4.6,
    c: '#ffd24a',
  },
  {
    id: 'weapons',
    name: 'Weapon Rack',
    verb: 'See every weapon',
    x: 7.2,
    z: -12.5,
    r: 3.0,
    y: 3.8,
    c: '#d0d8e8',
  },
  {
    id: 'mirror',
    name: 'Hero Mirror',
    verb: 'Change hero',
    x: -10.4,
    z: -8.4,
    r: 3.1,
    y: 5.0,
    c: '#7fd0ff',
    yaw: 0.35,
  },
  {
    id: 'clout',
    name: 'Mirror of Clout',
    verb: 'Raise your stats',
    x: 10.4,
    z: -8.4,
    r: 3.1,
    y: 5.1,
    c: '#ffd7a0',
    yaw: -0.35,
  },
  {
    id: 'altar',
    name: 'Blood Altar',
    verb: 'Spend Receipts',
    x: -13.0,
    z: -2.6,
    r: 3.3,
    y: 3,
    c: '#ff6a5a',
    yaw: 0.5,
  },
  {
    id: 'forge',
    name: 'The Forge',
    verb: 'Weapon upgrades',
    x: 13.0,
    z: -2.6,
    r: 3.3,
    y: 4.4,
    c: '#ffa24a',
    yaw: -0.5,
  },
  {
    id: 'armour',
    name: 'Armour Stand',
    verb: 'Look closer',
    x: -9.6,
    z: 9.6,
    r: 3.0,
    y: 3.4,
    c: '#aab3c0',
    yaw: 0.5,
  },
  {
    id: 'items',
    name: 'Item Shelf',
    verb: 'See keepsakes',
    x: 9.8,
    z: 9.4,
    r: 3.0,
    y: 3.8,
    c: '#c9a6ff',
    yaw: -0.7,
  },
  {
    id: 'warden',
    npc: 1,
    name: 'The Warden',
    verb: 'Talk',
    x: 3.3,
    z: -9.6,
    r: 2.3,
    y: 3,
    c: '#9fe3d8',
    yaw: 0.2,
  },
  {
    id: 'mo',
    npc: 1,
    name: 'Cozy Mo',
    verb: 'Talk',
    x: -12.6,
    z: 3.6,
    r: 2.6,
    y: 3.2,
    c: '#f2a98a',
    yaw: 0.6,
  },
  {
    id: 'patty',
    npc: 1,
    name: 'Patty',
    verb: 'Talk',
    x: 12.4,
    z: 3.6,
    r: 2.6,
    y: 3.2,
    c: '#6f8cff',
    yaw: -0.6,
  },
  {
    id: 'gran',
    npc: 1,
    name: 'Grandma Glitch',
    verb: 'Talk',
    x: -4.6,
    z: 11.6,
    r: 2.5,
    y: 3.2,
    c: '#c9a6ff',
    yaw: 0.2,
  },
  {
    id: 'dex',
    npc: 1,
    name: 'Dex the Modder',
    verb: 'Talk',
    x: 10.4,
    z: -0.2,
    r: 2.4,
    y: 3.2,
    c: '#4fe0b0',
    yaw: -0.6,
  },
].map((s) => ({ yaw: 0, ...s }));
const at = (id) => ST.find((s) => s.id === id);
const met = (id) => id === 'warden' || (save.npc?.[id]?.n || 0) > 0;

/* ── building blocks ── */
const c_ = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n),
  s_ = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h),
  t_ = (r, tb, arc = TAU) => new THREE.TorusGeometry(r, tb, 8, 28, arc),
  k_ = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const STONE = '#565c70',
  STONE2 = '#6b7288',
  DARK = '#262a38',
  WOOD = '#6a4a34',
  BRASS = '#c8a24a';
const add = (g, parts, m = paint, x = 0, y = 0, z = 0) => inked(weld(parts), m, x, y, z, g);
const glowMat = (hex, k = 1.8, o = {}) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), ...o });
function glow(g, geo, hex, k, x, y, z, o = {}) {
  const m = glowMat(hex, k, o.mat),
    q = new THREE.Mesh(geo, m);
  q.position.set(x, y, z);
  if (o.rot) q.rotation.set(...o.rot);
  if (o.sc) q.scale.set(...o.sc);
  g.add(q);
  glows.push({
    m,
    c: new THREE.Color(hex),
    k,
    a: o.a ?? 0.12,
    f: o.f ?? 4 + Math.random() * 5,
    p: Math.random() * 9,
  });
  return q;
}
function tex(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const g = cv.getContext('2d');
  draw(g, w, h);
  const x = new THREE.CanvasTexture(cv);
  x.colorSpace = THREE.SRGBColorSpace;
  x.anisotropy = 4;
  return { x, cv, g };
}
// a little CRT: a dark tinted pane, scanlines and a few lines of text
function screenTex(lines, col = '#4fe0d2', bg = '#07121a', noise = 0) {
  const T = tex(160, 100, (g, w, h) => draw(g, w, h));
  function draw(g, w, h) {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (noise) {
      const d = g.createImageData(w, h);
      for (let i = 0; i < d.data.length; i += 4) {
        const v = Math.random() < 0.5 ? Math.random() * 255 : 0;
        d.data[i] = v * 0.7;
        d.data[i + 1] = v;
        d.data[i + 2] = v;
        d.data[i + 3] = 255;
      }
      g.putImageData(d, 0, 0);
    }
    g.fillStyle = col;
    g.textAlign = 'center';
    g.font = 'bold 24px monospace';
    lines.forEach((l, i) => {
      g.font = (i ? '14px' : 'bold 26px') + ' monospace';
      g.fillText(l, w / 2, h / 2 - (lines.length - 1) * 12 + i * 26);
    });
    g.fillStyle = '#0006';
    for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  }
  T.draw = () => {
    draw(T.g, 160, 100);
    T.x.needsUpdate = true;
  };
  return T;
}
function monitor(g, x, y, z, w, h, yaw, lines, col, o = {}) {
  const T = screenTex(lines, col, o.bg, o.noise),
    m = new THREE.Group();
  m.position.set(x, y, z);
  m.rotation.set(o.tilt || 0, yaw, o.roll || 0);
  g.add(m);
  add(m, [[RB(w + 0.22, h + 0.22, 0.16, 0.05), DARK, [0, 0, -0.1]]]);
  const f = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: T.x, color: new THREE.Color(1.5, 1.5, 1.5) }),
  );
  m.add(f);
  glows.push({
    m: f.material,
    c: new THREE.Color(1, 1, 1),
    k: 1.5,
    a: 0.1,
    f: 2 + Math.random() * 7,
    p: Math.random() * 9,
  });
  if (o.noise) statics.push(T);
  return m;
}
const cable = (pts, r = 0.07) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), 18, r, 5);
const colliders = [],
  fixedB = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
const ball = (x, z, r, h = 2.2) =>
  colliders.push(
    world.createCollider(
      RAPIER.ColliderDesc.cylinder(h, r)
        .setTranslation(HX + x, h, HZ + z)
        .setCollisionGroups(grp(G_S, 15)),
      fixedB,
    ),
  );
const slab = (x, z, hx, hz, yaw = 0, h = 2.2) =>
  colliders.push(
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(hx, h, hz)
        .setTranslation(HX + x, h, HZ + z)
        .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })
        .setCollisionGroups(grp(G_S, 15)),
      fixedB,
    ),
  );

/* ── the room ── */
function floorTexture() {
  const S_ = 1024,
    R = 17.5,
    T = tex(S_, S_, (g) => {
      const X = (x) => ((x / R + 1) / 2) * S_,
        Z = (z) => ((z / R + 1) / 2) * S_,
        m = S_ / 2 / R;
      g.fillStyle = '#2a2e3c';
      g.fillRect(0, 0, S_, S_);
      for (let q = 1.1; q < R; q += 1.45) {
        const n = Math.max(6, Math.round((q * TAU) / 1.9));
        for (let i = 0; i < n; i++) {
          if (Math.random() < 0.07) continue;
          const a = ((i + ((q * 3) % 1)) / n) * TAU;
          g.save();
          g.translate(X(Math.sin(a) * q), Z(Math.cos(a) * q));
          g.rotate(-a);
          g.fillStyle = pickOne(['#3a3f51', '#353a4b', '#41465a', '#30354a']);
          g.strokeStyle = '#1b1e29';
          g.lineWidth = 3;
          g.beginPath();
          g.roundRect(
            ((-q * TAU) / n) * m * 0.48,
            -0.68 * m,
            ((q * TAU) / n) * m * 0.96,
            1.36 * m,
            5,
          );
          g.fill();
          g.stroke();
          g.restore();
        }
      }
      g.lineCap = 'round';
      g.strokeStyle = '#4fe0d2';
      g.globalAlpha = 0.5;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(X(0), Z(0), 3.6 * m, 0, TAU);
      g.stroke();
      g.globalAlpha = 0.3;
      g.beginPath();
      g.arc(X(0), Z(0), 4.1 * m, 0, TAU);
      g.stroke();
      g.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU,
          b = ((i + 2) / 5) * TAU;
        g.globalAlpha = 0.4;
        g.beginPath();
        g.moveTo(X(Math.sin(a) * 3.6), Z(Math.cos(a) * 3.6));
        g.lineTo(X(Math.sin(b) * 3.6), Z(Math.cos(b) * 3.6));
        g.stroke();
      }
      g.setLineDash([10, 14]);
      g.globalAlpha = 0.22;
      for (const s of ST) {
        if (s.npc) continue;
        g.beginPath();
        g.moveTo(X(0), Z(0));
        g.lineTo(X(s.x * 0.82), Z(s.z * 0.82));
        g.stroke();
      }
      g.setLineDash([]);
      for (let i = 0; i < 320; i++) {
        const a = rnd(TAU),
          r = Math.sqrt(Math.random()) * R * 0.95;
        g.globalAlpha = rnd(0.15, 0.7);
        g.fillStyle = pickOne(['#4fe0d2', '#ff6ad5', '#ffffff', '#ffd24a', '#6f8cff']);
        const z = rnd(2, 6);
        g.fillRect(X(Math.sin(a) * r), Z(Math.cos(a) * r), z, z);
      }
      g.globalAlpha = 1;
      const v = g.createRadialGradient(S_ / 2, S_ / 2, S_ * 0.26, S_ / 2, S_ / 2, S_ / 2);
      v.addColorStop(0, '#0000');
      v.addColorStop(1, '#07080cf0');
      g.fillStyle = v;
      g.fillRect(0, 0, S_, S_);
    });
  return T.x;
}
function caveWall(g) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 96, 12, true),
    p = geo.attributes.position,
    C = new Float32Array(p.count * 3),
    col = new THREE.Color(),
    Hh = 15,
    n = (a, y) =>
      Math.sin(a * 3 + y * 0.9) * 0.5 +
      Math.sin(a * 7 - y * 1.7 + 2) * 0.3 +
      Math.sin(a * 13 + y * 3.1) * 0.2;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)),
      y = (p.getY(i) + 0.5) * Hh,
      w = n(a, y),
      r =
        WALL +
        0.9 +
        (w * 0.5 + 0.5) * 2.3 +
        y * 0.12 +
        (y > 0.1 && y < 9 ? Math.max(0, Math.sin(a * 5 + y * 0.7)) * 0.9 : 0);
    p.setXYZ(i, Math.sin(a) * r, y - 0.2, Math.cos(a) * r);
    col
      .set('#2a3042')
      .lerp(
        new THREE.Color('#3f475f'),
        clamp(w * 0.5 + 0.45, 0, 1) * (0.6 + 0.4 * Math.sin(y * 1.7)),
      )
      .multiplyScalar(1 - clamp(y / Hh, 0, 1) * 0.45);
    C.set([col.r, col.g, col.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, toon(0xffffff, { vertexColors: true, side: THREE.BackSide }));
  m.receiveShadow = true;
  g.add(m);
}
function ring(x, z, hex, r = 1.7) {
  const m = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex).multiplyScalar(1.6),
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      side: 2,
    }),
    q = new THREE.Mesh(new THREE.RingGeometry(r - 0.12, r, 48).rotateX(-H), m);
  q.position.set(x, 0.03, z);
  root.add(q);
  return m;
}

/* ── the landmarks ── */
const BUILD = {
  gate(g, s) {
    add(g, [
      [RB(1.4, 6.6, 1.4, 0.14), STONE, [-2.7, 3.3, 0]],
      [RB(1.4, 6.6, 1.4, 0.14), STONE, [2.7, 3.3, 0]],
      [RB(7.4, 1.1, 1.6, 0.14), STONE2, [0, 6.9, 0]],
      [RB(1.9, 0.5, 1.9, 0.1), STONE2, [-2.7, 0.25, 0]],
      [RB(1.9, 0.5, 1.9, 0.1), STONE2, [2.7, 0.25, 0]],
      [RB(1.1, 0.5, 1.1, 0.1), STONE2, [-2.7, 7.65, 0]],
      [RB(1.1, 0.5, 1.1, 0.1), STONE2, [2.7, 7.65, 0]],
      [RB(5.4, 0.22, 2.6, 0.06), '#4a5068', [0, 0.11, 1.7]],
      [RB(4.6, 0.22, 2.2, 0.06), '#555b74', [0, 0.33, 1.55]],
    ]);
    for (const x of [-2.7, 2.7])
      for (let i = 0; i < 4; i++)
        glow(g, new THREE.BoxGeometry(0.5, 0.1, 0.04), '#ffe9a8', 2, x, 1.4 + i * 1.35, 0.72, {
          a: 0.25,
        });
    const gt = tex(64, 128, (c, w, h) => {
      const v = c.createLinearGradient(0, 0, 0, h);
      v.addColorStop(0, '#fff6d0');
      v.addColorStop(0.55, '#ffe9a8');
      v.addColorStop(1, '#ffd35a');
      c.fillStyle = v;
      c.fillRect(0, 0, w, h);
      const e = c.createLinearGradient(0, 0, w, 0);
      e.addColorStop(0, '#000');
      e.addColorStop(0.25, '#fff');
      e.addColorStop(0.75, '#fff');
      e.addColorStop(1, '#000');
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = e;
      c.fillRect(0, 0, w, h);
    });
    const pl = new THREE.Mesh(
      new THREE.PlaneGeometry(4.1, 6.2),
      new THREE.MeshBasicMaterial({
        map: gt.x,
        color: new THREE.Color(1.7, 1.55, 1.1),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: 2,
      }),
    );
    pl.position.set(0, 3.2, 0.05);
    g.add(pl);
    g.userData.pl = pl;
    const fl = new THREE.Mesh(
      new THREE.PlaneGeometry(4, 6).rotateX(-H),
      new THREE.MeshBasicMaterial({
        map: gt.x,
        color: new THREE.Color(1.2, 1.05, 0.7),
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: 2,
      }),
    );
    fl.position.set(0, 0.06, 3.3);
    g.add(fl);
    ball(s.x - 2.7, s.z, 0.8);
    ball(s.x + 2.7, s.z, 0.8);
    slab(s.x, s.z - 1.1, 4, 0.7, 0, 3);
  },
  mirror(g, s) {
    add(g, [
      [t_(1.2, 0.11), BRASS, [0, 2.45, 0], [0, 0, 0], [1, 1.65, 1]],
      [t_(1.32, 0.05), '#e8d08a', [0, 2.45, -0.02], [0, 0, 0], [1, 1.65, 1]],
      [RB(2.5, 0.3, 1.0, 0.08), STONE2, [0, 0.15, 0]],
      [RB(0.16, 1.0, 0.16), BRASS, [-0.8, 0.8, -0.1], [0, 0, 0.26]],
      [RB(0.16, 1.0, 0.16), BRASS, [0.8, 0.8, -0.1], [0, 0, -0.26]],
      [s_(0.14), BRASS, [0, 4.55, 0]],
    ]);
    const mt = tex(64, 128, (c, w, h) => {
      const v = c.createLinearGradient(0, 0, w, h);
      v.addColorStop(0, '#bff0ff');
      v.addColorStop(0.5, '#5fb0ff');
      v.addColorStop(1, '#7a6fff');
      c.fillStyle = v;
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 0.35;
      c.fillStyle = '#fff';
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.ellipse(rnd(w), rnd(h), rnd(2, 6), rnd(10, 40), 0.5, 0, TAU);
        c.fill();
      }
    });
    const f = new THREE.Mesh(
      new THREE.CircleGeometry(1.1, 40),
      new THREE.MeshBasicMaterial({ map: mt.x, color: new THREE.Color(1.15, 1.2, 1.4) }),
    );
    f.scale.set(1, 1.65, 1);
    f.position.set(0, 2.45, 0.02);
    g.add(f);
    glows.push({ m: f.material, c: new THREE.Color(1, 1, 1), k: 1.25, a: 0.1, f: 2.2, p: 1 });
    slab(s.x, s.z, 1.2, 0.6, s.yaw, 3);
  },
  clout(g, s) {
    const legs = [0, 1, 2].map((i) => {
      const a = (i / 3) * TAU + 0.5;
      return [
        c_(0.04, 0.05, 1.8, 6),
        '#2c2f3c',
        [Math.sin(a) * 0.45, 0.85, Math.cos(a) * 0.45],
        [Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25],
      ];
    });
    add(g, [
      ...legs,
      [c_(0.05, 0.05, 1.5, 6), '#2c2f3c', [0, 2, 0]],
      [RB(0.8, 1.15, 0.08, 0.04), '#15161e', [0, 2.9, -0.1]],
      [RB(0.5, 0.3, 0.3, 0.04), '#2c2f3c', [0, 0.55, 0]],
      [c_(0.55, 0.6, 0.12, 16), STONE2, [0, 0.06, 0]],
    ]);
    glow(g, new THREE.TorusGeometry(1.15, 0.12, 10, 40), '#fff0d8', 2.4, 0, 2.95, 0, { a: 0.06 });
    monitor(g, 0, 2.95, 0.0, 0.9, 1.0, 0, ['LIVE', '0 viewers', '♥ 0'], '#ff8aa8', '#1a1017');
    glow(g, new THREE.SphereGeometry(0.12, 8, 6), '#ff4a4a', 2.4, 0.38, 3.55, 0.05, {
      a: 0.5,
      f: 3,
    });
    for (let i = 0; i < 5; i++)
      glow(
        g,
        new THREE.CylinderGeometry(0.16, 0.16, 0.04, 10).rotateX(H),
        '#ffd24a',
        1.9,
        -1.4 + i * 0.7,
        0.5 + Math.abs(Math.sin(i)) * 0.2,
        1.25,
        { a: 0.2 },
      );
    ball(s.x, s.z, 0.7, 2.5);
  },
  altar(g, s) {
    add(g, [
      [RB(1.6, 1.05, 2.8, 0.1), STONE, [0, 0.52, 0]],
      [RB(1.9, 0.2, 3.1, 0.08), STONE2, [0, 1.1, 0]],
      [c_(0.82, 0.9, 0.2, 18), '#4a2a2e', [0, 1.28, 0]],
      [RB(0.2, 0.3, 0.2, 0.04), STONE2, [-0.55, 1.4, -1.2]],
      [RB(0.2, 0.3, 0.2, 0.04), STONE2, [-0.55, 1.4, 1.2]],
      ...[
        [-0.5, -0.9],
        [-0.5, 0.9],
        [0.5, -0.9],
        [0.5, 0.9],
      ].map(([x, z]) => [c_(0.07, 0.07, 0.4, 8), '#e8dcc0', [x, 1.5, z * 1.1]]),
    ]);
    glow(g, new THREE.CircleGeometry(0.68, 24).rotateX(-H), '#ff2a3a', 2, 0, 1.4, 0, {
      a: 0.2,
      f: 2,
    });
    for (const [x, z] of [
      [-0.5, -0.99],
      [-0.5, 0.99],
      [0.5, -0.99],
      [0.5, 0.99],
    ])
      glow(g, new THREE.SphereGeometry(0.06, 6, 5), '#ffb040', 2.6, x, 1.76, z, { a: 0.4, f: 11 });
    for (let i = 0; i < 3; i++)
      glow(g, new THREE.BoxGeometry(0.04, 0.5, 0.2), '#ff4a4a', 1.8, 0.82, 0.55, -0.8 + i * 0.8, {
        a: 0.2,
      });
    glow(g, new THREE.RingGeometry(1.5, 1.65, 40).rotateX(-H), '#ff3a3a', 1.6, 0, 0.04, 0, {
      a: 0.2,
      f: 2,
      mat: { transparent: true, opacity: 0.55, side: 2, depthWrite: false },
    });
    slab(s.x, s.z, 1.0, 1.6, s.yaw, 2.4);
  },
  forge(g, s) {
    add(g, [
      [RB(2.6, 2.6, 1.9, 0.12), '#4b4e5c', [0, 1.3, -0.2]],
      [RB(2.0, 0.4, 1.4, 0.08), '#3a3c48', [0, 2.8, -0.2]],
      [c_(0.42, 0.55, 2.3, 10), '#3a3c48', [0.6, 3.8, -0.3]],
      [RB(2.9, 0.25, 2.2, 0.06), STONE2, [0, 0.12, -0.2]],
      [c_(0.34, 0.44, 0.6, 10), '#3a3c48', [-2.0, 0.3, 1.4]],
      [RB(1.3, 0.34, 0.6, 0.06), '#8a8ea0', [-2.0, 0.78, 1.4]],
      [k_(0.17, 0.7, 6), '#8a8ea0', [-2.8, 0.8, 1.4], [0, 0, H]],
      [RB(0.8, 0.1, 0.18, 0.03), WOOD, [-1.2, 0.22, 2.0], [0, 0.4, 0]],
    ]);
    glow(g, new THREE.PlaneGeometry(1.35, 0.95), '#ff8a2a', 2.2, 0, 1.0, 0.78, { a: 0.18, f: 7 });
    glow(g, new THREE.PlaneGeometry(1.5, 0.18), '#ffd060', 2.4, 0, 0.46, 0.8, { a: 0.3, f: 9 });
    monitor(g, -0.0, 2.1, 0.78, 0.8, 0.5, 0, ['MOD', 'LOADING', '…'], '#4fe0b0', '#06140f');
    slab(s.x, s.z, 1.5, 1.2, s.yaw, 2.6);
  },
  badges(g, s) {
    add(g, [
      [RB(5.6, 3.4, 0.26, 0.08), '#3b2f2c', [0, 2.2, 0]],
      [RB(5.9, 0.2, 0.34, 0.06), '#6a4a34', [0, 3.98, 0]],
      [RB(5.9, 0.2, 0.34, 0.06), '#6a4a34', [0, 0.42, 0]],
      [RB(0.3, 2.2, 0.3, 0.06), '#6a4a34', [-2.6, 1.1, -0.1]],
      [RB(0.3, 2.2, 0.3, 0.06), '#6a4a34', [2.6, 1.1, -0.1]],
    ]);
    const lit = Math.round((ach.count() / ach.total()) * 15);
    for (let i = 0; i < 15; i++) {
      const x = -2.2 + (i % 5) * 1.1,
        y = 3.4 - Math.floor(i / 5) * 0.95,
        on = i < lit;
      if (on)
        glow(
          g,
          new THREE.CylinderGeometry(0.34, 0.34, 0.07, 16).rotateX(H),
          ['#ffd24a', '#ff8aa8', '#4fe0d2', '#c9a6ff', '#8fd05a'][i % 5],
          1.9,
          x,
          y,
          0.18,
          { a: 0.12 },
        );
      else {
        const m = new THREE.Mesh(
          new THREE.CylinderGeometry(0.34, 0.34, 0.05, 16).rotateX(H),
          new THREE.MeshBasicMaterial({ color: 0x2a2f40 }),
        );
        m.position.set(x, y, 0.16);
        g.add(m);
      }
    }
    slab(s.x, s.z, 2.8, 0.4, s.yaw, 2.4);
  },
  weapons(g, s) {
    add(g, [
      [RB(0.22, 3.2, 0.22, 0.05), WOOD, [-2.3, 1.6, 0]],
      [RB(0.22, 3.2, 0.22, 0.05), WOOD, [2.3, 1.6, 0]],
      [RB(4.8, 0.16, 0.2, 0.04), WOOD, [0, 0.7, -0.05]],
      [RB(4.8, 0.16, 0.2, 0.04), WOOD, [0, 2.4, -0.05]],
      [RB(5.0, 0.12, 0.5, 0.04), '#4a3a30', [0, 0.06, 0.1]],
    ]);
    const ids = WEAPONS.map((w) => w.id)
      .filter((i) => WGEO[i])
      .slice(0, 7);
    ids.forEach((id, i) => {
      try {
        const m = inked(WGEO[id](), paint, -1.95 + i * 0.65, 0.55 + 0.24 * (i % 2), 0.12, g);
        m.rotation.x = -H;
        m.rotation.z = ((i % 3) - 1) * 0.07;
        m.scale.setScalar(0.82);
      } catch (e) {}
    });
    slab(s.x, s.z, 2.5, 0.5, s.yaw, 2.4);
  },
  items(g, s) {
    add(g, [
      [RB(3.6, 3.3, 0.8, 0.08), '#3e3029', [0, 1.65, -0.1]],
      [RB(3.3, 0.14, 0.9, 0.04), '#6a4a34', [0, 0.55, 0.0]],
      [RB(3.3, 0.14, 0.9, 0.04), '#6a4a34', [0, 1.45, 0.0]],
      [RB(3.3, 0.14, 0.9, 0.04), '#6a4a34', [0, 2.35, 0.0]],
      [RB(3.8, 0.2, 1.0, 0.05), '#6a4a34', [0, 3.35, 0]],
    ]);
    const cs = ['#4fe0d2', '#ffd24a', '#ff6ad5', '#c9a6ff', '#8fd05a', '#ff8a5a', '#6f8cff'];
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 5; i++) {
        const x = -1.4 + i * 0.7 + rnd(-0.1, 0.1),
          y = 0.68 + r * 0.9,
          k = cs[(i + r * 2) % cs.length],
          sh = (i + r) % 3;
        glow(
          g,
          sh === 0
            ? new THREE.OctahedronGeometry(0.17)
            : sh === 1
              ? new THREE.SphereGeometry(0.15, 8, 6)
              : new THREE.BoxGeometry(0.24, 0.24, 0.24),
          k,
          1.5,
          x,
          y + 0.17,
          0.12,
          { a: 0.2, f: 2 + Math.random() * 3 },
        );
      }
    slab(s.x, s.z, 2, 0.5, s.yaw, 2.4);
  },
  armour(g, s) {
    add(g, [
      [c_(0.8, 0.9, 0.16, 16), STONE2, [0, 0.08, 0]],
      [c_(0.06, 0.06, 1.4, 6), '#4a3a30', [0, 0.8, 0]],
      [c_(0.34, 0.42, 1.0, 12), '#5b5446', [0, 1.6, 0], [0, 0, 0], [1.1, 1, 0.7]],
      [s_(0.46, 14, 10), '#5b5446', [0, 2.2, 0], [0, 0, 0], [1.1, 0.4, 0.65]],
      [s_(0.23, 12, 10), '#6b6454', [0, 2.6, 0]],
      [c_(0.08, 0.1, 0.3, 8), '#4a3a30', [0, 2.35, 0]],
      [RB(0.12, 0.5, 0.08, 0.03), '#4a3a30', [-0.62, 1.75, 0], [0, 0, 0.5]],
      [RB(0.12, 0.5, 0.08, 0.03), '#4a3a30', [0.62, 1.75, 0], [0, 0, -0.5]],
    ]);
    ball(s.x, s.z, 0.7);
  },
  mo(g, s) {
    add(g, [
      [RB(2.5, 1.0, 1.1, 0.08), '#8a6a4a', [0, 0.5, 0]],
      [RB(2.7, 0.12, 1.3, 0.04), '#a58058', [0, 1.04, 0]],
      [RB(0.14, 3.0, 0.14, 0.03), WOOD, [-1.2, 1.5, -0.55]],
      [RB(0.14, 3.0, 0.14, 0.03), WOOD, [1.2, 1.5, -0.55]],
      [RB(2.8, 0.1, 0.1, 0.03), WOOD, [0, 3.0, -0.55]],
      ...[0, 1, 2, 3, 4, 5].map((i) => [
        RB(0.46, 0.08, 1.7, 0.02),
        i % 2 ? '#e8d9b0' : '#7f9f7a',
        [-1.15 + i * 0.46, 2.75 - 0.0, 0.15],
        [0.38, 0, 0],
      ]),
      [s_(0.2, 10, 8), '#6a5a4a', [0.7, 1.32, 0.1], [0, 0, 0], [1, 0.85, 1]],
      [c_(0.05, 0.07, 0.28, 6), '#6a5a4a', [0.92, 1.36, 0.1], [0, 0, -1]],
      [c_(0.09, 0.07, 0.13, 8), '#f4e7c8', [-0.5, 1.16, 0.25]],
      [c_(0.09, 0.07, 0.13, 8), '#f4e7c8', [-0.2, 1.16, 0.35]],
    ]);
    glow(g, new THREE.SphereGeometry(0.13, 8, 6), '#ffd890', 2.2, -0.9, 2.5, 0.55, {
      a: 0.25,
      f: 6,
    });
    slab(s.x, s.z, 1.4, 0.7, s.yaw, 2.4);
  },
  patty(g, s) {
    add(g, [
      [RB(3.4, 0.1, 2.2, 0.04), '#4a63d8', [0, 0.05, 0]],
      [RB(3.0, 0.12, 0.12, 0.02), '#fff', [0, 0.1, 0.5]],
      [RB(3.0, 0.12, 0.12, 0.02), '#fff', [0, 0.1, -0.5]],
      ...[-1, 1].flatMap((d) => [[k_(0.2, 0.45, 8), '#ff8a2a', [d * 1.5, 0.3, 1.3]]]),
      [RB(0.14, 2.0, 0.14, 0.03), '#2c2f3c', [1.6, 1.0, -0.9]],
      [RB(1.6, 1.0, 0.14, 0.05), '#15161e', [1.6, 2.2, -0.9]],
    ]);
    monitor(g, 1.6, 2.2, -0.8, 1.4, 0.8, 0, ['TIME', '0:39.8', 'NEW PB?'], '#6f8cff', '#08102a');
    slab(s.x, s.z, 1.6, 1.1, s.yaw, 0.3);
  },
  gran(g, s) {
    add(g, [
      [RB(1.0, 0.14, 0.9, 0.05), '#7a4a6a', [0, 0.62, 0]],
      [RB(1.0, 1.2, 0.12, 0.05), '#7a4a6a', [0, 1.2, -0.42], [-0.15, 0, 0]],
      [RB(0.12, 0.5, 0.8, 0.04), '#5a3a4a', [-0.55, 0.9, 0]],
      [RB(0.12, 0.5, 0.8, 0.04), '#5a3a4a', [0.55, 0.9, 0]],
      [t_(0.7, 0.05, Math.PI), '#4a3040', [-0.55, 0.7, 0], [0, H, Math.PI]],
      [t_(0.7, 0.05, Math.PI), '#4a3040', [0.55, 0.7, 0], [0, H, Math.PI]],
      [s_(0.2, 10, 8), '#ff5ec4', [1.1, 0.2, 0.6]],
      [s_(0.15, 10, 8), '#18d6c6', [1.4, 0.15, 0.9]],
      [c_(0.05, 0.07, 2.6, 6), '#2c2f3c', [-1.5, 1.3, -0.3]],
      [k_(0.5, 0.55, 10), '#c9a6ff', [-1.5, 2.8, -0.3]],
    ]);
    glow(g, new THREE.SphereGeometry(0.2, 8, 6), '#ffe0a0', 2.3, -1.5, 2.6, -0.3, { a: 0.08 });
    slab(s.x, s.z, 0.8, 0.7, s.yaw, 0.8);
  },
  warden(g, s) {
    add(g, [
      [c_(0.07, 0.09, 3.2, 6), '#2c2f3c', [1.3, 1.6, 0]],
      [RB(0.5, 0.6, 0.5, 0.06), DARK, [1.3, 3.2, 0]],
    ]);
    glow(g, new THREE.BoxGeometry(0.36, 0.45, 0.36), '#9fe3d8', 2.1, 1.3, 3.2, 0, {
      a: 0.2,
      f: 2.5,
    });
  },
};
function stations() {
  for (const s of ST) {
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);
    g.rotation.y = s.yaw;
    root.add(g);
    s.g = g;
    if (BUILD[s.id]) BUILD[s.id](g, s);
    if (!s.npc) rings.set(s.id, ring(s.x, s.z, s.c, s.id === 'gate' ? 2.9 : 1.8));
    if (s.npc) {
      const nm = NPCM?.[s.id]?.();
      if (nm) {
        const h = new THREE.Group();
        h.add(nm);
        const o =
          s.id === 'mo'
            ? [0.0, 0, -0.55]
            : s.id === 'patty'
              ? [-0.4, 0, 0.3]
              : s.id === 'gran'
                ? [-0.9, 0, 0.55]
                : s.id === 'dex'
                  ? [0, 0, 0]
                  : [0, 0, 0];
        h.position.set(...o);
        g.add(h);
        s.m = h;
        npcs[s.id] = h;
      }
    }
  }
}
function room() {
  root = new THREE.Group();
  root.position.set(HX, 0, HZ);
  root.visible = false;
  scene.add(root);
  const fl = new THREE.Mesh(
    new THREE.CircleGeometry(17.5, 64).rotateX(-H),
    toon(0xffffff, { map: floorTexture() }),
  );
  fl.receiveShadow = true;
  root.add(fl);
  caveWall(root);
  // rocks along the foot of the wall hide the join and give the room its hand-shaped outline
  const rk = ['rockMesa', 'rockA', 'rockE', 'rockH', 'rockM', 'rockP', 'rockStack', 'spire'];
  const dark = seeThrough(toon(0x5a6382, { vertexColors: true }));
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * TAU + rnd(0.1),
      r = WALL + 1.1 + rnd(0.9),
      n = pickOne(rk);
    try {
      const m = inked(baked(n), dark, Math.sin(a) * r, 0, Math.cos(a) * r, root);
      m.rotation.y = rnd(TAU);
      m.scale.setScalar(rnd(1.3, 2.3));
    } catch (e) {
      break;
    }
  }
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    slab(
      Math.sin(a) * (WALL + 0.9),
      Math.cos(a) * (WALL + 0.9),
      (TAU * (WALL + 0.9)) / 36 / 2 + 0.3,
      0.8,
      a,
      5,
    );
  }
  // the dead Internet: screens sunk into the wall, some still on, and cables running down to the floor
  const lines = [
    ['404', 'NOT FOUND'],
    ['NO SIGNAL'],
    ['LIVE', '0'],
    ['BUFFERING', '…'],
    ['ERROR', '200'],
    ['AD', 'SKIP IN 5'],
    ['OFFLINE'],
    ['chat:', 'is anyone', 'there?'],
    ['LOADING', '69%'],
  ];
  const cabs = [];
  lines.forEach((l, i) => {
    const a = ((i + 0.5) / lines.length) * TAU + rnd(-0.1, 0.1),
      r = WALL + 0.9 + 1.2,
      y = rnd(2.6, 7.2),
      yaw = Math.atan2(-Math.sin(a), -Math.cos(a));
    monitor(
      root,
      Math.sin(a) * r,
      y,
      Math.cos(a) * r,
      rnd(1.6, 2.6),
      rnd(1.0, 1.6),
      yaw,
      l,
      pickOne(['#4fe0d2', '#ff6ad5', '#ffd24a', '#8fd05a', '#6f8cff']),
      { tilt: rnd(-0.1, 0.1), roll: rnd(-0.1, 0.1), noise: i % 4 === 0 },
    );
    const x0 = Math.sin(a) * (r - 0.3),
      z0 = Math.cos(a) * (r - 0.3),
      x1 = Math.sin(a + rnd(-0.2, 0.2)) * (WALL - 0.6),
      z1 = Math.cos(a + rnd(-0.2, 0.2)) * (WALL - 0.6),
      b = rnd(0.4, 0.8);
    cabs.push([
      cable(
        [
          [x0, y - 0.5, z0],
          [x0 * 0.97, y * 0.5, z0 * 0.97],
          [x1, 0.4, z1],
          [x1 * (1 - b * 0.2), 0.07, z1 * (1 - b * 0.2)],
          [x1 * (1 - b * 0.5), 0.07, z1 * (1 - b * 0.5)],
        ],
        0.08,
      ),
      '#15131d',
    ]);
  });
  for (let i = 0; i < 8; i++) {
    const a = rnd(TAU),
      b = a + rnd(0.5, 1.1),
      y = rnd(7, 10);
    cabs.push([
      cable(
        [
          [Math.sin(a) * (WALL + 1.8), y, Math.cos(a) * (WALL + 1.8)],
          [Math.sin((a + b) / 2) * (WALL - 0.4), y - 2.2, Math.cos((a + b) / 2) * (WALL - 0.4)],
          [Math.sin(b) * (WALL + 1.8), y - 0.3, Math.cos(b) * (WALL + 1.8)],
        ],
        0.06,
      ),
      '#1a1822',
    ]);
  }
  add(
    root,
    cabs.map((c) => [c[0], c[1]]),
    paint,
  );
  stations();
  // lanterns: the four world lamps are borrowed while the hub is open
  motes = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.075, 0.075, 0.075),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    90,
  );
  const C = new THREE.Color();
  for (let i = 0; i < 90; i++) {
    C.set(
      pickOne(['#4fe0d2', '#ff6ad5', '#ffffff', '#ffd24a', '#8fd05a', '#6f8cff']),
    ).multiplyScalar(2);
    motes.setColorAt(i, C);
    moteM.push({
      a: rnd(TAU),
      r: rnd(1, WALL - 1),
      y: rnd(0.3, 7),
      s: rnd(0.05, 0.25),
      p: rnd(9),
      b: rnd(0.6, 2.6),
      d: Math.random() < 0.5 ? 1 : -1,
    });
  }
  motes.instanceColor.needsUpdate = true;
  motes.frustumCulled = false;
  root.add(motes);
  built = true;
}
const LAMPS = [
  [-5.4, -9.2],
  [5.8, -8.8],
  [-7.6, 3.8],
  [7.6, 3.8],
];
function borrowLamps(on) {
  lamps.forEach((l, i) => {
    if (on && !l.bor) {
      l.hx = l.x;
      l.hz = l.z;
      l.bor = 1;
    }
    if (!on && !l.bor) return;
    const [x, z] = LAMPS[i],
      X = on ? HX + x : l.hx,
      Z = on ? HZ + z : l.hz;
    if (!on) l.bor = 0;
    l.x = X;
    l.z = Z;
    l.m.position.set(X, 0, Z);
    l.f.position.set(X, 1.88, Z);
    l.l.position.set(X + (on ? -0.4 : 0), 2.4, Z);
    l.b.setTranslation({ x: X, y: 1.2, z: Z }, true);
  });
}
/* ── the little overlay: station labels, the prompt, the bank ── */
const pv = V();
function labelsStep() {
  const lab = $('hublabels');
  if (!lab) return;
  for (const s of ST) {
    let e = labels.get(s.id);
    if (!e) {
      e = document.createElement('span');
      e.textContent = s.name;
      e.style.setProperty('--c', s.c);
      lab.append(e);
      labels.set(s.id, e);
    }
    const on = !ui && (!s.npc || met(s.id));
    pv.set(HX + s.x, s.y, HZ + s.z).project(cam);
    const vis = on && pv.z < 1 && Math.abs(pv.x) < 1.05 && Math.abs(pv.y) < 1.05;
    e.style.display = vis ? '' : 'none';
    e.classList.toggle('on', s === nearest);
    if (vis)
      e.style.transform = `translate(${(pv.x * 0.5 + 0.5) * innerWidth}px,${(-pv.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`;
  }
}
function promptStep() {
  const p = $('hubprompt');
  let h = '';
  if (nearest && !ui)
    h = `${glyph('talk')}<span>${esc(nearest.verb)}</span><b>${esc(nearest.name)}</b>`;
  if (h !== lastP) {
    lastP = h;
    p.innerHTML = h;
    p.classList.toggle('on', !!h);
  }
}
export function refresh() {
  $('hubaura').textContent = fmt(save.aura || 0);
  $('hubrc').textContent = fmt(save.receipts || 0);
  $('hubwho').textContent = P.hero ? `${P.hero.name} ${P.hero.title || ''}` : '';
}
/* ── screens ── */
const SCR = {
  clout() {
    const h = P.hero,
      L = heroLv(h.id),
      n = totalLv(h.id),
      cost = levelCost(n),
      bank = save.aura || 0;
    $('hh').textContent = 'Mirror of Clout';
    $('hsub').innerHTML =
      `${esc(h.name)} ${esc(h.title || '')}. Level <b>${10 + n}</b>. Aura banked <b>${fmt(bank)}</b>.`;
    $('hbody').innerHTML =
      `<p class="hnote">Every level costs more than the last, whichever stat you raise. Levels belong to ${esc(h.name)} and apply at the start of every run. Aura you carry out of a run is banked here.</p><div class="cl">${Object.keys(
        STATS,
      )
        .map((k) => {
          const b = h.stats?.[k] ?? 10,
            v = b + L[k];
          return `<div class="cr"><div class="cn"><b>${STATS[k][0]}</b><small>${EFFECT[k]}</small></div><div class="cv"><span>${v}</span><i>→</i><span class="nx">${v + 1}</span></div><button class="seal cb${bank < cost ? ' off' : ''}" data-k="${k}" aria-disabled="${bank < cost}" aria-label="${STATS[k][0]}: raise to ${v + 1} for ${fmt(cost)} Aura${bank < cost ? ', not enough Aura yet' : ''}">${fmt(cost)} <small>Aura</small></button></div>`;
        })
        .join('')}</div>
   <p class="hfoot">${bank < cost ? `The mirror wants ${fmt(cost - bank)} more Aura.` : 'The mirror waits.'} Next level costs <b>${fmt(cost)}</b>; the twentieth-and-first will cost <b>${fmt(levelCost(20))}</b>.</p>`;
  },
  forge() {
    $('hh').textContent = 'The Forge';
    $('hsub').textContent =
      'Dex the Modder is still setting up. Flask tuning works. Weapon upgrades are coming soon.';
    const fk = flaskRowHTML(),
      mats = Object.entries(save.mats || {}).filter(([, v]) => v > 0);
    const own = P.hero ? [{ id: 'h:' + P.hero.id, name: P.hero.weapon, own: 1 }] : [],
      seen = Object.keys(save.seenWeapons || {})
        .map((id) => WEAPONS.find((w) => w.id === id))
        .filter(Boolean);
    $('hbody').innerHTML =
      `<p class="hnote">Bosses will leave materials behind. Bring them here to raise a weapon from +0. For now the anvil is just an anvil. ${mats.length ? `Materials: ${mats.map(([k, v]) => `${esc(k)} ×${v}`).join(', ')}.` : 'You carry no materials yet.'}</p><div class="fg">${fk}${[...own, ...seen].map((w) => `<div class="fr off"><span class="wt">${gicon(w.id.startsWith('h:') ? '' : w.id) || '<b>?</b>'}</span><div class="cn"><b>${esc(w.name)}</b><small>${w.own ? 'Your own weapon' : 'Found'}</small></div><span class="lv">+${save.wlv?.[w.id] || 0}</span><small class="mat">Materials needed: ${'—'}</small><button class="plain dark" disabled>Coming soon</button></div>`).join('')}</div>`;
  },
  weapons() {
    const sw = save.seenWeapons || {},
      n = Object.keys(sw).length,
      wk = save.cnt?.wk || {};
    $('hh').textContent = 'Weapon Rack';
    $('hsub').innerHTML =
      `<b>${n}</b> of ${WEAPONS.length} found. The rest are shapes on the wall.`;
    $('hbody').innerHTML = `<div class="wg">${WEAPONS.map((w) => {
      const f = w.id in sw,
        tc = TIER_C[sw[w.id]] || '#efe4cc';
      return f
        ? `<div class="wk" data-info="${esc(w.name)}: ${esc(w.kind || 'weapon')}. Best found: ${TIER[sw[w.id]] || 'Normal'}, ${fmt(wk[w.id] || 0)} kills." style="--c:${tc}"><span class="wt">${gicon(w.id) || '<b>?</b>'}</span><b>${esc(w.name)}</b><small>${esc(w.kind || '')}</small><em>Best: ${TIER[sw[w.id]] || 'Normal'}</em><em>${fmt(wk[w.id] || 0)} kills</em></div>`
        : `<div class="wk lock" data-info="Not found yet. Weapons turn up in chests and as drops; every one you find is added here."><span class="wt">${gicon(w.id) || '<b>?</b>'}</span><b>? ? ?</b><small>Not found yet</small></div>`;
    }).join('')}</div>`;
  },
  items() {
    const seen = save.seenItems || [],
      list = all.filter((u) => !u.hero || true);
    $('hh').textContent = 'Item Shelf';
    const ps = Q.state.posts,
      tabs = ['Keepsakes and charms', 'The Archive'];
    $('hsub').innerHTML = tab
      ? `<b>${ps.length}</b> of ${POSTS.length} Archived Posts.`
      : `<b>${list.filter((u) => seen.includes(u.id)).length}</b> of ${list.length} discovered.`;
    $('htabs').innerHTML = tabs
      .map(
        (x, i) => `<button class="plain dark${i === tab ? ' on' : ''}" data-t="${i}">${x}</button>`,
      )
      .join('');
    const KC = { common: '#6f9f6a', rare: '#c98a1c', cursed: '#b5352b', charm: '#3d5f9e' };
    $('hbody').innerHTML = tab
      ? `<div class="kl2">${POSTS.map((p, i) => (ps.includes(p.id) ? `<article class="kc qp" style="--c:#8a5fd0"><span class="kb"><b>${i + 1}</b></span><div><h4>${esc(p.t)}</h4><small>${esc(p.by)}. ${esc(p.d)}</small><p>${esc(p.x)}</p></div></article>` : `<article class="kc qp lock" style="--c:#8a7a92"><span class="kb"><b>?</b></span><div><h4>Archived Post ${i + 1}</h4><small>Not found yet</small><p>Rare in chests and from bosses. Grandma Glitch keeps some.</p></div></article>`)).join('')}</div>`
      : `<div class="kl2">${list
          .filter((u) => seen.includes(u.id))
          .map(
            (u) =>
              `<article class="kc ${u.kind}" style="--c:${KC[u.kind] || KC.common}"><span class="kb">${kicon(u)}</span><div><h4>${esc(u.name)}</h4><small>${u.kind === 'charm' ? 'Charm' : u.kind[0].toUpperCase() + u.kind.slice(1)}${u.hero ? `, ${esc(u.hero)} only` : ''}</small><p>${esc(u.text)}</p></div></article>`,
          )
          .join(
            '',
          )}</div><p class="hnote more">${list.filter((u) => !seen.includes(u.id)).length} more to find. Keepsakes are offered after every wave; charms and rarer ones turn up deeper in.</p><div class="qq">${list
          .filter((u) => !seen.includes(u.id))
          .map(() => '<i>?</i>')
          .join('')}</div>`;
  },
  armour() {
    $('hh').textContent = 'Armour Stand';
    $('hsub').textContent = 'No armour yet.';
    $('hbody').innerHTML =
      `<div class="arm"><svg viewBox="0 0 120 200" aria-hidden="true"><g fill="none" stroke="#6d5a4e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="60" cy="40" r="18"/><path d="M60 58v16M26 84c10-12 22-14 34-14s24 2 34 14l-8 62H34z"/><path d="M60 146v36M36 186h48"/></g></svg><div><h3>Nothing to wear.</h3><p>You went into the dark in what you were wearing when you woke up. Bosses will leave armour behind one day, and this is where it will stand.</p></div></div>`;
  },
};
function openUi(id) {
  if (!SCR[id]) return;
  ui = id;
  tab = 0;
  $('hinfo').textContent = '';
  $('htabs').innerHTML = '';
  SCR[id]();
  screen('hubui', false);
  $('hubpaper').dataset.s = id;
  sfx.click();
  $('hback').blur();
}
function closeUi() {
  if (!ui) return false;
  ui = null;
  screen('', false);
  refresh();
  sfx.click();
  document.activeElement?.blur?.();
  return true;
}
export const back = () => closeUi();
function flaskRowHTML() {
  const lv = PR.flaskLv(),
    n = PR.flaskMax(),
    sh = save.mats?.shard || 0,
    c = PR.FLASK_COST[lv],
    pc = Math.round(PR.flaskPct() * 100),
    nx = Math.round(PR.flaskPct(lv + 1) * 100);
  return `<div class="fr fl" style="--c:#3fd6a8"><span class="wt">${flaskSvg(1)}</span><div class="cn"><b>Healing Flask</b><small>${n} charge${n === 1 ? '' : 's'} a run (Refill Shards: ${save.flaskShards || 0} of 4). Heals <span class="fp">${pc}%</span> of max HP.</small></div><span class="lv">+${lv}</span><small class="mat">${lv >= 5 ? 'Fully tuned.' : `Next: <b>${nx}%</b> heal for <b>${c}</b> Patch Shards (you have ${sh})`}</small><button id="fbuy" class="seal${lv >= 5 || sh < c ? ' off' : ''}" aria-disabled="${lv >= 5 || sh < c}">${lv >= 5 ? 'Maxed' : `${c} <small>Shards</small>`}</button></div>`;
}
function raise(k) {
  if (!ui) return;
  const h = P.hero,
    n = totalLv(h.id),
    c = levelCost(n);
  if ((save.aura || 0) < c) return sfx.click();
  PR.note((d) => {
    d.aura -= c;
    const o = d.heroStats || (d.heroStats = {});
    (o[h.id] || (o[h.id] = {}))[k] = (o[h.id][k] || 0) + 1;
  });
  sfx.pick();
  SCR.clout();
  refresh();
  puff(14, P.pos.x, 1.4, P.pos.z, 0xffd7a0, { spd: 2, up: 3, size: 0.5, life: 0.8 });
  $('hbody').querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true });
}
// what the focused tile says (Weapon Rack): shown under the grid for mouse hover, keyboard and pad alike
{
  const p = document.createElement('p');
  p.id = 'hinfo';
  p.setAttribute('aria-live', 'polite');
  $('hubpaper').append(p);
  const show = (e) => {
    const t = e.target.closest?.('[data-info]');
    if (t) p.textContent = t.dataset.info;
  };
  $('hbody').addEventListener('focusin', show);
  $('hbody').addEventListener('mouseover', show);
}
$('hubui').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'hback') closeUi();
  else if (b.classList.contains('cb')) raise(b.dataset.k);
  else if (b.id === 'fbuy') {
    if (b.classList.contains('off')) sfx.click();
    else if (PR.buyFlask()) {
      sfx.pick();
      SCR.forge();
      $('fbuy')?.focus({ preventScroll: true });
    } else sfx.click();
  } else if (b.dataset.t !== undefined && ui === 'items') {
    tab = +b.dataset.t;
    SCR.items();
  }
});
/* ── using a station ── */
export function interact() {
  if (!active || ui || G.mode !== 'hub' || !nearest) return false;
  const s = nearest;
  if (s.npc) {
    G.hubTalk = 1;
    npc.spawn(s.id, true);
    const c = npc.cur;
    if (!c) {
      G.hubTalk = 0;
      return false;
    }
    c.h.visible = false;
    c.near = true;
    G.mode = 'play';
    $('hubprompt').classList.remove('on');
    if (!npc.talk()) {
      G.mode = 'hub';
      G.hubTalk = 0;
      npc.dismiss();
      return false;
    }
    return true;
  }
  sfx.click();
  switch (s.id) {
    case 'gate':
      sfx.dash();
      ringFx(HX + s.x, HZ + s.z + 1.5, 3.2, 0xffe9a8, 0.5);
      hub.hooks.run();
      break;
    case 'mirror':
      hub.hooks.hero();
      break;
    case 'altar':
      ui = 'altar';
      $('hubprompt').classList.remove('on');
      META.hooks.close = closeUi;
      META.meta.show('altar');
      break;
    case 'badges':
      ui = 'badges';
      META.hooks.close = closeUi;
      META.meta.show('achs');
      break;
    default:
      openUi(s.id);
  }
  return true;
}
export const near = () => !!nearest && !ui && active;
export function talked() {
  G.hubTalk = 0;
  G.mode = 'hub';
  npc.dismiss();
  G.fav = {};
  document.body.classList.remove('talking');
  screen('', false);
  refresh();
  sfx.click();
}
export function key(e) {
  if (!active) return false;
  if (ui) {
    if (e.code === 'Escape' || e.code === 'Backspace') {
      e.preventDefault();
      closeUi();
    }
    return true;
  }
  if (
    e.code === 'KeyT' ||
    e.code === 'KeyE' ||
    e.code === 'NumpadEnter' ||
    (e.code === 'Enter' && document.activeElement === document.body)
  ) {
    e.preventDefault();
    interact();
    return true;
  }
  return false;
}
/* ── in and out ── */
export function enter() {
  if (!built) room();
  active = true;
  ui = null;
  G.mode = 'hub';
  G.busy = false;
  root.visible = true;
  document.body.classList.add('hub');
  document.body.classList.remove('dying', 'talking');
  if (!fog0) fog0 = [scene.fog.near, scene.fog.far];
  scene.fog.near = 26;
  scene.fog.far = 70;
  phase(3, true);
  borrowLamps(true);
  for (const s of ST)
    if (s.npc && s.m) {
      const ok = met(s.id);
      s.g.visible = ok;
      if (ok && !(save.hubMet || {})[s.id]) {
        PR.note((d) => {
          (d.hubMet || (d.hubMet = {}))[s.id] = 1;
        });
        puff(18, HX + s.x, 0.6, HZ + s.z, 0xffe9a8, { spd: 2, up: 3, size: 0.7 });
        toast(`${s.name} is here`, 'They set up in the hub.');
      }
    }
  P.body.setTranslation({ x: HX, y: 0.95, z: HZ + 8.5 }, true);
  P.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
  P.pos.set(HX, 0, HZ + 8.5);
  P.yaw = Math.PI;
  P.kn.set(0, 0, 0);
  P.fig.g.visible = true;
  P.fig.g.position.set(HX, 0, HZ + 8.5);
  aim.set(HX, 0.8, HZ - 6);
  screen('', false);
  refresh();
  $('hubhud').classList.add('on');
  const c = $('hubtitle');
  c.classList.remove('on');
  void c.offsetWidth;
  c.classList.add('on');
  PR.seeItems(Object.keys(S.U).filter((i) => S.U[i] > 0));
  if (P.found) PR.seeWeapon(P.found);
  document.activeElement?.blur?.();
  nearest = null;
  lastP = 'x';
}
export function leave() {
  if (!active) return;
  active = false;
  ui = null;
  root.visible = false;
  document.body.classList.remove('hub');
  $('hubhud').classList.remove('on');
  $('hubprompt').classList.remove('on');
  $('hubtitle').classList.remove('on');
  if (fog0) {
    scene.fog.near = fog0[0];
    scene.fog.far = fog0[1];
  }
  borrowLamps(false);
  npc.dismiss();
  for (const e of labels.values()) e.style.display = 'none';
  META.hooks.close = null;
}
export const isActive = () => active;
export function view(cp, ct) {
  let x = (P.pos.x - HX) * 0.85,
    z = (P.pos.z - HZ) * 0.85;
  const l = Math.hypot(x, z);
  if (l > 10.5) {
    x *= 10.5 / l;
    z *= 10.5 / l;
  }
  ct.set(HX + x, 0.9, HZ + z + 0.3);
  cp.set(HX + x, 8.8, HZ + z + 9.7);
}
export function step(dt) {
  if (!active) return;
  t += dt;
  if (!ui) {
    const m = moveDir();
    if (m.lengthSq()) aim.set(P.pos.x + m.x * 6, 0.8, P.pos.z + m.z * 6);
    else aim.set(P.pos.x + Math.sin(P.yaw) * 6, 0.8, P.pos.z + Math.cos(P.yaw) * 6);
    stepPlayer(dt);
  } else {
    P.body.setLinvel({ x: 0, y: P.body.linvel().y, z: 0 }, true);
    P.vx = P.vz = 0;
  }
  // the nearest station you could use
  let best = null,
    bd = 1e9;
  if (!ui)
    for (const s of ST) {
      if (s.npc && !met(s.id)) continue;
      const d = dist(P.pos, { x: HX + s.x, z: HZ + s.z });
      if (d < s.r && d / s.r < bd) {
        bd = d / s.r;
        best = s;
      }
    }
  nearest = best;
  for (const [id, m] of rings) {
    const on = nearest?.id === id;
    m.opacity +=
      ((on ? 0.9 : 0.3 + 0.1 * Math.sin(t * 2 + id.length)) - m.opacity) * Math.min(1, dt * 8);
  }
  for (const q of glows)
    q.m.color
      .copy(q.c)
      .multiplyScalar(q.k * (1 + q.a * Math.sin(t * q.f + q.p) * Math.sin(t * 0.7 + q.p)));
  const gp = at('gate').g.userData.pl;
  if (gp) gp.material.opacity = 0.78 + 0.1 * Math.sin(t * 2.2) + 0.04 * Math.sin(t * 7);
  if ((cardT -= dt) <= 0) {
    cardT = 0.16;
    for (const T of statics) T.draw();
  }
  // ambient: motes and dead pixels drifting, now and then a spark off the forge and a puff of steam off the tea
  const M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler();
  moteM.forEach((m, i) => {
    m.a += dt * m.s * 0.18 * m.d;
    m.y += Math.sin(t * 0.5 + m.p) * dt * 0.05;
    const on = Math.sin(t * m.b + m.p) > -0.2,
      sc = on ? 0.9 + 0.5 * Math.sin(t * 3 + m.p) : 0.001;
    M.compose(
      V(Math.sin(m.a) * m.r, m.y + Math.sin(t * 0.6 + m.p) * 0.3, Math.cos(m.a) * m.r),
      q.setFromEuler(e.set(t * 0.3 + m.p, t * 0.2, 0)),
      V(sc, sc, sc),
    );
    motes.setMatrixAt(i, M);
  });
  motes.instanceMatrix.needsUpdate = true;
  if (Math.random() < dt * 10)
    puff(
      1,
      HX + at('forge').x - 0.7,
      1.4,
      HZ + at('forge').z + 0.9,
      Math.random() < 0.5 ? 0xffd060 : 0xff7a2a,
      { spd: 0.6, up: 2.4, size: 0.4, life: 0.7, power: 0.7 },
    );
  if (Math.random() < dt * 2.2 && met('mo'))
    puff(1, HX + at('mo').x + 0.6, 1.5, HZ + at('mo').z + 0.2, 0xf1ead8, {
      spd: 0.2,
      up: 1.2,
      size: 0.5,
      life: 1.2,
      power: 0.35,
    });
  if (Math.random() < dt * 7)
    puff(1, HX + rnd(-1.6, 1.6), 0.3, HZ - 12.2 + rnd(1), 0xffe9a8, {
      spd: 0.25,
      up: 1.6,
      size: 0.45,
      life: 1.5,
      power: 0.6,
    });
  if (Math.random() < dt * 1.2)
    puff(1, HX + at('altar').x, 1.9, HZ + at('altar').z, 0xff4a5a, {
      spd: 0.3,
      up: 1.4,
      size: 0.4,
      life: 1.1,
      power: 0.6,
    });
  for (const s of ST)
    if (s.npc && s.m && s.g.visible) {
      s.m.position.y = Math.sin(t * 1.8 + s.x) * 0.03;
      const a = Math.atan2(P.pos.x - (HX + s.x), P.pos.z - (HZ + s.z)),
        d = a - s.g.rotation.y - s.m.rotation.y;
      s.m.rotation.y +=
        Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 3) * (nearest === s ? 1 : 0.0);
    }
  labelsStep();
  promptStep();
}
hub.enter = enter;
hub.leave = leave;
hub.step = step;
hub.view = view;
hub.key = key;
hub.back = back;
hub.interact = interact;
hub.near = near;
hub.talked = talked;
hub.bankAura = bankAura;
hub.levelCost = levelCost;
hub.applyStats = applyStats;
hub.isActive = isActive;
hub.ST = ST;
hub.refresh = refresh;
hub.open = openUi;
hub.HX = HX;
hub.HZ = HZ;
hub.at = at;
Object.defineProperties(hub, { ui: { get: () => ui }, nearest: { get: () => nearest } });
