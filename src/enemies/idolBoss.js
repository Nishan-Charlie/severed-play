// The Golden Idol, the first area's boss: three phases (Unboxing, Collab, Unmasked), walks on planted feet, dies into a pile of masks.
import { THREE, scene, V, TAU, rnd, clamp, dist } from '../core/core.js';
import { bouncy1, spring1, kick1, legIK } from '../animation/rig.js';
import { puff, sparks, ringFx, sfx } from '../effects/fx.js';
import { G, P, L, shake, hitstop } from '../core/state.js';
import { flash } from '../combat/combat.js';
import { num, banner, toast } from '../ui/ui.js';
import { addMat, note as noteSave } from '../progression/progress.js';
import { prop, thumbFace } from '../animation/models.js';
import { addDebris } from '../world/world.js';
import { goldScreen } from '../ui/ui.js';
import { release } from './slimeWraith.js';
import { sv, wq, dismissAdds } from './rexBoss.js';
import { IDOLM, watch, runQ, talkScene } from './bossCommon.js';
import { begin, untele, windT } from './foeBrain.js';

/* ── the Golden Idol ── */
const IDOL_LISTS = {
  1: [
    ['islam', 'iswipe', 'iswipe', 'icrate'],
    ['icrate', 'ibeam', 'ileap', 'ibeam'],
  ],
  2: [
    ['islam', 'iswipe', 'isub', 'isub'],
    ['ibeam', 'isub', 'icrate', 'ileap'],
  ],
  3: [
    ['iviral', 'iswipe', 'islam', 'icards'],
    ['icards', 'iviral', 'ibeam', 'ileap', 'iviral'],
  ],
};
function idolThink(e, dt) {
  if (!e.init) {
    e.init = 1;
    e.q = [];
    e.hist = [];
    e.mirror = 0;
    e.mcd = 0;
    e.M = IDOLM;
    e.ph = 1;
    e.ticks = '33.3,66.6';
    e.despT = 0;
    e.pres0 = e.pres;
    [e.near, e.far] = IDOL_LISTS[1];
  }
  watch(e, dt);
  runQ(e, dt);
  const busy =
    e.st === 'xact' ||
    e.hold ||
    e.st === 'roar' ||
    e.st === 'spawn' ||
    e.st === 'charge' ||
    (e.st === 'wind' && e.atk.kind === 'leap');
  if (!busy && e.ph === 1 && e.hp < e.max * 0.66) toPhase(e, 2);
  else if (!busy && e.ph === 2 && e.hp < e.max * 0.33) toPhase(e, 3);
  if (e.ph === 3 && e.hp < e.max * 0.2 && G.t > e.despT && e.st === 'idle' && !e.broke) {
    e.despT = G.t + 30;
    e.q.length = 0;
    begin(e, 'idesp');
  }
  if (e.st === 'idle' && e.pst === 'act') e.cd += e.ph === 3 ? 0.2 : 0.5;
  e.pst = e.st;
}
function toPhase(e, n) {
  e.ph = n;
  untele(e);
  release(e);
  e.st = 'roar';
  e.t = 0;
  e.q.length = 0;
  e.rpar = 0;
  [e.near, e.far] = IDOL_LISTS[n];
  const { x, z } = e.pos,
    d = dist(e.pos, P.pos),
    f = e.f;
  sfx.roar();
  shake(0.8);
  hitstop(0.06);
  ringFx(x, z, 10, 0xffc23a, 0.9, 3);
  puff(90, x, 3, z, 0xffd76a, { spd: 8, up: 7, size: 1.2, life: 1.3 });
  flash(x, 5, z, 0xffd35a, 260);
  if (d < 7 && d > 0.001) P.kn.set(((P.pos.x - x) / d) * 15, 0, ((P.pos.z - z) / d) * 15);
  // the change is animated (idolAnim): a gold glow swells and fades, the body crouches and rises, every mask rattles
  f.tfT = 0;
  kick1(sv(f, 'by'), -2.2);
  kick1(sv(f, 'tx'), -3);
  for (const m of f.masks) {
    kick1(m.jx, rnd(-9, 9));
    kick1(m.jz, rnd(-9, 9));
  }
  if (n === 2) {
    f.rmask.visible = true;
    f.rmask.scale.setScalar(0.01);
    f.sp.rm = { x: 0, v: 0 };
    e.mirror = 1;
    banner('Phase II: Collab', 'It puts on a face you have seen before', 2.8);
    num(x, 7, z, 'COLLAB!', '#ff5ec4', 44);
    e.q.push({ n: 'ifans', w: 1.7 });
  } else {
    e.mirror = 0;
    e.rage = 1;
    e.sp *= 1.12;
    banner('Phase III: Unmasked', 'The masks are falling. It is faster now', 2.8);
    num(x, 7, z, '*crack*', '#ffd76a', 34);
    // the masks pop off one after another (Rex's face first), each flung outward from where it sat
    const pop = (m) => {
      if (!m.parent || !m.visible) return;
      const i = f.parts.indexOf(m);
      if (i >= 0) f.parts.splice(i, 1);
      const j = f.masks.indexOf(m);
      if (j >= 0) f.masks.splice(j, 1);
      m.getWorldPosition(_mp);
      scene.attach(m);
      const k = m.scale.x,
        o = _mp.sub(f.g.position).setY(0).normalize();
      addDebris(
        m,
        V(0.2 * k, 0.24 * k, 0.09 * k),
        V(o.x * rnd(3, 5) + rnd(-1, 1), rnd(3, 6), o.z * rnd(3, 5) + rnd(-1, 1)),
        9,
      );
      sparks(6, m.position.x, m.position.y, m.position.z, 0xffd76a, { spd: 8 });
      sfx.pop?.();
    };
    [f.rmask, ...f.masks].forEach((m, i) => L.timers.push({ t: 0.12 + i * 0.09, f: () => pop(m) }));
    sparks(40, x, 4, z, 0xffd76a, { spd: 12 });
  }
}
const _mp = new THREE.Vector3(),
  _lq = new THREE.Quaternion(),
  _lf = new THREE.Vector3(),
  IJ = {};
