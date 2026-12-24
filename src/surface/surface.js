/* Surface library: worn pixel texture on every model, and ground that remembers (snow, mud, water, worms).
   Full guide: docs/technical/SURFACES.md. Tune everything in tune.js or live in tools/surface-lab.html.

     tune.js       every number and colour, the colour rules that pick a kind, per-area age, moss and snow
     shared.js     the uniforms all surface shaders share (change a value, every surface follows)
     atlas.js      the 16x16 detail tiles (assets/surface/atlas.png) and the weathering noise; applyTune()
     skin.js       skin(material, scope): folds texture and wear into a toon material
     memory.js     the ground memory on the GPU: patch map, dents, wetness, splashed mud, ripples
     water.js      the water sheet          creatures.js  worms and snow drifts
     sources.js    where the game's patches come from      hookup.js  wiring into the game's frame, footsteps and events

   This file is the API the rest of the game uses. It needs no world, so the lab can drive it with patches of its own. */
import { THREE, gfx } from '../core/core.js';
import { puff } from '../effects/fx.js';
import { TUNE } from './tune.js';
import { SU } from './shared.js';
import { applyTune, KIND, NAMES } from './atlas.js';
import { skin, surfOf } from './skin.js';
import { memReset, memStep, memQuality, stamp, at, memLive, memRead } from './memory.js';
import { waterReset, waterRes, waterSheet } from './water.js';
import {
  wormsReset,
  wormsStep,
  wormsSurface,
  driftsReset,
  creaturesWarmList,
} from './creatures.js';

export { TUNE, SU, skin, surfOf, KIND, NAMES, at, applyTune, memRead };

const feet = new Map(); // figure -> { mud, snow, wet } 0..1, worn off over time
let level = '',
  walkers = [];

// a small seeded generator, so the same chamber always gets the same worms and drifts
const rand = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/**
 * A new chamber. name: the area's name (TUNE.areas); patches: see memReset() in memory.js; cx, cz: the chamber's centre;
 * seed: the chamber's seed. Builds the patch map, places worms and drifts, shows or hides the water.
 */
export function setArea(name, patches, cx = 0, cz = 0, seed = 1) {
  applyTune(name);
  const { live, wet } = memReset(cx, cz, patches);
  waterReset(wet);
  feet.clear();
  const R = rand(seed ^ 0x3e1f),
    spots = [],
    drifts = [];
  if (live)
    for (const p of patches) {
      const rz = p.rz ?? p.rx;
      if (p.k === 'snow' && TUNE.snow.drifts)
        drifts.push({
          x: p.x,
          z: p.z,
          rx: p.rx * 0.78,
          rz: rz * 0.7,
          ro: p.ro || 0,
          h: 0.8 + R() * 0.4,
        });
      if (p.k === 'snow') continue;
      // worms live in mud: inside a mud patch, or on the muddy rim of water, never in the water itself
      const want =
        p.k === 'mud'
          ? Math.min(4, Math.max(1, Math.round((p.rx * rz) / 1.3)))
          : p.rx > 1.4
            ? 2
            : +(R() < 0.5);
      for (let i = 0, t = 0; i < want && t < want * 8; t++) {
        const a = R() * 6.283,
          d = p.k === 'mud' ? Math.sqrt(R()) * 0.8 : 1.02 + R() * 0.3,
          c = Math.cos(p.ro || 0),
          s = Math.sin(p.ro || 0),
          u = Math.cos(a) * d * p.rx,
          w = Math.sin(a) * d * rz,
          x = p.x + u * c - w * s,
          z = p.z + u * s + w * c,
          g = at(x, z);
        if (g.mud < 0.3 || g.water > 0.25) continue;
        spots.push({ x, z, yaw: R() * 6.283 });
        i++;
      }
    }
  wormsReset(level === 'low' ? [] : spots);
  driftsReset(drifts);
  return { live, wet };
}

const SPLASH = new THREE.Color();
/**
 * Something touched the ground. kind: 'step' | 'roll' | 'dash' | 'hit' | 'fall' | 'splash' (TUNE.stamp).
 * o.to: {x, z} the end of a drag (rolls, dashes); o.power 0..2; o.scale on the radius; o.wet: carry wetness (wet feet)
 */
