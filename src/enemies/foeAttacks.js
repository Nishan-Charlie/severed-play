// Attacks as they land: warning time, strike(), and the hazards they leave (fire pillars, lines, rings, waves, orbs, lobs, puddles).
import {
  THREE,
  scene,
  TAU,
  rnd,
  pickOne,
  clamp,
  angd,
  dist,
  yawTo,
  RED,
  toon,
  mesh,
} from '../core/core.js';
import { ARROW } from '../animation/models.js';
import { puff, sparks, arcFx, cutFx, ringFx, telegraph, kill, sfx } from '../effects/fx.js';
import { P, L, shake, hitstop } from '../core/state.js';
import { dev } from '../core/dev.js';
import { solid, los, groundAt, props, breakProp, blast, mow, PLAZA, home } from '../world/world.js';
import { inside, flash, shoot, auto, ride, thrown, damage, die } from '../combat/combat.js';
import { hurt, parried } from '../player/player.js';
import { num } from '../ui/ui.js';
import { afflict } from '../combat/status.js';
import { MOVE } from './slimeWraith.js';
import { untele, spawn } from './foeBrain.js';

/* parryable: gold warning. Everything else (heavy specials, leaps, ground fire) is red: dodge it */
const pryA = (a) => pry(a),
  pry = (a) =>
    a.dmg > 0 &&
    !a.np &&
    !!(a.shape || a.shot || ['orbs', 'fan', 'stars', 'souls', 'chat', 'cards'].includes(a.kind));
