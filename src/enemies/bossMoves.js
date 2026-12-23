// The bosses' moves (added to MOVE): Rex's chat spam, hot take, L + Ratio, collab; the Idol's crates, beam, slam, viral chains and cards.
import { THREE, scene, TAU, rnd, angd, dist, yawTo } from '../core/core.js';
import { puff, sparks, ringFx, telegraph, kill, sfx } from '../effects/fx.js';
import { G, P, L, shake, slowmo } from '../core/state.js';
import { solid, open, blast, mow, PLAZA, home } from '../world/world.js';
import { inside, flash } from '../combat/combat.js';
import { hurt } from '../player/player.js';
import { num, banner } from '../ui/ui.js';
import { afflict } from '../combat/status.js';
import { prop } from '../animation/models.js';
import { drops } from '../world/world.js';
import { goldScreen } from '../ui/ui.js';
import { ringHaz, orb, D } from './foeAttacks.js';
import { CAP, HOLD, MOVE, holdTick, grab } from './slimeWraith.js';
import { inArena, HP2 } from './bossCommon.js';
import { spawn, stun } from './foeBrain.js';

/* ── the moves ── */
const beam = { m: null };
function beamMesh() {
  if (!beam.m) {
    beam.m = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xffd35a).multiplyScalar(4),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    beam.m.visible = false;
    beam.m.frustumCulled = false;
    scene.add(beam.m);
  }
  return beam.m;
}
function crate(e, x, z, dmg) {
  const R = 1.7,
    T = 1.15,
    m = prop('crate');
  m.scale.setScalar(1.5);
  const tele = telegraph({ shape: 'circle', r: R }, x, z, 0);
  let t = 0;
  L.haz.push({
    end() {
      m.removeFromParent();
      kill(tele);
    },
    u(dt) {
      t += dt;
      const k = Math.min(1, t / T);
      m.position.set(x, 16 * (1 - k * k) + 0.6, z);
      m.rotation.y += dt * 3;
      m.rotation.x = Math.sin(t * 5) * 0.2;
      tele.material.uniforms.p.value = k;
      if (k < 1) return false;
      shake(0.3);
      sfx.slam();
      puff(26, x, 0.5, z, 0xff5ec4, { spd: 6, up: 4, size: 1, life: 0.6 });
      sparks(20, x, 0.6, z, 0xffd76a, { spd: 11 });
      ringFx(x, z, R, 0xff5ec4, 0.4, 3);
      blast(x, z, 3, 7);
      mow(x, z, R);
      if (dist({ x, z }, P.pos) < R + 0.3) hurt(dmg, e, 0, 10);
      const adds = L.enemies.filter((o) => !o.boss && !o.dead).length,
        r = Math.random();
      if (r < 0.32 && adds < 3 && !e.dead) {
        const c = spawn('fan', x, z, { yaw: yawTo({ x, z }, P.pos) });
        c.cd = 0.9;
        num(x, 1.8, z, 'A fan!', '#ffd76a', 20);
      } else if (r < 0.64) {
        drops.soul(x, z, 10);
        num(x, 1.6, z, 'Loot!', '#8ff0dc', 20);
      } else num(x, 1.6, z, 'Empty box', '#f3e6c6', 16);
      return true;
    },
  });
}
function viralNode(e, x, z, dmg) {
  const r = 2.1,
    d = 0.5,
    tele = telegraph({ shape: 'circle', r }, x, z, 0);
  let t = 0;
  L.haz.push({
    end() {
      kill(tele);
    },
    u(dt) {
      t += dt;
      tele.material.uniforms.p.value = t / d;
      if (t < d) return false;
      puff(30, x, 0.3, z, 0xffd76a, { spd: 5, up: 6, size: 1.1, life: 0.6 });
      sparks(18, x, 0.4, z, 0xffc23a, { spd: 10 });
      flash(x, 1.6, z, 0xffc23a, 80);
      ringFx(x, z, r, 0xffd35a, 0.4, 3);
      sfx.boom?.(1);
      shake(0.25);
      mow(x, z, r);
      if (dist({ x, z }, P.pos) < r + 0.25) hurt(dmg, e, 0, 12);
      ringHaz(x, z, e, 7.5, Math.round(dmg * 0.5));
      return true;
    },
  });
}
const fanOut = (e, type, n) => {
  n = Math.min(n, CAP - L.enemies.length);
  for (let i = 0; i < n; i++) {
    const a = e.yaw + (i ? 1.9 : -1.9),
      k = e.r + 2;
    let x = e.pos.x + Math.sin(a) * k,
      z = e.pos.z + Math.cos(a) * k;
    if (!open(x, z)) {
      x = e.pos.x;
      z = e.pos.z;
    }
    const c = spawn(type, x, z, { yaw: a });
    c.cd = rnd(0.6, 1.1);
    puff(24, x, 1, z, e.fxc, { spd: 3, up: 3, size: 1, power: 0.7 });
    ringFx(x, z, 2, e.fxc, 0.4, 3);
  }
  sfx.horn();
};
Object.assign(HOLD, {
  sub: {
    need: 8,
    time: 3.6,
    tick: 0.75,
    dmg: 5,
    say: 'SUBSCRIBED!',
    hint: 'Mash any button to unsubscribe',
    col: 0xffd35a,
    ahead: 2.6,
    y: 1.4,
  },
});
Object.assign(MOVE, {
  chat: {
    hit(e, a) {
      const w = e.hp < e.max * 0.5 ? 3 : 2;
      for (let j = 0; j < w; j++)
        L.timers.push({
          t: j * 0.42,
          f: () => {
            if (e.dead) return;
            const n = 5,
              b = yawTo(e.pos, P.pos) + (j % 2 ? 0.15 : -0.15);
            for (let i = 0; i < n; i++)
              orb(e, b + (i - (n - 1) / 2) * 0.3, D(e, a.dmg), 9, 0, 0, 3, () => {
                const m = prop('emote', i + j);
                m.scale.setScalar(1.25);
                return m;
              });
          },
        });
      sfx.horn();
      return true;
    },
  },
  ratio: {
    hit(e) {
      num(e.pos.x, 3.7, e.pos.z, 'L + RATIO', '#ff4a6a', 34);
    },
  },
  collab: {
    hit(e) {
      fanOut(e, 'chaser', 2);
      e.say2 = ['COLLAB!', '#ffd35a', 3];
      num(e.pos.x, 3.8, e.pos.z, 'COLLAB!', '#ffd35a', 42);
      banner('COLLAB!', 'Reactor Rex brought friends', 2);
      ringFx(e.pos.x, e.pos.z, 6, 0xff5ec4, 0.6, 3);
      return true;
    },
  },
  rdash: {
    init(e) {
      const p = e.land || P.pos,
        y = yawTo(p, e.pos);
      let [tx, tz] = inArena(p.x + Math.sin(y) * 2.6, p.z + Math.cos(y) * 2.6, 2);
      if (solid(tx, tz)) {
        tx = e.pos.x;
        tz = e.pos.z;
      }
      e.dz = { t: 0, x: tx, z: tz };
      sfx.dash();
      puff(20, e.pos.x, 1.4, e.pos.z, e.fxc, { spd: 3, up: 2, size: 1.1, power: 0.7 });
    },
    run(e, dt, v) {
      const s = e.dz;
      s.t += dt;
      const dx = s.x - e.pos.x,
        dz = s.z - e.pos.z,
        l = Math.hypot(dx, dz);
      if (l > 0.4) {
        v.x = (dx / l) * 26;
        v.z = (dz / l) * 26;
      }
      e.yaw = yawTo(e.pos, P.pos);
      puff(2, e.pos.x, 1.4, e.pos.z, e.fxc, {
        spd: 0.6,
        up: 0.4,
        size: 1.3,
        life: 0.35,
        power: 0.7,
      });
      return l < 0.6 || s.t > 0.4;
    },
  },
  rside: {
    init(e) {
      e.evade = 0.5;
      const y = yawTo(P.pos, e.pos);
      let d = y + (Math.random() < 0.5 ? 1 : -1) * HP2;
      if (!open(e.pos.x + Math.sin(d) * 4, e.pos.z + Math.cos(d) * 4)) d += Math.PI;
      e.dz = { t: 0, d };
      sfx.dash();
      num(e.pos.x, 3.6, e.pos.z, 'Sidestep', '#8ff0dc', 22);
    },
    run(e, dt, v) {
      const s = e.dz;
      s.t += dt;
      v.x = Math.sin(s.d) * 15;
      v.z = Math.cos(s.d) * 15;
      e.yaw = yawTo(e.pos, P.pos);
      puff(2, e.pos.x, 1.4, e.pos.z, 0x8ff0dc, {
        spd: 0.5,
        up: 0.4,
        size: 1.3,
        life: 0.4,
        power: 0.6,
      });
      return s.t > 0.28;
    },
  },
  crates: {
    hit(e, a) {
      const n = e.ph >= 2 ? 7 : 5,
        c = { x: P.pos.x + P.vx * 0.35, z: P.pos.z + P.vz * 0.35 };
      for (let i = 0; i < n; i++) {
        let x = c.x,
          z = c.z;
        for (let k = 0; k < 12; k++) {
          const g = rnd(TAU),
            r = i ? rnd(2.6, 7.5) : 0;
          [x, z] = inArena(c.x + Math.sin(g) * r, c.z + Math.cos(g) * r, 1.6);
          if (!solid(x, z)) break;
        }
        L.timers.push({
          t: i ? 0.12 + i * 0.16 : 0,
          f: () => {
            if (!e.dead) crate(e, x, z, D(e, a.dmg));
          },
        });
      }
      num(e.pos.x, 7, e.pos.z, 'UNBOXING!', '#ff5ec4', 34);
      sfx.horn();
      return true;
    },
  },
  beam: {
    init(e) {
      const s = Math.random() < 0.5 ? 1 : -1,
        m = beamMesh();
      e.bm = { t: 0, s, y0: e.yaw - s * 1.35, hit: 0 };
      m.visible = true;
      sfx.shot();
      sfx.horn();
      const b = e.bm;
      L.haz.push({
        end() {
          m.visible = false;
        },
        u() {
          return b.done || e.dead || e.bm !== b;
        },
      });
    },
    run(e, dt, v) {
      const b = e.bm,
        a = e.atk,
        T = 1.15,
        len = 17,
        m = beamMesh();
      b.t += dt;
      v.x = v.z = 0;
      const k = Math.min(1, b.t / T),
        yaw = b.y0 + b.s * 2.7 * k,
        { x, z } = e.pos,
        ey = 6.1;
      e.yaw = yaw;
      const gx = x + Math.sin(yaw) * len,
        gz = z + Math.cos(yaw) * len;
      m.position.set((x + gx) / 2, (ey + 0.2) / 2, (z + gz) / 2);
      m.lookAt(gx, 0.2, gz);
      const L_ = Math.hypot(len, ey);
      m.scale.set(0.45 + 0.15 * Math.sin(b.t * 40), 0.45, L_);
      for (let i = 0; i < 3; i++) {
        const u = rnd(0.15, 1);
        puff(1, x + Math.sin(yaw) * len * u, 0.25, z + Math.cos(yaw) * len * u, 0xffc23a, {
          spd: 1,
          up: 2,
          size: 0.9,
          life: 0.4,
        });
      }
      mow(x + Math.sin(yaw) * 8, z + Math.cos(yaw) * 8, 2);
      if (!b.hit && P.st !== 'dead') {
        const dd = dist(e.pos, P.pos),
          ang = Math.abs(angd(yaw, yawTo(e.pos, P.pos)));
        if (dd > 1.8 && dd < len + 0.5 && ang * dd < 1.05 && P.inv <= 0) {
          b.hit = 1;
          hurt(D(e, a.dmg), e, 0, 12);
          afflict('burn', 30);
        }
      }
      if (k >= 1) {
        b.done = 1;
        m.visible = false;
        return true;
      }
      return false;
    },
  },
  sub: {
    init(e) {
      e.xg = { t: 0 };
    },
    run(e, dt, v) {
      const g = e.xg;
      if (e.hold) return holdTick(e, dt, v);
      g.t += dt;
      v.x = v.z = 0;
      if (
        g.t > 0.05 &&
        P.st !== 'dead' &&
        P.inv <= 0 &&
        inside(e.atk, e.pos.x, e.pos.z, e.yaw, P.pos, 0.4)
      ) {
        grab(e, 'sub');
        return false;
      }
      return g.t > 0.3;
    },
  },
  fans: {
    hit(e) {
      fanOut(e, 'fan', 2);
      num(e.pos.x, 7, e.pos.z, 'FANS!', '#ffd76a', 34);
      return true;
    },
  },
  viral: {
    hit(e, a) {
      let x = e.pos.x,
        z = e.pos.z;
      for (let i = 0; i < 4; i++)
        L.timers.push({
          t: i * 0.42,
          f: () => {
            if (e.dead) return;
            const y = yawTo({ x, z }, P.pos);
            [x, z] = inArena(
              x + Math.sin(y) * (i ? 3.6 : 3.4),
              z + Math.cos(y) * (i ? 3.6 : 3.4),
              1.5,
            );
            viralNode(e, x, z, D(e, a.dmg));
          },
        });
      shake(0.4);
      sfx.slam();
      num(e.pos.x, 7, e.pos.z, 'GOING VIRAL', '#ffd76a', 34);
      return true;
    },
  },
  cards: {
    hit(e, a) {
      const n = a.n + (e.rage ? 2 : 0);
      for (let i = 0; i < n; i++)
        L.timers.push({
          t: i * 0.13,
          f: () => {
            if (!e.dead)
              orb(e, e.yaw + (i - (n - 1) / 2) * 0.42, D(e, a.dmg), 7.2, 0, 1.7, 5.5, () => {
                const m = prop('card');
                m.scale.setScalar(1.4);
                return m;
              });
          },
        });
      sfx.horn();
      return true;
    },
  },
  desp: {
    init(e) {
      const hx = home.x,
        hz = home.z;
      let p = null;
      for (let k = 0; k < 40 && !p; k++) {
        const g = rnd(TAU),
          r = rnd(6.5, 9.5),
          cx = P.pos.x + Math.sin(g) * r,
          cz = P.pos.z + Math.cos(g) * r,
          l = Math.hypot(cx - hx, cz - hz);
        if (l < PLAZA - 3 && l > 4.5 && dist({ x: cx, z: cz }, e.pos) > 4.5 && open(cx, cz))
          p = { x: cx, z: cz };
      }
      if (!p) {
        const g = yawTo(home, P.pos) + Math.PI * 0.6;
        p = { x: hx + Math.sin(g) * 7, z: hz + Math.cos(g) * 7 };
      }
      const R = 2.7,
        tele = telegraph({ shape: 'circle', r: PLAZA + 0.5 }, hx, hz, 0),
        ring = new THREE.Mesh(
          new THREE.RingGeometry(R - 0.35, R, 48).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(0xffd35a).multiplyScalar(1.6),
            transparent: true,
            opacity: 0.95,
            side: 2,
            depthWrite: false,
          }),
        ),
        col = new THREE.Mesh(
          new THREE.CylinderGeometry(R, R, 16, 32, 1, true),
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(0xffe9a8).multiplyScalar(1.2),
            transparent: true,
            opacity: 0.35,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false,
            side: 2,
          }),
        );
      ring.position.set(p.x, 0.14, p.z);
      col.position.set(p.x, 8, p.z);
      ring.renderOrder = col.renderOrder = 3;
      scene.add(ring, col);
      const s = (e.ds = { t: 0, T: 3.6, p, r: R, tele });
      L.haz.push({
        end() {
          kill(tele);
          kill(ring);
          kill(col);
          goldScreen(0);
        },
        u() {
          col.material.opacity = 0.25 + 0.15 * Math.sin(G.t * 14);
          ring.scale.setScalar(1 + 0.05 * Math.sin(G.t * 10));
          return s.done || e.dead || e.ds !== s;
        },
      });
      goldScreen(0.4);
      banner('EVERYONE IS WATCHING', 'Get into the light', 3);
      sfx.horn();
      sfx.roar();
      shake(0.6);
    },
    run(e, dt, v) {
      const s = e.ds;
      s.t += dt;
      v.x = v.z = 0;
      const k = Math.min(1, s.t / s.T);
      s.tele.material.uniforms.p.value = k;
      goldScreen(0.35 + 0.4 * k + 0.08 * Math.sin(s.t * 14));
      if (Math.random() < 0.6)
        sparks(1, s.p.x + rnd(-s.r, s.r), 0.3, s.p.z + rnd(-s.r, s.r), 0xffd35a, { spd: 2, up: 3 });
      if (Math.random() < dt * 8) shake(0.08);
      if (k < 1) return false;
      const safe = dist(s.p, P.pos) < s.r + 0.2,
        { x, z } = e.pos;
      flash(x, 4, z, 0xffffff, 320);
      shake(1);
      slowmo(0.25, 0.6);
      ringFx(home.x, home.z, PLAZA, 0xffd35a, 0.9, 3);
      puff(120, home.x, 1, home.z, 0xffd76a, { spd: 14, up: 5, size: 1.4, life: 1, spread: 4 });
      sfx.boom?.(6);
      sfx.slam();
      if (P.st !== 'dead') {
        if (safe) num(P.pos.x, 3, P.pos.z, 'Safe!', '#ffd35a', 32);
        else {
          P.inv = 0;
          hurt(D(e, 40), e, 0, 18);
        }
      }
      s.done = 1;
      stun(e, 5);
      num(x, 7, z, 'Exhausted', '#ffd35a', 30);
      return true;
    },
  },
});
