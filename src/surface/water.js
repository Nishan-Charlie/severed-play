/* Shallow water: one sheet over the chamber that keeps only the texels the patch map marks as water.
   The surface is a real water texture (Tiny Texture Pack 2, CC0; two 64x64 greyscale tiles in assets/surface/water.png),
   drifting with the wind in stepped time so its pixels stay crisp, and bent by the ripple simulation (memory.js) so a step
   or a hit sends rings across it. Rain puddles are clear; bog pools are murky green and bubble now and then, so you can tell
   at a glance which water makes you sick. Lit in the same few flat bands as the toon ground, with the sky (fog colour) on
   it at low angles, a few sun glints, and foam only on a broken shore line and on real wave crests. */
import { THREE, scene } from '../core/core.js';
import { TUNE } from './tune.js';
import { SU } from './shared.js';
import { rippleU } from './memory.js';

const C = TUNE.colours,
  WT = TUNE.water,
  COL = {
    cDeep: 'water',
    cLit: 'waterLit',
    cMurk: 'murk',
    cMurkLit: 'murkLit',
    cFoam: 'foam',
    cMud: 'mud',
  };
const U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
Object.assign(U, {
  sField: SU.sField,
  sMem: SU.sMem,
  sWater: SU.sWater,
  sTime: SU.sTime,
  sWind: SU.sWind,
  sLight: SU.sLight,
  sRip: rippleU,
  sRes: { value: 256 },
  sTexel: { value: WT.texel }, // water texels per metre (the pixel size)
  sTile: { value: 1 / WT.tile }, // texture tiles per metre
  sPixelRate: { value: 8 }, // steps per second the texture drifts in
});
for (const k in COL) U[k] = { value: new THREE.Color(C[COL[k]]) };

