// Heroes built in Blender (tools/blender/build_ren_samurai.py for Ren, build_hero.py for the others): a skinned mesh with its own clips, laid over the procedural figure.
// The procedural figure stays underneath, hidden, so everything that reads it (hand, head, flash, footsteps) keeps working;
// the held weapon is moved onto the model's weapon bone, and an AnimationMixer picks clips from what the hero is doing.
// Action clips are not played at a speed: they follow the action's own clock (P.t), so the blade lands on the frame the damage does.
import { THREE, renderer, scene, cam, toon, rim } from '../core/core.js';
import { G, P } from '../core/state.js';
import { TUNE } from '../player/tune.js';
import { BOW, own } from './models/gear.js';
import { fit, loadMoves, moveOf, setOf, stepBow } from './moveSets.js';
import { stepWeapon } from './weaponLife.js';
import { loadGLB } from './glb.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

// heroes that wear a Blender model. Take one out of this list to go back to their code-built figure (heroFigures.js).
const FILES = Object.fromEntries(
  ['ren', 'isolde', 'kael', 'vesper', 'juno', 'mortimer', 'barnaby', 'bit'].map((id) => [
    id,
    `assets/heroes/${id}.glb`,
  ]),
);
// how Ren's clips were cut (ren_samurai_clips.py): [the moment the blow lands, the length of the action], in seconds.
// The other heroes carry their own table inside their file (hero_moves.py; `cuts` below).
// Whatever a clip has after its action is recovery, played only if he stands still.
const CUT = {
  katana_light1: [0.08, 0.3],
  katana_light2: [0.08, 0.3],
  katana_light3: [0.08, 0.42],
  katana_heavy: [0.13, 0.52],
  katana_special: [0.72, 0.77],
  throw: [0.07, 0.3],
  parry: [0.05, 0.46],
  drink: [0.58, 0.75],
  hit: [0.05, 0.2],
  roll: [0.17, 0.34],
};
const PACE = { walk: 3, run: 7.1, run_guard: 7.1, sprint: 10 }; // the ground speed (m/s) each stride was drawn for
const cache = {};
const load = (id) => (cache[id] ||= loadGLB(FILES[id]));

// the ink outline for a skinned body: the same inverted hull as core.js, bent by the skeleton.
// Fine trim (laces, piping) is marked with a vertex alpha of 0 and gets none, or it would clot into black at a distance
const inkSkin = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { c: { value: new THREE.Color(0x2a2436) }, w: { value: 0.0016 } },
  vertexShader: `#include <common>
#include <skinning_pars_vertex>
uniform float w;
attribute vec4 color;
void main(){vec3 transformed=position;vec3 objectNormal=normal;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec4 p=modelViewMatrix*vec4(transformed,1.);p.xyz+=normalize(normalMatrix*objectNormal)*w*max(2.,-p.z)*color.a;gl_Position=projectionMatrix*p;}`,
  fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}',
});

export const hasSkinned = (id) => !!FILES[id];

