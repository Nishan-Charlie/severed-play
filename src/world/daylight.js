// Sky, light and time of day, camp fires and lamps, and stepWorld, which runs every frame.
import RAPIER from 'rapier';
import {
  THREE,
  scene,
  V,
  TAU,
  rnd,
  clamp,
  dist,
  mesh,
  toon,
  inked,
  weld,
  RB,
  cam,
  peek,
  gfx,
} from '../core/core.js';
import { puff } from '../effects/fx.js';
import { stepAir } from './air.js';
import { L, G, P as PL } from '../core/state.js';
import { biomeAt } from './terrainNoise.js';
import { fix, floorB } from './worldPhysics.js';
import { paint, bend, ringM, CO, SVU, _svc } from './sceneryKit.js';
import { NEUTRAL, CT, EB } from './regions.js';
import { debris, dropDebris, props } from './debris.js';
import { AR, ARS, ROOM, bound, conf } from './stage.js';
import { chunks } from './chunks.js';
import { stepIce } from './ice.js';

const fireG = weld([
  ...[0, 1, 2, 3].map((i) => [
    new THREE.CylinderGeometry(0.09, 0.1, 1, 7),
    '#6d4630',
    [0, 0.14, 0],
    [Math.PI / 2 - 0.12, (i * Math.PI) / 4, 0],
  ]),
  ...[...Array(8)].map((_, i) => [
    new THREE.DodecahedronGeometry(0.19),
    '#8a8590',
    [Math.sin((i * TAU) / 8) * 0.72, 0.08, Math.cos((i * TAU) / 8) * 0.72],
    [i, i, 0],
  ]),
]);
// The fire lights stay in the scene even when no camp is near (at zero brightness). Changing how many lights are on
// makes three.js rebuild every shader in view, which was the main cause of stutter while walking.
export const fires = [0, 1, 2, 3].map(() => {
  const m = inked(fireG, paint);
  const l = new THREE.PointLight(0xffb878, 0, 11, 1.6);
  scene.add(l);
  m.visible = false;
  return { m, l, on: false };
});
/* ── sky, light and time of day ── */
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(300, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      a: { value: new THREE.Color() },
      b: { value: new THREE.Color() },
      c: { value: new THREE.Color() },
      t: { value: 0 },
      s: { value: V(0, 0.3, -1) },
    },
    vertexShader:
      'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 a,b,c,s;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 q=normalize(d);float y=max(q.y,0.);vec3 k=mix(b,a,floor(smoothstep(0.,.55,y)*7.)/7.);float su=dot(q,normalize(s));k=mix(k,c*1.05,smoothstep(.9965,.997,su));k=mix(k,c,.28*smoothstep(.975,.9765,su)*(1.-step(.9965,su)));
  vec2 p=vec2(atan(q.x,-q.z)*3.2+t*.006,q.y*9.);float f=n(p*vec2(1.,1.1))*.6+n(p*vec2(2.3,2.6)+7.)*.28+n(p*5.+3.)*.12;float m=smoothstep(.02,.12,q.y)*(1.-smoothstep(.3,.55,q.y));k=mix(k,mix(b,vec3(1.),.45),step(.56,f*m+f*.12)*.9);k=mix(k,mix(b,vec3(1.),.8),step(.64,f*m+f*.12));gl_FragColor=vec4(k,1.);}`,
  }),
);
sky.frustumCulled = false;
scene.add(sky);
const hills = new THREE.Group();
scene.add(hills);
const hillM = [toon(0x86ab9a, { fog: false }), toon(0x9dbfb4, { fog: false })];
for (let i = 0; i < 34; i++) {
  const a = (i / 34) * TAU + rnd(0.1),
    f = i % 2,
    d = f ? 190 : 135,
    h = f ? rnd(20, 44) : rnd(9, 18);
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), hillM[f]);
  m.scale.set(h * rnd(1.1, 1.9), h, h * 1.2);
  m.position.set(Math.sin(a) * d, -3, Math.cos(a) * d);
  m.rotation.y = a;
  hills.add(m);
}
export const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.5),
  sun = new THREE.DirectionalLight(0xffffff, 2.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -23, right: 23, top: 23, bottom: -23, near: 1, far: 90 });
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.05;
scene.add(hemi, sun, sun.target);
// times of day: [sky, horizon and fog, sun colour, sun strength, sky light, ground light, ambient strength, sun direction].
// grey dawn, overcast dusk, blood-red sunset, moonlit night, and the witching hour for bosses. Lanterns and fires carry the warmth.
const PH = [
  ['#3b4656', '#7d8579', '#e9d6b0', 1.45, '#a9b3c2', '#3d3a33', 1.3, V(-9, 20, 11)],
  ['#2f3a4a', '#6f7466', '#f0c08a', 1.5, '#9aa2b0', '#3a332c', 1.25, V(-11, 15, 14)],
  ['#2a1f33', '#8a5a4e', '#ff8a5a', 1.6, '#b08c94', '#3a2626', 1.2, V(-16, 9, 8)],
  ['#0b1224', '#33405e', '#a8bcff', 1.15, '#7184b8', '#22232f', 1.55, V(10, 20, 8)],
  ['#1a0d1f', '#4a2333', '#ff6a52', 1.25, '#8a5a7a', '#241820', 1.15, V(-13, 16, 9)],
  ['#120b26', '#2b2050', '#dfe8ff', 1.4, '#a6b4ff', '#2a2140', 1.5, V(6, 22, 10)],
  ['#46597a', '#d8c7a4', '#fff3d6', 1.75, '#e6ecf6', '#5c4c38', 1.35, V(-8, 24, 12)],
  // a wet, pale morning, for the Sodden Hollow (world/arenas/hollow.js)
  ['#8fa6ae', '#c3c6ae', '#ffe4b0', 2, '#dbe6e8', '#66593f', 1.65, V(-13, 16, 9)],
  // cold light under a hill, for the Drowned Barrow (world/arenas/barrow.js)
  ['#0d1722', '#2b3c4a', '#cfe6ff', 1.55, '#8fb0c8', '#2c343c', 1.7, V(9, 18, 7)],
].map((p) => p.map((v) => (typeof v === 'string' ? new THREE.Color(v) : v)));
let from = PH[1],
  now = PH[1].map((v) => (v.clone ? v.clone() : v)),
  tgt = PH[1],
  mixT = 1;
export const nightness = () => 1 - clamp((now[3] - 1.25) / 1, 0, 1);
export function phase(i, instant) {
  from = now.map((v) => (v.clone ? v.clone() : v));
  tgt = PH[i];
  mixT = instant ? 1 : 0;
  apply(mixT);
}
function apply(k) {
  k = k * k * (3 - 2 * k);
  now = tgt.map((v, i) =>
    typeof v === 'number' ? from[i] + (v - from[i]) * k : from[i].clone().lerp(v, k),
  );
  sky.material.uniforms.a.value.copy(now[0]);
  sky.material.uniforms.b.value.copy(now[1]);
  sky.material.uniforms.c.value.copy(now[2]);
  sky.material.uniforms.s.value.set(-0.34, 0.17, -1);
  const tk = AR === NEUTRAL ? 0 : 0.4 * (1 - nightness());
  sun.color.copy(now[2]).lerp(CT.set(AR.sun[0]), tk);
  sun.intensity = now[3] * AR.sun[1];
  hemi.color.copy(now[4]).lerp(CT.set(AR.hemi[0]), tk);
  hemi.groundColor.copy(now[5]);
  hemi.intensity = now[6] * AR.hemi[1];
  scene.fog.color.copy(now[1]);
  if (AR.fog) scene.fog.color.lerp(CT.set(AR.fog[0]), AR.fog[1]);
  hillM[0].color.copy(now[1]).lerp(now[0], 0.5).multiplyScalar(0.55);
  hillM[1].color.copy(now[1]).lerp(now[0], 0.3).multiplyScalar(0.72);
}
const lampG = weld([
  [RB(1.1, 0.3, 1.1), '#6f685d', [0, 0.15, 0]],
  [new THREE.CylinderGeometry(0.2, 0.28, 1.25, 8), '#857d6b', [0, 0.9, 0]],
  [RB(0.9, 0.16, 0.9), '#6f685d', [0, 1.55, 0]],
  ...[-1, 1].flatMap((a) =>
    [-1, 1].map((b) => [RB(0.1, 0.55, 0.1, 0.02), '#857d6b', [a * 0.3, 1.88, b * 0.3]]),
  ),
  [new THREE.ConeGeometry(0.85, 0.5, 4), '#8a4a35', [0, 2.4, 0], [0, Math.PI / 4, 0]],
]);
const lampM = new THREE.MeshBasicMaterial({ color: 0xffc070 });
export const lamps = [0, 1, 2, 3].map(() => {
  const m = inked(lampG, paint),
    f = new THREE.Mesh(RB(0.42, 0.46, 0.42), lampM);
  scene.add(f);
  const l = new THREE.PointLight(0xffd2a0, 0, 13, 1.6);
  scene.add(l);
  return { l, m, f, x: 0, z: 0, b: fix(RAPIER.ColliderDesc.cylinder(1.2, 0.5), 0, 1.2, 0) };
});
let fireT = 0;
// a soft warm light that walks with the hero, so the dark never hides the fight
const aura = new THREE.PointLight(0xffc89a, 0, 11, 1.5);
scene.add(aura);
const outer = mesh(
  new THREE.CircleGeometry(230, 48).rotateX(-Math.PI / 2),
  toon(0x86a267),
  0,
  -0.06,
  0,
);
outer.castShadow = false;
const _pv = V();
let SPK = 0; // spike grate phase (0 down, 1 rising, 2 up), set by stepWorld and read through spikeState()
export function stepWorld(dt, t, P) {
  stepAir(dt, t, P);
  {
    const b = bend.value;
    b[0].set(P.x, 0, P.z);
    let n = 1;
    for (const e of L.enemies)
      if (n < 8 && Math.abs(e.pos.x - P.x) < 14 && Math.abs(e.pos.z - P.z) < 14) b[n++].copy(e.pos);
    for (; n < 8; n++) b[n].set(0, -99, 0);
  }
  ringM.material.uniforms.t.value = t;
  ARS?.tick(t, dt);
  stepIce(dt);
  sky.material.uniforms.t.value = t;
  sky.position.copy(cam.position);
  hills.position.set(cam.position.x, 0, cam.position.z);
  outer.position.set(P.x, G.stage ? G.stage.sea : ROOM ? -14 : -0.06, P.z);
  if (G.stage) outer.material.color.set(0x3f6f78);
  else {
    const b = biomeAt(P.x, P.z);
    outer.material.color.setRGB(0, 0, 0);
    b.forEach((w, i) => {
      CO.set(EB[i].ground[0]);
      outer.material.color.r += CO.r * w;
      outer.material.color.g += CO.g * w;
      outer.material.color.b += CO.b * w;
    });
  }
  floorB.setTranslation({ x: P.x, y: -0.5, z: P.z }, true);
  if (bound && G.mode === 'play') {
    conf(PL);
    for (const e of L.enemies) {
      conf(e);
      if (ROOM && e.tele)
        e.tele.position.y = ROOM.ground(e.tele.position.x, e.tele.position.z) + 0.05;
    }
  }
  if (ROOM?.spk) {
    const q = t % 3.4;
    SPK = q < 2.1 ? 0 : q < 2.6 ? 1 : 2;
    const y = SPK === 2 ? 0 : SPK === 1 ? -0.5 + Math.sin(t * 60) * 0.03 : -0.8;
    ROOM.spk.position.y += (y - ROOM.spk.position.y) * Math.min(1, dt * (SPK === 2 ? 30 : 8));
  } else SPK = 0;
  if ((fireT -= dt) < 0) {
    fireT = 0.5;
    const l = [...chunks.values()].flatMap((c) => c.fires).sort((a, b) => dist(a, P) - dist(b, P));
    fires.forEach((f, i) => {
      f.on = f.m.visible = !!l[i];
      if (l[i]) {
        f.m.position.set(l[i].x, 0, l[i].z);
        f.l.position.set(l[i].x, 1.3, l[i].z);
      } else f.l.intensity = 0;
    });
  }
  if (mixT < 1) {
    mixT = Math.min(1, mixT + dt / 5);
    apply(mixT);
  }
  if ((G.mode === 'play' || G.mode === 'hub') && PL.pos) {
    SVU.svA.value.copy(cam.position);
    SVU.svB.value.set(PL.pos.x, PL.pos.y + (G.stage ? 3 : 1.1), PL.pos.z); // higher on open slopes, or the ground itself thins
    let f = null,
      fd = 9;
    for (const e of L.enemies) {
      if (e.dead) continue;
      const d = dist(e.pos, PL.pos);
      if (e.boss || d < fd) {
        f = e;
        fd = e.boss ? -1 : d;
      }
    }
    SVU.svC.value.copy(f ? _svc.set(f.pos.x, f.pos.y + 1.2, f.pos.z) : SVU.svB.value);
  } else {
    SVU.svA.value.set(0, -999, 0);
    SVU.svB.value.set(0, -999, 0);
    SVU.svC.value.set(0, -999, 0);
  } // the capsules the scenery thins inside
  const nt = nightness();
  const Y = G.stage ? P.y : 0;
  aura.position.set(P.x, Y + 2.8, P.z);
  aura.intensity = 1.2 + 9 * nt;
  lamps.forEach((l, i) => {
    const f = 1 + Math.sin(t * 9 + i * 2) * 0.06 + Math.sin(t * 21 + i) * 0.05;
    l.l.intensity = (1.5 + 9 * nt) * f * AR.lamp;
  });
  if (AR.ember && Math.random() < dt * AR.ember)
    puff(
      1,
      P.x + rnd(-13, 13),
      rnd(0.2, 2),
      P.z + rnd(-13, 13),
      Math.random() < 0.5 ? 0xffb040 : 0xff5a20,
      { spd: 0.5, up: 2.2, size: 0.3, life: 1.4, power: 0.8 },
    );
  lampM.color.setRGB(1.15 + nt * 0.7, 0.85 + nt * 0.3, 0.5);
  fires.forEach((f, i) => {
    if (!f.on) return;
    f.l.intensity = (3 + 11 * nt) * AR.lamp * (1 + Math.sin(t * 11 + i) * 0.12);
    if (Math.random() < dt * 20)
      puff(
        1,
        f.m.position.x + rnd(-0.2, 0.2),
        0.3,
        f.m.position.z + rnd(-0.2, 0.2),
        Math.random() < 0.4 ? 0xffd060 : 0xff7a2a,
        { spd: 0.4, up: 2.6, size: 0.6, life: 0.55, power: 0.7 },
      );
  });
  _pv.set(P.x, Y + 1, P.z);
  const vz = -_pv.clone().applyMatrix4(cam.matrixWorldInverse).z;
  _pv.project(cam);
  peek.value.set(
    (_pv.x * 0.5 + 0.5) * innerWidth * gfx.q,
    (_pv.y * 0.5 + 0.5) * innerHeight * gfx.q,
    vz,
    innerHeight * gfx.q * 0.2,
  );
  sun.target.position.copy(P);
  sun.position.copy(P).addScaledVector(now[7], 1.5);
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i];
    d.t -= dt;
    d.m.position.copy(d.body.translation());
    d.m.quaternion.copy(d.body.rotation());
    if (d.t < 0.6) d.m.scale.copy(d.s).multiplyScalar(Math.max(0.01, d.t / 0.6));
    if (d.t <= 0) dropDebris(i);
  }
  for (const p of props)
    if (!p.pillar && !p.body.isSleeping()) {
      const q = p.body.translation();
      p.x = q.x;
      p.z = q.z;
      p.m.quaternion.copy(p.body.rotation());
      p.m.position.copy(DROP.set(0, -0.46, 0).applyQuaternion(p.m.quaternion)).add(q);
    }
}
const DROP = V();

export { SPK, apply, mixT };
