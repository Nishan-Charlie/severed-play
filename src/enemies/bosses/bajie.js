// Zhu Bajie, the drunken marshal of a farm he has eaten. "The belly lies, the feet do not": his body sways one way and the
// blow comes from the other, but it always follows the stamp of his front foot by a third of a second.
// Drunk: The Stumble, Field Sweep, Nine-Tooth Slam (blue), Belly Rush, Wallow Grab, Lazy Feint. At half health he sobers up:
// the stamp goes quiet (dust, no sound), Field Sweep comes back the other way, and the ground cracks before the slam.
import { V, rnd, clamp, angd, dist, yawTo } from '../../core/core.js';
import { random } from '../../core/random.js';
import { puff, sparks, ringFx, sfx } from '../../effects/fx.js';
import { G, P, L, shake } from '../../core/state.js';
import { bus } from '../../core/events.js';
import { solid, mow } from '../../world/world.js';
import { bounds } from '../../world/stage.js';
import { hurt } from '../../player/player.js';
import { num, banner } from '../../ui/ui.js';
import { puppet, pointOf } from '../../animation/puppet.js';
import { BAJIE } from '../../animation/clips/bajie.js';
import { ATK, TYPES } from '../foeData.js';
import { MOVE } from '../slimeWraith.js';
import { D } from '../foeAttacks.js';
import { begin, stun, untele } from '../foeBrain.js';
import { warn, kill, furrow, mire, heavyAt, crash, drive, MUD } from './mythic.js';

const v = V();
Object.assign(ATK, {
  bstumble: {
    shape: 'arc',
    r: 4.4,
    a: 2.2,
    wind: 1.05,
    rec: 0.95,
    dmg: 17,
    sw: 'h',
    near: 4.4,
    step: 2.4,
    kn: 13,
    nolist: 1,
  },
  bsweep: {
    shape: 'arc',
    r: 5,
    a: 3.84,
    wind: 1.15,
    rec: 0.95,
    dmg: 21,
    sw: 'h',
    near: 5,
    kn: 15,
    nolist: 1,
  },
  bsweep1: {
    shape: 'arc',
    r: 5,
    a: 3.84,
    wind: 1.0,
    rec: 0.02,
    dmg: 19,
    sw: 'h',
    near: 5,
    next: 'bsweep2',
    nolist: 1,
  },
  bsweep2: {
    shape: 'arc',
    r: 5.2,
    a: 3.84,
    wind: 0.45,
    rec: 1.15,
    dmg: 21,
    sw: 'b',
    step: 3,
    kn: 15,
    nolist: 1,
  },
  bslam: {
    kind: 'nine',
    jump: 1,
    wind: 1.25,
    rec: 1.8,
    dmg: 18,
    sw: 'v',
    near: 15,
    min: 2.5,
    np: 1,
    x: 'nine',
    cdn: 6,
    nolist: 1,
  },
  brush: {
    shape: 'line',
    len: 9.5,
    w: 2.3,
    wind: 0.95,
    rec: 1.3,
    dmg: 24,
    sw: 'c',
    near: 14,
    min: 4.5,
    np: 1,
    x: 'belly',
    cdn: 5,
    nolist: 1,
  },
  bwallow: {
    kind: 'leap',
    r: 2.3,
    hgt: 2.6,
    rng: 6.5,
    wind: 1.35,
    rec: 1.95,
    dmg: 20,
    sw: 'v',
    near: 8,
    min: 2.6,
    track: 1,
    np: 1,
    x: 'hug',
    cdn: 7,
    nolist: 1,
  },
  byawn: {
    kind: 'yawn',
    wind: 1.4,
    rec: 0.35,
    dmg: 0,
    sw: 'c',
    near: 9,
    x: 'yawn',
    cdn: 10,
    nolist: 1,
  },
  bjab: {
    shape: 'line',
    len: 4.6,
    w: 1.2,
    wind: 0.36,
    rec: 0.6,
    dmg: 14,
    sw: 't',
    near: 4.6,
    kn: 18,
    nolist: 1,
  },
});
// the clip each attack plays
const CLIP = {
  bstumble: 'stumble',
  bsweep: 'sweep',
  bsweep1: 'sweep',
  bsweep2: 'sweep2',
  bslam: 'slam',
  brush: 'rush',
  bwallow: 'wallow',
  byawn: 'yawn',
  bjab: 'jab',
};
for (const [a, c] of Object.entries(CLIP)) BAJIE.clips[a] = BAJIE.clips[c];

