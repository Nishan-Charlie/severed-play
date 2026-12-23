/* rig.js: procedural animation toolkit. Few key poses, springs between them, and a gait that comes from real velocity.
   After David Rosen, "An Indie Approach to Procedural Animation" (GDC 2014), and Daniel Holden's closed-form springs.
   Nothing in this file knows about a particular figure. models.js maps its outputs onto bones, and any new figure can do the same.

   API
   Springs. Every spring is closed form, so it is frame-rate independent and stable at any dt.
     halfLife is the time to cover half the remaining distance.
     S1(x)/S3(v)/SQ(q)                     make a state: {x,v} / {x:Vector3,v:Vector3} / {q:Quaternion,v:Vector3}
     spring1(s,goal,halfLife,dt)           critically damped scalar, never overshoots; returns s.x
     bouncy1(s,goal,freq,zeta,dt)          under-damped scalar (zeta<1 overshoots and settles); freq in Hz; returns s.x
     spring3(s,goal,halfLife,dt)           critically damped Vector3; returns s.x
     springQuat(s,goal,halfLife,dt)        critically damped rotation; returns s.q
     kick1(s,v)                            add velocity to a scalar spring (impulses ride on top of whatever it is chasing)
   IK
     ik2(l1,l2,d)                          law of cosines for a two-bone chain: {a: upper bone's angle off the root-to-target line, b: middle-joint bend}
     legIK(out,l1,l2,x,y,z)                fast solver for a leg pivot hanging along -y with rotation order 'ZXY' and a knee bending about x.
                                           (x,y,z) is root-to-end in the hip's parent space; fills out.roll, out.pitch, out.knee (knee>=0 bends backward)
     twoBoneIK(upper,lower,end,target,pole,w=1)   general Object3D chain solved in world space; pole picks the bend plane
   Look
     lookAt(s,yaw,pitch,o,dt)              clamps to o.maxYaw/o.maxPitch and springs (o.halfLife); s={yaw:S1(),pitch:S1()}; returns s
   Gait (2, 4, 6... legs, or none)
     new Gait({legs:[[x,z],...],pattern,mode,lift,reach,cadence:v=>cps,duty:run=>0..1,crouch})  short legs want a higher cadence so the stride stays inside their reach
       pattern: 'biped' | 'trot' | 'pace' | 'walk4' | 'gallop' | 'tripod' | 'wave' | [offsets 0..1]
       mode:    'walk' (feet plant) | 'hover' | 'fly' | 'slither' (no feet: bob, bank and a travelling wave instead)
     gait.update(dt,pos,yaw,vel,scale)     pos/vel in world units, yaw of the body frame the legs hang from
       gait.feet[i] = {x,y,z (body-local, unscaled), planted, u (stance -1..1, back to front), s (swing 0..1 or -1)}
       gait.bob, gait.sway, gait.counter (pelvis yaw; shoulders take minus this), gait.q[i] (leg forward-ness -1..1 for arm swing),
       gait.phase (cycles), gait.speed (body units/s), gait.run (0 walk .. 1 run), gait.move (0..1), gait.bank, gait.wave(k) (slither/fly)
       gait.onStep = i=>{}                   called when a foot plants
   Body
     new Impulse()  imp.hit(lx,lz,k): additive hit reaction; imp.pitch/roll/yaw/head/hx/hz decay on bouncy springs
     idle(t,seed)   breathing (-1..1), weight shift (-1..1) and an occasional glance (-1..1), all slow and out of step per seed
   Rig: one per figure, composing all of the above
     const rig=new Rig({legs:[[-.13,0],[.13,0]],pattern:'biped',speedLean:.025,look:{maxYaw,maxPitch,halfLife}})
     rig.update(dt,{pos,yaw,vel,aim,state})   state: {air, still, guard, hurt}
     rig.out = {bob,sway,counter,leanP,leanR,lookY,lookP,breath,shift,glance,hitP,hitR,hitY,headP,headR,ox,oz,feet,q,run,move,speed}

   Usage
     import {Rig,legIK} from './rig.js';
     f.rig ||= new Rig({legs:[[-.13,0],[.13,0]]});
     const o=f.rig.update(dt,{pos:f.g.position,yaw:f.g.rotation.y,vel:{x:f.vx,z:f.vz},aim:f.look});
     f.b.position.y=o.bob; f.torso.rotation.y=o.counter; ...
     legIK(J,.2,.24,foot.x-hipX,foot.y+ankleH-hipY,foot.z); thigh.rotation.set(J.pitch,0,J.roll); knee.rotation.x=J.knee;
*/
import { THREE } from '../core/core.js';
const LN2 = Math.LN2,
  EPS = 1e-5,
  clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  TAU = Math.PI * 2,
  frac = (x) => x - Math.floor(x);
