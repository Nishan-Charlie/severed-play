// The little stage a chest opens on: its own canvas, light and particles, drawn over the paused game. gamble.js runs the order of
// events and calls in here: enter, jolt, become (the next tier), burst (the lid flies), present (the prize floats up), step.
// Its shaders belong to its own renderer and are built once at start-up (prepare), never while playing.
import { THREE, toon, rnd, TAU, calm } from '../core/core.js';
import { WEAPON } from '../animation/models/gear.js';
import { TIER_C } from '../player/weapons.js';
import { buildChest, hasChests } from './chestModels.js';

// light added over a see-through canvas: colour goes in, the canvas stays as clear as it was
const ADD = {
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  },
  WHITE = new THREE.Color(0xffffff),
  C = new THREE.Color(),
  M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  A = new THREE.Vector3(),
  B = new THREE.Vector3();
let R = null,
  col, // the tiers' colours (read in prepare: weapons.js may load after this file)
  scene,
  cam,
  chests,
  cur, // the chest on stage
  tier = 0,
  prize = null,
  fan,
  halo,
  wave,
  dots,
  bits,
  floor;
// springs and timers of what is moving
const S = { q: 0, qv: 0, y: 0, vy: 0, lid: 0, lidV: 0, lidTo: 0, tilt: 0, tiltV: 0 };
let shakeT = 0,
  fanT = 0,
  fanTo = 0,
  haloTo = 0,
  time = 0,
  lockV = null,
  born = 0,
  tick = 0, // when the last weapon flicked in, when the wheel stopped, what it stopped on (-1: still turning)
  landed = 0,
  won = -1,
  shine = 0; // the tier whose colour the light has

const line = (color, w) =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { c: { value: new THREE.Color(color) }, w: { value: w } },
    vertexShader:
      'attribute vec3 on;uniform float w;void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.xyz+=normalize(mat3(modelViewMatrix)*on)*w;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}',
  });
// hard-edged beams turning about the bottom middle of the quad (up = 1) or its centre (up = 0)
const beams = (up) =>
  new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      ...ADD,
      uniforms: {
        c: { value: new THREE.Color() },
        t: { value: 0 },
        k: { value: 0 },
        up: { value: up },
      },
      vertexShader:
        'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform vec3 c;uniform float t,k,up;