const D = (e, n) => Math.round(n * (e.dmgX || 1) * (e.bf > 0 ? 1.15 : 1));
const seen = (x, z, fly) => fly || dist({ x, z }, P.pos) < 1.6 || los({ x, z }, P.pos);
function strike(e) {
  const a = e.atk;
  let { x, z } = e.pos;
  untele(e);
  e.st = 'act';
  e.t = 0;
  const col = e.fxc || 0xff6a34,
    X = MOVE[a.x];
  if (X?.run) {
    e.st = 'xact';
    e.t = 0;
    e.xs = 0;
    X.init?.(e, a);
    return;
  }
  if (X?.hit?.(e, a)) return;
  if (a.charge) {
    e.st = 'charge';
    e.chOn = 0;
    sfx.dash();
    return;
  }
  if (a.shot) {
    sfx.cut();
    orb(e, e.yaw, D(e, a.dmg), a.shot, 2);
    return;
  }
  if (a.boom) {
    const r = a.r;
    burstFx(x, z, r);
    if (dist(e.pos, P.pos) < r + 0.3) hurt(D(e, a.dmg), e, 0, 12);
    for (const o of [...L.enemies])
      if (o !== e && !o.boss && dist(o.pos, e.pos) < r) damage(o, 30, { raw: 1 });
    e.hp = 0;
    if (!e.dead) die(e);
    return;
  }
  if (a.kind === 'mend') {
    const l = L.enemies.filter(
      (o) => o !== e && !o.boss && o.hp < o.max && dist(o.pos, e.pos) < 11,
    );
    for (const o of l) {
      o.hp = Math.min(o.max, o.hp + o.max * 0.3);
      num(o.pos.x, 2.4 * o.f.s, o.pos.z, 'Mended', '#d79aff', 18);
      puff(14, o.pos.x, 1, o.pos.z, 0xc48aff, { up: 4, size: 0.7, power: 0.7 });
    }
    ringFx(x, z, 11, 0xc48aff, 0.6);
    sfx.pick();
    return;
  }
  if (a.shape) {
    sfx.swing();
    if (a.ahead) {
      x += Math.sin(e.yaw) * a.ahead;
      z += Math.cos(e.yaw) * a.ahead;
    }
    dev.shape?.(a, x, z, e.yaw, 'foe');
    if (a.shape === 'line') {
      const L_ = a.len;
      for (let i = 1; i < 6; i++)
        sparks(
          a.heavy ? 8 : 2,
          x + (Math.sin(e.yaw) * L_ * i) / 6,
          0.1,
          z + (Math.cos(e.yaw) * L_ * i) / 6,
          col,
          { spd: 6, up: 1 },
        );
      cutFx(
        x + (Math.sin(e.yaw) * L_) / 2,
        a.heavy ? 0.25 : 1.1,
        z + (Math.cos(e.yaw) * L_) / 2,
        L_,
        col,
        e.yaw,
        0,
        0.28,
      );
    } else if (!a.ahead && a.sw !== 'c')
      // a scream or a burst is not a cut
      arcFx(x, e.boss ? 1.6 : 1.1, z, e.yaw, a.r, Math.min(a.a || 6.2, 6.2), col, {
        flip: a.sw === 'b' ? 1 : -1,
        life: 0.3,
      });
    if (a.heavy) {
      const k = a.ahead ? 0 : 3;
      sfx.slam();
      shake(0.4);
      blast(x + Math.sin(e.yaw) * k, z + Math.cos(e.yaw) * k, 3.5, 7);
      puff(24, x + Math.sin(e.yaw) * k, 0.2, z + Math.cos(e.yaw) * k, 0xcdb58a, {
        spd: 7,
        up: 2,
        size: 1.2,
        power: 0.4,
      });
      if (a.ring) ringHaz(x, z, e, a.ring, D(e, 12));
    }
    if (inside(a, x, z, e.yaw, P.pos, 0.4) && seen(e.pos.x, e.pos.z, e.fly))
      hurt(D(e, a.dmg), e, a.np ? 0 : 1, a.kn);
    for (const p of [...props])
      if (!p.pillar && inside(a, x, z, e.yaw, p, 0.4))
        breakProp(p, { x: Math.sin(e.yaw), z: Math.cos(e.yaw) });
    mow(x, z, a.r || a.len, (u, v) => inside(a, x, z, e.yaw, { x: u, z: v }, 0));
    return;
  }
  if (a.kind === 'leap') dev.shape?.({ shape: 'circle', r: a.r }, x, z, 0, 'foe');
  if (a.kind === 'leap' && a.small) {
    sfx.hit();
    puff(16, x, 0.2, z, 0x9ccc3a, { spd: 4, up: 1.5, size: 0.8, power: 0.5 });
    ringFx(x, z, a.r, 0x9ccc3a, 0.3);
    if (dist(e.pos, P.pos) < a.r + 0.3) hurt(D(e, a.dmg), e, 0, 8);
    return;
  }
  if (a.kind === 'leap') {
    sfx.slam();
    shake(0.8);
    hitstop(0.04);
    blast(x, z, 6, 12);
    puff(50, x, 0.3, z, 0xcdb58a, { spd: 9, up: 2, size: 1.3, power: 0.4 });
    flash(x, 2, z, RED, 140);
    if (dist(e.pos, P.pos) < a.r + 0.3) hurt(D(e, a.dmg), e, 0, 14);
    ringHaz(x, z, e, a.ring || 15, D(e, a.ring ? 10 : 17));
  }
  if (a.kind === 'orbs') e.shots = a.n;
  if (a.kind === 'pyre')
    for (let i = 0; i < (e.elite ? 3 : 1); i++)
      pillarFire(
        P.pos.x + (i ? rnd(-3, 3) : P.vx * 0.25),
        P.pos.z + (i ? rnd(-3, 3) : P.vz * 0.25),
        1.9,
        1,
        D(e, a.dmg),
        e,
      );
  if (a.kind === 'rain') {
    for (let i = 0; i < 9; i++)
      pillarFire(
        P.pos.x + (i ? rnd(-8, 8) : 0),
        P.pos.z + (i ? rnd(-8, 8) : 0),
        2.1,
        0.95 + i * 0.14,
        D(e, a.dmg),
        e,
      );
    sfx.shot();
  }
  if (a.kind === 'waves') {
    sfx.swing();
    for (const o of [-0.38, 0, 0.38]) waveHaz(x, z, e.yaw + o, 13, D(e, a.dmg), e);
  }
  if (a.kind === 'fan') {
    const n = e.rage ? 9 : 7;
    for (let i = 0; i < n; i++) orb(e, e.yaw + (i - (n - 1) / 2) * 0.24, D(e, a.dmg), 9.5);
  }
  if (a.kind === 'thorns') {
    for (let i = 0; i < 3; i++)
      L.timers.push({
        t: i * 0.38,
        f: () => {
          if (!e.dead)
            lineHaz(e.pos.x, e.pos.z, yawTo(e.pos, P.pos), 17, 1.9, 0.85, D(e, a.dmg), e);
        },
      });
  }
  if (a.kind === 'lob')
    for (let i = 0; i < (a.n || 1); i++)
      i
        ? L.timers.push({
            t: i * 0.38,
            f: () => {
              if (!e.dead) lob(e, D(e, a.dmg), a.big);
            },
          })
        : lob(e, D(e, a.dmg), a.big);
  if (a.kind === 'patch')
    patchHaz(
      P.pos.x + P.vx * 0.3,
      P.pos.z + P.vz * 0.3,
      a.r,
      0.9,
      4.5,
      a.fire ? 'burn' : 'curse',
      a.fire ? 0xff8a28 : 0xa468e0,
    );
  if (a.kind === 'stars') {
    sfx.cut();
    for (const o of [-0.2, 0, 0.2]) orb(e, yawTo(e.pos, P.pos) + o, D(e, a.dmg), 15, 1);
  }
  if (a.kind === 'blink') {
    puff(40, x, 1.2, z, 0xb8ff5a, { spd: 4, up: 3, size: 1.1 });
    sfx.dash();
    const y = yawTo(P.pos, e.pos) + rnd(1.6, 4.6),
      r = 3;
    let nx = P.pos.x + Math.sin(y) * r,
      nz = P.pos.z + Math.cos(y) * r;
    const l = Math.hypot(nx - home.x, nz - home.z);
    if (l > PLAZA - 2) {
      nx = home.x + ((nx - home.x) * (PLAZA - 2)) / l;
      nz = home.z + ((nz - home.z) * (PLAZA - 2)) / l;
    }
    e.body.setTranslation({ x: nx, y: e.off + 0.02, z: nz }, true);
    e.pos.set(nx, 0, nz);
    puff(40, nx, 1.2, nz, 0xb8ff5a, { spd: 4, up: 3, size: 1.1 });
    ringFx(nx, nz, 3, 0xb8ff5a);
  }
  if (a.kind === 'summon' && L.enemies.length < 4)
    for (const s of [-1, 1])
      spawn(
        pickOne(['grunt', 'spear', 'bomber']),
        home.x + clamp(x - home.x + s * 3, -9, 9),
        home.z + clamp(z - home.z + 2, -9, 9),
      );
}
const burstFx = (x, z, r) => {
  sfx.boom(1);
  puff(40, x, 0.8, z, 0x9ccc3a, { spd: 7, up: 4, size: 1.3, life: 0.8, power: 0.7 });
  sparks(20, x, 0.8, z, 0xe8903a, { spd: 12 });
  ringFx(x, z, r, 0x9ccc3a);
  shake(0.3);
  blast(x, z, r, 8);
  mow(x, z, r);
};
/* hazards */
export function pillarFire(x, z, r, delay, dmg, e) {
  const tele = telegraph({ shape: 'circle', r }, x, z, 0);
  let t = 0;
  L.haz.push({
    end() {
      kill(tele);
    },
    u(dt) {
      t += dt;
      tele.material.uniforms.p.value = t / delay;
      if (t < delay) return false;
      puff(30, x, 0.2, z, 0xff6a20, { spd: 2.4, up: 10, size: 1.2, life: 0.6, spread: r * 0.45 });
      sparks(14, x, 0.2, z, 0xffa040, { spd: 6, up: 2 });
      flash(x, 1.6, z, 0xff6a20, 60);
      ringFx(x, z, r, RED);
      sfx.hit();
      mow(x, z, r);
      if (dist({ x, z }, P.pos) < r + 0.25) hurt(dmg, e, 0);
      return true;
    },
  });
}
function lineHaz(x, z, yaw, len, w, delay, dmg, e) {
  const s = { shape: 'line', len, w },
    tele = telegraph(s, x, z, yaw);
  let t = 0;
  L.haz.push({
    end() {
      kill(tele);
    },
    u(dt) {
      t += dt;
      tele.material.uniforms.p.value = t / delay;
      if (t < delay) return false;
      for (let i = 1; i < 14; i++) {
        const a = x + (Math.sin(yaw) * len * i) / 14,
          b = z + (Math.cos(yaw) * len * i) / 14;
        puff(4, a, 0.3, b, 0x7fb04a, { spd: 1.5, up: 6, size: 0.8, life: 0.5 });
        for (const o of [-0.4, 0.4])
          cutFx(
            a + o * Math.cos(yaw),
            0.8,
            b - o * Math.sin(yaw),
            1.9,
            0x9fd05a,
            yaw + rnd(-0.4, 0.4),
            -1.2,
            0.35,
          );
      }
      sfx.slam();
      shake(0.3);
      if (inside(s, x, z, yaw, P.pos, 0.3)) hurt(dmg, e, 0);
      return true;
    },
  });
}
function ringHaz(x, z, e, max, dmg) {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.028, 6, 72).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.5, 0.15) }),
  );
  m.position.set(x, 0.25, z);
  scene.add(m);
  let r = 1.6,
    done = false;
  L.haz.push({
    end() {
      kill(m);
    },
    u(dt) {
      r += 10 * dt;
      m.scale.set(r, 3, r);
      if (!done && Math.abs(dist({ x, z }, P.pos) - r) < 0.5) {
        done = true;
        if (los({ x, z }, P.pos)) hurt(dmg, e, 0);
      }
      return r > max;
    },
  });
}
function waveHaz(x, z, yaw, v, dmg, e) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(1.35, 1.9, 24, 1, -Math.PI / 2 - 1.1, 2.2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.5, 0.15), side: 2 }),
  );
  m.position.set(x, groundAt(x, z) + 0.8, z);
  m.rotation.y = yaw;
  scene.add(m);
  const follow = ride(m.position);
  let t = 0,
    h = false;
  L.haz.push({
    end() {
      kill(m);
    },
    u(dt) {
      t += dt;
      m.position.x += Math.sin(yaw) * v * dt;
      m.position.z += Math.cos(yaw) * v * dt;
      follow(dt);
      puff(1, m.position.x, m.position.y - 0.4, m.position.z, RED, {
        size: 0.6,
        life: 0.35,
        spread: 0.8,
      });
      if (!h && dist(P.pos, m.position) < 1.7) {
        h = true;
        hurt(dmg, e, 0);
      }
      return t > 1.8 || solid(m.position.x, m.position.z);
    },
  });
}
function orb(e, yaw, dmg, v = 10.5, star, hm = 0, life = 3, mk) {
  const m = mk
    ? mk()
    : star === 2
      ? shaft()
      : star
        ? thrown('star', 1.1)
        : new THREE.Mesh(
            new THREE.IcosahedronGeometry(0.25, 1),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(
                e.type === 'witch' ? 0x9fe04a : e.fxc || 0xff8a2a,
              ).multiplyScalar(1.7),
            }),
          );
  m.position.set(e.pos.x + Math.sin(yaw) * 0.6, 0, e.pos.z + Math.cos(yaw) * 0.6);
  m.position.y = groundAt(m.position.x, m.position.z) + 1.15;
  m.rotation.y = yaw;
  scene.add(m);
  const follow = ride(m.position);
  sfx.shot();
  let t = 0;
  const c =
    star === 2
      ? 0xa8e4ff
      : e.type === 'hexer'
        ? 0xc48aff
        : e.type === 'witch'
          ? 0x9fe04a
          : e.fxc || 0xff8030;
  L.haz.push({
    end() {
      star || mk ? m.removeFromParent() : kill(m);
    },
    u(dt) {
      t += dt;
      if (hm) {
        yaw += clamp(angd(yaw, yawTo(m.position, P.pos)), -hm * dt, hm * dt);
        m.rotation.y = yaw;
      }
      const q = m.position;
      q.x += Math.sin(yaw) * v * dt;
      q.z += Math.cos(yaw) * v * dt;
      follow(dt);
      puff(1, q.x, q.y, q.z, c, { spd: 0.5, up: 0.4, size: 0.55, life: 0.35 });
      const pop = () => {
        sparks(10, q.x, q.y, q.z, c, { spd: 7 });
        return true;
      };
      if (dist(P.pos, q) < 0.7) {
        if (P.parry > 0) {
          parried(null);
          const y = e.dead ? yaw + Math.PI : yawTo(q, e.pos);
          auto(() =>
            shoot({
              x: q.x,
              z: q.z,
              yaw: y,
              home: 5,
              v: 24,
              life: 1.2,
              r: 0.5,
              dmg: 30,
              color: P.hero.color,
              size: 0.28,
              opts: { big: 1 },
            }),
          );
          return true;
        }
        if (P.inv > 0) hurt(0, e, 0);
        else {
          hurt(dmg, e, 0);
          return pop();
        }
      }
      const p = props.find((p) => !p.pillar && dist(p, q) < p.r + 0.2);
      if (star === 1) m.rotation.y += 26 * dt;
      if (p) {
        breakProp(p);
        return pop();
      }
      return solid(q.x, q.z) ? pop() : t > life;
    },
  });
}
const ag = ARROW(),
  am = toon(0xffffff, { vertexColors: true }),
  shaft = () => {
    const m = mesh(ag, am);
    m.scale.setScalar(1.3);
    return m;
  };
