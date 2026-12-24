// Turns a body definition (DEF = HERO + FOE + later additions) into a posable figure: welded bones, knee/elbow cuts, cape, stance.
import { THREE, toon, ink, mesh, scene, weld, piece, rnd, rim } from '../../core/core.js';
import { skin } from '../../surface/skin.js';
import { H } from './kit.js';
import { HERO } from './heroFigures.js';
import { FOE } from './foeFigures.js';
import { FOLK } from './folkFigures.js';

const DEF = { ...HERO, ...FOE, ...FOLK },
  cache = {};
// figures with knees and elbows; the rest are small or numerous and stay simple to keep drawing cheap
const JOINTED = new Set([
  ...Object.keys(HERO),
  'knight',
  'witch',
  'brute',
  'grunt',
  'spear',
  'stalker',
  'shield',
  'warden',
]);
const EL = 0.17,
  KN = 0.2,
  WR = 0.24,
  AN = 0.24,
  SP = 0.15,
  AH = 0.155; // elbow, knee, wrist, ankle, spine; ankle height above the sole
const shift = (q, dy, dz) => {
    const p = q[2] || [0, 0, 0];
    return [q[0], q[1], [p[0], p[1] + dy, p[2] + dz], q[3], q[4]];
  },
  Z = (q) => (q[2] || [0, 0, 0])[2],
  Y = (q) => (q[2] || [0, 0, 0])[1];
