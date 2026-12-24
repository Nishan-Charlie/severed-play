// Shared scenery parts: paint, baked props, rocks, leaves, grass and its sway, tree crowns, see-through fading and instanced batching.
import {
  THREE,
  scene,
  V,
  TAU,
  toon,
  inkWorld as ink,
  weld,
  piece,
  RB,
  seeThrough,
  peek,
  unindex,
} from '../core/core.js';
import { skin } from '../surface/skin.js';
import { puff, ringFx } from '../effects/fx.js';
import { U } from './air.js';
import { PLAZA } from './worldPhysics.js';
import { shatter } from './debris.js';

const paint = seeThrough(toon(0xffffff, { vertexColors: true }));
/* ── scenery ── */
const stoneC = ['#9a958a', '#87837a', '#76726a'];
const blockG = piece([RB(1, 1, 1, 0.09), '#ffffff']);
blockG.deleteAttribute('color');
// KayKit props (CC0), baked to vertex colours by tools/bake_props.py so they take the same ink and light as everything else
const raw = await fetch('assets/props.json')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null),
  b64 = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer),
  bakedG = {};
function baked(n) {
  if (bakedG[n]) return bakedG[n];
  const d = raw[n],
    I = d.i && b64(d.i, Uint16Array), // stored indexed (tools/optimize_baked.mjs), expanded back to triangles here
    p = unindex(b64(d.p, Int16Array), I, 3),
    nn = unindex(b64(d.n, Int8Array), I, 3),
    c = unindex(b64(d.c, Uint8Array), I, 3),
    g = new THREE.BufferGeometry(),
    q = new THREE.Color(),
    C = new Float32Array(c.length);
  g.setAttribute(
    'position',
    new THREE.BufferAttribute(
      Float32Array.from(p, (v) => (v / 32767) * d.scale),
      3,
    ),
  );
  g.setAttribute(
    'normal',
    new THREE.BufferAttribute(
      Float32Array.from(nn, (v) => v / 127),
      3,
    ),
  );
  for (let i = 0; i < c.length; i += 3) {
    q.setRGB(c[i] / 255, c[i + 1] / 255, c[i + 2] / 255, THREE.SRGBColorSpace);
    C.set([q.r, q.g, q.b], i);
  }
  const o = piece([g, '#fff']);
  o.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return (bakedG[n] = o);
}
export function openChest(c) {
  c.m.removeFromParent();
  shatter(c.x, 0.2, c.z, '#c98a3a', 8, 0.35, null, 4, 0.6);
  puff(30, c.x, 0.8, c.z, 0xffd76a, { spd: 3, up: 6, size: 0.7 });
  ringFx(c.x, c.z, 2.4, 0xffd76a);
}
const rockG = (() => {
  const g = new THREE.IcosahedronGeometry(1, 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V().fromBufferAttribute(p, i),
      n =
        1 +
        0.16 * Math.sin(v.x * 3.1 + 1) * Math.cos(v.z * 2.7) +
        0.1 * Math.sin(v.y * 5 + v.x * 2);
    p.setXYZ(i, v.x * n, v.y * n * 0.85, v.z * n);
  }
  g.computeVertexNormals();
  const q = piece([g, '#ffffff']);
  q.setAttribute('normal', q.attributes.normal);
  q.deleteAttribute('color');
  return q;
})();
const leafG = (() => {
  const g = piece([new THREE.IcosahedronGeometry(1, 2), '#ffffff']);
  g.setAttribute('normal', g.attributes.on.clone());
  g.deleteAttribute('color');
  return g;
})();
const ringM = new THREE.Mesh(
  new THREE.CylinderGeometry(PLAZA, PLAZA, 1.1, 80, 1, true),
  new THREE.ShaderMaterial({
    transparent: true,
    side: 2,
    depthWrite: false,
    uniforms: { t: { value: 0 } },
    vertexShader:
      'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 u;uniform float t;void main(){float w=.35+.25*sin(u.x*125.+t*2.)+.12*sin(u.x*310.-t*3.);if(u.y>w+.25)discard;gl_FragColor=vec4(mix(vec3(1.,.82,.3),vec3(1.,.35,.12),u.y*1.6),.8);}',
  }),
);
ringM.position.y = 0.5;
ringM.visible = false;
scene.add(ringM);
const rimGeo = (s) => {
  const v = [],
    u = [],
    ix = [];
  let L = 0,
    n = 0;
  s.walk(0, 1.1, (a, x, z, i, h) => {
    v.push(x, -0.55, z, x, 0.55, z);
    u.push(L / 91, 0, L / 91, 1);
    L += h;
    n++;
  });
  for (let i = 0; i < n; i++) {
    const a = i * 2,
      b = ((i + 1) % n) * 2;
    ix.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  return g;
};
// a tuft is six blades of different heights; both faces are drawn so it reads from any side
const tuft = (() => {
  const v = [],
    n = [],
    ix = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.4,
      x = Math.sin(a) * 0.1,
      z = Math.cos(a) * 0.1,
      w = 0.05,
      h = 0.46 + 0.14 * (i % 3),
      dx = Math.cos(a) * w,
      dz = -Math.sin(a) * w;
    v.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 2.8, h, z * 2.8);
    for (let k = 0; k < 3; k++) n.push(0, 1, 0);
    ix.push(i * 3, i * 3 + 1, i * 3 + 2, i * 3 + 2, i * 3 + 1, i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setIndex(ix);
  return g;
})();
/* Grass bends with the wind, and a gust rolls across it as a visible wave. Up to eight walkers (the hero and the nearest
   enemies) push it aside. Blades darken toward the root. Directions are turned into each tuft's own frame, since tufts are rotated. */
const bend = { value: [...Array(8)].map(() => V(0, -99, 0)) },
  gm = toon(0xffffff);
const GRASS = `vec3 transformed=position;vec3 ip=instanceMatrix[3].xyz;mat3 ir=transpose(mat3(instanceMatrix));float hh=position.y*position.y*2.2;vh=position.y;
vec2 lw=normalize((ir*vec3(wd.x,0.,wd.y)).xz+.0001);float wave=sin(dot(ip.xz,wd)*.2-wt*2.4+sin(ip.x*.11+ip.z*.07)*1.6)*.5+.5;wave*=wave;
float push=.1+.06*sin(wt*2.7+ip.x*.6+ip.z*.4)+wg*(.1+.38*wave);transformed.xz+=hh*lw*push;transformed.y-=hh*push*push*.3;
for(int i=0;i<8;i++){vec2 aw=ip.xz-bend[i].xz;float f=max(0.,1.2-length(aw));if(f>0.){vec2 la=normalize((ir*vec3(aw.x,0.,aw.y)).xz+.0001);transformed.xz+=hh*la*f*.85;transformed.y-=hh*f*.3;}}`;
gm.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, { wd: U.wd, wg: U.wg, wt: U.wt, bend });
  s.vertexShader =
    'uniform vec2 wd;uniform float wg,wt;uniform vec3 bend[8];varying float vh;\n' +
    s.vertexShader
      .replace('#include <begin_vertex>', GRASS)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(0.,1.,0.);');
  s.fragmentShader =
    'varying float vh;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb*=mix(.5,1.18,smoothstep(0.,.7,vh));',
    );
};
// tree crowns sway with the wind; their outlines get the same sway so ink and paint stay together
const SWAY = `{vec3 sp=instanceMatrix[3].xyz;vec2 sw=normalize((transpose(mat3(instanceMatrix))*vec3(wd.x,0.,wd.y)).xz+.0001);float sv=sin(wt*1.6+sp.x*.3+sp.z*.2)*.5+.5;Q.xz+=sw*(Q.y+1.)*(.02+.03*sv+wg*(.05+.07*sv));}`;
function sway(m) {
  const old = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    old?.call(m, s, r);
    Object.assign(s.uniforms, { wd: U.wd, wg: U.wg, wt: U.wt });
    s.vertexShader =
      'uniform vec2 wd;uniform float wg,wt;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n' + SWAY.replace(/Q/g, 'transformed'),
      );
  };
  return m;
}
const inkLeaf = ink.clone();
inkLeaf.uniforms.peek = peek;
Object.assign(inkLeaf.uniforms, { wd: U.wd, wg: U.wg, wt: U.wt });
inkLeaf.vertexShader =
  'uniform vec2 wd;uniform float wg,wt;\n' +
  ink.vertexShader.replace(
    'vec4 p=m*vec4(position,1.);',
    'vec3 q=position;\n#ifdef USE_INSTANCING\n' +
      SWAY.replace(/Q/g, 'q') +
      '\n#endif\nvec4 p=m*vec4(q,1.);',
  );