const NINE = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => i * 0.2),
  LEN = 13;
Object.assign(MOVE, {
  nine: {
    hit(e, a) {
      const { x, z } = e.pos,
        fx = x + Math.sin(e.yaw) * 1.6,
        fz = z + Math.cos(e.yaw) * 1.6;
      sfx.slam();
      shake(0.55);
      puff(30, fx, 0.2, fz, MUD, { spd: 5, up: 5, size: 1, life: 0.7, grav: 10, power: 0.6 });
      for (const o of NINE) furrow(e, x, z, e.yaw + o, LEN, D(e, a.dmg));
      return true;
    },
  },
  // belly first, and one change of mind halfway. A tree, a cart or a millstone ends it early
  belly: {
    init(e) {
      e.br = { d: 0, turn: 0, hit: 0, t: 0 };
      sfx.dash();
    },
    run(e, dt, out) {
      const b = e.br;
      b.t += dt;
      const s = Math.min(15, 5 + b.t * 34);
      if (!b.turn && b.d > 4.6) {
        b.turn = 1;
        e.yaw += clamp(angd(e.yaw, yawTo(e.pos, P.pos)), -1.15, 1.15);
        sfx.dash();
        puff(16, e.pos.x, 0.2, e.pos.z, MUD, { spd: 5, up: 2, size: 0.9, life: 0.5, power: 0.5 });
      }
      out.x = Math.sin(e.yaw) * s;
      out.z = Math.cos(e.yaw) * s;
      b.d += s * dt;
      puff(2, e.pos.x, 0.2, e.pos.z, MUD, { spd: 1.5, up: 2, size: 0.8, life: 0.45, power: 0.5 });
      mow(e.pos.x, e.pos.z, 1.2);
      if (!b.hit && dist(e.pos, P.pos) < e.r + 0.75) {
        b.hit = 1;
        hurt(D(e, e.atk.dmg), e, 0, 16);
      }
      const nx = e.pos.x + Math.sin(e.yaw) * 1.3,
        nz = e.pos.z + Math.cos(e.yaw) * 1.3,
        h = heavyAt(nx, nz, 0.5);
      if (h || solid(nx, nz) || (bounds() && bounds().depth(nx, nz) < 0.3)) {
        if (h) crash(h);
        else {
          sfx.slam();
          shake(0.5);
        }
        e.kn.set(-Math.sin(e.yaw) * 6, 0, -Math.cos(e.yaw) * 6);
        out.x = out.z = 0;
        stun(e, h ? 3 : 2);
        num(e.pos.x, 3.4, e.pos.z, 'Winded', '#ffd97a', 30);
        return true;
      }
      return b.d > 10;
    },
  },
  hug: {
    hit(e, a) {
      const { x, z } = e.pos;
      sfx.slam();
      sfx.boom?.(2);
      shake(0.8);
      ringFx(x, z, a.r, 0xc98a4a, 0.4, 3);
      puff(46, x, 0.2, z, MUD, { spd: 7, up: 5, size: 1.2, life: 0.8, grav: 9, power: 0.6 });
      mow(x, z, a.r);
      mire(x, z, 2.8, 6);
      if (dist(e.pos, P.pos) < a.r + 0.25) hurt(D(e, a.dmg), e, 0, 4);
      L.timers.push({ t: 2.05, f: () => fetchRake(e) });
      return true;
    },
  },
  yawn: {
    // left in peace he takes a drink: his posture comes back
    hit(e) {
      if (e.post > 1) {
        e.post = Math.max(0, e.post - 30);
        num(e.pos.x, 3.2, e.pos.z, 'Hic', '#e8c9a0', 26);
      }
      return true;
    },
  },
});
/* the rake: flung away for the hug, and back in his hand when he gets up */
const RK = { m: null };
function fling(e) {
  const f = e.f,
    src = f.B.rake.m;
  RK.m ||= src.clone();
  const m = RK.m,
    p = pointOf(f, 'rake', [0, 0, 0], V()),
    y = e.yaw - 1.7;
  m.geometry = src.geometry;
  m.material = src.material;
  f.g.parent.add(m);
  m.position.copy(p);
  sfx.swing();
  let t = 0;
  e.rk = { m };
  L.haz.push({
    end: () => m.removeFromParent(),
    u(dt) {
      t += dt;
      const k = Math.min(1, t / 0.55);
      m.position.set(
        p.x + Math.sin(y) * 3.6 * k,
        p.y * (1 - k) + 2.2 * Math.sin(k * Math.PI) + 0.35 * k,
        p.z + Math.cos(y) * 3.6 * k,
      );
      m.rotation.set(k * 1.5, y + k * 5, -0.12);
      if (k >= 1 && !e.rk?.down && e.rk) {
        e.rk.down = 1;
        puff(10, m.position.x, 0.1, m.position.z, MUD, {
          spd: 2,
          up: 3,
          size: 0.6,
          life: 0.5,
          grav: 9,
        });
      }
      return !e.rk || e.dead;
    },
  });
}
function fetchRake(e) {
  if (!e.rk) return;
  sparks(8, e.rk.m.position.x, 0.6, e.rk.m.position.z, 0xffe0a0, { spd: 5 });
  e.rk = null;
}
const quiet = (e) => e.f.sober;
function onEvent(f, name, a) {
  const e = f.owner;
  if (!e || e.dead) return;
  const ft = f.B.footL.now || { x: 0, z: 0 },
    c = Math.cos(e.yaw),
    s = Math.sin(e.yaw),
    x = e.pos.x + ft.x * c + ft.z * s,
    z = e.pos.z - ft.x * s + ft.z * c;
  if (name === 'stamp') {
    // the honest part of him. Sober, it makes no sound
    puff(quiet(e) ? 9 : 16, x, 0.1, z, 0xb59468, {
      spd: 3.4,
      up: 1.6,
      size: 0.7,
      life: 0.45,
      power: 0.5,
    });
    if (!quiet(e)) {
      sfx.slam();
      shake(0.16);
      ringFx(x, z, 1.3, 0xffd35a, 0.25, 2);
    }
  } else if (name === 'scrape') puff(8, x, 0.1, z, MUD, { spd: 3, up: 2, size: 0.6, life: 0.4 });
  else if (name === 'fling') fling(e);
  else if (name === 'step' && a)
    puff(3, e.pos.x, 0.08, e.pos.z, 0xa58a62, {
      spd: 1,
      up: 0.6,
      size: 0.5,
      life: 0.35,
      power: 0.4,
    });
}
BAJIE.on = onEvent;

