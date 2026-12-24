// Turn-taking and positioning: who may press the attack, attack slots around the hero, and idle circling (see steer.js).
import { clamp, dist } from '../core/core.js';
import { random, randomStep, rnd } from '../core/random.js';
import { telegraph, sfx } from '../effects/fx.js';
import { G, P, L } from '../core/state.js';
import { solid, open, los, toward } from '../world/world.js';
import * as S from './steer.js';

/* Movement comes from steer.js. Roles (e.mv): melee = wait on the orbiting ring, claim a melee slot on its turn; flank = same but the slot behind you; rush = skidder, commits from ~7 m and cannot steer once locked;
   leap = pounces from mid range at a tracked marker; spear/shield = own spacing; ranged = kites a band and relocates after every volley; healer = stays out of reach; swarm = orbits, one dives at a time;
   kami = zigzags in; free = legacy approach (slimes, wraith) with separation only. e.turn (the token) says who may attack; at most 3 slotted attackers at once (see assignTurns). */
const hash = new S.Hash(),
  slots = new S.Slots({ melee: 3, wait: 6, ranged: 4, meleeR: 2.4, waitR: 7.5, rangedR: 11 }),
  SO = new S.Out(),
  SO2 = new S.Out(),
  RP = { x: 0, z: 0 };
S.bindWorld({ solid, open, los, toward });
S.setRandom(randomStep);
const MVP = {
    melee: { r: 2.2, wr: 1.4, zz: 0.25 },
    flank: { r: 2.2, wr: 1, zz: 0.45 },
    hflank: { r: 4.2, wr: 1, zz: 0.4 },
    rush: { r: 7, wr: 1, zz: 0.15 },
    leap: { r: 5, wr: 1.6, zz: 0.3 },
    spear: { r: 4, wr: 1.4, zz: 0.2 },
    shield: { r: 2.1, wr: 1.4, zz: 0.1, turn: 1.5, spd: 0.85 },
  },
  SLOT = new Set(Object.keys(MVP));