// The Idol walks on planted feet (rig.js Gait, two-bone leg IK, soles kept flat, a toe roll on lift-off); everything else rides on springs
// like Rex's, slower and heavier. Masks jiggle on their own springs, the halo's spin speed is sprung so it never jumps, and it tilts behind the head.
function idolAnim(e, dt) {
  const f = e.f,
    st = e.st,
    A = e.atk,
    an = e.an,
    q = st === 'wind' ? Math.min(1, e.t / (windT(A) / ((e.sp || 1) * (e.rage ? 1.18 : 1)))) : 0,
    w = st === 'wind' ? wq(q) : 0,
    d2 = Math.min(dt, 0.05),
    B = (k, g, fr, z) => bouncy1(sv(f, k), g, fr, z, d2),
    gp = f.g.position;
  f.t += dt;
  const pp = f.pp || (f.pp = gp.clone()),
    vel = { x: (gp.x - pp.x) / Math.max(dt, 1e-3), z: (gp.z - pp.z) / Math.max(dt, 1e-3) };
  pp.copy(gp);
  if (vel.x * vel.x + vel.z * vel.z > 400) vel.x = vel.z = 0;
  const air = gp.y > 0.3;
  if (!f.rig.gait.onStep)
    f.rig.gait.onStep = (i) => {
      const c = Math.cos(e.yaw),
        s = Math.sin(e.yaw),
        x = (i ? 0.36 : -0.36) * f.s;
      shake(0.05);
      puff(6, gp.x + c * x, 0.1, gp.z - s * x, 0xcdb58a, {
        spd: 2,
        up: 1,
        size: 1,
        life: 0.5,
        power: 0.5,
      });
      for (const m of f.masks) {
        kick1(m.jx, rnd(-1.5, 1.5));
        kick1(m.jz, i ? 1.6 : -1.6);
      }
      kick1(sv(f, 'hal'), 0.5);
      kick1(sv(f, 'by'), -0.35);
    };
  const O = f.rig.update(d2, { pos: gp, yaw: e.yaw, vel, aim: f.look, state: { still: air } }, f.s);
  if (f.fl > f.pf + 0.02) {
    kick1(sv(f, 'tx'), -2.5);
    kick1(sv(f, 'hx'), 4);
    for (const m of f.masks) {
      kick1(m.jx, rnd(-5, 5));
      kick1(m.jz, rnd(-5, 5));
    }
  }
  f.pf = f.fl;
  if (st !== f.pst) {
    if (['act', 'charge', 'xact'].includes(st) && f.pst === 'wind') {
      kick1(sv(f, 'by'), -1.2);
      for (const m of f.masks) kick1(m.jx, rnd(-4, 4));
    }
    f.pst = st;
  }
  // key poses (shoulder pitch/roll, elbow, torso pitch/turn, head, crouch); a wind-up eases from the walking pose toward its pose through a backswing
  const sw = O.move * 0.32;
  let ax = -O.q[1] * sw,
    bx = -O.q[0] * sw,
    az = -0.12,
    bz = 0.12,
    ae = -0.18,
    be = -0.18,
    tx = 0,
    ty = 0,
    hx = 0,
    dy = 0;
  const rest = [ax, bx, az, bz, ae, be];
  if (st === 'wind') {
    if (an === 'islam' || A.kind === 'leap' || an === 'iviral') {
      ax = bx = -2.9;
      ae = be = -0.5;
      tx = -0.15;
      dy = -0.25;
    } else if (an === 'iswipe') {
      bz = 1.4;
      bx = 0.3;
      be = -0.9;
      ty = 0.55;
    } else if (an === 'ibeam') {
      az = -0.9;
      bz = 0.9;
      ae = be = -0.3;
      hx = 0.25;
      tx = 0.12;
    } else if (an === 'isub') {
      bx = q < 0.5 ? 0.5 : -1.5;
      be = -0.6;
      ty = -0.3;
    } else {
      ax = bx = -2.3;
      az = -0.6;
      bz = 0.6;
      ae = be = -0.6;
    }
    const k = Math.max(-0.4, w);
    [ax, bx, az, bz, ae, be] = [ax, bx, az, bz, ae, be].map((v, i) => rest[i] + (v - rest[i]) * k);
    tx *= k;
    ty *= k;
    hx *= k;
    dy *= Math.max(0, k);
  } else if (st === 'act' || st === 'charge') {
    if (A.shape === 'circle' || A.kind === 'leap' || an === 'iviral') {
      ax = bx = -1.1;
      ae = be = 0;
      tx = 0.3;
      dy = -0.2;
    } else if (an === 'iswipe') {
      bz = -0.7;
      bx = -1;
      be = 0.05;
      ty = -0.5;
    } else {
      ax = bx = -1.5;
      ae = be = 0;
    }
  } else if (st === 'xact') {
    if (an === 'ibeam') {
      az = -0.9;
      bz = 0.9;
      ae = be = -0.2;
      hx = 0.3;
      tx = 0.15;
    } else if (an === 'isub') {
      bx = -1.6;
      ax = -0.4;
      be = 0;
    } else {
      ax = bx = -2.9;
      az = -0.5;
      bz = 0.5;
      ae = be = -0.4;
      hx = -0.3;
    }
  } else if (st === 'roar') {
    ax = bx = -2.8;
    az = -0.5;
    bz = 0.5;
    ae = be = -0.7;
    hx = -0.35;
    tx = -0.1;
  } else if (st === 'stun') {
    ax = bx = 0.25;
    ae = be = -0.1;
    tx = 0.45;
    hx = 0.4;
    dy = -0.25;
  }
  const hard = st === 'act' || st === 'charge' || st === 'xact',
    fr = hard ? 3.4 : 1.9,
    z = hard ? 0.38 : 0.5;
  f.A.rotation.x = B('ax', ax, fr, z);
  f.B.rotation.x = B('bx2', bx, fr, z);
  f.A.rotation.z = B('az', az, fr, z);
  f.B.rotation.z = B('bz2', bz, fr, z);
  const av = sv(f, 'ax').v,
    bv = sv(f, 'bx2').v;
  f.AA.rotation.x = B('ae', Math.min(0, ae + clamp(av * 0.05, -0.5, 0.5)), 2.6, 0.4);
  f.BB.rotation.x = B('be', Math.min(0, be + clamp(bv * 0.05, -0.5, 0.5)), 2.6, 0.4); // elbows drag behind a fast swing, then snap through
  f.torso.rotation.x = B('tx', tx + O.leanP + O.hitP + O.breath * 0.012, 1.6, 0.45);
  f.torso.rotation.y = B('ty', ty - O.counter * 1.6 + O.hitY, 1.7, 0.5);
  f.torso.rotation.z = O.hitR * 0.6;
  f.head.rotation.x = B('hx', hx - O.lookP * 0.5 + O.headP, 2, 0.45);
  f.head.rotation.y = B('hy', O.lookY * 0.8, 1.5, 0.7);
  f.head.rotation.z = O.headR * 0.6 + O.shift * 0.02;
  const b = f.b;
  b.position.y = B('by', -0.05 + dy + O.bob + O.breath * 0.006, 2, 0.5);
  b.position.x = O.ox + O.sway + O.shift * 0.03;
  b.position.z = O.oz;
  b.rotation.z = B('br', O.leanR * 0.6 + O.hitR * 0.4 + O.shift * 0.012, 1.5, 0.5);
  // legs: feet where the gait put them, solved with two-bone IK (thigh .62, shin .52, ankle .16 above the sole); airborne, they tuck
  const gy = gp.y / f.s;
  _lq.setFromEuler(b.rotation).invert();
  for (let i = 0; i < 2; i++) {
    const F = O.feet[i],
      Ph = i ? f.R : f.L,
      K = i ? f.RR : f.LL,
      Ft = i ? f.RF : f.LF;
    let x, y, zz;
    if (air || !F) {
      x = Ph.position.x * 1.05;
      y = -0.95;
      zz = 0.2;
    } else {
      _lf
        .set(F.x + O.ox - b.position.x, F.y - gy - b.position.y, F.z + O.oz - b.position.z)
        .applyQuaternion(_lq);
      x = _lf.x - Ph.position.x;
      y = _lf.y - Ph.position.y;
      zz = _lf.z;
    }
    legIK(IJ, 0.62, 0.52, x, y + 0.16, zz);
    Ph.rotation.x = IJ.pitch;
    Ph.rotation.z = IJ.roll;
    K.rotation.x = IJ.knee;
    const s = F?.s ?? -1,
      roll = B('fp' + i, air ? 0.3 : s >= 0 ? 0.5 * (1 - s) * (1 - s) - 0.3 * s * s : 0, 3.5, 0.6);
    Ft.rotation.x = -(Ph.rotation.x + K.rotation.x) - b.rotation.x + roll;
    Ft.rotation.z = -Ph.rotation.z;
  }
  // masks, halo, Rex's face
  for (const m of f.masks) {
    m.rotation.x = m.r0[0] + bouncy1(m.jx, 0, 3, 0.2, d2);
    m.rotation.z = m.r0[1] + bouncy1(m.jz, 0, 2.6, 0.2, d2);
  }
  const hs = spring1(sv(f, 'hs'), 0.6 + (e.rage ? 1.4 : 0) + (st === 'roar' ? 2.6 : 0), 0.35, d2);
  f.halo.rotation.y += dt * hs;
  f.halo.position.y = 1.25 + Math.sin(f.t * 1.6) * 0.05 + B('hal', 0, 1.4, 0.3) * 0.1;
  f.halo.rotation.x = B('hlx', -(f.torso.rotation.x + f.head.rotation.x) * 0.6, 1, 0.25);
  f.halo.rotation.z = B('hlz', -(b.rotation.z + f.head.rotation.z) * 0.8, 1, 0.25);
  if (f.rmask.visible && f.sp.rm) f.rmask.scale.setScalar(Math.max(0.01, B('rm', 1, 1.5, 0.32)));
  if (e.rpar > 0 && st !== 'wind') {
    const g = 0.5 + 0.3 * Math.sin(G.t * 20);
    f.m.emissive.setRGB(0.15 * g, 0.8 * g, 0.75 * g);
    e.rg = 1;
  } else if (e.rg && st !== 'wind') {
    e.rg = 0;
    f.m.emissive.setRGB(0, 0, 0);
  }
  if (f.tfT != null) {
    f.tfT += dt;
    const k = f.tfT / 1.1;
    if (k < 1) {
      const g = Math.sin(k * Math.PI) ** 2 * 0.7;
      f.m.emissive.setRGB(g, g * 0.72, g * 0.18);
    } else {
      f.tfT = null;
      f.m.emissive.setRGB(0, 0, 0);
    }
  } // the phase change glow
  if (f.fl > 0) {
    f.fl -= dt;
    const v = f.fl > 0 ? 0.6 : 0;
    f.m.emissive.setRGB(v, v, v);
  }
}
function idolDown(e) {
  const { x, z } = e.pos;
  dismissAdds(e);
  goldScreen(0);
  addMat('mask', 1);
  noteSave((s) => {
    const o = s.story || (s.story = {});
    o.idolDown = true;
    s.receipts = (s.receipts || 0) + 150;
    s.rcTotal = (s.rcTotal || 0) + 150;
  });
  toast('Gilded Mask', 'A unique material from the Golden Idol. +150 Receipts');
  L.timers.push({ t: 0.05, f: () => maskPile(x, z) });
  L.timers.push({
    t: 2,
    f: () => {
      if (G.mode === 'play' && P.st !== 'dead')
        talkScene((PT) => [
          {
            name: 'The Final Mask',
            title: 'the face from every thumbnail',
            color: '#ffd35a',
            portrait: PT.PORTRAIT.thumb,
            side: 'r',
            text: 'I remember being loved. I remember being watched. I remember... nothing else.',
            pace: 1.5,
            dot: 14,
          },
        ]);
    },
  });
}
// it collapses into a heap of golden masks; the last one, a grinning thumbnail face, rises from the top and looks at you
function maskPile(x, z) {
  const ms = [...Array(22)].map((_, i) => {
      const m = prop('mask', i),
        r = Math.sqrt(Math.random()) * 2.4,
        a = rnd(TAU),
        k = rnd(1.3, 2);
      m.scale.setScalar(k);
      const tx = x + Math.sin(a) * r,
        tz = z + Math.cos(a) * r,
        ty = Math.max(0.25, (2.4 - r) * 0.55) + rnd(0.2);
      m.position.set(tx + rnd(-1, 1), rnd(5, 9), tz + rnd(-1, 1));
      m.rotation.set(rnd(-1.4, -0.2), rnd(TAU), rnd(-0.6, 0.6));
      return { m, tx, ty, tz, v: 0, d: rnd(0.2) };
    }),
    top = thumbFace();
  top.position.set(x, -2, z);
  top.scale.setScalar(0.01);
  let t = 0;
  sfx.slam();
  shake(0.6);
  L.haz.push({
    end() {
      for (const q of ms) q.m.removeFromParent();
      top.removeFromParent();
      top.fm.map?.dispose();
      top.fm.dispose();
      top.children[1]?.geometry.dispose();
    },
    u(dt) {
      t += dt;
      for (const q of ms) {
        if (t < q.d || q.m.position.y <= q.ty) continue;
        q.v += 30 * dt;
        q.m.position.y = Math.max(q.ty, q.m.position.y - q.v * dt);
        q.m.position.x += (q.tx - q.m.position.x) * Math.min(1, dt * 4);
        q.m.position.z += (q.tz - q.m.position.z) * Math.min(1, dt * 4);
        if (q.m.position.y <= q.ty) {
          puff(4, q.tx, q.ty, q.tz, 0xffd76a, { spd: 2, up: 1, size: 0.6, life: 0.4 });
          if (Math.random() < 0.3) sfx.pick?.();
        }
      }
      const k = clamp((t - 0.5) / 1.1, 0, 1),
        e2 = 1 - (1 - k) ** 3;
      top.scale.setScalar(Math.max(0.01, 1.25 * e2));
      top.position.set(x, 1.4 + 2.2 * e2 + Math.sin(t * 1.5) * 0.08 * k, z + 0.4);
      top.rotation.set(-0.15, Math.sin(t * 0.7) * 0.12, 0);
      if (k > 0 && Math.random() < dt * 12)
        sparks(1, x + rnd(-1.4, 1.4), top.position.y + rnd(-1, 1), z + 0.6, 0xffd76a, {
          spd: 2,
          up: 1,
        });
      return false;
    },
  });
}

export { idolAnim, idolThink, idolDown };