function lob(e, dmg, big) {
  const RR = big ? 3.2 : 2.3,
    m = new THREE.Mesh(
      big ? new THREE.DodecahedronGeometry(0.75) : new THREE.SphereGeometry(0.24, 12, 10),
      big ? toon(0xa59c8c) : new THREE.MeshBasicMaterial({ color: 0x33303c }),
    );
  scene.add(m);
  const a = e.pos.clone(),
    b = { x: P.pos.x + P.vx * 0.4, z: P.pos.z + P.vz * 0.4 },
    T = 1.05;
  let t = 0;
  const tele = telegraph({ shape: 'circle', r: RR }, b.x, b.z, 0);
  sfx.roll();
  L.haz.push({
    end() {
      kill(m);
      kill(tele);
    },
    u(dt) {
      t += dt;
      const k = Math.min(1, t / T);
      m.position.set(
        a.x + (b.x - a.x) * k,
        1.4 * (1 - k) + Math.sin(k * Math.PI) * 4.2 + 0.2,
        a.z + (b.z - a.z) * k,
      );
      sparks(1, m.position.x, m.position.y + 0.25, m.position.z, 0xffd060, { spd: 2 });
      tele.material.uniforms.p.value = k;
      if (k < 1) return false;
      puff(30, b.x, 0.4, b.z, 0xff8a30, { spd: 6, up: 5, size: 1.3, life: 0.5 });
      sparks(24, b.x, 0.4, b.z, 0xffc060, { spd: 12 });
      ringFx(b.x, b.z, RR, RED);
      flash(b.x, 1.5, b.z, 0xff8a30, 90);
      sfx.boom(1);
      shake(0.25);
      blast(b.x, b.z, 3, 8);
      mow(b.x, b.z, RR);
      if (dist(b, P.pos) < RR + 0.2 && los(b, P.pos)) hurt(dmg, e, 0, 11);
      return true;
    },
  });
}
function patchHaz(x, z, r, delay, dur, k, col) {
  const tele = telegraph({ shape: 'circle', r }, x, z, 0),
    ring = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.88, r, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(col).multiplyScalar(1.4),
        transparent: true,
        opacity: 0.8,
        side: 2,
        depthWrite: false,
      }),
    );
  ring.position.set(x, 0.09, z);
  ring.visible = false;
  scene.add(ring);
  let t = 0;
  L.haz.push({
    end() {
      kill(tele);
      kill(ring);
    },
    u(dt) {
      t += dt;
      if (t < delay) {
        tele.material.uniforms.p.value = t / delay;
        return false;
      }
      tele.visible = false;
      ring.visible = true;
      ring.material.opacity = Math.min(0.8, (delay + dur - t) * 0.8);
      if (Math.random() < dt * 14) {
        const a = rnd(TAU),
          d = Math.sqrt(Math.random()) * r;
        puff(1, x + Math.sin(a) * d, 0.15, z + Math.cos(a) * d, col, {
          up: 2.2,
          size: 0.5,
          life: 0.6,
          power: 0.6,
        });
      }
      if (P.st !== 'dead' && dist({ x, z }, P.pos) < r) afflict(k, 40 * dt);
      return t > delay + dur;
    },
  });
}

export { ringHaz, D, patchHaz, orb, pryA, pry, strike };
