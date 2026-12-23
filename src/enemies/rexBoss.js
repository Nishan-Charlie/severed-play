// Reactor Rex, the first area's sub-boss: mirrors what you do, punishes repeats, staggers on variety. Animated on springs (rig.js).
import { rnd, clamp } from '../core/core.js';
import { bouncy1, kick1 } from '../animation/rig.js';
import { puff, sparks } from '../effects/fx.js';
import { G, P, L } from '../core/state.js';
import { die } from '../combat/combat.js';
import { toast } from '../ui/ui.js';
import { addMat, note as noteSave } from '../progression/progress.js';
import { arena as arenaWall } from '../world/world.js';
import { TYPES } from './foeData.js';
import { REXM, watch, runQ, talkScene } from './bossCommon.js';
import { begin, windT } from './foeBrain.js';

/* ── Reactor Rex ── */
const SAY = {
  rexchat: ['CHAT, SPAM IT', '#ff5ec4'],
  rextake: ['HOT TAKE', '#ffd35a'],
  rexratio: ['L + RATIO', '#ff4a6a'],
  rexcounter: ['NOPE', '#ffd35a'],
  rexread: ['CALLED IT', '#ff4a6a'],
  rexbait: ['WAIT FOR IT', '#ffd35a'],
  rexcollab: ['COLLAB!', '#ffd35a'],
  rdash: ['WHERE U GOING', '#ff5ec4'],
  rside: ['DODGED', '#8ff0dc'],
};
function rexThink(e, dt) {
  if (!e.init) {
    e.init = 1;
    e.q = [];
    e.hist = [];
    e.mirror = 1;
    e.mcd = 0;
    e.M = REXM;
    e.pres = e.pres0 = 0.5;
  }
  watch(e, dt);
  runQ(e, dt);
  if (!e.collab && e.hp < e.max * 0.5 && e.st === 'idle' && !e.broke) {
    e.collab = 1;
    e.q.length = 0;
    begin(e, 'rexcollab');
  }
  if (e.st === 'idle' && e.pst === 'act') e.cd += 0.55;
  e.pst = e.st;
  let s = ['REACT', '#ff5ec4'];
  if (e.say2 && (e.say2[2] -= dt) > 0) s = e.say2;
  else if (e.broke > 0) s = ['BUFFERING…', '#9aa0b8'];
  else if (e.st === 'stun') s = ['LAG', '#9aa0b8'];
  else if (['wind', 'xact', 'charge'].includes(e.st) && SAY[e.an]) s = SAY[e.an];
  else if (e.rpar > 0) s = ['PARRY? PARRY.', '#8ff0dc'];
  e.f.say(s[0], s[1], e.collab ? 'LIVE  COLLAB MODE' : 'LIVE  1.2M watching');
}
// Rex is animated on springs (rig.js): under-damped ones overshoot and settle, so a strike snaps past its pose and comes back, a hit
// knocks the chair about and it bobs back on its hover. Wind-ups dip the other way first (anticipation). The rig adds breathing, idle
// glances and the hit reaction combat's react() kicks; the ring light and the headset cable lag behind the chair.
const sv = (f, k) => f.sp[k] || (f.sp[k] = { x: 0, v: 0 }),
  wq = (q) => (q < 0.2 ? (-0.35 * q) / 0.2 : -0.35 + 1.35 * ((q - 0.2) / 0.8) ** 0.7); // wind progress with a backswing at the start