export function touch(kind, x, z, o = {}) {
  const T = TUNE.stamp[kind];
  if (!T || !memLive()) return;
  const g = at(x, z),
    snow = g.snow > 0.3,
    mud = g.mud > 0.3,
    water = g.water > 0.45,
    p = o.power ?? 1,
    big = kind !== 'step';
  stamp(
    x,
    z,
    o.to?.x ?? x,
    o.to?.z ?? z,
    T.r * (o.scale ?? 1),
    T.d * p * (snow || mud ? 1 : 0.2),
    T.w * p * (water ? 1 : (o.wet ?? 0)),
    T.m * p * (mud ? 1 : 0),
    water ? p * (big ? 1 : 0.35) : 0,
  );
  if (!TUNE.on || gfx.lite) return;
  if (water) {
    if (big || Math.random() < 0.5)
      puff(big ? 9 : 3, x, 0.1, z, SPLASH.set(TUNE.colours.foam), {
        spd: big ? 2.6 : 1.3,
        up: big ? 3 : 1.6,
        size: 0.28,
        life: 0.4,
        grav: 9,
        power: 0.5,
      });
    if (big) wormsSurface();
  } else if (mud && (big || Math.random() < 0.3))
    puff(big ? 7 : 2, x, 0.08, z, SPLASH.set(TUNE.colours.mud), {
      spd: big ? 2.2 : 1,
      up: big ? 2.4 : 1.2,
      size: 0.26,
      life: 0.4,
      grav: 10,
      power: 0.35,
    });
  else if (snow && big && TUNE.snow.puffs)
    puff(kind === 'hit' ? 14 : 6, x, 0.15, z, SPLASH.set(TUNE.colours.snow), {
      spd: kind === 'hit' ? 4 : 1.8,
      up: 1.6,
      size: 0.45,
      life: 0.7,
      grav: 2,
      power: 0.45,
    });
}

/** a figure (from figure() in animation/models) planted a foot at x, z: a print, and mud or snow on its legs */
export function foot(f, x, z) {
  const g = at(x, z);
  let s = feet.get(f);
  if (!s) feet.set(f, (s = { mud: 0, snow: 0, wet: 0 }));
  if (g.mud > 0.3) s.mud = 1;
  if (g.snow > 0.3) s.snow = 1;
  if (g.water > 0.45) s.wet = 1;
  touch('step', x, z, { power: Math.min(1.4, Math.sqrt(f.g?.scale.x || 1)), wet: s.wet * 0.8 });
}

/** walkers that scare worms this frame: [{x, z}] */
export const setWalkers = (list) => (walkers = list);

const FC = new THREE.Color();
/** once a frame, before drawing */
export function step(dt, t) {
  SU.sTime.value = t;
  memStep(dt);
  if (memLive()) wormsStep(dt, walkers);
  const fade = dt / TUNE.feet.fade;
  for (const [f, s] of feet) {
    const m = surfOf(f.m);
    if (!f.g?.parent || !m) {
      feet.delete(f);
      continue;
    }
    s.mud = Math.max(0, s.mud - fade);
    s.snow = Math.max(0, s.snow - fade * 1.6);
    s.wet = Math.max(0, s.wet - fade * 3);
    const amt = Math.max(s.mud, s.snow);
    m.sFloor.value = f.g.position.y;
    m.sFeet.value.set(
      (s.mud >= s.snow ? TUNE.feet.mud : TUNE.feet.snow) * (f.g.scale.y || 1),
      amt * 0.85,
    );
    m.sFeetC.value.copy(FC.set(s.mud >= s.snow ? TUNE.colours.mud : TUNE.colours.snow));
  }
}

/** follow the game's graphics quality: 'high' | 'medium' | 'low' (lite and software rendering count as low) */
export function setQuality(q = gfx.lite ? 'low' : gfx.quality === 'auto' ? 'high' : gfx.quality) {
  if (q === level) return;
  level = q;
  memQuality(q);
  waterRes(TUNE.water.res[q]);
}

/** build every surface program before play: call with the game's render function during start-up warm-up */
export function warm(render) {
  setQuality();
  memStep(1 / 60);
  const keep = [waterSheet, ...creaturesWarmList()],
    was = keep.map((o) => [o.visible, o.count]);
  for (const o of keep) {
    o.visible = true;
    if (o.isInstancedMesh) o.count = Math.max(1, o.count);
  }
  render();
  keep.forEach((o, i) => {
    o.visible = was[i][0];
    if (o.isInstancedMesh) o.count = was[i][1];
  });
}
