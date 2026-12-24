// What the reworked enemies do beyond a plain swing: vanishing, breathing fire, throwing fists, tongues, webs and roots.
// Each entry of MOVE is { hit(e, a) } fired once at the strike (true skips the default blow) or { init, run } for a whole move.
import { V, THREE, scene, TAU, rnd, clamp, angd, dist, yawTo } from '../core/core.js';
import { puff, sparks, ringFx, sfx } from '../effects/fx.js';
import { P, L, shake } from '../core/state.js';
import { solid, open, los, mow } from '../world/world.js';
import { inside, flash } from '../combat/combat.js';
import { hurt } from '../player/player.js';
import { afflict } from '../combat/status.js';
import { num } from '../ui/ui.js';
import { pointOf } from '../animation/puppet.js';
import { MOVE } from './slimeWraith.js';
import { D, orb } from './foeAttacks.js';
import { stun } from './foeBrain.js';
import { warn, kill, furrow, jumping } from './bosses/mythic.js';

const v = V(),
  v2 = V(),
  safe = () => P.inv > 0 || P.parry > 0 || P.st === 'dead';
export function onEvent(f, name) {
  const p = f.g.position;
  if (name === 'scrape' || name === 'dig') {
    puff(8, p.x, 0.1, p.z, 0x7a5f42, { spd: 3, up: 2, size: 0.6, life: 0.4, grav: 6 });
    if (name === 'dig') sfx.cut();
  } else if (name === 'plant') {
    sfx.slam();
    puff(14, p.x, 0.15, p.z, 0x7fa04a, { spd: 3, up: 3, size: 0.6, life: 0.5 });
  } else if (name === 'step' && f.s * (f.rig0.view || 2) > 3) {
    puff(3, p.x, 0.08, p.z, 0xa58a62, { spd: 1, up: 0.6, size: 0.5, life: 0.35, power: 0.4 });
  }
}
/* a lane on the ground that burns for a while: the hound's trail */
function ember(x, z, r, dur) {
  let t = 0;
  L.haz.push({
    end() {},
    u(dt) {
      t += dt;
      if (Math.random() < dt * 20)
        puff(1, x + rnd(-r, r), 0.1, z + rnd(-r, r), Math.random() < 0.5 ? 0xff7a22 : 0xffc23a, {
          spd: 0.3,
          up: 2,
          size: 0.55,
          life: 0.45,
          power: 0.9,
        });
      if (!safe() && !jumping() && dist({ x, z }, P.pos) < r + 0.2) afflict('burn', 70 * dt);
      return t > dur;
    },
  });
}
const thinkers = {
  // gone halfway through the warning, and back behind the hero for the rest of it
  shaunt(e) {
    const f = e.f;
    if (e.wq < 0.5) {
      if (e.tele) e.tele.visible = false;
      if (e.wq > 0.3 && Math.random() < 0.4)
        puff(1, e.pos.x, 1.2, e.pos.z, 0xbfe4f0, {
          spd: 1,
          up: 1,
          size: 0.6,
          life: 0.5,
          power: 0.6,
        });
      e.gone = 0;
    } else if (!e.gone) {
      e.gone = 1;
      const y = P.yaw + Math.PI + rnd(-0.4, 0.4);
      let x = P.pos.x + Math.sin(y) * 1.9,
        z = P.pos.z + Math.cos(y) * 1.9;
      if (solid(x, z)) {
        x = P.pos.x - Math.sin(y) * 1.9;
        z = P.pos.z - Math.cos(y) * 1.9;
      }
      if (!solid(x, z)) {
        e.body.setTranslation({ x, y: e.off + 0.02, z }, true);
        e.pos.set(x, 0, z);
      }
      e.yaw = f.py = yawTo(e.pos, P.pos);
      puff(18, x, 1, z, 0xbfe4f0, { spd: 2, up: 2, size: 0.8, life: 0.6, power: 0.7 });
      sfx.dash();
      if (e.tele) e.tele.visible = true;
    }
  },
  dcage(e) {
    if (!e.cg) {
      const m = warn({ shape: 'circle', r: 2.6 }, P.pos.x, P.pos.z, 0, 2),
        c = (e.cg = { x: P.pos.x, z: P.pos.z, m });
      L.haz.push({
        end: () => kill(m),
        u() {
          const on = e.st === 'wind' && e.an === 'dcage' && !e.dead;
          if (e.wq < 0.55) {
            c.x += (P.pos.x - c.x) * 0.2;
            c.z += (P.pos.z - c.z) * 0.2;
          }
          m.position.x = c.x;
          m.position.z = c.z;
          m.material.uniforms.p.value = e.wq;
          return !on;
        },
      });
    }
  },
  dbramble(e) {
    if (e.bt) return;
    const O = [-0.36, 0, 0.36],
      T = (e.bt = O.map((o) =>
        warn({ shape: 'line', len: 14, w: 0.9 }, e.pos.x, e.pos.z, e.yaw + o, 2),
      ));
    L.haz.push({
      end: () => T.forEach(kill),
      u() {
        const on = e.st === 'wind' && e.an === 'dbramble' && !e.dead;
        T.forEach((t, i) => {
          t.rotation.y = e.yaw + O[i];
          t.position.x = e.pos.x;
          t.position.z = e.pos.z;
          t.material.uniforms.p.value = e.wq;
        });
        if (!on) e.bt = null;
        return !on;
      },
    });
  },
};
export function think(e, dt) {
  e.f.owner = e;
  if (e.st === 'wind') thinkers[e.an]?.(e, dt);
  else if (e.tele && !e.tele.visible) e.tele.visible = true;
  if (e.an !== 'dcage' || e.st === 'idle') e.cg = null;
  if (e.st === 'charge' && e.an === 'htrail') {
    if (!e.em || dist(e.em, e.pos) > 0.75) {
      e.em = { x: e.pos.x, z: e.pos.z };
      ember(e.pos.x, e.pos.z, 0.6, 3.2);
    }
  }
}
/* a part of an enemy that leaves it for a moment: Old Clay's fist */
const loose = (e, bone) => {
  const m = e.f.B[bone].m.clone();
  scene.add(m);
  m.scale.setScalar(e.f.s);
  return m;
};
Object.assign(MOVE, {
  dirt: {
    hit(e, a) {
      const { x, z } = e.pos;
      for (let i = 0; i < 5; i++) {
        const o = e.yaw + (i - 2) * 0.16;
        for (let k = 1; k < 5; k++)
          puff(3, x + Math.sin(o) * k, 0.5 + 0.12 * k, z + Math.cos(o) * k, 0x6b5138, {
            spd: 1.5,
            up: 1.6,
            size: 0.6,
            life: 0.55,
            grav: 7,
            power: 0.6,
          });
      }
      if (!safe() && inside(a, x, z, e.yaw, P.pos, 0.3)) {
        P.ail.slow = Math.max(P.ail.slow || 0, 1.1);
        num(P.pos.x, 2.8, P.pos.z, 'Eyes full of dirt', '#c9a878', 20);
      }
    },
  },
  wail: {
    hit(e) {
      sfx.roar();
      shake(0.25);
      for (let k = 1; k < 4; k++)
        L.timers.push({
          t: k * 0.07,
          f: () =>
            ringFx(
              e.pos.x + Math.sin(e.yaw) * k * 1.5,
              e.pos.z + Math.cos(e.yaw) * k * 1.5,
              0.8 + k * 0.6,
              0x9fe8ff,
              0.35,
              2,
            ),
        });
    },
  },
  // a stream of fire for a second and a half. The head turns after you, slowly
  breath: {
    init(e) {
      e.bh = { t: 0, n: 0 };
      sfx.roar();
    },
    run(e, dt, out) {
      const b = e.bh;
      b.t += dt;
      b.n -= dt;
      e.yaw += clamp(angd(e.yaw, yawTo(e.pos, P.pos)), -0.85 * dt, 0.85 * dt);
      out.x = out.z = 0;
      pointOf(e.f, 'jaw', [0, 0.05, 0.3], v);
      const s = e.atk.r;
      for (let i = 0; i < 3; i++) {
        const o = e.yaw + rnd(-0.3, 0.3),
          k = rnd(0.2, 1);
        puff(
          1,
          v.x + Math.sin(o) * s * k * 0.9,
          v.y * (1 - k * 0.75),
          v.z + Math.cos(o) * s * k * 0.9,
          [0xff5a14, 0xff9a2c, 0xffd35a][i],
          { spd: 1.4, up: 1.2, size: 0.5 + k * 0.9, life: 0.32, power: 1.2 },
        );
      }
      if (Math.random() < dt * 10) flash(v.x, 1.2, v.z, 0xff8a2a, 40);
      if (
        b.n <= 0 &&
        !safe() &&
        inside(e.atk, e.pos.x, e.pos.z, e.yaw, P.pos, 0.25) &&
        (dist(e.pos, P.pos) < 1.6 || los(e.pos, P.pos))
      ) {
        b.n = 0.34;
        hurt(D(e, e.atk.dmg), e, 0, 2);
        P.inv = Math.min(P.inv, 0.3); // the flames do not wait for you to get your breath back
      }
      return b.t > 1.45;
    },
  },
  screech: {
    hit(e, a) {
      ringFx(e.pos.x, e.pos.z, a.r, 0xd79aff, 0.35, 3);
      sfx.horn();
      if (!safe() && dist(e.pos, P.pos) < a.r + 0.3) {
        P.sta = Math.max(0, P.sta - 28);
        num(P.pos.x, 2.9, P.pos.z, 'Breath knocked out', '#d79aff', 20);
      }
    },
  },
  // five icicles, one after the other, each where you are about to be
  icefall: {
    hit(e, a) {
      for (let i = 0; i < 5; i++)
        L.timers.push({
          t: i * 0.26,
          f: () => {
            if (e.dead || P.st === 'dead') return;
            const x = P.pos.x + P.vx * 0.55 + rnd(-0.5, 0.5),
              z = P.pos.z + P.vz * 0.55 + rnd(-0.5, 0.5),
              r = 1.15,
              T = 0.72,
              m = warn({ shape: 'circle', r }, x, z, 0, 0),
              s = new THREE.Mesh(ICE.g, ICE.m);
            scene.add(s);
            let t = 0;
            L.haz.push({
              end() {
                kill(m);
                s.removeFromParent();
              },
              u(dt) {
                t += dt;
                const k = Math.min(1, t / T);
                m.material.uniforms.p.value = k;
                s.position.set(x, 9 * (1 - k * k) + 0.5, z);
                s.rotation.y += dt * 6;
                if (k < 1) return false;
                sfx.break();
                puff(12, x, 0.3, z, 0xd8f2ff, { spd: 4, up: 3, size: 0.5, life: 0.45 });
                sparks(8, x, 0.4, z, 0xbfe8ff, { spd: 7 });
                if (dist({ x, z }, P.pos) < r + 0.2) hurt(D(e, a.dmg), e, 0, 6);
                return true;
              },
            });
          },
        });
      sfx.swing();
      return true;
    },
  },
  zap: {
    hit(e, a) {
      flash(e.pos.x, 1.6, e.pos.z, 0xbfa8ff, 160);
      ringFx(e.pos.x, e.pos.z, a.r, 0xd8c8ff, 0.3, 3);
      for (let i = 0; i < 10; i++) {
        const o = (i / 10) * TAU + rnd(0.3);
        for (let k = 1; k < 5; k++)
          sparks(
            2,
            e.pos.x + Math.sin(o + rnd(-0.12, 0.12)) * k * 0.85,
            0.5,
            e.pos.z + Math.cos(o + rnd(-0.12, 0.12)) * k * 0.85,
            0xf4ecff,
            { spd: 3 },
          );
      }
      sfx.boom?.(1);
    },
  },
  cage: {
    hit(e, a) {
      const c = e.cg;
      if (!c) return true;
      const r = 2.6;
      sfx.slam();
      shake(0.25);
      for (let i = 0; i < 16; i++) {
        const o = (i / 16) * TAU;
        puff(
          3,
          c.x + Math.sin(o) * r * 0.9,
          0.2,
          c.z + Math.cos(o) * r * 0.9,
          i & 1 ? 0x6f8a3c : 0x7a6046,
          { spd: 0.8, up: 5, size: 0.6, life: 0.5, grav: 8 },
        );
      }
      mow(c.x, c.z, r);
      if (dist(c, P.pos) < r + 0.1 && !jumping()) hurt(D(e, a.dmg), e, 0, 2);
      return true;
    },
  },
  bramble: {
    hit(e, a) {
      for (const o of [-0.36, 0, 0.36])
        furrow(e, e.pos.x, e.pos.z, e.yaw + o, 14, D(e, a.dmg), {
          v: 7.5,
          col: 0x6f8a3c,
          spark: 0xa8c05a,
        });
      sfx.slam();
      return true;
    },
  },
  halo: {
    hit(e, a) {
      const n = 10,
        o = rnd(TAU);
      for (let i = 0; i < n; i++) orb(e, o + (i / n) * TAU, D(e, a.dmg), 5.6, 0, 0, 2.4);
      ringFx(e.pos.x, e.pos.z, 2, 0xffb04a, 0.3, 2);
      return true;
    },
  },
  // out and back along the same line. Parried, it goes home faster than it left
  fist: {
    hit(e, a) {
      const m = loose(e, 'fistR'),
        y = e.yaw,
        sx = Math.sin(y),
        sz = Math.cos(y);
      let t = 0,
        out = true,
        hitO = false,
        sent = false,
        d = 0.8;
      sfx.dash();
      L.haz.push({
        end: () => m.removeFromParent(),
        u(dt) {
          t += dt;
          const s = sent ? 26 : 17;
          d += (out ? s : -s) * dt;
          const x = e.pos.x + sx * d,
            z = e.pos.z + sz * d;
          m.position.set(x, 1.05, z);
          m.rotation.set(-Math.PI / 2, y, t * 16, 'YXZ');
          puff(1, x, 1, z, 0xc98a5a, { spd: 0.6, size: 0.5, life: 0.3, power: 0.4 });
          if (out && (d > a.len || solid(x, z))) {
            out = false;
            hitO = false;
          }
          if (!hitO && !sent && dist({ x, z }, P.pos) < 0.95) {
            hitO = true;
            if (P.parry > 0) {
              out = false;
              sent = true;
            }
            const st = e.st;
            hurt(D(e, a.dmg), e, 1, 10);
            if (sent && e.st === 'stun' && st !== 'stun') e.t = 0.35; // he is not hit yet: the fist is on its way
          }
          if (d > 0.7) return false;
          sparks(8, e.pos.x, 1.2, e.pos.z, 0xd9a27a, { spd: 5 });
          if (sent && !e.dead) {
            sfx.slam();
            stun(e, 2.4);
            num(e.pos.x, 3, e.pos.z, 'Own fist', '#ffd35a', 26);
          }
          return true;
        },
      });
      return true;
    },
  },
  buffet: {
    hit(e) {
      e.kn.set(-Math.sin(e.yaw) * 13, 0, -Math.cos(e.yaw) * 13);
    },
  },
  // out, stuck, and in. The hero comes with it, unless he parried: then the toad does
  tongue: {
    hit(e, a) {
      const m = new THREE.Mesh(e.f.B.tongue.m.geometry, e.f.m),
        y = e.yaw;
      scene.add(m);
      let t = 0,
        got = false,
        done = false;
      sfx.dash();
      L.haz.push({
        end: () => m.removeFromParent(),
        u(dt) {
          t += dt;
          const k = t < 0.09 ? t / 0.09 : Math.max(0, 1 - (t - 0.16) / 0.3),
            l = a.len * k;
          pointOf(e.f, 'head', [0, -0.06, 0.24], v2);
          m.position.copy(v2);
          m.rotation.set(0.05, y, 0, 'YXZ');
          m.scale.set(0.8 * e.f.s, 0.8 * e.f.s, Math.max(0.05, l / 0.33));
          if (!done && t > 0.06) {
            done = true;
            if (inside(a, e.pos.x, e.pos.z, y, P.pos, 0.35) && P.st !== 'dead') {
              const par = P.parry > 0,
                free = P.inv > 0;
              hurt(D(e, a.dmg), e, 1, 0);
              if (par) e.kn.set(Math.sin(y) * 17, 0, Math.cos(y) * 17);
              else got = !free;
            }
          }
          if (got && t > 0.14 && t < 0.42) {
            const d = dist(e.pos, P.pos);
            if (d > 1.5) P.kn.set(-Math.sin(y) * 21, 0, -Math.cos(y) * 21);
          }
          return t > 0.5 || e.dead;
        },
      });
      return true;
    },
  },
  web: {
    hit(e) {
      const x = P.pos.x + P.vx * 0.35,
        z = P.pos.z + P.vz * 0.35,
        r = 2.1,
        T = 0.62,
        m = warn({ shape: 'circle', r }, x, z, 0, 0),
        w = new THREE.Mesh(WEB.g, WEB.m);
      w.position.set(x, 0.08, z);
      w.rotation.y = rnd(TAU);
      w.visible = false;
      scene.add(w);
      sfx.shot();
      let t = 0;
      L.haz.push({
        end() {
          kill(m);
          w.removeFromParent();
        },
        u(dt) {
          t += dt;
          if (t < T) {
            const k = t / T;
            m.material.uniforms.p.value = k;
            puff(
              1,
              e.pos.x + (x - e.pos.x) * k,
              1 + 2 * Math.sin(k * Math.PI),
              e.pos.z + (z - e.pos.z) * k,
              0xe8f8ff,
              { spd: 0.2, size: 0.4, life: 0.3 },
            );
            return false;
          }
          m.visible = false;
          w.visible = true;
          w.scale.setScalar(r * Math.min(1, (t - T) * 9) * Math.min(1, (T + 4.6 - t) * 3));
          if (!safe() && !jumping() && dist({ x, z }, P.pos) < r) {
            P.ail.slow = Math.max(P.ail.slow || 0, 0.3);
            afflict('frost', 22 * dt);
          }
          return t > T + 4.6;
        },
      });
      return true;
    },
  },
  // loud enough to push. Anything near it takes heart
  roar: {
    hit(e, a) {
      sfx.roar();
      shake(0.6);
      for (let k = 1; k < 5; k++)
        L.timers.push({
          t: k * 0.06,
          f: () =>
            ringFx(
              e.pos.x + Math.sin(e.yaw) * k * 1.3,
              e.pos.z + Math.cos(e.yaw) * k * 1.3,
              1 + k * 0.7,
              0xcfe08a,
              0.4,
              2,
            ),
        });
      for (const o of L.enemies) if (o !== e && !o.boss && dist(o.pos, e.pos) < 9) o.bf = 5;
      if (!safe() && inside(a, e.pos.x, e.pos.z, e.yaw, P.pos, 0.3))
        P.kn.set(Math.sin(e.yaw) * 20, 0, Math.cos(e.yaw) * 20);
    },
  },
  // the shell slides at you, turns off walls, and runs down
  spin: {
    init(e) {
      e.sp0 = { t: 0, y: yawTo(e.pos, P.pos), n: 0 };
      sfx.roar();
    },
    run(e, dt, out) {
      const b = e.sp0;
      b.t += dt;
      b.n -= dt;
      const s = Math.min(9.5, b.t * 14) * (b.t > 1.8 ? Math.max(0, 1 - (b.t - 1.8) / 0.7) : 1);
      b.y += clamp(angd(b.y, yawTo(e.pos, P.pos)), -1.1 * dt, 1.1 * dt);
      const nx = e.pos.x + Math.sin(b.y) * 1.9,
        nz = e.pos.z + Math.cos(b.y) * 1.9;
      if (solid(nx, nz)) {
        const a = open(nx, e.pos.z) ? -b.y + Math.PI : -b.y;
        b.y = a;
        shake(0.3);
        sfx.slam();
        puff(12, nx, 0.6, nz, 0xcfc2a4, { spd: 4, up: 2, size: 0.9, life: 0.5, power: 0.4 });
      }
      out.x = Math.sin(b.y) * s;
      out.z = Math.cos(b.y) * s;
      puff(1, e.pos.x + rnd(-1, 1), 0.15, e.pos.z + rnd(-1, 1), 0xbfa780, {
        spd: 2,
        up: 1,
        size: 0.8,
        life: 0.4,
        power: 0.4,
      });
      if (b.n <= 0 && dist(e.pos, P.pos) < 1.75 && P.st !== 'dead') {
        b.n = 0.8;
        hurt(D(e, e.atk.dmg), e, 0, 16);
      }
      return b.t > 2.5;
    },
  },
  bolts: {
    hit(e, a) {
      for (let i = 0; i < 3; i++)
        L.timers.push({
          t: i * 0.24,
          f: () => {
            if (!e.dead && P.st !== 'dead') {
              sfx.cut();
              orb(e, yawTo(e.pos, P.pos), D(e, a.dmg), 17, 2);
            }
          },
        });
      return true;
    },
  },
  // rolled up, it bounces. Parried, it goes back over its friends
  roll: {
    init(e) {
      e.rl = { t: 0, y: e.yaw, hit: 0, n: 0 };
      sfx.dash();
    },
    run(e, dt, out) {
      const b = e.rl;
      b.t += dt;
      const s = 10.5 * (b.t > 0.95 ? Math.max(0.2, 1 - (b.t - 0.95) * 2) : 1),
        nx = e.pos.x + Math.sin(b.y) * 0.7,
        nz = e.pos.z + Math.cos(b.y) * 0.7;
      if (solid(nx, nz) && b.n < 3) {
        b.n++;
        b.y = open(nx, e.pos.z) ? Math.PI - b.y : -b.y;
        puff(6, nx, 0.4, nz, 0x9db55a, { spd: 3, up: 2, size: 0.4, life: 0.4 });
        sfx.pop?.();
      }
      e.yaw = b.y;
      out.x = Math.sin(b.y) * s;
      out.z = Math.cos(b.y) * s;
      if (Math.random() < 0.5)
        puff(1, e.pos.x, 0.1, e.pos.z, 0xb59a6c, {
          spd: 0.8,
          up: 0.8,
          size: 0.4,
          life: 0.3,
          power: 0.4,
        });
      if (!b.hit && dist(e.pos, P.pos) < e.r + 0.62) {
        b.hit = 1;
        hurt(D(e, e.atk.dmg), e, 1, 6);
        if (e.st === 'stun') return false;
      }
      return b.t > 1.25;
    },
  },
});
/* the few shapes these need. Same material types as the game's other effects, so nothing new is compiled during a fight */
const ICE = {
    g: new THREE.ConeGeometry(0.24, 1.5, 5).rotateX(Math.PI),
    m: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xbfe8ff).multiplyScalar(1.15) }),
  },
  WEB = (() => {
    const p = [],
      n = 9,
      R = (i, r) => [
        Math.sin((i / n) * TAU) * r * (1 + 0.12 * Math.sin(i * 2.3)),
        Math.cos((i / n) * TAU) * r * (1 + 0.12 * Math.sin(i * 2.3)),
      ],
      strip = (a, b, w) => {
        const dx = b[0] - a[0],
          dz = b[1] - a[1],
          l = Math.hypot(dx, dz) || 1,
          x = (-dz / l) * w,
          z = (dx / l) * w,
          A = [a[0] + x, a[1] + z],
          B = [a[0] - x, a[1] - z],
          C = [b[0] + x, b[1] + z],
          E = [b[0] - x, b[1] - z];
        for (const q of [A, B, C, B, E, C]) p.push(q[0], 0, q[1]);
      };
    for (let i = 0; i < n; i++) {
      strip([0, 0], R(i, 1), 0.014);
      for (const r of [0.28, 0.52, 0.76, 0.97]) strip(R(i, r), R(i + 1, r * 0.98), 0.01);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        p.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
    return { g, m: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdff4ff) }) };
  })();