export const hl2d = (h) => (4 * LN2) / (h + EPS);
export const S1 = (x = 0) => ({ x, v: 0 }),
  S3 = (v) => ({ x: v ? v.clone() : new THREE.Vector3(), v: new THREE.Vector3() }),
  SQ = (q) => ({ q: q ? q.clone() : new THREE.Quaternion(), v: new THREE.Vector3() });
export function spring1(s, goal, h, dt) {
  const y = hl2d(h) / 2,
    j0 = s.x - goal,
    j1 = s.v + j0 * y,
    e = Math.exp(-y * dt);
  s.x = e * (j0 + j1 * dt) + goal;
  s.v = e * (s.v - j1 * y * dt);
  return s.x;
}
// under-damped closed form: x'' = -w^2 (x-g) - 2 zeta w x'
export function bouncy1(s, goal, freq, zeta, dt) {
  const w = TAU * freq;
  if (zeta >= 0.999) return spring1(s, goal, (LN2 / w) * 2, dt);
  const wd = w * Math.sqrt(1 - zeta * zeta),
    j0 = s.x - goal,
    a = zeta * w,
    e = Math.exp(-a * dt),
    c = Math.cos(wd * dt),
    sn = Math.sin(wd * dt),
    B = (s.v + a * j0) / wd,
    x = j0 * c + B * sn;
  s.x = e * x + goal;
  s.v = e * (-a * x + wd * (B * c - j0 * sn));
  return s.x;
}
export const kick1 = (s, v) => {
  s.v += v;
};
const _a = new THREE.Vector3(),
  _b = new THREE.Vector3(),
  _q = new THREE.Quaternion(),
  _q2 = new THREE.Quaternion();
export function spring3(s, goal, h, dt) {
  const y = hl2d(h) / 2,
    e = Math.exp(-y * dt);
  _a.subVectors(s.x, goal);
  _b.copy(s.v).addScaledVector(_a, y);
  s.x.copy(_a).addScaledVector(_b, dt).multiplyScalar(e).add(goal);
  s.v.addScaledVector(_b, -y * dt).multiplyScalar(e);
  return s.x;
}
// rotation as a scaled axis (log map) relative to the goal, sprung like a vector
function qlog(q, out) {
  const w = clamp(q.w, -1, 1),
    s = Math.sqrt(Math.max(0, 1 - w * w));
  if (s < 1e-6) return out.set(q.x, q.y, q.z).multiplyScalar(2);
  const a = (2 * Math.acos(w)) / s;
  return out.set(q.x * a, q.y * a, q.z * a);
}
function qexp(v, out) {
  const h = v.length() / 2;
  if (h < 1e-6) return out.set(v.x / 2, v.y / 2, v.z / 2, 1).normalize();
  const s = Math.sin(h) / (h * 2);
  return out.set(v.x * s, v.y * s, v.z * s, Math.cos(h));
}
export function springQuat(s, goal, h, dt) {
  const y = hl2d(h) / 2,
    e = Math.exp(-y * dt);
  _q.copy(goal).invert().premultiply(s.q);
  if (_q.w < 0) _q.set(-_q.x, -_q.y, -_q.z, -_q.w);
  qlog(_q, _a); // shortest way round
  _b.copy(s.v).addScaledVector(_a, y);
  _a.addScaledVector(_b, dt).multiplyScalar(e);
  s.v.addScaledVector(_b, -y * dt).multiplyScalar(e);
  s.q.copy(goal).multiply(qexp(_a, _q2));
  return s.q;
}