/** Put the Blender model on figure f (built by figure(id)). Resolves when it is showing. */
export async function attachSkinned(f, id) {
  if (!FILES[id] || f.sk) return;
  const gltf = await load(id);
  const root = clone(gltf.scene);
  const mat = rim(toon(0xffffff, { vertexColors: true }));
  let body = null,
    face = null;
  root.traverse((o) => {
    if (o.isSkinnedMesh) {
      if (o.name.startsWith('RenFace')) face = o;
      else body = o;
    }
    if (o.isMesh) {
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
    }
  });
  if (!body) return;
  body.material = mat;
  const outline = new THREE.SkinnedMesh(body.geometry, inkSkin);
  outline.bind(body.skeleton, body.bindMatrix);
  outline.frustumCulled = false;
  body.parent.add(outline);
  root.traverse((o) => {
    if (o.isMesh && o !== body && o !== outline && o !== face) o.visible = false; // the preview katana: the game hangs its own weapon
  });
  f.g.add(root);
  // hide the procedural body but keep the weapons, which move onto the model's weapon bones
  for (const p of f.parts) if (p.parent !== f.hand && p.parent !== f.handB) p.visible = false;
  if (f.cape) f.cape.visible = false; // the model wears its own
  const bone = (n) => root.getObjectByName(n);
  // the painted face rides the head bone: placed with the skeleton at rest, where the head bone starts at the old head pivot
  const head = bone('head');
  if (bone('mouth')) {
    if (f.fm) f.fm.visible = false; // sculpted with a face of its own
  } else if (face && f.fm) {
    // the model carries its own face, wrapped onto the head in Blender: paint it with the game's face texture and material
    face.material = f.fm.material;
    face.castShadow = false;
    f.fm.visible = false;
  } else if (f.fm && head) {
    body.skeleton.pose();
    f.g.updateMatrixWorld(true);
    const at = f.g.worldToLocal(head.getWorldPosition(new THREE.Vector3()));
    f.g.add(f.fm);
    f.fm.position.add(at);
    f.fm.updateMatrixWorld(true);
    head.attach(f.fm);
  } else if (f.fm) f.fm.visible = false;
  for (const [h, n] of [
    [f.hand, 'weapon'],
    [f.handB, 'weaponB'],
  ]) {
    const b = bone(n);
    if (!h || !b) continue;
    b.add(h);
    h.position.set(0, -0.57, 0); // the grip sits 0.5 along the weapon's +z: the right fist closes just under the guard, leaving room for the left
    h.rotation.set(-Math.PI / 2, 0, 0); // their +z runs along the bone (the blade)
  }
  // their own weapon, modelled to match; the bow leaves its string to stepBow
  const mine = f.blade && own(id);
  if (mine) {
    f.blade.geometry = mine;
    for (const o of f.blade.children) if (o.geometry) o.geometry = mine;
  }
  const mixer = new THREE.AnimationMixer(root),
    cuts = gltf.userData.cuts || null, // slot -> [[clip, [when the blows land], length], ...]
    acts = cuts
      ? Object.values(cuts).flatMap((l) => (Array.isArray(l) ? l.map((c) => c[0]) : []))
      : [];
  const clips = Object.fromEntries(gltf.animations.map((c) => [c.name, mixer.clipAction(c)]));
  for (const n of ['death', 'land', 'slide', ...Object.keys(CUT), ...acts])
    if (clips[n]) {
      clips[n].setLoop(THREE.LoopOnce, 1);
      clips[n].clampWhenFinished = true;
    }
  f.sk = {
    root,
    mixer,
    cuts,
    head,
    sets: new Set(),
    weapon: bone('weapon'),
    weaponB: bone('weaponB'),
    clips,
    mat,
    cur: null,
    key: '',
    t: 0,
    turn: 0,
    air: false,
    tail: false,
  };
  f.sk.hips = bone('hips');
  f.sk.spine = bone('spine');
  f.sk.q0 = [f.sk.hips.quaternion.clone(), f.sk.spine.quaternion.clone()];
  play(f, 'idle', 0);
  renderer.compile(scene, cam); // compile the skinned programs now, on the menus, not in the first fight
}

function play(f, name, fade = 0.12, force = false) {
  const s = f.sk,
    a = s.clips[name];
  if (!a || (s.cur === a && !force)) return a;
  const prev = s.cur;
  a.reset().setEffectiveWeight(1).play();
  a.timeScale = 1;
  if (prev && prev !== a) a.crossFadeFrom(prev, fade, false);
  s.cur = a;
  return a;
}

// what the hero is doing: [clip, when the blow lands, how long the action lasts], or null when he is free to move
function acting() {
  const st = P.st,
    a = P.act,
    dur = a?.dur || 0;
  if (st === 'light')
    return ['katana_light' + (((P.combo || 0) % 3) + 1), a?.at?.[0] ?? 0.08, dur || 0.3];
  if (st === 'heavy') return ['katana_heavy', a?.at?.[0] ?? 0.13, dur || 0.52];
  if (st === 'special') return ['katana_special', a?.at?.[0] ?? 0.72, dur || 0.77];
  if (st === 'throw') return ['throw', a?.at?.[0] ?? 0.07, dur || 0.3];
  if (st === 'roll') return ['roll', TUNE.rollDur / 2, TUNE.rollDur];
  if (st === 'parry') return ['parry', 0.05, 0.46];
  if (st === 'drink') return ['drink', 0.58, 0.75];
  if (st === 'hurt') return ['hit', 0.05, TUNE.hurtDur];
  return null;
}

// the same for a hero with a table of their own: [clip, its blows, its length, the action's blows, its length]
function acted(s, st, a, began) {
  const l = s.cuts[st];
  if (!l) return null;
  if (began && st === 'light') s.n = (s.n || 0) + 1;
  const [name, hits, len] =
      l.find((c) => a?.clip === c[0]) || l[(P.comboT > 0 ? P.combo || 0 : s.n || 0) % l.length],
    [at, dur] = {
      roll: [[TUNE.rollDur / 2], TUNE.rollDur],
      parry: [[0.05], 0.46],
      drink: [[0.58], 0.75],
      hurt: [[0.05], TUNE.hurtDur],
    }[st] || [a?.at || hits, a?.dur || len];
  return [name, hits, len, at, dur];
}
// where the clip should be: each blow of the action falls on the same blow of the clip, evenly in between
function clock(t, at, dur, hits, len) {
  let a = 0,
    b = 0;
  const n = Math.min(at.length, hits.length);
  for (let i = 0; i < n; i++) {
    if (t < at[i]) return b + ((t - a) / Math.max(0.001, at[i] - a)) * (hits[i] - b);
    a = at[i];
    b = hits[i];
  }
  if (n < hits.length) b = hits[hits.length - 1]; // fewer shots left than the clip has: skip the rest
  return Math.min(len, b + ((t - a) / Math.max(0.01, dur - a)) * (len - b));
}

