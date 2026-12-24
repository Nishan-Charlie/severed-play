/* Small life on reactive ground: worms in mud and by water, and snow drifts in cold places.
   Each is one instanced draw. Worms wriggle in the vertex shader; the CPU only moves the few that are burrowing or coming
   back up, and only writes the matrices of those. Drifts are placed once per chamber and never touched again. */
import { THREE, scene, toon } from '../core/core.js';
import { TUNE } from './tune.js';
import { SU } from './shared.js';
import { skin } from './skin.js';

/* ── worms ── */
const NW = TUNE.worms.max;
const wormG = new THREE.CylinderGeometry(0.022, 0.016, 0.3, 5, 8).rotateZ(Math.PI / 2);
const wormM = toon(TUNE.colours.worm);
wormM.onBeforeCompile = (s) => {
  s.uniforms.sTime = SU.sTime;
  s.vertexShader =
    'uniform float sTime;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
float wPh=instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7;
transformed.z+=sin(position.x*18.+sTime*5.+wPh)*.035*(.4+abs(position.x)*3.);
transformed.y+=max(0.,sin(position.x*9.-sTime*3.+wPh))*.012;`,
    );
};
wormM.customProgramCacheKey = () => 'surf-worm';
const worms = new THREE.InstancedMesh(wormG, wormM, NW);
worms.count = 0;
worms.frustumCulled = false;
worms.castShadow = false;
scene.add(worms);
const W = [...Array(NW)].map(() => ({ x: 0, z: 0, yaw: 0, up: 1, want: 1, back: 0 }));
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  Y = new THREE.Vector3(0, 1, 0),
  P3 = new THREE.Vector3(),
  S3 = new THREE.Vector3(1, 1, 1);
function put(i) {
  const w = W[i];
  Q.setFromAxisAngle(Y, w.yaw);
  P3.set(w.x, 0.02 - (1 - w.up) * 0.06, w.z);
  S3.setScalar(0.25 + 0.75 * w.up);
  worms.setMatrixAt(i, M.compose(P3, Q, S3));
}
/** place worms on the given spots [{x, z, yaw}] (at most TUNE.worms.max) */
export function wormsReset(spots) {
  const n = Math.min(NW, spots.length);
  for (let i = 0; i < n; i++) {
    const w = W[i];
    w.x = spots[i].x;
    w.z = spots[i].z;
    w.yaw = spots[i].yaw ?? 0;
    w.up = w.want = 1;
    w.back = 0;
    put(i);
  }
  worms.count = n;
  worms.instanceMatrix.needsUpdate = true;
}
/** walkers: [{x,z}] that scare worms; splash: true to send every worm up after a splash */
export function wormsStep(dt, walkers) {
  const near2 = TUNE.worms.near * TUNE.worms.near;
  let dirty = false;
  for (let i = 0; i < worms.count; i++) {
    const w = W[i];
    let scared = false;
    for (const p of walkers)
      if ((p.x - w.x) ** 2 + (p.z - w.z) ** 2 < near2) {
        scared = true;
        break;
      }
    if (scared) {
      w.want = 0;
      w.back = TUNE.worms.back;
    } else if ((w.back -= dt) <= 0) w.want = 1;
    if (w.up !== w.want) {
      w.up = w.want > w.up ? Math.min(1, w.up + dt * 0.8) : Math.max(0, w.up - dt * 5);
      if (w.up > 0.9) w.yaw += dt * 0.4;
      put(i);
      dirty = true;
    }
  }
  if (dirty) worms.instanceMatrix.needsUpdate = true;
}
/** a splash brings worms up early */
export function wormsSurface() {
  for (let i = 0; i < worms.count; i++) W[i].back = Math.min(W[i].back, 0.6);
}

/* ── snow drifts: low mounds on the deep-snow patches, lying along the wall they piled against ── */
const ND = 64;
const driftG = new THREE.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2);
const driftM = skin(toon(0xffffff), 'world', { kind: 'snow', strength: 0.8 });
const drifts = new THREE.InstancedMesh(driftG, driftM, ND);
drifts.count = 0;
drifts.frustumCulled = false;
drifts.receiveShadow = true;
scene.add(drifts);
/** mounds at [{x, z, rx, rz, ro, h}]: long side rx along (cos ro, sin ro), h scales the height */
export function driftsReset(list) {
  const n = Math.min(ND, list.length);
  for (let i = 0; i < n; i++) {
    const d = list[i];
    Q.setFromAxisAngle(Y, -d.ro);
    P3.set(d.x, -0.02, d.z);
    S3.set(d.rx, Math.min(d.rx, d.rz) * 0.45 * (d.h ?? 1), d.rz);
    drifts.setMatrixAt(i, M.compose(P3, Q, S3));
  }
  drifts.count = n;
  drifts.instanceMatrix.needsUpdate = true;
}
/** draw every material once so its program is built before play */
export function creaturesWarmList() {
  return [worms, drifts];
}