const pillarG = weld([
  [RB(1.9, 0.35, 1.9, 0.06), '#6f685d', [0, 0.17, 0]],
  ...[0, 1, 2, 3].map((i) => [
    new THREE.CylinderGeometry(0.66 - 0.02 * i, 0.68 - 0.02 * i, 0.66, 12),
    ['#958c78', '#857d6b'][i % 2],
    [0, 0.68 + 0.67 * i, 0],
    [0, i, 0],
  ]),
  [RB(1.7, 0.34, 1.7, 0.06), '#958c78', [0, 3.15, 0]],
]);
const jarC = ['#b5603a', '#4f8388', '#c99b4a'],
  jarG = jarC.map((c, i) =>
    weld([
      [
        new THREE.LatheGeometry(
          [
            [0, 0],
            [0.24, 0],
            [0.4, 0.3],
            [0.39, 0.55],
            [0.2, 0.78],
            [0.26, 0.9],
            [0.2, 0.88],
          ].map((p) => new THREE.Vector2(...p)),
          14,
        ),
        c,
      ],
      [new THREE.TorusGeometry(0.4, 0.025, 6, 18), '#f1ead8', [0, 0.42, 0], [Math.PI / 2, 0, 0]],
    ]),
  );
const mB = seeThrough(toon()),
  mR = seeThrough(toon()),
  mL = sway(seeThrough(toon())),
  mT = toon(),
  trunkG = (() => {
    const g = piece([new THREE.CylinderGeometry(0.55, 1, 1, 8), '#ffffff']);
    g.deleteAttribute('color');
    return g;
  })();