float h(float n){return fract(sin(n*91.7)*4375.5);}
void main(){vec2 p=up>.5?vec2(u.x-.5,u.y*.5):u-.5;float r=length(p)*2.,a=atan(p.x,p.y),s=0.;
for(int i=0;i<2;i++){float n=up>.5?22.:15.,q=(a+(i<1?t*.10:-t*.16))/6.2832*n+n,id=mod(floor(q),n)+float(i)*40.,f=abs(fract(q)-.5),
w=(.16+.30*h(id))*(.75+.25*sin(t*(3.+5.*h(id+7.))+id)),len=(.45+.55*h(id+3.))*k;
s=max(s,step(f,w)*(1.-smoothstep(len*.35,len,r))*(i<1?1.:.6));}
if(up>.5)s*=1.-smoothstep(.75,1.35,abs(a));
float g=exp(-r*r*7.)*k*.8;gl_FragColor=vec4(mix(c,vec3(1.),g*.7)*(s+g),1.);}`,
    }),
  );

const N = 260,
  P = [...Array(N)].map(() => ({ life: 0 }));
let pi = 0;
function spray(n, x, y, z, color, o = {}) {
  if (!R) return;
  for (let i = 0; i < (calm ? n / 4 : n); i++) {
    const p = P[(pi = (pi + 1) % N)],
      a = rnd(TAU),
      s = (o.spd ?? 3) * rnd(0.35, 1);
    Object.assign(p, {
      x: x + rnd(-1, 1) * (o.wide ?? 0.1),
      y: y + rnd(-1, 1) * (o.tall ?? 0.05),
      z: z + rnd(-0.2, 0.2),
      vx: Math.sin(a) * s,
      vy: (o.up ?? 2) * rnd(0.4, 1) + Math.cos(a) * s * 0.35,
      vz: Math.cos(a) * s * 0.4,
      g: o.g ?? 5,
      life: rnd(0.5, 1) * (o.life ?? 0.9),
      size: (o.size ?? 0.12) * rnd(0.5, 1.2),
    });
    p.max = p.life;
    p.c = Math.random() < 0.3 ? WHITE : color;
  }
}
// splinters of the old chest, then coins: one instanced box, tumbling and bouncing on the floor
const NB = 70,
  D = [...Array(NB)].map(() => ({ life: 0 }));
let di = 0;
function scatter(n, color, coin) {
  for (let i = 0; i < (calm ? n / 3 : n); i++) {
    const d = D[(di = (di + 1) % NB)],
      a = rnd(TAU);
    Object.assign(d, {
      x: rnd(-0.5, 0.5),
      y: coin ? 0.7 : rnd(0.2, 0.8),
      z: rnd(-0.2, 0.4),
      vx: Math.sin(a) * rnd(1, 3.4),
      vy: rnd(2.5, coin ? 6.5 : 4.6),
      vz: Math.cos(a) * rnd(0.5, 2) + 0.6,
      rx: rnd(TAU),
      rz: rnd(TAU),
      w: rnd(-14, 14),
      life: rnd(1.2, 2),
      coin,
    });
    bits.setColorAt(di, C.copy(color).multiplyScalar(rnd(0.6, 1.1)));
  }
  bits.instanceColor.needsUpdate = true;
}

/** Build the stage once and compile it, so the first chest opens without a hitch. */
export function prepare() {
  if (R || !hasChests) return !!R;
  const cv = document.getElementById('chestc');
  col = TIER_C.map((c) => new THREE.Color(c));
  if (!cv) return false;
  R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setClearColor(0, 0);
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(44, 1, 0.1, 40);
  const key = new THREE.DirectionalLight(0xfff0dc, 2.5),
    back = new THREE.DirectionalLight(0xb9a6ff, 1.2);
  key.position.set(-2, 4, 5);
  back.position.set(4, 2, -4);
  scene.add(key, back, new THREE.HemisphereLight(0xffffff, 0x7a6688, 1.5));
  const paint = toon(0xffffff, { vertexColors: true }),
    dark = line(0x15101f, 0.016);
  chests = TIER_C.map((_, i) => {
    const c = buildChest(i, paint, dark);
    c.g.visible = false;
    c.home = c.lock.position.clone();
    scene.add(c.g);
    return c;
  });
  halo = beams(0);
  halo.scale.setScalar(6.6);
  halo.position.set(0, 1.95, -1.3);
  fan = beams(1);
  fan.scale.set(5.2, 3.6, 1);
  fan.position.set(0, 2.35, -0.25); // its foot is in the mouth of the chest
  wave = new THREE.Mesh(
    new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      ...ADD,
    }),
  );
  wave.position.y = 0.02;
  floor = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x07040c,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  floor.scale.z = 0.62;
  floor.position.y = -0.005;
  bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), toon(0xffffff), NB);
  bits.frustumCulled = false;
  for (let i = 0; i < NB; i++) {
    bits.setMatrixAt(i, M4.makeScale(0, 0, 0));
    bits.setColorAt(i, WHITE);
  }
  const g = new THREE.BufferGeometry();
  for (const [n, k] of [
    ['position', 3],
    ['color', 3],
    ['s', 1],
  ])
    g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(N * k), k));
  dots = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      ...ADD,
      uniforms: { h: { value: 500 } },
      vertexShader:
        'attribute float s;attribute vec3 color;varying vec3 c;uniform float h;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=s*h/-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'varying vec3 c;void main(){vec2 p=abs(gl_PointCoord-.5);float d=p.x+p.y;if(d>.5)discard;gl_FragColor=vec4(mix(c,vec3(1.),step(d,.2)),1.);}',
    }),
  );
  dots.frustumCulled = false;
  prizeG = new THREE.Group();
  glow = line(TIER_C[0], 0.05);
  scene.add(floor, halo, fan, wave, bits, dots, prizeG);
  prizeMats = [paint, dark, glow];
  // everything is on stage for one drawing, so every program exists before the first chest
  chests[0].g.visible = true;
  hold('katana');
  fit();
  R.render(scene, cam);
  chests[0].g.visible = false;
  prizeG.clear();
  return true;
}
let prizeG, glow, prizeMats;
const FRONT = new Set(['door', 'grimoire', 'chicken', 'peel']), // their face is their -y side; the rest are seen from the flat side
  PAIR = { buckler: 0, lanterns: 0.55, tonfa: 0.42, icicles: 0.5, daggers: 0.4 },
  axes = (x, y, z) => new THREE.Matrix4().makeBasis(x, y, z),
  X = new THREE.Vector3(1, 0, 0),
  Y = new THREE.Vector3(0, 1, 0),
  Z = new THREE.Vector3(0, 0, 1),
  TURN = {
    flat: axes(Z, X, Y),
    front: axes(X, Z.clone().negate(), Y),
    back: axes(X.clone().negate(), Z, Y),
    bow: axes(Z, Y, X.clone().negate()),
  };
/** put a weapon's model on the stage, upright, its good side to the front, scaled to fit */
function hold(id) {
  prizeG.clear();
  const make = (k, how) => {
      const g = WEAPON[k](),
        o = new THREE.Group();
      g.computeBoundingBox();
      const m = prizeMats.map((mt) => {
        const q = new THREE.Mesh(g, mt);
        o.add(q);
        return q;
      });
      m[2].renderOrder = -1;
      o.applyMatrix4(TURN[how]);
      return o;
    },
    s = WEAPON[id]().boundingBox || (WEAPON[id]().computeBoundingBox(), WEAPON[id]().boundingBox),
    d = s.getSize(A),
    how = FRONT.has(id) ? 'front' : id === 'skillet' ? 'back' : d.y > d.z * 1.15 ? 'bow' : 'flat',
    parts = [make(id, how)];
  if (id in PAIR) {
    const b = make(WEAPON[id + '_b'] ? id + '_b' : id, id === 'buckler' ? 'front' : how);
    parts.push(b);
    if (id === 'buckler') b.position.set(0, -0.15, 0.35);
    else {
      parts[0].position.x = -PAIR[id] / 2;
      b.position.x = PAIR[id] / 2;
    }
  }
  const all = new THREE.Group();
  all.add(...parts);
  all.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(all),
    c = bb.getCenter(B),
    z = bb.getSize(A),
    k = Math.min(1.75 / z.y, 1.7 / z.x);
  for (const p of parts) p.position.sub(c);
  const lean = new THREE.Group();
  all.scale.setScalar(k);
  lean.add(all);
  lean.rotation.z = how === 'front' ? -0.12 : how === 'bow' ? 0.5 : -0.62; // long things lie along the diagonal, like their icons
  prizeG.add(lean);
  glow.uniforms.w.value = 0.05;
}

function fit() {
  const cv = R.domElement,
    w = cv.clientWidth || 500,
    h = cv.clientHeight || 420;
  R.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
  R.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  dots.material.uniforms.h.value =
    (h * R.getPixelRatio()) / (2 * Math.tan((cam.fov * Math.PI) / 360));
}
const show = (i) => {
  cur && (cur.g.visible = false);
  tier = shine = i;
  cur = chests[i];
  cur.g.visible = true;
  cur.lid.rotation.x = 0;
  cur.lock.visible = true;
  cur.lock.position.copy(cur.home);
  cur.lock.rotation.set(0, 0, 0);
};
function ring(c) {
  wave.c = c;
  wave.t = 0;
}
/** the chest falls onto the stage */
export function enter() {
  if (!prepare()) return false;
  fit();
  Object.assign(S, { q: 0, qv: 0, y: 3.2, vy: 0, lid: 0, lidV: 0, lidTo: 0, tilt: 0, tiltV: 0 });
  shakeT = fanT = fanTo = haloTo = time = 0;
  lockV = null;
  halo.material.uniforms.k.value = 0;
  prizeG.clear();
  prize = null;
  won = -1;
  wave.t = 9;
  for (const p of P) p.life = 0;
  for (const d of D) d.life = 0;
  show(0);
  S.landed = false;
  return true;
}
/** something inside knocks: k from 0 to 1 is how badly it wants out */
export function jolt(k) {
  S.qv -= 3 + 5 * k;
  S.vy = 1.2 + 1.9 * k;
  S.landed = false;
  S.lidV -= 5 + 9 * k;
  S.tiltV += rnd(2, 5) * (Math.random() < 0.5 ? -1 : 1) * (0.5 + k);
  shakeT = Math.max(shakeT, 0.05 + 0.1 * k);
  fanT = 0.35 + 0.4 * k;
  spray(5 + 14 * k, 0, 0.66, 0.35, col[tier], { up: 3 + 2 * k, wide: 0.5, size: 0.09 });
}
/** it breaks out of its shell as the chest of the next tier */
export function become(i) {
  scatter(16 + i * 4, col[tier].clone().multiplyScalar(0.7));
  show(i);
  S.q = 0.35;
  S.qv = 4;
  S.vy = 2.6;
  S.landed = false;
  shakeT = 0.22 + i * 0.06;
  fanT = 1;
  ring(col[i]);
  spray(34 + i * 16, 0, 0.6, 0.2, col[i], { spd: 4 + i, up: 4 + i * 0.6, size: 0.13 + i * 0.015 });
}
/** the lock flies off and the lid goes back */
export function burst() {
  S.lidTo = -1.9;
  S.lidV = -22;
  S.qv = 9;
  shakeT = 0.3 + tier * 0.12;
  fanTo = 0.75 + tier * 0.1;
  fanT = 1.5;
  lockV = { x: rnd(-1.4, 1.4), y: 4.5, z: 3 };
  ring(col[tier]);
  spray(50 + tier * 30, 0, 0.75, 0.1, col[tier], {
    spd: 3 + tier,
    up: 6 + tier,
    wide: 0.45,
    life: 1.2,
  });
  if (tier > 1) scatter(8 + tier * 9, C.set('#ffcf4a').clone(), true);
}
/** one weapon flicks past in the light; of: its own tier, last: the one it stopped on */
export function present(id, of, last) {
  hold(id);
  glow.uniforms.c.value.copy(col[of]);
  won = last ? of : -1;
  if (!prize) born = time;
  prize = prizeG;
  tick = time;
  haloTo = last ? 0.5 + of * 0.13 : 0.45;
  if (!last) return;
  shine = of;
  landed = time;
  ring(col[of]);
  fanT = 0.9 + of * 0.2;
  fanTo = 0.4 + of * 0.17;
  shakeT = 0.05 + of * 0.09;
  spray(14 + of * 38, 0, 1.9, 0.3, col[of], {
    spd: 2.5 + of,
    up: 2 + of,
    wide: 0.5,
    tall: 0.4,
    life: 1 + of * 0.12,
  });
  if (of > 2) scatter(16 + of * 9, C.set('#ffcf4a').clone(), true);
}
export function leave() {
  cur && (cur.g.visible = false);
  prizeG?.clear();
  prize = null;
}

const spring = (o, x, v, to, k, d, dt) => {
  o[v] += ((to - o[x]) * k - o[v] * d) * dt;
  o[x] += o[v] * dt;
};
export function step(dt) {
  if (!R || !cur) return;
  time += dt;
  for (let i = 0, n = Math.ceil(dt / 0.012), h = dt / n; i < n; i++) {
    spring(S, 'q', 'qv', 0, 260, 13, h);
    spring(S, 'tilt', 'tiltV', 0, 240, 12, h);
    spring(S, 'lid', 'lidV', S.lidTo, S.lidTo ? 120 : 420, S.lidTo ? 9 : 20, h);
    if (!S.lidTo && S.lid > 0) {
      S.lid = 0; // it shuts with a clack, it does not sink in
      S.lidV *= -0.3;
    }
    if (!S.landed) {
      S.vy -= 24 * h;
      S.y += S.vy * h;
      if (S.y <= 0) {
        S.qv += S.vy * 0.75;
        if (S.vy < -5) {
          shakeT = 0.16;
          spray(16, 0, 0.05, 0.3, C.set('#a898b8').clone(), { spd: 3.4, up: 1, wide: 0.6, g: 2 });
        }
        S.y = 0;
        S.vy = 0;
        S.landed = true;
      }
    }
    if (lockV) {
      lockV.y -= 16 * h;
      cur.lock.position.x += lockV.x * h;
      cur.lock.position.y += lockV.y * h;
      cur.lock.position.z += lockV.z * h;
      cur.lock.rotation.x += 13 * h;
      cur.lock.rotation.z += 9 * h;
      if (cur.lock.position.y < -2) {
        lockV = null;
        cur.lock.visible = false;
      }
    }
  }
  const q = Math.max(-0.4, Math.min(0.5, S.q));
  cur.g.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5);
  cur.g.position.y = S.y;
  cur.g.rotation.set(0, -0.32 + Math.sin(time * 0.9) * 0.05, S.tilt * 0.35);
  cur.lid.rotation.x = Math.max(-2.1, S.lid);
  // light
  fanT += (fanTo - fanT) * (1 - Math.exp(-dt * (fanT > fanTo ? 5 : 9)));
  const f = fan.material.uniforms,
    h = halo.material.uniforms;
  f.k.value = Math.max(0, fanT);
  f.c.value.lerp(col[shine], Math.min(1, dt * 14));
  h.c.value.copy(f.c.value).multiplyScalar(0.55);
  h.k.value += (haloTo - h.k.value) * (1 - Math.exp(-dt * 5));
  f.t.value = h.t.value = time;
  wave.t += dt * 2.2;
  wave.visible = wave.t < 1;
  wave.scale.setScalar(0.5 + 2.6 * (1 - (1 - wave.t) ** 3));
  wave.material.color.copy(wave.c || WHITE).multiplyScalar(Math.max(0, 1 - wave.t));
  if (prize) {
    const t = time - born,
      k = Math.min(1, t / 0.55),
      e = 1 + 2.6 * (k - 1) ** 3 + 1.6 * (k - 1) ** 2, // overshoots, then settles
      w = won < 0 ? 9 : time - landed,
      spin = calm || won < 0 ? 0 : (1 - Math.min(1, w / 0.9)) ** 2 * 6.28,
      pop = Math.max(0, 1 - (time - tick) / 0.12) * 0.16 + Math.max(0, 1 - w / 0.45) ** 2 * 0.55;
    prize.scale.setScalar(Math.max(0.001, e * (won < 0 ? 0.86 : 1) + pop));
    prize.position.set(0, 0.6 + 1.42 * e + Math.sin(t * 2.2) * 0.045, 0.45);
    prize.rotation.y = spin + Math.sin(t * 1.3) * 0.38;
    if (won > 0 && Math.random() < dt * won * 11)
      spray(1, rnd(-0.9, 0.9), rnd(0.8, 2.6), 0.3, col[won], {
        spd: 0.3,
        up: 0.9,
        g: -0.3,
        size: 0.09,
      });
  }
  // particles
  const g = dots.geometry.attributes;
  P.forEach((p, i) => {
    if (p.life > 0) {
      p.life -= dt;
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      g.position.setXYZ(i, p.x, p.y, p.z);
      g.color.setXYZ(i, p.c.r, p.c.g, p.c.b);
    }
    g.s.setX(i, p.life > 0 ? p.size * Math.min(1, (p.life / p.max) * 2) : 0);
  });
  g.position.needsUpdate = g.color.needsUpdate = g.s.needsUpdate = true;
  D.forEach((d, i) => {
    d.life -= dt;
    if (d.life > -0.5) {
      d.vy -= 13 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.y < 0.04 && d.vy < 0) {
        d.y = 0.04;
        d.vy *= -0.38;
        d.vx *= 0.6;
        d.vz *= 0.6;
        d.w *= 0.5;
      }
      d.rx += d.w * dt;
      d.rz += d.w * 0.7 * dt;
    }
    const s = Math.max(0, Math.min(1, d.life * 3));
    M4.compose(
      A.set(d.x || 0, d.y || 0, d.z || 0),
      Q.setFromEuler(E.set(d.rx || 0, 0, d.rz || 0)),
      d.coin ? B.set(0.13 * s, 0.03 * s, 0.13 * s) : B.set(0.22 * s, 0.03 * s, 0.08 * s),
    );
    bits.setMatrixAt(i, M4);
  });
  bits.instanceMatrix.needsUpdate = true;
  // camera: closes in as the light grows, draws back for the prize
  shakeT = Math.max(0, shakeT - dt * 0.9);
  const j = calm ? 0 : shakeT * 0.32,
    lift = prize ? Math.min(1, (time - born) * 2.4) : 0;
  cam.position.set(
    rnd(-j, j),
    1.75 + 0.35 * lift + rnd(-j, j),
    5.1 - Math.min(0.5, fanT * 0.35) + 1.75 * lift,
  );
  cam.lookAt(0, 0.98 + 0.62 * lift, 0);
  R.render(scene, cam);
}
