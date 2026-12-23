// Shared helpers, renderer, cel-shading materials and ink outlines
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };
export const $ = (i) => document.getElementById(i),
  TAU = Math.PI * 2;
export const rnd = (a = 1, b) =>
    b === undefined ? Math.random() * a : a + Math.random() * (b - a),
  pickOne = (a) => a[(Math.random() * a.length) | 0];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angd = (a, b) => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const TEAL = 0x4fe0d2,
  RED = 0xff4a24;

export const canvas = $('c');
export const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
});
if (!navigator.webdriver && !window.__manual) renderer.debug.checkShaderErrors = false; // reading every shader's error log blocks on the compile; players skip it, tests keep it
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
export const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x6f7466, 24, 88); // close fog: the world beyond the next ruin is only a shape
export const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
const composer = new EffectComposer(
  renderer,
  new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }),
);
composer.addPass(new RenderPass(scene, cam));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.45, 1.15));
composer.addPass(new OutputPass());
// lite: on a slow machine, after the resolution has already been lowered, skip the glow pass and draw straight to the screen
const QUALITIES = ['auto', 'high', 'medium', 'low'];
let savedQ = 'auto';
try {
  const q = localStorage.getItem('severed.gfx');
  if (QUALITIES.includes(q)) savedQ = q;
} catch {}
export const gfx = {
  q: Math.min(devicePixelRatio || 1, 1.6),
  lite: false,
  quality: savedQ,
  setQuality(mode) {
    if (!QUALITIES.includes(mode)) mode = 'auto';
    gfx.quality = mode;
    try {
      localStorage.setItem('severed.gfx', mode);
    } catch {}
    const dpr = devicePixelRatio || 1;
    if (mode === 'low') {
      gfx.q = Math.min(dpr, 0.75);
      gfx.lite = true;
      renderer.shadowMap.enabled = false;
    } else if (mode === 'medium') {
      gfx.q = Math.min(dpr, 1.15);
      gfx.lite = false;
      renderer.shadowMap.enabled = true;
    } else {
      gfx.q = Math.min(dpr, 1.6);
      gfx.lite = false;
      renderer.shadowMap.enabled = true;
    }
    resize();
  },
  render: () => (gfx.lite ? renderer.render(scene, cam) : composer.render()),
};
gfx.setQuality(savedQ);
// which chip draws the game: a software renderer (no hardware acceleration) cannot keep up, so drop to low and tell the player how to turn the GPU on
{
  let gpu = '';
  try {
    const gl = renderer.getContext(),
      x = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '';
  } catch {}
  gfx.gpu = gpu;
  gfx.software = /swiftshader|llvmpipe|software|basic render/i.test(gpu);
  if (gfx.software && !navigator.webdriver && !window.__manual) {
    if (savedQ === 'auto') gfx.setQuality('low');
    const warnGpu = () => {
      const d = document.createElement('div');
      d.id = 'nogpu';
      d.style.cssText =
        'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99;max-width:640px;padding:10px 16px;border-radius:10px;background:#2b1d1dee;border:1px solid #e0785a;color:#f3e6d6;font:14px/1.4 sans-serif;text-align:center;pointer-events:auto;cursor:pointer';
      d.textContent =
        'Your browser is drawing the game without the graphics card, so it will be slow and heat up your PC. Turn on \u201cUse graphics acceleration when available\u201d in the browser settings and restart it. (Click to hide)';
      d.onclick = () => d.remove();
      document.body.appendChild(d);
    };
    document.readyState === 'loading' ? addEventListener('DOMContentLoaded', warnGpu) : warnGpu();
  }
}
export function resize() {
  const w = innerWidth,
    h = innerHeight;
  cam.aspect = w / h;
  cam.fov = w < h ? 60 : 42;
  cam.updateProjectionMatrix();
  renderer.setPixelRatio(gfx.q);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(gfx.q);
  composer.setSize(w, h);
}
addEventListener('resize', resize);