/* ---- IK ---- */
const IK = { a: 0, b: 0 };
export function ik2(l1, l2, d) {
  d = clamp(d, Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
  IK.a = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  IK.b = Math.PI - Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  return IK;
}
// leg pivot: rest pose hangs along -y; order 'ZXY' means roll (z) is applied outside pitch (x), so the knee plane follows the roll
export function legIK(out, l1, l2, x, y, z) {
  const r = Math.atan2(x, -y),
    side = Math.hypot(x, y),
    d = Math.hypot(side, z);
  ik2(l1, l2, d);
  out.roll = r;
  out.pitch = -Math.atan2(z, side) - IK.a;
  out.knee = IK.b;
  out.reach = d / (l1 + l2);
  return out;
}
// general two-bone solve in world space (after the "simple two-joint IK" construction): open/close the middle joint to the
// right distance in the plane chosen by the pole, then swing the whole chain onto the target. w blends from the current pose.
const V3 = () => new THREE.Vector3(),
  Q4 = () => new THREE.Quaternion(),
  T = [V3(), V3(), V3(), V3(), V3(), V3(), V3(), V3(), V3()],
  TQ = [Q4(), Q4(), Q4(), Q4(), Q4(), Q4()];
function rotWorld(o, q, w) {
  const [cw, want, pw] = TQ;
  o.getWorldQuaternion(cw);
  want.copy(q).multiply(cw);
  if (w < 1) want.slerpQuaternions(cw, want, w);
  if (o.parent) o.parent.getWorldQuaternion(pw);
  else pw.identity();
  o.quaternion.copy(pw.invert().multiply(want));
}
export function twoBoneIK(upper, lower, end, target, pole, w = 1) {
  upper.updateWorldMatrix(true, true);
  const [a, b, c, t, ac, ab, ba, bc, at] = T;
  upper.getWorldPosition(a);
  lower.getWorldPosition(b);
  end.getWorldPosition(c);
  t.copy(target);
  const lab = a.distanceTo(b),
    lcb = b.distanceTo(c),
    lat = clamp(a.distanceTo(t), 1e-4, lab + lcb - 1e-4);
  ac.subVectors(c, a).normalize();
  ab.subVectors(b, a).normalize();
  ba.subVectors(a, b).normalize();
  bc.subVectors(c, b).normalize();
  at.subVectors(t, a).normalize();
  const ac_ab0 = Math.acos(clamp(ac.dot(ab), -1, 1)),
    ba_bc0 = Math.acos(clamp(ba.dot(bc), -1, 1)),
    ac_at0 = Math.acos(clamp(ac.dot(at), -1, 1));
  const ac_ab1 = Math.acos(clamp((lcb * lcb - lab * lab - lat * lat) / (-2 * lab * lat), -1, 1)),
    ba_bc1 = Math.acos(clamp((lat * lat - lab * lab - lcb * lcb) / (-2 * lab * lcb), -1, 1));
  const ax0 = _a.crossVectors(ac, pole ? ba.subVectors(pole, a) : ab),
    ax1 = _b.crossVectors(ac, at);
  if (ax0.lengthSq() < 1e-10) return;
  ax0.normalize();
  if (ax1.lengthSq() < 1e-10) ax1.copy(ax0);
  else ax1.normalize();
  const [, , , r0, r1, r2] = TQ;
  r0.setFromAxisAngle(ax0, ac_ab1 - ac_ab0);
  r1.setFromAxisAngle(ax0, ba_bc1 - ba_bc0);
  r2.setFromAxisAngle(ax1, ac_at0);
  rotWorld(lower, r1, w);
  rotWorld(upper, r2.multiply(r0), w);
  upper.updateWorldMatrix(false, true);
}

/* ---- look ---- */
export function lookAt(s, yaw, pitch, o, dt) {
  spring1(s.yaw, clamp(yaw, -o.maxYaw, o.maxYaw), o.halfLife ?? 0.12, dt);
  spring1(
    s.pitch,
    clamp(pitch || 0, -(o.maxPitch ?? 0.5), o.maxPitch ?? 0.5),
    o.halfLife ?? 0.12,
    dt,
  );
  return s;
}

/* ---- gait ---- */
const _gv = new THREE.Vector3(),
  _gh = new THREE.Vector3();
const PAT = {
  biped: [0, 0.5],
  trot: [0, 0.5, 0.5, 0],
  pace: [0, 0.5, 0, 0.5],
  walk4: [0, 0.5, 0.75, 0.25],
  gallop: [0, 0.1, 0.55, 0.65],
  tripod: [0, 0.5, 0.5, 0, 0, 0.5],
  wave: [0, 0.17, 0.33, 0.5, 0.67, 0.83],
};
export class Gait {
  constructor(o = {}) {
    this.o = o;
    this.mode = o.mode || 'walk';
    const legs = o.legs || [],
      off = Array.isArray(o.pattern)
        ? o.pattern
        : PAT[o.pattern || (legs.length === 4 ? 'trot' : legs.length === 6 ? 'tripod' : 'biped')] ||
          PAT.biped;
    this.legs = legs.map(([x, z], i) => ({
      hx: x,
      hz: z,
      off: off[i % off.length],
      plant: new THREE.Vector3(),
      from: new THREE.Vector3(),
      s: -1,
      T: 0.2,
      cyc: -1,
      t: 0,
    }));
    this.feet = legs.map(() => ({ x: 0, y: 0, z: 0, planted: true, u: 0, s: -1 }));
    this.q = legs.map(() => 0);
    this.phase = Math.random();
    this.speed = 0;
    this.run = 0;
    this.move = 0;
    this.bob = 0;
    this.sway = 0;
    this.counter = 0;
    this.bank = 0;
    this.ready = false;
    this.vs = S3();
    this.tw = 0;
    this.lift = o.lift ?? 0.16;
    this.reach = o.reach ?? 0.55;
    this.tol = o.tol ?? 0.09;
    this.onStep = null;
  }
  // o.stride(v): cycle length in body units. With it the phase is driven by distance travelled (cadence = v/stride), so
  // a stride always covers the ground the body moved and long legs take long steps; o.fmin keeps very slow shuffles from stalling
  cadence(v) {
    return this.o.stride
      ? Math.max(this.o.fmin ?? 0, v / Math.max(0.05, this.o.stride(v)))
      : this.o.cadence
        ? this.o.cadence(v)
        : Math.min(3.4, 1.05 + 0.3 * v);
  }
  home(l, pos, c, s, sc, out) {
    return out.set(pos.x + (l.hx * c + l.hz * s) * sc, 0, pos.z + (-l.hx * s + l.hz * c) * sc);
  }
  update(dt, pos, yaw, vel, sc = 1) {
    dt = Math.min(dt, 0.05);
    const V = this.vs,
      GV = _gv.set(vel.x, 0, vel.z);
    if (!this.ready) {
      V.x.copy(GV);
      V.v.set(0, 0, 0);
    }
    spring3(V, GV, 0.06, dt);
    const v = Math.hypot(V.x.x, V.x.z) / sc,
      mv = clamp((v - 0.15) / 1.2, 0, 1),
      run = clamp((v - 2.2) / 3.5, 0, 1),
      f = this.cadence(v),
      duty = this.o.stance
        ? clamp(this.o.stance(v) / Math.max(0.05, this.o.stride(v)), this.o.dmin ?? 0.2, 0.62)
        : typeof this.o.duty === 'function'
          ? this.o.duty(run)
          : (this.o.duty ?? 0.62 - 0.26 * run);
    this.speed = v;
    this.run = run;
    this.move = mv;
    this.duty = duty;
    this.f = f;
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      moving = v > 0.2,
      lp = this.lift,
      H = _gh;
    if (moving) this.phase += f * dt;
    this.tw += dt;
    if (this.mode !== 'walk') {
      this.legs.length = 0;
      const ph = this.phase * TAU;
      this.bob =
        this.mode === 'slither'
          ? 0
          : Math.sin(this.tw * (this.mode === 'fly' ? 2.4 : 1.7)) * 0.08 +
            (this.mode === 'fly' ? Math.sin(ph) * 0.06 * mv : 0);
      this.bank = clamp((-(V.v.x * c - V.v.z * s) * 0.04) / sc, -0.6, 0.6);
      this.lean = clamp(v * 0.05, 0, 0.5);
      this.ready = true;
      return this;
    }
    // a teleport, a blink or the first frame: put every foot where it belongs
    if (
      !this.ready ||
      (this.lastP && Math.hypot(pos.x - this.lastP.x, pos.z - this.lastP.z) > 2.5 * sc)
    ) {
      for (const l of this.legs) {
        this.home(l, pos, c, s, sc, l.plant);
        l.s = -1;
      }
      this.ready = true;
    }
    (this.lastP || (this.lastP = new THREE.Vector3())).copy(pos);
    let swinging = 0;
    for (const l of this.legs) if (l.s >= 0) swinging++;
    const lead = (duty / f) * (this.o.land ?? 0.5),
      stLen = Math.max(0.05, (v * duty) / f),
      rs = run * (this.o.runSwing ?? 0);
    this.legs.forEach((l, i) => {
      const F = this.feet[i];
      this.home(l, pos, c, s, sc, H);
      if (moving) H.addScaledVector(V.x, lead);
      // o.runSwing: a running swing blends in. The heel kicks up behind first, then the knee drives the foot through fast and high
      if (l.s >= 0) {
        l.s += dt / l.T;
        const e = Math.min(1, l.s),
          e2 = clamp((e - 0.14) / 0.86, 0, 1),
          k = (1 - rs) * e * e * (3 - 2 * e) + rs * e2 * e2 * (3 - 2 * e2);
        F.x = 0;
        const x = l.from.x + (H.x - l.from.x) * k,
          z = l.from.z + (H.z - l.from.z) * k,
          y =
            ((1 - rs) * Math.sin(Math.PI * e) + rs * 1.7 * Math.sin(Math.PI * Math.pow(e, 0.72))) *
            lp *
            sc *
            (0.35 + 0.65 * Math.min(1, l.dist / (0.3 * sc)));
        F.p = -1;
        if (l.s >= 1) {
          l.plant.set(H.x, 0, H.z);
          l.s = -1;
          swinging--;
          this.onStep?.(i);
        } else {
          this.out(F, x, y, z, pos, c, s, sc);
          F.s = e;
          F.planted = false;
        }
      }
      if (l.s < 0) {
        const p = frac(this.phase + l.off),
          cy = Math.floor(this.phase + l.off),
          d = Math.hypot(l.plant.x - H.x, l.plant.z - H.z) / sc;
        const want = moving
          ? p >= duty && cy !== l.cyc
          : d > this.tol && swinging === 0 && this.tw - l.t > 0.12;
        if (want || d > this.reach * (moving ? 1.25 : 1)) {
          l.cyc = cy;
          l.s = 0;
          l.from.copy(l.plant);
          l.dist = Math.hypot(H.x - l.plant.x, H.z - l.plant.z);
          l.T = moving ? Math.max(0.08, (1 - duty) / f) : 0.2;
          l.t = this.tw;
          swinging++;
        }
        this.out(F, l.plant.x, 0, l.plant.z, pos, c, s, sc);
        F.planted = l.s < 0;
        F.s = l.s;
        F.p = l.s < 0 ? (moving ? Math.min(1, p / duty) : 0.4) : -1;
      }
      // forward-ness of this foot relative to its hip: drives the arm swing and the hip/shoulder counter-rotation
      this.q[i] = clamp((F.z - l.hz) / (stLen * 0.5 + 0.05), -1.2, 1.2) * mv;
    });
    const ph = this.phase,
      am = this.legs.length ? mv : 0;
    this.bob =
      am * (0.022 + 0.03 * run) * (1 - 2 * run) * Math.cos(TAU * 2 * (ph - duty / 2)) -
      (this.o.crouch ?? 0.04) * run * mv;
    this.sway =
      am * 0.02 * (1 - run) * Math.cos(TAU * (ph - duty / 2)) * Math.sign(this.legs[0]?.hx || 1);
    let cq = 0;
    this.legs.forEach((l, i) => {
      cq += Math.sign(-l.hx) * this.q[i];
    });
    this.counter = (0.055 * cq) / Math.max(1, this.legs.length / 2);
    return this;
  }
  out(F, wx, wy, wz, pos, c, s, sc) {
    const dx = (wx - pos.x) / sc,
      dz = (wz - pos.z) / sc;
    F.x = dx * c - dz * s;
    F.z = dx * s + dz * c;
    F.y = wy / sc;
  }
  wave(k) {
    return Math.sin(this.phase * TAU - k * 1.3);
  } // travelling wave along a chain for slither and wings: k is the segment index
}

/* ---- additive hit reaction: everything rides on bouncy springs that rest at zero ---- */
export class Impulse {
  constructor() {
    this.P = S1();
    this.R = S1();
    this.Y = S1();
    this.HP = S1();
    this.HR = S1();
    this.X = S1();
    this.Z = S1();
    this.pitch = this.roll = this.yaw = this.head = this.headR = this.hx = this.hz = 0;
    this.q = [];
  }
  // lx,lz: direction the blow travels in the figure's own frame (z forward); k ~ 1 for a normal hit, 3 for a huge one
  hit(lx, lz, k = 1) {
    const l = Math.hypot(lx, lz) || 1;
    lx /= l;
    lz /= l;
    kick1(this.P, lz * 5 * k);
    kick1(this.R, -lx * 4 * k);
    kick1(this.Y, (Math.random() - 0.5) * 4 * k);
    kick1(this.X, lx * 1.6 * k);
    kick1(this.Z, lz * 1.6 * k);
    this.q.push([0.045, lz * 7 * k, -lx * 6 * k]);
  }
  update(dt) {
    for (let i = this.q.length - 1; i >= 0; i--) {
      const q = this.q[i];
      if ((q[0] -= dt) <= 0) {
        kick1(this.HP, q[1]);
        kick1(this.HR, q[2]);
        this.q.splice(i, 1);
      }
    } // the head follows a beat later, whip-like
    this.pitch = clamp(bouncy1(this.P, 0, 2.2, 0.38, dt), -0.7, 0.7);
    this.roll = clamp(bouncy1(this.R, 0, 2.4, 0.4, dt), -0.5, 0.5);
    this.yaw = clamp(bouncy1(this.Y, 0, 2, 0.45, dt), -0.5, 0.5);
    this.head = clamp(bouncy1(this.HP, 0, 2.8, 0.32, dt), -0.8, 0.8);
    this.headR = clamp(bouncy1(this.HR, 0, 2.8, 0.32, dt), -0.6, 0.6);
    this.hx = bouncy1(this.X, 0, 1.6, 0.6, dt);
    this.hz = bouncy1(this.Z, 0, 1.6, 0.6, dt);
    return this;
  }
}

/* ---- idle life ---- */
const IDL = { breath: 0, shift: 0, glance: 0 };
export function idle(t, seed = 0) {
  IDL.breath = Math.sin(t * TAU * 0.27 + seed);
  IDL.shift = Math.sin(t * 0.43 + seed * 2) * 0.7 + Math.sin(t * 0.17 + seed * 5) * 0.3;
  const g = Math.sin(t * 0.29 + seed * 3);
  IDL.glance = Math.abs(g) > 0.82 ? (Math.sign(g) * (Math.abs(g) - 0.82)) / 0.18 : 0;
  return IDL;
}

/* ---- one per figure ---- */
export class Rig {
  constructor(o = {}) {
    this.gait = new Gait(o);
    this.imp = new Impulse();
    this.look = { yaw: S1(), pitch: S1() };
    this.LP = S1();
    this.LR = S1();
    this.seed = Math.random() * 9;
    this.t = 0;
    this.pv = null;
    this.pyaw = null;
    this.out = {
      bob: 0,
      sway: 0,
      counter: 0,
      leanP: 0,
      leanR: 0,
      lookY: 0,
      lookP: 0,
      breath: 0,
      shift: 0,
      glance: 0,
      hitP: 0,
      hitR: 0,
      hitY: 0,
      headP: 0,
      headR: 0,
      ox: 0,
      oz: 0,
      feet: this.gait.feet,
      q: this.gait.q,
      run: 0,
      move: 0,
      speed: 0,
    };
    this.lo = o.look || { maxYaw: 1.25, maxPitch: 0.45, halfLife: 0.11 };
    this.sl = o.speedLean ?? 0.025;
    this.al = o.accLean ?? 0.018;
    this.lm = o.leanMax ?? 0.32;
  }
  hit(dirYaw, k = 1) {
    const y = dirYaw - (this.yaw || 0);
    this.imp.hit(Math.sin(y), Math.cos(y), k);
  }
  update(dt, { pos, yaw, vel, aim = null, aimP = 0, state = {} }, sc = 1) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    this.yaw = yaw;
    const g = this.gait,
      o = this.out;
    if (!state.still) g.update(dt, pos, yaw, vel, sc);
    else g.ready = false;
    // lean into acceleration and turns; a bouncy spring overshoots on a hard stop, which reads as weight
    const vx = g.vs.x.x,
      vz = g.vs.x.z,
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      af = (g.vs.v.x * s + g.vs.v.z * c) / sc,
      al = (g.vs.v.x * c - g.vs.v.z * s) / sc;
    let tr = 0;
    if (this.pyaw != null) {
      tr = Math.atan2(Math.sin(yaw - this.pyaw), Math.cos(yaw - this.pyaw)) / Math.max(dt, 1e-3);
    }
    this.pyaw = yaw;
    const fwdV = (vx * s + vz * c) / sc;
    o.leanP = bouncy1(
      this.LP,
      clamp(af * this.al + fwdV * this.sl, -this.lm * 0.95, this.lm),
      1.5,
      0.42,
      dt,
    );
    o.acc = af;
    o.turn = tr;
    o.leanR = bouncy1(
      this.LR,
      clamp(-al * 0.012 - tr * g.speed * 0.018, -0.25, 0.25),
      1.4,
      0.5,
      dt,
    );
    const im = this.imp.update(dt),
      id = idle(this.t, this.seed);
    Object.assign(o, {
      bob: g.bob,
      sway: g.sway,
      counter: g.counter,
      run: g.run,
      move: g.move,
      speed: g.speed,
      hitP: im.pitch,
      hitR: im.roll,
      hitY: im.yaw,
      headP: im.head,
      headR: im.headR,
      ox: im.hx,
      oz: im.hz,
      breath: id.breath,
      shift: id.shift,
      glance: id.glance,
    });
    if (aim != null) {
      const d = Math.atan2(Math.sin(aim - yaw), Math.cos(aim - yaw));
      lookAt(this.look, d, aimP, this.lo, dt);
    } else lookAt(this.look, id.glance * 0.6 * (1 - g.move), 0, this.lo, dt);
    o.lookY = this.look.yaw.x;
    o.lookP = this.look.pitch.x;
    return o;
  }
}
