// Weapon move sets for Blender-made heroes: how each weapon is carried and swung (assets/moves/<hero>/<weapon>.glb, baked to the
// hero's own proportions by tools/blender/bake_moves.py). skinned.js asks this file which clip an action plays, where its blows
// land, and how the weapon sits in the fist. A weapon without a set of its own borrows the nearest one (LIKE).
import { THREE } from '../core/core.js';
import { P } from '../core/state.js';
import { loadGLB } from './glb.js';

// ten weapons with sets of their own, then the six kinds the rest are held like (tools/blender/found_moves.py)
export const SETS = [
  'katana',
  'daggers',
  'spear',
  'chopped',
  'hammer',
  'scythe',
  'rapier',
  'gauntlets',
  'idolbreaker',
  'hornbow',
  'blaster',
  'cannon',
  'whip',
  'caster',
  'guard',
  'door',
];
// everything else is held and swung like one of them: [set, lights, heavy], each blow as [clip, when it lands in the clip]
const CUTS = {
  katana: [
    [
      ['light1', 0.1],
      ['light2', 0.1],
    ],
    ['line', 0.4],
  ],
  chopped: [
    [
      ['chop1', 0.3],
      ['chop2', 0.3],
    ],
    ['cleave', 0.6],
  ],
  spear: [
    [
      ['poke1', 0.11],
      ['poke2', 0.11],
    ],
    ['impale', 0.22],
  ],
  idolbreaker: [
    [
      ['grind1', 0.26],
      ['grind2', 0.26],
    ],
    ['split', 0.58],
  ],
  daggers: [
    [
      ['slash1', 0.05],
      ['slash2', 0.05],
    ],
    ['cross', 0.08],
  ],
  hornbow: [[['shot', 0.1]], ['draw', 0.46]],
  blaster: [
    [
      ['shot1', 0.08],
      ['shot2', 0.08],
    ],
    ['blast', 0.22],
  ],
  cannon: [[['shot', 0.1]], ['mortar', 0.28]],
  whip: [
    [
      ['lash1', 0.13],
      ['lash2', 0.13],
    ],
    ['circle', 0.26],
  ],
  caster: [
    [
      ['cast1', 0.1],
      ['cast2', 0.1],
    ],
    ['raise', 0.28],
  ],
  guard: [
    [
      ['slash1', 0.09],
      ['slash2', 0.09],
      ['slash3', 0.12],
    ],
    ['chop', 0.47],
  ],
  door: [
    [
      ['bash1', 0.22],
      ['bash2', 0.22],
    ],
    ['slam', 0.42],
  ],
};
// borrowed: a set, or [set, its own lights, its own heavy] where the moves differ (a heavy of several blows lists them all)
const LIKE = {
  halberd: [
    'spear',
    [
      ['poke1', 0.11],
      ['poke2', 0.11],
      ['sweep', 0.16],
    ],
  ],
  glaive: ['chopped', null, ['whirl', [0.18, 0.46]]],
  wheel: ['chopped', null, ['whirl', 0.05]],
  rotfish: 'chopped',
  moonblade: 'idolbreaker',
  encore: 'katana',
  eclipse: 'hornbow',
  tonfa: ['daggers', null, ['flurry', [0.08, 0.16, 0.24, 0.32, 0.42]]],
  icicles: 'daggers',
  lanterns: 'daggers',
  stormfork: 'spear',
  magma: 'hammer',
  clingy: 'blaster',
  megaphone: ['blaster', null, ['rant', [0.3, 0.52, 0.74]]],
  crossbow: 'cannon',
  numbertwo: 'cannon',
  whip: 'whip',
  ribbons: 'whip',
  censer: 'whip',
  sickle: ['whip', null, ['hook', 0.24]],
  comeback: ['whip', [['throw', 0.13]], ['throw', 0.13]],
  peel: ['whip', [['throw', 0.13]], ['throw', 0.13]],
  staff: 'caster',
  slingstaff: 'caster',
  grimoire: 'caster',
  fan: 'caster',
  buckler: ['guard', null, ['bash', 0.14]],
  cleaver: 'guard',
  skillet: ['guard', null, ['slash3', [0.02, 0.12]]],
  chicken: 'guard',
};
/** weapons that come in two: what the left hand holds */
export const TWIN = {
  daggers: 'daggers',
  gauntlets: 'gauntlets',
  lanterns: 'lanterns_b',
  tonfa: 'tonfa_b',
  icicles: 'icicles_b',
  buckler: 'buckler_b',
};
// held by the knuckles rather than along the blade: +z of the model is where the fist points
const KNUCKLE = new Set(
  'gauntlets hornbow eclipse clingy megaphone crossbow numbertwo kael juno bit'.split(' '),
); // and three heroes' own
const LEFT = new Set(['hornbow', 'eclipse']); // the bow goes in the left fist, the right hand draws