const midY = (q) => {
  const g = piece(q);
  g.computeBoundingBox();
  const y = (g.boundingBox.min.y + g.boundingBox.max.y) / 2;
  g.dispose();
  return y;
};
// jointed figures get shoulder, elbow, wrist, hip, knee, ankle and a two-piece spine (pelvis + chest), cut from the same welded parts
function split(o, d, n) {
  if (!JOINTED.has(n)) return;
  const b = d.bones;
  for (const k of ['A', 'B']) {
    const l = b[k] || b.A,
      up = l.filter((q) => Z(q) <= 0.18),
      lo = l.filter((q) => Z(q) > 0.18 && Z(q) <= EL + WR),
      hd = l.filter((q) => Z(q) > EL + WR);
    if (!up.length || !lo.length) continue;
    o[k] = weld(up);
    o[k + k] = weld(lo.map((q) => shift(q, 0, -EL)));
    if (hd.length) o[k + 'H'] = weld(hd.map((q) => shift(q, 0, -EL - WR)));
  }
  const up = b.L.filter((q) => Y(q) > -0.21),
    lo = b.L.filter((q) => Y(q) <= -0.21 && Y(q) > -0.44),
    ft = b.L.filter((q) => Y(q) <= -0.44);
  if (up.length && lo.length) {
    o.L = weld(up);
    o.LL = weld(lo.map((q) => shift(q, KN, 0)));
    if (ft.length) o.LF = weld(ft.map((q) => shift(q, KN + AN, 0)));
  }
  const ty = b.torso.map(midY),
    lw = b.torso.filter((q, i) => ty[i] < SP),
    hi = b.torso.filter((q, i) => ty[i] >= SP);
  if (lw.length && hi.length) {
    o.torso = weld(lw);
    o.chest = weld(hi.map((q) => shift(q, -SP, 0)));
  }
}
function geo(n) {
  if (cache[n]) return cache[n];
  const d = DEF[n],
    o = {};
  if (d.pre) Object.assign(o, d.bones);
  else for (const [b, l] of Object.entries(d.bones)) o[b] = weld(l);
  o.R = o.L;
  if (!o.B) o.B = o.A;
  o.face = d.face?.();
  o.faceG = d.faceG?.(); // a hero's own face surface, shaped to its head
  if (!d.pre) split(o, d, n);
  return (cache[n] = o);
} // d.pre: the bones come already cut and welded
const patch = new THREE.SphereGeometry(0.303, 20, 16, H - 0.95, 1.9, 0.86, 1.42);
{
  // a speck of a drawn face always stays in the scene. Most enemies are puppets now and have none, so without it the face
  // shader would be built the first time one of the older figures turned up, in the middle of a fight
  const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  const o = new THREE.Mesh(patch, toon(0xffffff, { map: t, transparent: true, alphaTest: 0.35 }));
  o.receiveShadow = true;
  o.frustumCulled = false;
  o.scale.setScalar(1e-4);
  o.position.y = -50;
  scene.add(o);
}
const capeG = () => {
  const g = new THREE.PlaneGeometry(0.62, 1, 6, 8);
  g.translate(0, -0.5, 0);
  return g;
};
export const HEAD0 = 0.66;
export function figure(n, scale = 1) {
  const d = DEF[n],
    G = geo(n),
    S = (d.s || 1) * scale,
    g = new THREE.Group(),
    b = new THREE.Group();
  g.add(b);
  g.scale.setScalar(S);
  const m = skin(rim(toon(0xffffff, { vertexColors: true })), 'figure'),
    wm = skin(rim(toon(0xffffff, { vertexColors: true })), 'figure'),
    parts = [];
  const add = (q, p, mat = m) => {
    const o = mesh(q, mat, 0, 0, 0, p);
    const l = new THREE.Mesh(q, ink);
    o.add(l);
    parts.push(o);
    return o;
  };
  const piv = (x, y, z, p, ord) => {
    const o = new THREE.Group();
    o.position.set(x, y, z);
    if (ord) o.rotation.order = ord;
    p.add(o);
    return o;
  };
  const w = n === 'brute' || n === 'warden' ? 1.6 : n === 'knight' ? 1.3 : 1;
  // a hero with its own skeleton (d.sk) sets its joint lengths; everyone else shares the defaults above
  const K = d.sk || {},
    hip = K.hip ?? 0.6,
    hx = K.hx ?? 0.13 * w,
    sp_ = K.SP ?? SP,
    el = K.EL ?? EL,
    wr = K.WR ?? WR,
    kn = K.KN ?? KN,
    an = K.AN ?? AN;
  const q4 = d.quad,
    fl = d.wing,
    L = fl ? piv(-0.06, 1.28, 0, b) : q4 ? piv(-0.15, 0.42, 0.27, b) : piv(-hx, hip, 0, b),
    R = fl ? piv(0.06, 1.28, 0, b) : q4 ? piv(0.15, 0.42, 0.27, b) : piv(hx, hip, 0, b),
    torso = piv(0, fl ? 1.4 : q4 ? 0.44 : hip, 0, b),
    chest = G.chest ? piv(0, sp_, 0, torso) : null,
    up = chest || torso,
    uy = chest ? sp_ : 0,
    head = q4 ? piv(0, 0.2, 0.42, torso) : piv(0, (K.head ?? HEAD0) - uy, 0, up),
    A = fl
      ? piv(0.13, 0.05, 0, torso)
      : q4
        ? piv(0.15, 0.42, -0.3, b)
        : piv(K.sx ?? 0.3 * w, (K.sy ?? 0.5) - uy, 0, up, 'YXZ'),
    B = fl
      ? piv(-0.13, 0.05, 0, torso)
      : q4
        ? piv(-0.15, 0.42, -0.3, b)
        : piv(-(K.sx ?? 0.3 * w), (K.sy ?? 0.5) - uy, 0, up, 'YXZ');
  if (!q4 && !fl) L.rotation.order = R.rotation.order = 'ZXY'; // roll outside pitch, so leg IK can lean a leg sideways and still bend the knee in its own plane
  add(G.L, L);
  add(G.L, R);
  add(G.torso, torso);
  if (chest) add(G.chest, chest);
  const hm = add(G.head, head);
  add(G.A, A);
  add(G.B, B);
  let LL = null,
    RR = null,
    AA = null,
    BB = null,
    LF = null,
    RF = null,
    WA = null,
    WB = null,
    hand = A,
    handB = B;
  if (G.LL) {
    LL = piv(0, -kn, 0, L);
    RR = piv(0, -kn, 0, R);
    add(G.LL, LL);
    add(G.LL, RR);
    if (G.LF) {
      LF = piv(0, -an, 0, LL);
      RF = piv(0, -an, 0, RR);
      add(G.LF, LF);
      add(G.LF, RF);
    }
  }
  if (G.AA) {
    AA = piv(0, 0, el, A);
    BB = piv(0, 0, el, B);
    add(G.AA, AA);
    add(G.BB, BB);
    if (G.AH) {
      WA = piv(0, 0, wr, AA);
      WB = piv(0, 0, wr, BB);
      add(G.AH, WA);
      add(G.BH || G.AH, WB);
      // weapons are drawn with their grip 0.5 along the hand's z: put that point gz past the wrist, in the fist
      hand = piv(0, 0, K.gz != null ? K.gz - 0.5 : -EL - WR, WA);
      handB = piv(0, 0, hand.position.z, WB);
    } else {
      hand = piv(0, 0, -el, AA);
      handB = piv(0, 0, -el, BB);
    }
  }
  let blade = null;
  if (G.W) blade = add(G.W, hand, wm);
  if (G.WB) blade = add(G.WB, handB, wm);
  const f = new THREE.Mesh(
    d.flat ? new THREE.PlaneGeometry(0.5, 0.5) : G.faceG || patch,
    toon(0xffffff, { map: G.face || null, transparent: true, alphaTest: 0.35 }),
  );
  f.visible = !!G.face;
  f.receiveShadow = true;
  const fs = d.fs || [1, 1.04, 0.98];
  f.scale.set(...fs);
  f.position.set(
    0,
    0.27 - (d.fs ? 0.02 : 0),
    d.flat ? 0.255 : d.fs && n !== 'knight' && n !== 'barnaby' ? 0.052 : 0.002,
  );
  if (d.fp) f.position.set(...d.fp); // a hero with its own head shape places its face itself
  hm.add(f);
  let cape = null;
  if (d.cape) {
    cape = mesh(capeG(), toon(d.cape[0], { side: 2 }), 0, 0.56 - uy, -0.2, up);
    cape.tone = d.cape[0];
    cape.scale.set(n === 'knight' ? 1.35 : 1.05, n === 'witch' ? 1.2 : 1.02, 1);
    cape.base = cape.geometry.attributes.position.array.slice();
  }
  scene.add(g);
  return {
    LL,
    RR,
    AA,
    BB,
    LF,
    RF,
    WA,
    WB,
    chest,
    bw: w,
    hand,
    handB,
    sp: {},
    vx: 0,
    vz: 0,
    crouch: 1,
    tuck: 0,
    pf: 0,
    st: STANCE[n] || STANCE.any,
    kn,
    an,
    ah: K.AH ?? AH,
    hip,
    hx,
    sp0: sp_,
    drop: K.drop ?? 1,
    neck: K.neck,
    ragS: K.rag,
    n,
    quad: !!d.quad,
    wing: !!d.wing,
    fm: f,
    g,
    b,
    torso,
    head,
    A,
    B,
    L,
    R,
    parts,
    m,
    wm,
    blade,
    cape,
    s: S,
    walk: rnd(9),
    fl: 0,
    t: rnd(9),
    float: n === 'witch',
  };
}
// locked heroes are shown as silhouettes
export function shade(f, on) {
  f.fm.visible = !on;
  for (const m of [f.m, f.wm]) m.color.set(on ? 0x17131f : 0xffffff);
  if (f.cape) f.cape.material.color.set(on ? 0x17131f : f.cape.tone);
}
export function dropFigure(f) {
  f.g.removeFromParent();
  f.m.dispose();
  f.wm.dispose();
}
// how each character stands when nothing is happening: [arm yaw, arm raise, elbow] for the weapon hand and the free hand
export const STANCE = {
  any: [
    [0.45, 0.72, -0.5],
    [-0.1, 1.05, -0.45],
  ],
  ren: [
    [0.22, 1.42, -0.32],
    [-0.18, 1.48, -0.24],
  ], // relaxed: both arms hang at his sides, just ahead of the hips, elbows soft, and swing with the stride
  isolde: [
    [0.12, 0.95, -2.5],
    [-0.25, 1.15, -0.35],
  ],
  vesper: [
    [0.3, 0.78, -0.78],
    [0.25, 0.85, -1.1],
  ],
  kael: [
    [-0.1, 1.1, -0.45],
    [0.28, 0.62, -0.5],
  ],
  juno: [
    [0.2, 1, -2],
    [-0.55, 1.15, -1.05],
  ],
  mortimer: [
    [0.15, 0.9, -2.35],
    [-0.8, 1.1, -1.15],
  ],
  barnaby: [
    [0.4, 0.62, -1.5],
    [0.35, 0.62, -1.5],
  ],
  bit: [
    [0.12, 0.4, -0.3],
    [-0.2, 1.15, -0.4],
  ],
  witch: [
    [0.25, 0.72, -0.72],
    [-0.3, 0.7, -0.9],
  ],
  spear: [
    [0.25, 0.62, -0.5],
    [0.3, 0.85, -0.8],
  ],
  brute: [
    [0.3, 0.95, -0.35],
    [-0.35, 1.1, -0.5],
  ],
  shield: [
    [0.35, 0.9, -0.5],
    [0.45, 0.25, -0.3],
  ],
  stalker: [
    [0.7, 0.95, -0.7],
    [0.4, 0.8, -1],
  ],
};

export { KN, AN, AH, DEF, JOINTED };