const AX = new THREE.Vector3(0, 0, 1), // up, in the root bone's space
  AY = new THREE.Vector3(0, 1, 0), // up, along the pelvis
  Q = new THREE.Quaternion();

export function stepSkinned(f, spd, dt) {
  const s = f.sk;
  s.mat.emissive.copy(f.m.emissive); // hit flash
  s.mat.color.copy(f.m.color); // a hero not unlocked yet is a dark shape
  s.head?.scale.setScalar(f.head.visible ? 1 : 0.001); // Mortimer throws his
  // undo last frame's hip turn before the mixer writes the clips (it skips joints that have not moved)
  s.hips.quaternion.copy(s.q0[0]);
  s.spine.quaternion.copy(s.q0[1]);
  let turn = 0;
  fit(f);
  if (f === P.fig) loadMoves(s, f.n); // the moves of the weapon in hand, the first time it is held
  const set = f === P.fig ? setOf(s) : null; // the weapon he found, if it has moves of its own
  if (f !== P.fig || G.mode === 'title' || G.mode === 'select') play(f, 'relax', 0.3);
  else if (P.st === 'dead') play(f, 'death', 0.05);
  else {
    const began =
        P.st !== 'idle' && (P.act !== s.act || P.st + (P.combo || 0) !== s.key || P.t < s.t),
      mine =
        set &&
        ['light', 'heavy', s.cuts ? '' : 'special', 'parry'].includes(P.st) &&
        moveOf(s, set, P.st, P.act, began),
      act = mine || (s.cuts ? acted(s, P.st, P.act, began) : acting());
    if (act) {
      // [clip, blows, action length] in the clip's time, then the same two in the game's
      const [name, hits, len, at, dur] =
        mine || s.cuts ? act : [act[0], ...CUT[act[0]], act[1], act[2]];
      const a = play(f, name, 0.045, began);
      s.key = P.st + (P.combo || 0);
      s.act = P.act;
      a.timeScale = 0;
      a.time = clock(P.t, [at].flat(), dur, [hits].flat(), len);
      s.tail = true;
      s.air = false;
    } else {
      s.key = '';
      if (P.slide) {
        // the long low stride of his leap, held, leaning back: a stand-in until he has a slide of his own
        const a = play(f, 'leap', 0.1);
        a.timeScale = 0;
        a.time = 0.55;
        s.air = s.tail = false;
      } else if (f.airborne) {
        // rising to falling, scrubbed by his real speed, so a short hop and a long drop both fit
        const a = play(f, f.leap ? 'leap' : 'jump', 0.07);
        a.timeScale = 0;
        a.time = Math.min(0.999, Math.max(0, 0.5 - (f.vy || 0) / 15.2));
        s.air = true;
        s.tail = false;
      } else if (spd > 0.6) {
        // his chest stays on the aim while the hips turn to where he is going; past a right angle he runs backwards
        turn = Math.atan2(f.vx, f.vz) - f.g.rotation.y;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        const back = Math.abs(turn) > 1.9,
          aside = Math.abs(turn) > (s.cur?.getClip().name === 'run_guard' ? 0.45 : 0.65);
        if (back) turn -= Math.sign(turn) * Math.PI;
        const n =
            spd <= 4.6
              ? 'walk'
              : aside || back
                ? 'run_guard'
                : P.sprint && spd > 8
                  ? 'sprint'
                  : 'run',
          a = play(f, n, 0.09);
        a.timeScale = Math.max(0.6, spd / PACE[n] / f.s) * (back ? -1 : 1);
        s.air = s.tail = false;
      } else if (s.air) {
        play(f, 'land', 0.03, true);
        s.air = false;
        s.tail = true;
      } else if (s.tail && s.cur.time < s.cur.getClip().duration - 0.02) s.cur.timeScale = 1;
      else {
        s.tail = false;
        play(f, set ? set + '_idle' : 'idle', 0.16);
      }
    }
    s.t = P.t;
  }
  s.mixer.update(dt);
  s.q0[0].copy(s.hips.quaternion);
  s.q0[1].copy(s.spine.quaternion);
  s.turn += (turn * 0.85 - s.turn) * (1 - Math.exp(-16 * dt));
  if (Math.abs(s.turn) > 0.01) {
    s.hips.quaternion.premultiply(Q.setFromAxisAngle(AX, s.turn));
    s.spine.quaternion.premultiply(Q.setFromAxisAngle(AY, -s.turn));
  }
  stepBow(f, BOW);
  if (f === P.fig) stepWeapon(f, dt);
}