// three flat tones, like ink and gouache
const ramp = new THREE.DataTexture(new Uint8Array([138, 160, 214, 255]), 4, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;
export const toon = (color = 0xffffff, o = {}) =>
  new THREE.MeshToonMaterial({ color, gradientMap: ramp, ...o });
// Scenery between the camera and the hero is drawn as a fine screen of dots, so the hero is never lost behind a wall
export const peek = { value: new THREE.Vector4(0, 0, 0, 1) };
const HOLE =
  'float pd=distance(gl_FragCoord.xy,peek.xy)/peek.w;if(DEPTH<peek.z-1.3&&pd<1.&&mod(floor(gl_FragCoord.x)+2.*floor(gl_FragCoord.y),4.)>=pd*pd*4.)discard;';
export function seeThrough(m) {
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    old?.call(m, s, r);
    s.uniforms.peek = peek;
    s.fragmentShader =
      'uniform vec4 peek;\n' +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\n' + HOLE.replace('DEPTH', 'vViewPosition.z'),
      );
  };
  return m;
}
// a soft edge of sky light separates characters from the ground
export function rim(m) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight+=diffuseColor.rgb*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.5)*.55;\n#include <opaque_fragment>',
    );
  };
  return m;
}
const inkM = (extra = '') =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { c: { value: new THREE.Color(0x2a2436) }, w: { value: 0.0016 }, peek },
    vertexShader: `attribute vec3 on;uniform float w;varying float dz;void main(){mat4 m=modelViewMatrix;
#ifdef USE_INSTANCING
m=m*instanceMatrix;
#endif
vec4 p=m*vec4(position,1.);p.xyz+=normalize(mat3(m)*on)*w*max(2.,-p.z);dz=-p.z;gl_Position=projectionMatrix*p;}`,
    fragmentShader:
      'uniform vec3 c;uniform vec4 peek;varying float dz;void main(){' +
      extra +
      'gl_FragColor=vec4(c,1.);}',
  });
export const ink = inkM(),
  inkWorld = inkM(HOLE.replace('DEPTH', 'dz'));
export function mesh(g, m, x = 0, y = 0, z = 0, p = scene) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  p.add(o);
  return o;
}
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
// one coloured, transformed piece with averaged normals for its outline
const E = new THREE.Euler(),
  Q = new THREE.Quaternion(),
  M = new THREE.Matrix4();
export function piece([geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]]) {
  if (typeof s === 'number') s = [s, s, s];
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes))
    if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.applyMatrix4(M.compose(V(...p), Q.setFromEuler(E.set(...r)), V(...s)));
  const P = g.attributes.position,
    N = g.attributes.normal,
    n = P.count,
    c = new THREE.Color(color),
    C = new Float32Array(n * 3),
    O = new Float32Array(n * 3),
    m = new Map(),
    key = (i) =>
      Math.round(P.getX(i) * 999) +
      '|' +
      Math.round(P.getY(i) * 999) +
      '|' +
      Math.round(P.getZ(i) * 999);
  for (let i = 0; i < n; i++) {
    C.set([c.r, c.g, c.b], i * 3);
    const k = key(i),
      v = m.get(k) || m.set(k, [0, 0, 0]).get(k);
    v[0] += N.getX(i);
    v[1] += N.getY(i);
    v[2] += N.getZ(i);
  }
  for (let i = 0; i < n; i++) {
    const v = m.get(key(i)),
      l = Math.hypot(...v) || 1;
    O.set([v[0] / l, v[1] / l, v[2] / l], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.setAttribute('on', new THREE.BufferAttribute(O, 3));
  return g;
}
export const weld = (list) => mergeGeometries(list.map(piece));
export function inked(g, m, x = 0, y = 0, z = 0, p = scene, line = ink) {
  const o = mesh(g, m, x, y, z, p);
  const l = new THREE.Mesh(g, line);
  o.add(l);
  return o;
}
export const RB = (w, h, d, r = 0.05) =>
  new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