const info = fetch('assets/moves/cuts.json')
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);
let ACTIVE = {},
  DRAW = {};
const packs = {};

/** Load the set of the weapon in hand into the hero's mixer, once. Sixteen sets are 6 MB, and a run uses one or two. */
export function loadMoves(sk, hero) {
  const id = setFor(held());
  if (!id || (sk.asked ||= new Set()).has(id)) return;
  sk.asked.add(id);
  addMoves(sk, hero, id);
}
async function addMoves(sk, hero, id) {
  const i = await info;
  if (!i) return;
  ACTIVE = i.active;
  DRAW = i.draw;
  try {
    const key = hero + '/' + id,
      clips = await (packs[key] ||= loadGLB(`assets/moves/${key}.glb`).then((g) => g.animations));
    for (const c of clips) {
      const a = sk.mixer.clipAction(c);
      if (ACTIVE[c.name]) {
        a.setLoop(THREE.LoopOnce, 1);
        a.clampWhenFinished = true;
      }
      sk.clips[c.name] = a;
    }
    sk.sets.add(id);
  } catch (e) {
    console.warn('weapon moves', hero, id, e);
  }
}

export const held = () => (P.using && P.found ? P.found.id : null);
const setFor = (id) => id && ([LIKE[id]].flat()[0] ?? (SETS.includes(id) ? id : null));
/** the set the weapon in hand uses, once it has loaded */
export const setOf = (sk, id = held()) => {
  const s = setFor(id);
  return s && sk.sets.has(s) ? s : null;
};

let swings = 0;
/** What a weapon action plays: [clip, when its blow lands in the clip, clip length of the action, the same two in game time]. */
export function moveOf(sk, set, st, act, fresh) {
  const dur = act?.dur;
  if (st === 'special' || st === 'parry') {
    const n = `${set}_${st === 'parry' ? 'parry' : 'focus'}`;
    return st === 'parry'
      ? [n, 0.05, ACTIVE[n], 0.05, 0.46]
      : [n, 0.72, ACTIVE[n], act?.at?.[0] ?? 0.72, dur || 0.77];
  }
  if (act?.clip) {
    // written for this weapon: the clip runs on the action's clock, stretched evenly with attack speed
    const n = `${set}_${act.clip}`,
      len = ACTIVE[n];
    if (len) return [n, len, len, dur, dur];
  }
  const own = Array.isArray(LIKE[held()]) ? LIKE[held()] : [],
    light = own[1] || CUTS[set]?.[0],
    heavy = own[2] || CUTS[set]?.[1];
  if (!light) return null;
  if (fresh) swings++;
  const turn = P.comboT > 0 ? P.combo || 0 : swings, // in step with the weapon's own combo, if it counts one
    [c, at] = st === 'heavy' ? heavy : light[turn % light.length],
    n = `${set}_${c}`;
  return [n, at, ACTIVE[n], (Array.isArray(at) ? act?.at : act?.at?.[0]) ?? dur * 0.4, dur];
}

