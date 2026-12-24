// Posing: springs on every joint, leg IK on walkers, prowling quadrupeds, swing poses (SW) and hit reactions.
// The wind is imported as AIR because pose() has a local 'air' (off the ground) that would hide it.
import { THREE, V, damp, cam } from '../../core/core.js';
import { bus } from '../../core/events.js';
import { animate } from '../life.js';
import { Rig, legIK } from '../rig.js';
import { air as AIR } from '../../world/air.js';
import { KN, AN, AH } from './figure.js';
import { stepSkinned } from '../skinned.js';

function flap(f, spd, dt, arm) {
  f.t += dt;
  const w = Math.sin(f.t * 17 + f.walk) * 0.85;
  f.A.rotation.z = w + 0.1;
  f.B.rotation.z = -w - 0.1;
  f.b.position.y =
    Math.sin(f.t * 2.6 + f.walk) * 0.16 -
    Math.cos(f.t * 17 + f.walk) * 0.04 -
    (arm && arm[1] > -0.3 ? 0.35 : 0);
  f.b.rotation.x = damp(f.b.rotation.x, Math.min(0.5, spd * 0.06), 8, dt);
  if (f.fl > 0) {
    f.fl -= dt;
    const v = f.fl > 0 ? 0.75 : 0;
    f.m.emissive.setRGB(v, v, v);
  }
}
function prowl(f, spd, dt, arm) {
  dt = Math.min(dt, 0.02);
  f.walk += (spd * dt * 2.1) / Math.pow(f.s, 0.7);
  f.t += dt;
  const r = Math.min(1, spd / 3),
    S = Math.sin(f.walk),
    S2 = Math.sin(f.walk + 0.7),
    wind = arm && arm[1] < -0.3,
    hop = f.n === 'toad';
  // a bounding gallop: front pair and back pair push off in turn, the back arches between them
  const sq = sp(f, 'sq', 1, dt, 17, 0.35);
  if (f.fl > f.pf + 0.02) {
    kick(f, 'sq', -3);
    kick(f, 'pit', 4);
  }
  f.pf = f.fl;
  f.b.scale.set(1 / Math.sqrt(sq), sq, (1 + Math.abs(Math.cos(f.walk)) * 0.1 * r) / Math.sqrt(sq));
  // hounds, boars and bears trot on planted paws (rig.js, four legs, diagonal pairs); far away, toads and spiders keep the sine gallop
  const G4 = QUADG.has(f.n) && !(f.far = lodFar(f));
  if (G4) {
    const R =
        f.rig ||
        (f.rig = new Rig({
          legs: [
            [-0.15, 0.27],
            [0.15, 0.27],
            [-0.15, -0.3],
            [0.15, -0.3],
          ],
          pattern: 'trot',
          lift: 0.12,
          reach: 0.3,
          speedLean: 0,
          cadence: (v) => Math.min(4.2, 1.3 + 0.45 * v),
          duty: (q) => 0.6 - 0.3 * q,
        })),
      gp = f.g.position,
      pp = f.pp || (f.pp = gp.clone());
    VEL.set((gp.x - pp.x) / dt, 0, (gp.z - pp.z) / dt);
    pp.copy(gp);
    if (VEL.lengthSq() > 625) VEL.set(0, 0, 0);
    const O = R.update(
      dt,
      { pos: gp, yaw: f.g.rotation.y, vel: VEL, state: { still: gp.y > 0.3 } },
      f.s,
    );
    f.b.position.y = O.bob * 1.5 + 0.015 * r;
    [f.L, f.R, f.A, f.B].forEach((P, i) => {
      const F = O.feet[i],
        h = P.position.y * f.b.scale.y + f.b.position.y - F.y;
      P.rotation.x = -Math.atan2(F.z - P.position.z, h) + (wind && i > 1 ? 0.35 : 0);
      P.rotation.z = Math.atan2(F.x - P.position.x, h) * 0.6;
    });
  } else {
    f.L.rotation.x = S * 0.95 * r;
    f.R.rotation.x = S2 * 0.95 * r;
    f.A.rotation.x = -S * 0.9 * r + (wind ? 0.35 : 0);
    f.B.rotation.x = -S2 * 0.9 * r + (wind ? 0.35 : 0);
    f.b.position.y = Math.max(0, Math.cos(f.walk)) * r * (hop ? 0.5 : 0.2);
  }
  f.torso.rotation.x = sp(
    f,
    'pit',
    wind ? 0.3 : arm ? -0.38 : Math.cos(f.walk + 0.6) * 0.2 * r,
    dt,
    17,
    0.45,
  );
  f.torso.position.y = sp(f, 'ty', (wind ? 0.33 : 0.44) + Math.sin(f.t * 2.4) * 0.012, dt, 16, 0.5);
  f.torso.rotation.z = S * 0.05 * r;
  f.head.rotation.x = sp(
    f,
    'nod',
    arm && !wind ? -0.35 : -f.torso.rotation.x * 0.6 + Math.sin(f.t * 2) * 0.05,
    dt,
    14,
    0.4,
  );
  f.head.rotation.y = sp(f, 'look', r > 0.2 || arm ? 0 : Math.sin(f.t * 0.8) * 0.5, dt, 8, 0.7);
  if (arm && f.ww !== wind) kick(f, 'sq', wind ? -1.2 : 2.6);
  f.ww = wind;
  if (f.fl > 0) {
    f.fl -= dt;
    const v = f.fl > 0 ? 0.75 : 0;
    f.m.emissive.setRGB(v, v, v);
  }
}
// swing poses: [ready, struck] as [yaw, raise]
export const SW = {
  h: [
    [1.9, -0.1],
    [-1.6, 0.1],
  ],
  b: [
    [-1.6, -0.1],
    [1.8, 0.1],
  ],
  v: [
    [0.1, -2.4],
    [0, 0.6],
  ],
  t: [
    [0.6, 0.1],
    [0, 0.05],
  ],
  c: [
    [0, -1.2],
    [0, -0.5],
  ],
  s: [
    [2.4, 0],
    [-2.4, 0],
  ],
  o: [
    [0.3, -2.2],
    [0, 0.2],
  ],
};
// a damped spring for every joint: motion overshoots a little and settles, which is what stops a figure looking like a doll
function sp(f, k, to, dt, w = 16, z = 0.6) {
  const q = f.sp[k] || (f.sp[k] = [to, 0]);
  w = Math.min(w, 48);
  q[1] += ((to - q[0]) * w * w - 2 * z * w * q[1]) * dt;
  q[0] += q[1] * dt;
  return q[0];
}
export const kick = (f, k, v) => {
  if (f.sp[k]) f.sp[k][1] += v;
};
const bend = (a) => a[2] ?? (a[1] < -1 ? -1.15 : a[0] > 1.2 ? -0.95 : a[0] < -1.2 ? -0.45 : -0.1);
// Level of detail: far or offscreen figures keep the old sine gait (no IK, no wrist or foot springs). Hysteresis stops flicker.
const _lv = V(),
  _lq = new THREE.Quaternion(),
  _lf = V(),
  IKJ = {},
  VEL = V(),
  POS = V(),
  QUADG = new Set(['hound', 'boar', 'bear']);
