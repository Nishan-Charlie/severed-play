// The duel's threads and coins. Each is one instanced mesh, made when the page loads with ?duel and drawn by the start-up
// warm-up, so a fight builds no material, light or shader.
import { THREE, scene, V, rnd, TAU, dist } from '../core/core.js';
import { P } from '../core/state.js';
import { sparks, sfx } from '../effects/fx.js';
import { groundAt, solid } from '../world/world.js';
import { DUEL } from './duelTune.js';

const SEG = 7,
  MAXT = 16,
  MAXC = 80;
const inst = (geo, n, color) => {
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color, fog: false }), n);
  m.frustumCulled = false;
  m.setColorAt(0, new THREE.Color(1, 1, 1)); // the colour buffer exists from the first draw
  m.count = 0;
  scene.add(m);
  return m;
};
const thread = inst(new THREE.BoxGeometry(1, 1, 1), SEG * MAXT, 0xffffff),
  coin = inst(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 12).rotateX(Math.PI / 2), MAXC, 0xffffff);

/* threads: from the Host's chest to each Follower's, hanging a little and swaying */
const CALM = new THREE.Color(0xc9b6ff).multiplyScalar(1.15),
  GOLD = new THREE.Color(0xffc21a).multiplyScalar(1.9),
  RED = new THREE.Color(0xff2a14).multiplyScalar(1.9),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  C = new THREE.Color(),
  Z = V(0, 0, 1),
  a = V(),
  c = V(),
  d = V(),
  mid = V(),
  size = V();
let used = 0;
export const threads = () => used;
/* list: [{ e, tell }] where tell is null, 'gold' or 'red' */
export function drawThreads(host, list, t) {
  used = Math.min(MAXT, list.length);
  let n = 0;
  for (let i = 0; i < used; i++) {
    const { e, tell } = list[i],
      flash = 0.5 + 0.5 * Math.sin(t * 24);
    if (tell) C.copy(tell === 'gold' ? GOLD : RED).multiplyScalar(0.55 + 0.6 * flash);
    else C.copy(CALM);
    const w = tell ? 0.09 + 0.05 * flash : 0.045,
      at = (o, k) => {
        const s = Math.sin(k * Math.PI);
        o.lerpVectors(host.pos, e.pos, k);
        o.y =
          (host.pos.y + 1.35) * (1 - k) +
          (e.pos.y + 0.85) * k -
          s * (tell ? 0.05 : 0.3) +
          s * Math.sin(t * 2.2 + i * 1.7 + k * 5) * 0.07;
        return o;
      };
    at(a, 0);
    for (let j = 1; j <= SEG; j++) {
      at(c, j / SEG);
      d.subVectors(c, a);
      const l = d.length() || 1e-3;
      Q.setFromUnitVectors(Z, d.divideScalar(l));
      M.compose(mid.addVectors(a, c).multiplyScalar(0.5), Q, size.set(w, w, l + 0.02));
      thread.setMatrixAt(n, M);
      thread.setColorAt(n++, C);
      a.copy(c);
    }
  }
  thread.count = n;
  thread.instanceMatrix.needsUpdate = true;
  thread.instanceColor.needsUpdate = true;
}
export const cutThreads = (host, list) => {
  for (const { e } of list)
    for (let k = 0.15; k < 1; k += 0.2)
      sparks(
        3,
        host.pos.x + (e.pos.x - host.pos.x) * k,
        1.2,
        host.pos.z + (e.pos.z - host.pos.z) * k,
        0xe6dcff,
        { spd: 5 },
      );
};

/* coins: they hop out, lie on the ground, come when you are close, and all fly to you once the Host is down */
const coins = [];
export const coinsOut = () => coins.length;
export function dropCoins(n, x, z) {
  for (let i = 0; i < n; i++) {
    if (coins.length >= MAXC) return n - i; // more than can lie around: the rest is paid at once
    const y = rnd(TAU),
      v = rnd(1.2, 3.2);
    coins.push({
      x,
      y: 0.9,
      z,
      vx: Math.sin(y) * v,
      vy: rnd(4, 6.5),
      vz: Math.cos(y) * v,
      t: 0,
      r: rnd(TAU),
      v: 0,
    });
  }
  return 0;
}
/* returns how many reached the hero this step */
export function stepCoins(dt, all) {
  let got = 0;
  for (let i = coins.length - 1; i >= 0; i--) {
    const o = coins[i],
      l = dist(o, P.pos);
    o.t += dt;
    if (o.t > 0.55 && P.st !== 'dead' && (o.v || all || l < DUEL.coinReach)) {
      o.v = Math.min(26, (o.v || 3) + 34 * dt);
      const k = Math.min(1, (o.v * dt) / (l || 1e-3));
      o.x += (P.pos.x - o.x) * k;
      o.z += (P.pos.z - o.z) * k;
      o.y += (P.pos.y + 1 - o.y) * Math.min(1, dt * 8);
      if (l < 0.55) {
        coins.splice(i, 1);
        got++;
        continue;
      }
    } else {
      const nx = o.x + o.vx * dt,
        nz = o.z + o.vz * dt,
        floor = groundAt(o.x, o.z) + 0.28;
      if (solid(nx, nz)) o.vx = o.vz = 0;
      else {
        o.x = nx;
        o.z = nz;
      }
      o.vy -= 18 * dt;
      o.y += o.vy * dt;
      if (o.y < floor) {
        o.y = floor;
        o.vy = o.vy < -2.5 ? -o.vy * 0.4 : 0;
        o.vx *= 0.5;
        o.vz *= 0.5;
      }
    }
    o.r += dt * (o.v ? 12 : 3.5);
  }
  if (got) sfx.pick();
  drawCoins();
  return got;
}
const Y = V(0, 1, 0),
  ONE = V(1, 1, 1),
  FACE = new THREE.Color(0xffc93c).multiplyScalar(1.25),
  EDGE = new THREE.Color(0xc07a12);
function drawCoins() {
  coins.forEach((o, i) => {
    M.compose(mid.set(o.x, o.y, o.z), Q.setFromAxisAngle(Y, o.r), ONE);
    coin.setMatrixAt(i, M);
    coin.setColorAt(i, C.lerpColors(EDGE, FACE, Math.abs(Math.cos(o.r)))); // darker edge-on, so they glint as they turn
  });
  coin.count = coins.length;
  coin.instanceMatrix.needsUpdate = true;
  if (coin.instanceColor) coin.instanceColor.needsUpdate = true;
}
export function clearFx() {
  coins.length = 0;
  drawCoins();
  thread.count = used = 0;
}
