/* The wind. One direction for the whole world that drifts slowly, with gusts that roll across it every few seconds.
   Grass, leaves, capes, scarves and the streaks in the air all read it; wind attacks stir a gust of their own.
   U holds the values the shaders use: wd direction (x,z), wg gust 0..1, wt time. */
import { THREE, scene, rnd, TAU, calm } from '../core/core.js';
export const U = { wd: { value: new THREE.Vector2(0, 1) }, wg: { value: 0 }, wt: { value: 0 } };
export const air = { a: rnd(TAU), x: 0, z: 1, g: 0 };
let want = 0,
  next = 3;
export function stir(k = 1) {
  want = Math.max(want, Math.min(1, k));
}
export function stepAir(dt, t, c) {
  air.a += (Math.sin(t * 0.031) * 0.6 + Math.sin(t * 0.013)) * dt * 0.05;
  if ((next -= dt) <= 0) {
    next = rnd(4, 9);
    stir(rnd(0.45, 1));
  }
  want = Math.max(0, want - dt * 0.3);
  air.g += (want - air.g) * (1 - Math.exp(-(want > air.g ? 3 : 1.2) * dt));
  air.x = Math.sin(air.a);
  air.z = Math.cos(air.a);
  U.wd.value.set(air.x, air.z);
  U.wg.value = calm ? air.g * 0.3 : air.g;
  U.wt.value = t;
  streaks.material.uniforms.c.value.set(c.x, c.z);
}
/* streaks: thin white lines that ride the wind near the hero, brighter in a gust. One draw call for all of them. */
const N = 26,
  S = 14,
  pos = [],
  seg = [],
  side = [],
  seed = [],
  idx = [];
for (let i = 0; i < N; i++) {
  const s = Math.random();
  for (let j = 0; j <= S; j++)
    for (const k of [-1, 1]) {
      pos.push(0, 0, 0);
      seg.push(j / S);
      side.push(k);
      seed.push(s);
    }
  const b = i * (S + 1) * 2;
  for (let j = 0; j < S; j++) {
    const a = b + j * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
}
const g = new THREE.BufferGeometry();
g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
g.setAttribute('seg', new THREE.Float32BufferAttribute(seg, 1));
g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1));
g.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
g.setIndex(idx);
const streaks = new THREE.Mesh(
  g,
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: { ...U, c: { value: new THREE.Vector2() } },
    vertexShader: `uniform vec2 wd,c;uniform float wg,wt;attribute float seg,side,seed;varying float a;
void main(){float life=2.6+seed*1.6,ph=fract(wt/life+seed*7.31),sp=7.+seed*5.;vec2 n=vec2(-wd.y,wd.x);
  vec2 o=(vec2(fract(seed*13.7),fract(seed*29.3))-.5)*34.;float along=(ph-.5)*sp*life-seg*(2.4+seed*2.);
  float curl=smoothstep(.55,1.,seg)*(1.+seed);vec2 p=c+o+wd*along+n*(sin(along*.8+seed*9.)*.55+curl*sin(seed*20.)*.6);
  float y=.5+fract(seed*5.1)*2.4+sin(along*.6+seed*3.)*.3+curl*.35;vec4 v=modelViewMatrix*vec4(p.x,y,p.y,1.);v.y+=side*.022*(1.-seg*.7);
  gl_Position=projectionMatrix*v;a=sin(ph*3.1416)*seg*(1.-seg)*4.*(.12+.88*wg);}`,
    fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(vec3(.85,.95,.9)*a*.55,1.);}',
  }),
);
streaks.frustumCulled = false;
scene.add(streaks);