function rexAnim(e, dt) {
  const f = e.f,
    st = e.st,
    A = e.atk,
    q = st === 'wind' ? Math.min(1, e.t / windT(A)) : 0,
    w = st === 'wind' ? wq(q) : 0,
    sp = Math.hypot(f.vx, f.vz),
    d2 = Math.min(dt, 0.05),
    B = (k, g, fr, z) => bouncy1(sv(f, k), g, fr, z, d2),
    strike = ['act', 'charge', 'xact'].includes(st);
  f.t += dt;
  const O = f.rig.update(d2, {
    pos: f.g.position,
    yaw: e.yaw,
    vel: { x: f.vx, z: f.vz },
    aim: f.look,
  });
  if (f.fl > f.pf + 0.02) {
    kick1(sv(f, 'by'), -1.4);
    kick1(sv(f, 'bx'), -4);
    kick1(sv(f, 'hx'), 6);
    kick1(sv(f, 'sw'), rnd(-3, 3));
    kick1(sv(f, 'rlx'), 3);
    for (let i = 0; i < f.cab.length; i++) kick1(sv(f, 'cx' + i), rnd(-4, 4));
  }
  f.pf = f.fl;
  if (st !== f.pst) {
    if (strike && f.pst === 'wind') {
      kick1(sv(f, 'by'), 1.2);
      kick1(sv(f, 'bx'), 3);
      kick1(sv(f, 'sw'), rnd(-1.5, 1.5));
    }
    f.pst = st;
  }
  let a = [Math.sin(f.t * 5) * 0.3 - 0.5, Math.sin(f.t * 5 + 2) * 0.3 - 0.5],
    el = [Math.sin(f.t * 4) * 0.15 - 0.1, Math.sin(f.t * 4 + 1) * 0.15 - 0.1],
    rest = a;
  if (st === 'wind') {
    let p;
    if (A.shape === 'line') p = [-1.7, 0.1];
    else if (A.shape === 'circle') p = [-2.9, -2.9];
    else if (A.shape === 'arc') p = [-2.6, -0.4];
    else p = [-2.1, -1.8];
    a = [rest[0] + (p[0] - rest[0]) * w, rest[1] + (p[1] - rest[1]) * w];
    el = [-0.7 * w, -0.7 * w];
  } else if (strike) {
    a = [-1.6, -0.7];
    el = [0.35, 0.1];
  }
  if (e.rpar > 0) a = [-2.1, -2.3];
  if (st === 'stun') {
    a = [0.35, 0.35];
    el = [0.2, 0.2];
  }
  const fr = strike ? 4 : 2.6;
  f.A.rotation.x = B('ax', a[0], fr, 0.42);
  f.B.rotation.x = B('bx2', a[1], fr, 0.42);
  f.A.rotation.z = -0.25;
  f.B.rotation.z = 0.25;
  f.AA.rotation.x = B('ae', el[0], 3.4, 0.4);
  f.BB.rotation.x = B('be', el[1], 3.4, 0.4);
  // the chair: a spring bob on its hover, lean into motion and charges, sway and swivel, and a swivel toward big swings
  f.b.position.y = B(
    'by',
    0.22 +
      Math.sin(f.t * 2.3) * 0.07 +
      (st === 'stun' ? -0.14 : 0) -
      (st === 'wind' ? 0.06 * Math.max(0, w) : 0),
    1.5,
    0.32,
  );
  f.b.rotation.x = B(
    'bx',
    clamp(sp * 0.025, 0, 0.25) +
      (st === 'charge' ? 0.3 : 0) +
      (st === 'xact' && e.an === 'rside' ? -0.2 : 0) -
      (st === 'wind' ? 0.1 * w : 0) +
      O.leanP +
      O.hitP * 0.6,
    1.7,
    0.42,
  );
  f.b.rotation.z = B(
    'bz',
    Math.sin(f.t * 1.7) * 0.03 +
      (st === 'stun' ? Math.sin(f.t * 9) * 0.07 : 0) +
      O.leanR +
      O.hitR * 0.6,
    1.8,
    0.4,
  );
  f.chair.rotation.y = B(
    'sw',
    Math.sin(f.t * 0.9) * 0.15 + (st === 'wind' && A.shape === 'arc' ? 0.35 * w : 0) + O.hitY,
    1.1,
    0.35,
  );
  f.torso.scale.set(1 - O.breath * 0.006, 1 + O.breath * 0.014, 1 - O.breath * 0.006);
  f.torso.rotation.x = B(
    'tx',
    0.04 + O.shift * 0.03 - (st === 'wind' ? 0.12 * w : 0) + (strike ? 0.1 : 0),
    2.2,
    0.45,
  );
  f.head.rotation.x = B(
    'hx',
    st === 'stun'
      ? 0.45
      : st === 'wind'
        ? -0.18 * w
        : Math.sin(f.t * 3) * 0.08 - O.lookP * 0.5 + O.headP,
    2.6,
    0.4,
  );
  f.head.rotation.y = B('hy', O.lookY * 0.7 + O.glance * 0.2, 1.8, 0.6);
  f.head.rotation.z = st === 'stun' ? Math.sin(f.t * 6) * 0.22 : O.headR + O.shift * 0.04;
  // ring light and cable: soft springs chasing the opposite of the chair's tilt, so they trail it
  f.RL.rotation.x = B('rlx', -f.b.rotation.x * 0.7, 1.1, 0.22);
  f.RL.rotation.z = B('rlz', -f.b.rotation.z * 0.9, 1.2, 0.22);
  const tilt = f.b.rotation.x + f.torso.rotation.x + f.head.rotation.x;
  for (let i = 0; i < f.cab.length; i++) {
    const c = f.cab[i];
    c.rotation.x = B(
      'cx' + i,
      (i ? 0.06 : 0.4 - tilt) + Math.sin(f.t * 1.3 + i * 0.7) * 0.05,
      2.4 - i * 0.25,
      0.28,
    );
    c.rotation.z = B(
      'cz' + i,
      (i ? 0 : -0.2 - f.b.rotation.z - f.head.rotation.z) + Math.sin(f.t * 1.1 + i) * 0.04,
      2.2 - i * 0.2,
      0.3,
    );
  }
  f.scr.rotation.y = -e.yaw;
  f.scr.position.y = 3.65 + B('sy', (f.b.position.y - 0.22) * 0.6, 1, 0.3);
  if (Math.random() < dt * 10)
    puff(1, e.pos.x + rnd(-0.5, 0.5), 0.22, e.pos.z + rnd(-0.5, 0.5), 0x22e6ff, {
      spd: 0.5,
      up: -0.2,
      size: 0.5,
      life: 0.35,
    });
  if (e.rpar > 0 && st !== 'wind') {
    const g = 0.5 + 0.3 * Math.sin(G.t * 20);
    f.m.emissive.setRGB(0.15 * g, 0.8 * g, 0.75 * g);
    e.rg = 1;
    if (Math.random() < dt * 20)
      sparks(1, e.pos.x + rnd(-0.6, 0.6), rnd(1, 2.4), e.pos.z + rnd(-0.6, 0.6), 0x8ff0dc, {
        spd: 3,
      });
  } else if (e.rg && st !== 'wind') {
    e.rg = 0;
    f.m.emissive.setRGB(0, 0, 0);
  }
  if (f.fl > 0) {
    f.fl -= dt;
    const v = f.fl > 0 ? 0.75 : 0;
    f.m.emissive.setRGB(v, v, v);
  }
}
// the boss's summons leave with it
const dismissAdds = (e) => {
  for (const o of [...L.enemies])
    if (o !== e && !o.dead && (o.type === 'fan' || o.type === 'chaser'))
      L.timers.push({
        t: rnd(0.15, 0.6),
        f: () => {
          if (!o.dead) die(o);
        },
      });
};
function rexDown(e) {
  dismissAdds(e);
  arenaWall(false);
  addMat('ore', 2);
  noteSave((s) => {
    const o = s.story || (s.story = {});
    o.rexDown = (o.rexDown || 0) + 1;
  });
  const tell = (p) =>
    toast(
      'Viral Ore ×2' + (p ? ' and an Archived Post' : ''),
      p ? `"${p.t}" is in your Commissions screen` : 'Bring it to the Forge',
    );
  import('../story/quests.js').then(
    (m) => tell(m.grantPost(true)),
    () => tell(null),
  );
  L.timers.push({
    t: 0.8,
    f: () => {
      if (G.mode === 'play' && P.st !== 'dead') talkScene(TYPES.rex.outro);
    },
  });
}

export { sv, wq, dismissAdds, rexAnim, rexThink, rexDown };