/* ── seeing the hero through the scenery: trees, cliffs, walls, pillars, ledges and huts standing between the camera and the hero (or the foe in focus)
   thin to about a third as a screen-door dither, ink outline too. The test runs per vertex in the vertex shader (against a capsule from the camera
   to the hero, stopping short of the hero's feet), so it needs no per-frame CPU work and no new material or shader: it is folded into the world's materials at load. ── */
const SVU = {
    svA: { value: V(0, -999, 0) },
    svB: { value: V(0, -999, 0) },
    svC: { value: V(0, -999, 0) },
    svR: { value: 2 },
  },
  _svc = V();
const SVV = `uniform vec3 svA,svB,svC;uniform float svR;varying float svF;
float svSeg(vec3 p,vec3 a,vec3 b){vec3 ab=b-a;float L=max(dot(ab,ab),1.),t=clamp(dot(p-a,ab)/L,0.,1.),l=sqrt(L);return(1.-smoothstep(svR,svR+1.4,length(p-a-ab*t)))*(1.-smoothstep(1.-2.6/l,1.-1.3/l,t));}
float svAmt(vec3 q){vec4 w=vec4(q,1.);
#ifdef USE_INSTANCING
w=instanceMatrix*w;
#endif
w=modelMatrix*w;return max(svSeg(w.xyz,svA,svB),svSeg(w.xyz,svA,svC));}
`,
  SVF = `varying float svF;float svBay(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
`,
  SVD = 'if(svF>.01&&svBay(.5*gl_FragCoord.xy)*.25+svBay(gl_FragCoord.xy)<svF*.7)discard;';
function fadeable(m) {
  if (m.isShaderMaterial) {
    Object.assign(m.uniforms, SVU);
    m.vertexShader =
      SVV +
      m.vertexShader.replace(
        'gl_Position=projectionMatrix*p;',
        'gl_Position=projectionMatrix*p;svF=svAmt(position);',
      );
    m.fragmentShader = SVF + m.fragmentShader.replace('void main(){', 'void main(){' + SVD);
    return m;
  }
  const key = m.customProgramCacheKey() + '|sv',
    old = m.onBeforeCompile;
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s, r) => {
    old?.call(m, s, r);
    Object.assign(s.uniforms, SVU);
    s.vertexShader =
      SVV +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nsvF=svAmt(transformed);',
      );
    s.fragmentShader =
      SVF +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\n' + SVD,
      );
  };
  return m;
}
for (const m of [paint, mB, mR, mL, mT, ink, inkLeaf]) fadeable(m);
for (const m of [paint, mB, mR, mL, mT]) skin(m, 'world'); // worn pixel texture (src/surface/)
const MX = new THREE.Matrix4(),
  QT = new THREE.Quaternion(),
  EU = new THREE.Euler(),
  CO = new THREE.Color(),
  CA = new THREE.Color();
// items: [x,y,z, sx,sy,sz, rx,ry,rz, colour]
function batch(c, g, m, items, line = true, shadow = true) {
  if (!items.length) return null;
  const im = new THREE.InstancedMesh(g, m, items.length);
  items.forEach((t, i) => {
    im.setMatrixAt(
      i,
      MX.compose(
        V(t[0], t[1], t[2]),
        QT.setFromEuler(EU.set(t[6], t[7], t[8])),
        V(t[3], t[4], t[5]),
      ),
    );
    im.setColorAt(i, CO.set(t[9]));
  });
  im.castShadow = shadow;
  im.receiveShadow = true;
  im.computeBoundingSphere();
  c.g.add(im);
  if (line) {
    const b = new THREE.InstancedMesh(g, line === true ? ink : line, items.length);
    b.instanceMatrix = im.instanceMatrix;
    b.boundingSphere = im.boundingSphere;
    c.g.add(b);
  }
  return im;
}

export {
  paint,
  stoneC,
  ringM,
  rimGeo,
  raw,
  CA,
  CO,
  batch,
  baked,
  blockG,
  mB,
  rockG,
  mR,
  leafG,
  mL,
  inkLeaf,
  trunkG,
  mT,
  QT,
  EU,
  pillarG,
  jarG,
  jarC,
  tuft,
  gm,
  MX,
  bend,
  SVU,
  _svc,
};