export const waterM = new THREE.ShaderMaterial({
  uniforms: U,
  fog: true,
  transparent: true,
  depthWrite: false,
  vertexShader: `
    varying vec3 vW;
    #include <fog_pars_vertex>
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      vW = w.xyz;
      vec4 mvPosition = viewMatrix * w;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }
  `,
  fragmentShader: `
    uniform sampler2D sField, sRip;
    uniform sampler2DArray sWater;
    uniform vec4 sMem;
    uniform float sTime, sRes, sTexel, sTile, sPixelRate;
    uniform vec3 sWind, cDeep, cLit, cMurk, cMurkLit, cFoam, cMud;
    uniform vec2 sLight;
    varying vec3 vW;
    #include <fog_pars_fragment>

    float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    // both water tiles at uv, mixed by how murky the water is
    float tile(vec2 uv, float murk) {
      return mix(texture(sWater, vec3(uv, 0.0)).r, texture(sWater, vec3(uv, 1.0)).r, murk);
    }

    void main() {
      // everything is worked out at the centre of a water texel, so edges, ripples and glints all step in pixels
      vec2 wp = (floor(vW.xz * sTexel) + 0.5) / sTexel;
      vec2 fu = (wp - sMem.xy) * sMem.z + 0.5;
      vec4 f = texture2D(sField, fu);
      if (f.r < 0.4) discard;
      float inner = smoothstep(0.4, 0.66, f.r), // 0 on the shore, 1 in open water
        murk = clamp(f.a, 0.0, 1.0);

      // the ripple heightfield: slope and curvature (crests)
      float e = 1.0 / sRes,
        h = texture2D(sRip, fu).x,
        hL = texture2D(sRip, fu - vec2(e, 0.0)).x,
        hR = texture2D(sRip, fu + vec2(e, 0.0)).x,
        hD = texture2D(sRip, fu - vec2(0.0, e)).x,
        hU = texture2D(sRip, fu + vec2(0.0, e)).x;
      vec2 grad = vec2(hR - hL, hU - hD) * 0.5 * inner;
      float lap = (hL + hR + hD + hU - 4.0 * h) * inner;

      // the texture: two copies drifting across each other with the wind, bent by the ripples
      float qt = floor(sTime * sPixelRate) / sPixelRate;
      vec2 wd = length(sWind.xy) > 1e-4 ? normalize(sWind.xy) : vec2(1.0, 0.0);
      float sp = (0.12 + 0.3 * sWind.z) * (1.0 - murk * 0.7); // metres a second; bog water barely moves
      vec2 bend = grad * 9.0;
      float tA = tile((wp + wd * qt * sp) * sTile + bend, murk),
        tB = tile(mat2(0.8, -0.6, 0.6, 0.8) * (wp - wd * qt * sp * 0.6) * sTile * 1.3 - bend, murk),
        pat = tA * 0.6 + tB * 0.4;

      // light: the pattern, the ripple slope toward the sun, and a little more light near the shore where it is shallow
      vec2 L = length(sLight) > 1e-4 ? normalize(sLight) : vec2(0.7, 0.7);
      float lit = 0.42 + (pat - 0.5) * 0.55 + clamp(-dot(grad, L) * 22.0, -0.2, 0.2) + (1.0 - inner) * 0.12;
      vec3 deep = mix(cDeep, cMurk, murk),
        lite = mix(cLit, cMurkLit, murk),
        col = lit > 0.62 ? lite : lit > 0.47 ? mix(deep, lite, 0.45) : lit > 0.3 ? deep : deep * 0.78;

      // the sky on the water when you look across it
      vec3 V = normalize(cameraPosition - vW);
      #ifdef USE_FOG
        vec3 sky = fogColor;
      #else
        vec3 sky = vec3(0.7, 0.75, 0.78);
      #endif
      col = mix(col, sky, (0.2 + 0.5 * pow(1.0 - clamp(V.y, 0.0, 1.0), 2.0)) * (1.0 - murk * 0.75));

      // sun glints on clear water: the brightest texels, a few at a time
      float glint = step(0.99, pat) * step(0.7, h21(floor(wp * sTexel) + floor(qt * 1.5))) * (1.0 - murk);
      col = mix(col, cFoam, glint);

      // bog water bubbles: a ring of pixels grows and pops here and there
      vec2 bc = floor(wp * 1.6);
      float bt = fract(sTime * 0.3 + h21(bc)),
        ring = abs(length(fract(wp * 1.6) - 0.5 - (vec2(h21(bc + 1.7), h21(bc + 3.1)) - 0.5) * 0.4) - bt * 0.28),
        bubble = murk * inner * step(ring, 0.05) * step(bt, 0.6) * step(0.6, h21(bc + 5.3));
      col = mix(col, cMurkLit * 1.35, bubble);

      // the shore catches the light in a broken line; wave crests a step or a hit sent out shine, and only the
      // strongest break into foam
      float shore = (1.0 - smoothstep(0.4, 0.45, f.r)) * step(0.5, pat),
        wave = lap * 14.0, // curvature: the tops of the rings, not their sides
        crest = step(0.6, wave) * step(0.5, pat),
        foam = step(1.3, wave) * step(0.6, pat);
      col = mix(col, mix(lite * 1.25, cMud * 1.9, murk), max(shore, crest) * 0.6);
      col = mix(col, mix(cFoam, cMud * 2.0, murk * 0.7), foam);

      float alpha = mix(0.42, 0.8, inner);
      alpha = mix(alpha, 0.94, murk);
      gl_FragColor = vec4(col, max(alpha, foam * 0.9));
      #include <fog_fragment>
    }
  `,
});

const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), waterM);
sheet.renderOrder = 1;
sheet.frustumCulled = false;
sheet.visible = false;
scene.add(sheet);

/** show the water sheet over the memory window when the chamber has water (and pick up any colour changed in TUNE) */
export function waterReset(wet) {
  const S = TUNE.memory.size,
    v = SU.sMem.value;
  sheet.scale.set(S, 1, S);
  sheet.position.set(v.x, WT.level, v.y);
  sheet.visible = wet;
  for (const k in COL) U[k].value.set(C[COL[k]]);
  U.sTexel.value = WT.texel;
  U.sTile.value = 1 / WT.tile;
}

/** the ripple simulation's texels a side (0 when it is off) */
export function waterRes(n) {
  U.sRes.value = n || TUNE.memory.field;
}

export const waterSheet = sheet;