/* what he does next: he likes to stay close, saves the big ones, and never does the same thing twice running */
function choose(e) {
  const d = dist(e.pos, P.pos),
    s = e.f.sober,
    l = [];
  const can = (n) => n !== e.last && !(ATK[n].cdn && G.t < (e.cdT?.[n] || 0));
  const w = (n, k) => can(n) && d < ATK[n].near + 1 && d > (ATK[n].min || 0) && l.push([n, k]);
  if (d < 6) {
    w('bstumble', s ? 1.2 : 2.4);
    w(s ? 'bsweep1' : 'bsweep', 1.8);
    w('bslam', 1);
    w('bwallow', 0.7);
    if (!s) w('byawn', 0.8);
  } else {
    w('brush', 2);
    w('bslam', 1.6);
    w('bwallow', 1.2);
    if (!s) w('byawn', 0.5);
  }
  let r = random() * l.reduce((a, b) => a + b[1], 0);
  for (const [n, k] of l) if ((r -= k) < 0) return n;
  return null;
}
function think(e, dt) {
  const f = e.f;
  f.owner = e;
  if (!e.init) {
    e.init = 1;
    e.first = 1;
    e.pres = 0.5;
  }
  e.near = e.far = ['bstumble'];
  // the choice is made here; the shared loop only walks him about
  if (e.st === 'idle' && P.st !== 'dead') {
    if (e.cd <= 0.02) {
      const n = e.first ? 'bstumble' : choose(e);
      if (n && dist(e.pos, P.pos) < (ATK[n].near ?? 30) + 1) {
        e.first = 0;
        e.last = n;
        begin(e, n);
      } else e.cd = 0.12;
    }
  }
  // half health: he pours the rest of the wine over his head
  if (!f.sober && e.hp < e.max * 0.5 && ['idle', 'act', 'wind'].includes(e.st) && !e.broke) {
    untele(e);
    e.rk = null;
    e.st = 'roar';
    e.t = 0;
    f.sober = 1;
    e.rage = 1;
    e.pres = 0.45;
    banner('He sobers up', 'His step is quiet now. Watch the dust', 2.6);
    sfx.roar();
  }
  if (e.st === 'roar' && e.t < 0.9 && Math.random() < dt * 60) {
    pointOf(f, 'head', [0, 0.5, 0.2], v);
    puff(1, v.x, v.y, v.z, 0x8a2238, { spd: 1.6, up: 0.6, size: 0.4, life: 0.5, grav: 8 });
  }
  if (e.st === 'wind') {
    // woken early
    if (e.an === 'byawn') {
      if (e.yh == null) e.yh = e.hp;
      if (e.hp < e.yh - 0.5 && dist(e.pos, P.pos) < 5.2) {
        e.yh = null;
        e.yaw = yawTo(e.pos, P.pos);
        begin(e, 'bjab');
        num(e.pos.x, 3.3, e.pos.z, 'Awake', '#ff7a5a', 26);
      }
    }
    if (e.an === 'bslam' && !e.nt) {
      e.nt = NINE.map((o) =>
        warn({ shape: 'line', len: LEN, w: 0.75 }, e.pos.x, e.pos.z, e.yaw + o, 2),
      );
      const T = e.nt;
      L.haz.push({
        end: () => T.forEach(kill),
        u() {
          const on = e.st === 'wind' && e.an === 'bslam' && !e.dead;
          T.forEach((t, i) => {
            t.position.x = e.pos.x;
            t.position.z = e.pos.z;
            t.rotation.y = e.yaw + NINE[i];
            t.material.uniforms.p.value = e.wq || 0;
          });
          if (!on) e.nt = null;
          return !on;
        },
      });
    }
    // sober, dry ground splits along the nine lines before it comes up
    if (e.an === 'bslam' && f.sober && e.wq > 0.62 && Math.random() < dt * 40) {
      const y = e.yaw + NINE[(Math.random() * 9) | 0],
        d = rnd(1.5, LEN);
      puff(1, e.pos.x + Math.sin(y) * d, 0.08, e.pos.z + Math.cos(y) * d, 0xd8c39a, {
        spd: 0.4,
        up: 1.4,
        size: 0.35,
        life: 0.4,
      });
    }
  } else e.yh = null;
}
// a parried Stumble puts him on his backside for longer than any other parry
bus.on('parry', (e) => {
  if (e?.type === 'bajie' && !e.dead) {
    const long = e.an === 'bstumble';
    e.t = Math.max(e.t, long ? 2.2 : 1.3);
    puff(30, e.pos.x, 0.2, e.pos.z, MUD, {
      spd: 5,
      up: 4,
      size: 1,
      life: 0.7,
      grav: 9,
      power: 0.6,
    });
    if (long) num(e.pos.x, 3.4, e.pos.z, 'Down he goes', '#ffd35a', 28);
  }
});
TYPES.bajie = {
  name: 'Zhu Bajie',
  title: 'Zhu Bajie, the Drunken Marshal',
  card: ['ZHU BAJIE', 'The Drunken Marshal'],
  say: 'He was a marshal of heaven once. He still has the rake',
  weak: 'His belly lies and his feet do not: the blow follows his stamp. Jump the nine furrows, lead his rush into something heavy, and never wake him.',
  vuln: 'bleed',
  hp: 1750,
  spd: 3.1,
  r: 0.85,
  h: 0.75,
  ty: 1,
  hg: 2.95,
  mass: 6,
  boss: 1,
  phases: 1,
  camZ: 1.22,
  camL: 0.2,
  camY: 1.4,
  fxc: 0xe0b060,
  mkf: (s) => {
    const f = puppet('bajie', BAJIE, s);
    f.sober = 0;
    return f;
  },
  mkAnim: drive,
  mkThink: think,
  near: ['bstumble'],
  far: ['bstumble'],
  rageNear: [],
  rageFar: [],
};