/* Turn-taking: only a few enemies may press the attack. The rest hold back and circle. */
export function assignTurns(dt) {
  hash.build(L.enemies);
  slots.setMelee(clamp(G.tokens || 2, 2, 3));
  slots.begin(P, P.yaw || 0, dt);
  const on = L.enemies.filter(
    (e) => !e.boss && !e.noTurn && !['camp', 'alert', 'spawn'].includes(e.st),
  );
  let mt = on.filter((e) => e.turn && SLOT.has(e.mv)).length,
    sw = on.filter((e) => e.turn && e.mv === 'swarm').length; // slotted attackers never outnumber the melee slots; one swarmer dives at a time
  for (const pool of ['light', 'melee', 'ranged']) {
    const l = on.filter((e) => e.pool === pool && e.st !== 'winded'),
      busy = l.filter((e) => e.turn),
      lim = {
        light: 3 + (G.round > 2) + (G.round > 6) + (G.round > 12),
        melee: G.tokens,
        ranged: 1 + (G.round > 2) + (G.round > 7) + (G.round > 13),
      }[pool];
    G['gap_' + pool] = (G['gap_' + pool] || 0) - dt;
    for (const e of busy) if ((e.turnT -= dt) <= 0 && e.st === 'idle') e.turn = false;
    if (G['gap_' + pool] <= 0 && l.filter((e) => e.turn).length < lim) {
      const c = l
        .filter(
          (e) =>
            !e.turn &&
            e.st === 'idle' &&
            !e.boss &&
            (SLOT.has(e.mv) ? mt < slots.M.n : e.mv === 'swarm' ? sw < 1 : true),
        )
        .sort((a, b) => dist(a.pos, P.pos) - a.wait * 2.5 - (dist(b.pos, P.pos) - b.wait * 2.5))[0];
      if (c) {
        c.turn = true;
        c.turnT = 5;
        c.wait = 0;
        if (SLOT.has(c.mv)) mt++;
        else if (c.mv === 'swarm') sw++;
      }
    }
  }
}
// Keep pressing while there is breath left, then rest briefly and let someone else in
const endTurn = (e) => {
  if (random() < 0.3) e.back = rnd(0.35, 0.7);
  e.stam--;
  if (e.stam > 0) {
    e.cd = rnd(0.1, 0.35);
    e.turnT = 3;
    return;
  }
  e.turn = false;
  e.st = 'winded';
  e.t = 0;
  e.restT = (e.rest || 0.9) * rnd(0.8, 1.05) * Math.max(0.6, 1 - G.round * 0.02);
  if (e.mv === 'ranged') {
    const k = e.keep || 9;
    if (
      S.pickSpot(
        P.pos.x,
        P.pos.z,
        k - 1.5,
        k + 2,
        { losFrom: P.pos, hash, minGap: 2.5, tries: 10 },
        SO2,
      )
    ) {
      e.sd.gx = SO2.tx;
      e.sd.gz = SO2.tz;
      e.sd.gT = 1.8;
    }
  } // relocate after every volley
  G['gap_' + e.pool] = rnd(0.05, 0.25);
};
/* point on the hero's slot direction at radius r (slots.tx/tz is where claim() sent us) */
function ringPt(r) {
  const dx = slots.tx - slots.px,
    dz = slots.tz - slots.pz,
    l = Math.hypot(dx, dz) || 1;
  RP.x = slots.px + (dx / l) * r;
  RP.z = slots.pz + (dz / l) * r;
  if (!open(RP.x, RP.z) && S.nearestOpen(RP.x, RP.z, SO2, 4)) {
    RP.x = SO2.tx;
    RP.z = SO2.tz;
  }
}
/* swarmers orbit at height; only the one holding the token (see assignTurns) starts a dive, along a curve through where you are heading */
function swarmIdle(e, dt, d, sight, s) {
  const o = SO.reset(),
    w = e.sw;
  if (w.ph === 'dive') {
    w.ph = 'climb';
    w.t = 0;
  } // interrupted mid-dive (stunned): climb away
  w.step(e, P, dt, o);
  if (
    e.turn &&
    e.cd <= 0 &&
    sight &&
    P.st !== 'dead' &&
    w.ph === 'orbit' &&
    d < 9 &&
    w.dive(e, P)
  ) {
    e.st = 'dive';
    e.t = 0;
    e.hitP = false;
    e.tele = telegraph({ shape: 'circle', r: 1.25 }, w.ex, w.ez, 0);
    e.tele.material.uniforms.g.value = 0;
    sfx.swing();
  }
  e.hy = o.y;
  S.separate(e, hash, o, 0.5, 3.5);
  S.finalize(e, o, dt, { accel: 34, maxSpeed: s * 2.4, turn: 12 });
  e.yaw = e.sd.yaw;
  e.stz = true;
  return e.sd;
}
/* everyone else: slot claims (wait ring, melee slot, ranged ring), per-role approach, separation, whiskers, then acceleration-limited velocity and turn-limited yaw */
function steerIdle(e, dt, d, to, sight, s) {
  const o = SO.reset(),
    sd = e.sd,
    mv = e.mv,
    m = MVP[mv] || MVP.melee,
    f = P.pos;
  let acc = 26,
    face = NaN;
  e.stz = true;
  if (mv === 'ranged') {
    const keep = e.keep || 9,
      lo = keep - 3.2,
      hi = keep + 2.5;
    slots.claim(e, 'range');
    if (sd.gT > 0) {
      sd.gT -= dt;
      S.arrive(e, sd.gx, sd.gz, s, 1.5, o);
    } else if (d < lo) S.kite(e, P, dt, lo, hi, s * (d < lo * 0.6 ? 1.35 : 1.1), o);
    else if (!sight || d > hi + 1.5) S.pathTo(e, f.x, f.z, s, o);
    else S.arrive(e, slots.tx, slots.tz, s * 0.8, 2, o);
    face = to;
  } else if (mv === 'healer') {
    S.retreatHeal(e, P, L.enemies, dt, s, o);
    face = to;
  } else if (mv === 'kami') {
    const dx = f.x - e.pos.x,
      dz = f.z - e.pos.z,
      l = Math.hypot(dx, dz) || 1,
      zz = Math.sin(G.time * 4.6 + sd.phase) * 0.9 * s;
    acc = 44;
    if (l > (e.turn ? 0.9 : 4.2)) {
      S.pathTo(e, f.x, f.z, s * (e.turn ? 1.3 : 1), o);
      o.add((-dz / l) * zz, (dx / l) * zz);
    } else S.strafe(e, f, dt, 4.2, s * 0.7, o);
    face = to;
  } else {
    if (!e.turn) slots.M.drop(e);
    const k = slots.claim(
        e,
        e.turn ? (mv === 'flank' || mv === 'hflank' ? 'flank' : 'melee') : 'wait',
      ),
      R = k === 'melee' ? m.r : (e.stay || 5) + m.wr;
    ringPt(R);
    const sp = s * (m.spd || 1);
    if (k === 'melee' && (!sight || d > 16)) S.pathTo(e, f.x, f.z, sp * 1.2, o);
    else S.arrive(e, RP.x, RP.z, sp * (k === 'melee' ? 1.15 : 0.85), 2.6, o);
    if (m.zz && d < 14) {
      const l = d || 1,
        zz = Math.sin(G.time * (1.4 + sd.phase * 0.3) + sd.phase) * m.zz * sp;
      o.add(((f.z - e.pos.z) / l) * zz, (-(f.x - e.pos.x) / l) * zz);
    } // weave across the approach
    if (mv === 'spear' && d < 2.4) o.add(-Math.sin(to) * s * 1.1, -Math.cos(to) * s * 1.1); // it wants room to poke
    if (d < 9 || m.turn) face = to;
  }
  S.separate(e, hash, o, 0.7, 5.5);
  S.avoid(e, o);
  o.face = face;
  S.finalize(e, o, dt, { accel: acc, maxSpeed: s * 1.6, turn: m.turn || 9 });
  e.yaw = sd.yaw;
  return sd;
}

export { swarmIdle, SLOT, steerIdle, SO2, SO, endTurn, hash, slots };