/** Put the held things into the skeleton's fists the way this weapon is held. */
export function fit(f) {
  const s = f.sk,
    id = (f === P.fig && held()) || f.n; // the found weapon, or the hero's own
  if (s.fitted === id && s.kids === f.hand.children.length + f.handB.children.length) return;
  s.fitted = id;
  s.kids = f.hand.children.length + f.handB.children.length;
  const k = KNUCKLE.has(id),
    [r, l] = [s.weapon, s.weaponB];
  (LEFT.has(id) ? l : r).add(f.hand);
  (LEFT.has(id) ? r : l).add(f.handB);
  for (const [h, side] of [
    [f.hand, 1],
    [f.handB, -1],
  ]) {
    h.scale.set(1, 1, 1);
    if (!k) {
      h.position.set(0, -0.57, 0); // the grip sits 0.5 along the weapon's +z: the right fist closes just under the guard
      h.rotation.set(-Math.PI / 2, 0, 0); // their +z runs along the bone (the blade)
    } else {
      h.rotation.set(0, 0, 0);
      h.position.set(0, 0, id === 'gauntlets' ? -0.43 : -0.5);
      if (id === 'gauntlets') h.scale.set(-side * 0.86, -0.86, 0.86); // backs of the hands out, thumbs in, on both sides
    }
  }
  f.reachN = -1; // the swing trail measures the weapon again
}

/* the bow's string and the arrow on it: bent to the drawing hand between the times in cuts.json, straight otherwise */
const A = new THREE.Vector3(),
  B = new THREE.Vector3(),
  N = new THREE.Vector3(),
  D = new THREE.Vector3(),
  UP = new THREE.Vector3(0, 1, 0),
  Z = new THREE.Vector3(0, 0, 1);
export function stepBow(f, bow) {
  const s = f.sk,
    found = f === P.fig ? held() : null,
    // a found bow, or Kael's own
    m = found
      ? LEFT.has(found) && setOf(s) && f.hand.children.find((o) => o.geometry && o !== f.blade)
      : f.n === 'kael' && f.blade,
    on = !!bow && !!m,
    tips = bow && (found === 'eclipse' ? bow.eclipse : found ? bow.tips : bow.kael);
  if (!on) {
    if (s.bow) s.bow.g.visible = false;
    return;
  }
  if (!s.bow) {
    const mat = m.material,
      g = new THREE.Group(),
      cord = () => new THREE.Mesh(bow.cord, mat);
    s.bow = { g, a: cord(), b: cord(), arrow: new THREE.Mesh(bow.arrow, mat) };
    s.bow.arrow.castShadow = true;
    g.add(s.bow.a, s.bow.b, s.bow.arrow);
    f.g.add(g);
  }
  const q = s.bow;
  q.g.visible = true;
  f.g.updateMatrixWorld(true);
  f.g.worldToLocal(m.localToWorld(A.fromArray(tips[0])));
  f.g.worldToLocal(m.localToWorld(B.fromArray(tips[1])));
  const c = s.cur,
    t = c?.time ?? 0,
    drawn =
      !!s.key &&
      ((found ? DRAW : s.cuts?.draw || {})[c?.getClip().name] || []).some(
        ([a, b]) => t >= a && t < b,
      );
  if (drawn) f.g.worldToLocal(s.weapon.getWorldPosition(N));
  else N.addVectors(A, B).multiplyScalar(0.5);
  for (const [o, e] of [
    [q.a, A],
    [q.b, B],
  ]) {
    D.subVectors(e, N);
    o.position.copy(N);
    o.scale.set(1, D.length(), 1);
    o.quaternion.setFromUnitVectors(UP, D.normalize());
  }
  q.arrow.visible = drawn;
  if (drawn) {
    f.g.worldToLocal(m.localToWorld(D.set(0, 0, 0.56))).sub(N);
    q.arrow.position.copy(N);
    q.arrow.quaternion.setFromUnitVectors(Z, D.normalize());
  }
}