function lodFar(f) {
  const p = f.g.position,
    d = cam.position.distanceToSquared(p),
    was = f.far;
  if (d > (was ? 900 : 1156)) return true;
  _lv.copy(p).project(cam);
  const m = was ? 1.2 : 1.35;
  return _lv.z > 1 || Math.abs(_lv.x) > m || Math.abs(_lv.y) > m;
}
// the ground under a foot, for walkers whose feet plant (set once by the game: the step tops of stairs, ledges, ramps)
export const FEET = { at: null };
const footGround = (x, z) => (FEET.at ? FEET.at(x, z) : 0);
function rigOf(f) {
  if (f.rig) return f.rig;
  const w = f.bw || 1,
    hx = f.hx ?? 0.13 * w,
    lg = ((f.kn ?? KN) + (f.an ?? AN)) / (KN + AN), // longer legs take longer steps
    r = (f.rig = new Rig({
      legs: [
        [-hx, 0],
        [hx, 0],
      ],
      pattern: 'biped',
      lift: 0.15,
      reach: 0.22 * Math.sqrt(lg),
      speedLean: 0,
      cadence: (v) => Math.min(4.8, 1.4 + 0.5 * v),
      duty: (r) => 0.58 - 0.33 * r,
      crouch: 0.05,
      ground: footGround,
    }));
  r.gait.onStep = (i) => {
    f.walk = (Math.floor(f.walk / Math.PI) + 1) * Math.PI + 0.001;
    const p = r.gait.legs[i]?.plant;
    if (p) bus.emit('foot', f, p.x, p.z); // prints in snow and mud (src/surface/)
  };
  return r;
} // f.walk crosses a multiple of pi exactly when a foot lands (footstep dust and sound)
// a blow travelling along world yaw dir: spine and head whip with it, the pelvis is shoved and the feet catch it with a stagger step
export function react(f, dir, k = 1) {
  if (!f || f.rag || f.quad || f.wing || !f.sp) return;
  rigOf(f).hit(dir, Math.min(3, k));
}
// legs: each foot goes where the gait put it (planted feet stay put in the world), solved with two-bone IK, ankle keeps the sole flat
function legPose(f, O, dt, tk, air, step) {
  const b = f.b,
    h = b.rotation.y,
    ch = Math.cos(h),
    sh = Math.sin(h),
    gy = f.g.position.y / f.s;
  _lq.setFromEuler(b.rotation).invert();
  for (let i = 0; i < 2; i++) {
    const F = O.feet[i],
      P = i ? f.R : f.L,
      K = i ? f.RR : f.LL,
      Ft = i ? f.RF : f.LF;
    let x, y, z;
    if (air) {
      // a hop tucks both knees; a leap strides: the lead knee drives forward, the trailing leg reaches back, and as the
      // body falls both come forward under it to land
      const Ln = ((f.kn ?? KN) + (f.an ?? AN)) / (KN + AN),
        lp = f.sp.leap?.[0] || 0,
        up = Math.max(0, f.vy ?? 0) / 7,
        lead = !i;
      x = P.position.x * 1.1;
      y = -0.42 * Ln * (1 + lp * (lead ? -0.12 : 0.1 * up));
      z = (0.08 + (i ? -0.06 : 0.04)) * Ln + lp * Ln * (lead ? 0.16 + 0.06 * up : 0.06 - 0.3 * up);
    } else {
      _lf
        .set(
          F.x * ch + F.z * sh + O.ox - b.position.x,
          F.y - gy - b.position.y,
          -F.x * sh + F.z * ch + O.oz - b.position.z,
        )
        .applyQuaternion(_lq);
      x = _lf.x / b.scale.x - P.position.x;
      y = _lf.y / b.scale.y - P.position.y;
      z = _lf.z / b.scale.z;
    }
    const u = 1 - tk;
    if (K) {
      legIK(IKJ, f.kn ?? KN, f.an ?? AN, x, y + (f.ah ?? AH), z);
      P.rotation.x = IKJ.pitch * u - tk * 1.7;
      P.rotation.z = IKJ.roll * u;
      K.rotation.x = IKJ.knee * u + tk * 2;
      if (Ft) {
        const s = F.s,
          fp = sp(
            f,
            'fp' + i,
            air ? 0.35 : s >= 0 ? 0.55 * (1 - s) * (1 - s) - 0.35 * s * s : 0,
            dt,
            30,
            0.75,
          );
        Ft.rotation.x = (-(P.rotation.x + K.rotation.x) - b.rotation.x + fp) * u;
        Ft.rotation.z = -P.rotation.z;
      }
    } else {
      P.rotation.x = -Math.atan2(z, Math.hypot(x, y)) * u - tk * 1.7;
      P.rotation.z = Math.atan2(x, -y) * u;
    }
  }
}
export function pose(f, spd, dt, arm, kk = 16, armB) {
  if (f.sk) stepSkinned(f, spd, dt); // a Blender-made hero plays its own clips; the hidden procedural body below still runs for hands and footsteps
  if (f.rag) {
    f.rag.posed?.(f);
    return;
  }
  if (f.wing) return flap(f, spd, dt, arm);
  if (f.quad) return prowl(f, spd, dt, arm);
  dt = Math.min(dt, 0.02);
  f.t += dt;
  const yaw = f.g.rotation.y,
    mv = Math.hypot(f.vx, f.vz) > 0.5 && spd > 0.5,
    run = Math.min(1, spd / 3.4),
    fast = Math.min(1, Math.max(0, spd - 5) / 4),
    gp = f.g.position;
  // hips turn toward the direction of travel while the chest keeps facing the target
  let m = mv ? Math.atan2(f.vx, f.vz) - yaw : 0;
  m = Math.atan2(Math.sin(m), Math.cos(m));
  const back = Math.abs(m) > 1.9;
  if (back) m -= Math.sign(m) * Math.PI;
  const hip = sp(f, 'hip', arm ? m * 0.35 : m * 0.8, dt, 15, 0.85);
  const at = sp(f, 'at', arm ? 1 : 0, dt, 20, 0.8),
    still = 1 - run,
    tk = sp(f, 'tk', f.tuck, dt, 34, 0.8),
    step = at * (0.45 + 0.3 * still),
    far = (f.far = lodFar(f)),
    air = f.airborne ?? gp.y - footGround(gp.x, gp.z) > 0.3, // the game says, or high above the ground under it
    lp = sp(f, 'leap', air ? f.leap || 0 : 0, dt, 14, 0.7), // a running jump: stride in the air, lean in
    rise = Math.max(-1, Math.min(1, (f.vy ?? 0) / 7)),
    ik = !far && !f.float;
  // the rig (rig.js): real ground speed becomes steps; it also gives lean into acceleration, hit reactions, breathing and weight shifts
  const R = rigOf(f),
    O = R.out,
    hipY = hip + O.counter,
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    pp = f.pp || (f.pp = gp.clone());
  VEL.set((gp.x - pp.x) / dt, 0, (gp.z - pp.z) / dt);
  pp.copy(gp);
  if (VEL.lengthSq() > 625) VEL.set(0, 0, 0);
  if (ik) {
    const G = R.gait.legs,
      w = (f.hx ?? (f.bw || 1) * 0.13) + 0.035 * step;
    G[0].hx = -w;
    G[1].hx = w;
    G[0].hz = 0.11 * step;
    G[1].hz = -0.1 * step;
  } // an attack plants a wider, staggered stance
  // landing (on a ledge, say): plant both feet afresh where the body came down
  if (air) f.inAir = true;
  else if (f.inAir) {
    f.inAir = false;
    R.gait.ready = false;
  }
  R.update(
    dt,
    {
      pos: POS.set(gp.x + (c * O.ox + s * O.oz) * f.s, 0, gp.z + (-s * O.ox + c * O.oz) * f.s),
      yaw: yaw + hipY,
      vel: VEL,
      state: { still: !ik || tk > 0.4 || air },
    },
    f.s,
  );
  let S, C;
  if (ik && !air && tk < 0.4) {
    S = Math.max(-1, Math.min(1, (O.q[0] - O.q[1]) * 0.6));
    C = Math.cos(f.walk);
  } else {
    f.walk += ((spd * dt * (1.95 - 0.35 * fast)) / Math.pow(f.s, 0.8)) * (back ? -1 : 1);
    S = Math.sin(f.walk);
    C = Math.cos(f.walk);
  }
  const A = (0.75 + 0.35 * fast) * run;
  if (f.fl > f.pf + 0.02) {
    kick(f, 'pit', -7);
    kick(f, 'sq', -3.2);
    kick(f, 'nod', 9);
  }
  f.pf = f.fl;
  const wind = arm && (arm[1] < -1 || Math.abs(arm[0]) > 1.5),
    pitchA = !arm ? 0 : arm[1] < -1 ? -0.28 : arm[1] > 0.38 ? 0.42 : wind ? 0.05 : 0.16,
    br = O.breath;
  const sq = sp(f, 'sq', 1, dt, 19, 0.34),
    cr = sp(f, 'cr', f.crouch, dt, 24, 0.7);
  f.b.scale.set(1 / Math.sqrt(sq), sq * (0.55 + 0.45 * cr), 1 / Math.sqrt(sq));
  f.b.rotation.y = hipY;
  f.b.position.y = f.float
    ? 0.35 + Math.sin(f.t * 1.7) * 0.12
    : ik
      ? (O.bob - 0.03 - 0.05 * O.move - step * 0.05 - tk * 0.05) * (f.drop ?? 1)
      : run * (0.07 + 0.05 * fast) * (1 - 1.7 * S * S) - step * 0.07 - tk * 0.05;
  f.b.rotation.z = sp(
    f,
    'rol',
    (mv ? -Math.sin(m) * 0.1 * run : O.shift * 0.02 * still) + O.leanR,
    dt,
    10,
    0.6,
  );
  f.b.position.x = O.ox + (ik ? O.sway : 0) + O.shift * 0.03 * still;
  f.b.position.z = O.oz; // weight shifts from foot to foot while standing; a blow shoves the pelvis
  // on stairs the pelvis sinks to let the lower foot reach its step (the body itself glides up the smooth slope)
  if (ik && !air && FEET.at) {
    let lo = 0;
    for (const F of O.feet) if (F.planted) lo = Math.min(lo, F.y - gp.y / f.s);
    f.b.position.y += sp(f, 'stair', Math.max(-0.3, lo), dt, 18, 0.8);
  }
  if (ik) legPose(f, O, dt, tk, air, step);
  else {
    f.L.rotation.x = -S * A - step * 0.75 - tk * 1.7 - 0.04 * still;
    f.R.rotation.x = S * A + step * 0.6 - tk * 1.7 + 0.03 * still;
    f.L.rotation.z = -0.05 * still - 0.06 * step;
    f.R.rotation.z = 0.05 * still + 0.06 * step;
    if (f.LL) {
      f.LL.rotation.x = run * (0.18 + 1.3 * Math.max(0, C)) + step * 0.8 + tk * 2 + 0.06 * still;
      f.RR.rotation.x = run * (0.18 + 1.3 * Math.max(0, -C)) + step * 0.35 + tk * 2 + 0.02 * still;
      if (f.LF) f.LF.rotation.x = f.RF.rotation.x = f.LF.rotation.z = f.RF.rotation.z = 0;
    }
  }
  // spine: the pelvis takes part of the bend and twist, the chest the rest plus anticipation, breath, counter-rotation and hit reactions
  const pit = sp(
      f,
      'pit',
      (back ? -0.06 : 0.15 + 0.13 * fast) * run +
        pitchA +
        tk * 0.9 +
        br * 0.012 +
        O.leanP +
        lp * (0.12 + 0.18 * Math.max(0, rise)),
      dt,
      19,
      0.5,
    ),
    twi = sp(
      f,
      'twi',
      -hip * 0.9 + (arm ? arm[0] * 0.5 : S * 0.2 * run * (ik ? 0.4 : 1)),
      dt,
      arm ? Math.max(18, kk) : 18,
      0.55,
    ),
    rl = S * 0.055 * run,
    ant = sp(f, 'ant', wind ? -0.1 : 0, dt, 13, 0.38);
  f.torso.position.y = (f.hip ?? 0.6) + br * 0.01 * still;
  if (f.chest) {
    f.torso.rotation.x = pit * 0.55;
    f.chest.rotation.x = pit * 0.45 + O.hitP + ant + br * 0.025 * still;
    f.torso.rotation.y = twi * 0.35;
    f.chest.rotation.y = twi * 0.65 - O.counter * 1.8 + O.hitY;
    f.torso.rotation.z = rl * 0.5;
    f.chest.rotation.z = rl * 0.5 + O.hitR;
  } else {
    f.torso.rotation.x = pit + O.hitP + ant;
    f.torso.rotation.y = twi - O.counter + O.hitY;
    f.torso.rotation.z = rl + O.hitR;
  }
  f.head.rotation.x =
    sp(
      f,
      'nod',
      -pit * 0.7 + Math.abs(C) * 0.06 * run * (ik ? 0 : 1) - O.bob * 0.6 + br * 0.02,
      dt,
      13,
      0.42,
    ) + O.headP;
  const lk =
    f.look == null
      ? 0
      : Math.max(
          -1.2,
          Math.min(1.2, Math.atan2(Math.sin(f.look - yaw - hip), Math.cos(f.look - yaw - hip))),
        ); // eyes follow the target before the body turns
  f.head.rotation.y = sp(
    f,
    'look',
    -twi * 0.55 +
      O.counter * 0.8 -
      hip * 0.4 +
      (arm ? 0 : lk * 0.7) +
      (arm || run > 0.2
        ? 0
        : Math.sin(f.t * 0.55) *
          Math.max(0, Math.sin(f.t * 0.23)) *
          0.55 *
          (f.look == null ? 1 : 0.35)),
    dt,
    9,
    0.8,
  );
  f.head.rotation.z = sp(f, 'til', -S * 0.05 * run - f.b.rotation.z * 0.6, dt, 10, 0.4) + O.headR;
  const st = f.stance || f.st,
    // in the air: a leap sweeps the sword arm back and reaches the free hand forward; a hop lifts both a little
    la = air && !arm,
    a = arm ||
      (la && lp > 0.3 ? [0.35, 2.05 - 0.3 * rise, -0.55] : null) ||
      (la ? [st[0][0] + 0.15, st[0][1] - 0.45, st[0][2] - 0.4] : null) || [
        st[0][0] + S * 0.12 * run,
        st[0][1] + S * 0.42 * run - 0.12 * run + br * 0.03,
        st[0][2] - 0.25 * run,
      ],
    q =
      armB ||
      (la && lp > 0.3 ? [-0.3, 0.75 + 0.3 * rise, -0.9] : null) ||
      (la ? [st[1][0] - 0.15, st[1][1] - 0.5, st[1][2] - 0.45] : null) ||
      (arm && arm[1] < -1
        ? [0.25, -0.8, -0.7]
        : arm
          ? f.grip
            ? [0.2, 1.1, -1.55] // a swordsman's free hand: tucked in to the chest, not flung out
            : [-0.55, 0.75, -0.9]
          : [
              st[1][0] - S * 0.12 * run,
              st[1][1] - S * 0.55 * run - 0.1 * run - br * 0.03,
              st[1][2] - 0.55 * run,
            ]),
    w = arm ? Math.max(17, kk * 1.15) : 15;
  const t1 = tk > 0.5;
  f.A.rotation.y = sp(f, 'ay', t1 ? 0.4 : a[0], dt, w, 0.62);
  f.A.rotation.x = sp(f, 'ax', t1 ? 0.5 : a[1], dt, w, 0.62);
  f.B.rotation.y = sp(f, 'by', t1 ? 0.4 : q[0], dt, armB ? w : 13, 0.62);
  f.B.rotation.x = sp(f, 'bx', t1 ? 0.5 : q[1], dt, armB ? w : 13, 0.62);
  if (f.AA) {
    f.AA.rotation.x = sp(f, 'ae', t1 ? -1.7 : bend(a), dt, w * 1.1, 0.55);
    f.BB.rotation.x = sp(f, 'be', t1 ? -1.7 : bend(q), dt, armB ? w : 14, 0.55);
  }
  // a held blade rests across the forearm, pointing ahead and low; in a cut it rolls round to run along the forearm,
  // the line the attacks were drawn on
  if (f.grip && f.hand && !f.sk) {
    const r = sp(f, 'grip', arm || t1 ? -0.2 : f.grip, dt, arm ? 30 : 11, 0.7),
      h0 = (f.hand0 ||= f.hand.position.clone());
    // turn about the grip (0.5 along the hand's z, in the fist), not about the hand's own pivot back at the elbow
    f.hand.rotation.x = r;
    f.hand.position.set(h0.x, h0.y + 0.5 * Math.sin(r), h0.z + 0.5 * (1 - Math.cos(r)));
  }
  // wrists drag behind a fast swing and then whip through it (follow-through), so the weapon reads as having weight
  if (f.WA && !far) {
    const av = (f.A.rotation.x - (f.pax ?? f.A.rotation.x)) / dt,
      bv = (f.B.rotation.x - (f.pbx ?? f.B.rotation.x)) / dt;
    f.pax = f.A.rotation.x;
    f.pbx = f.B.rotation.x;
    f.WA.rotation.x = sp(f, 'wa', Math.max(-0.4, Math.min(0.4, -av * 0.022)), dt, 24, 0.36);
    f.WB.rotation.x = sp(
      f,
      'wb',
      Math.max(-0.4, Math.min(0.4, -bv * 0.022)) + (armB ? 0 : 0.1),
      dt,
      22,
      0.36,
    );
  }
  if (arm && !f.was && !wind) kick(f, 'sq', 1.4);
  if (f.was && f.was !== 1 && arm && wind !== f.ww) {
    kick(f, 'sq', wind ? -1 : 2.2);
    kick(f, 'ant', wind ? -1.5 : 6);
  }
  f.was = arm ? 2 : 0;
  f.ww = wind;
  if (f.cape) {
    const p = f.cape.geometry.attributes.position,
      o = f.cape.base,
      sw = sp(f, 'cape', run * 0.6 + at * 0.25 + 0.1 + AIR.g * 0.4, dt, 7, 0.45),
      sd = sp(f, 'cs', -f.torso.rotation.y * 0.35, dt, 8, 0.4);
    for (let i = 0; i < p.count; i++) {
      const j = i * 3,
        y = -o[j + 1],
        x = o[j];
      p.setXYZ(
        i,
        x * (1 + y * 0.45) + sd * y * y * 0.6,
        o[j + 1] * (1 - sw * 0.16),
        -y * (0.12 + sw) -
          Math.cos(x * 4) * 0.06 +
          Math.sin(f.t * (4 + 5 * run) - y * 4 + x * 3) * 0.05 * y * (1 + run * 2.4),
      );
    }
    p.needsUpdate = true;
    f.cape.geometry.computeVertexNormals();
  }
  if (f.fl > 0) {
    f.fl -= dt;
    const v = f.fl > 0 ? 0.75 : 0;
    f.m.emissive.setRGB(v, v, v);
  }
  animate(f, dt);
}
export const spring = sp;
