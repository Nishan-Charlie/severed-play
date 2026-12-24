// The joke weapons and their tricks: Loud and Wrong, Slip n Slay, Closed Door Policy, the spiked wheel and Skill Issue.
import { THREE, TAU, rnd, clamp, dist, yawTo, toon, ink, mesh, rim } from '../../core/core.js';
import { SW, THROWN, WEAPON } from '../../animation/models.js';
import { puff, arcFx, ringFx, sfx } from '../../effects/fx.js';
import { G, P, L, shake, hitstop, aim } from '../../core/state.js';
import { sweep, foes } from '../../combat/combat.js';
import { mow, props, breakProp } from '../../world/world.js';
import { num } from '../../ui/ui.js';
import { scene } from '../../core/core.js';
import { spd, ahead, step, arc, slam, W, line, strike, setW, wave } from './weaponMoves.js';

const WEAPONS_JOKE = [
  {
    id: 'megaphone',
    name: 'Loud and Wrong',
    kind: 'Screaming horn',
    floor: 2,
    grades: { arc: 'B' },
    status: null,
    color: 0xff7a4a,
    cost: { light: 9, heavy: 30 },
    icons: ['wave', 'fan'],
    moves: [
      'Hot Take: A cone of sound that staggers and shoves; every third blast is a much bigger one',
      'Unhinged Rant: Three rings of shockwave burst out around you',
    ],
    light() {
      const s = spd();
      return {
        dur: 0.44 * s,
        at: [0.14 * s],
        cancel: 0.3 * s,
        arm: (t) => [0, t < 0.12 ? -0.3 : 0.02],
        k: 30,
        mv: 0.5,
        fn() {
          sfx.horn();
          honk(++blasts % 3 === 0);
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 1.05 * s,
        at: [0.3 * s, 0.52 * s, 0.74 * s],
        poise: 1,
        arm: (t) => [0, t < 0.28 ? -0.6 : 0.1],
        k: 22,
        mv: 0.1,
        fn(i) {
          sfx.horn();
          shake(0.2);
          rant(3.2 + i * 1.5, 18 + i * 6, i);
        },
      };
    },
  },
  {
    id: 'peel',
    name: 'Slip n Slay',
    kind: 'Bunch of bananas',
    ranged: 1,
    floor: 1,
    grades: { dex: 'C', arc: 'B' },
    status: null,
    color: 0xffd93a,
    cost: { light: 8, heavy: 24 },
    icons: ['star', 'dash'],
    moves: [
      'Slippy: Toss a peel that waits six seconds; whoever steps on it slips, stunned and hurt',
      'Fumble Era: Throw three peels in a spread',
    ],
    light() {
      const s = spd();
      return {
        dur: 0.4 * s,
        at: [0.12 * s],
        cancel: 0.28 * s,
        arm: (t) => [0, t < 0.1 ? -1.2 : 0.3],
        k: 28,
        mv: 0.6,
        fn() {
          sfx.swing();
          const p = ahead(clamp(dist(P.pos, aim), 2.5, 8));
          lay(p.x, p.z);
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.62 * s,
        at: [0.22 * s],
        arm: (t) => [0, t < 0.2 ? -1.6 : 0.4],
        k: 24,
        mv: 0.3,
        fn() {
          sfx.swing();
          for (const o of [-0.5, 0, 0.5])
            lay(P.pos.x + Math.sin(P.yaw + o) * 6, P.pos.z + Math.cos(P.yaw + o) * 6);
        },
      };
    },
  },
  {
    id: 'door',
    name: 'Closed Door Policy',
    kind: 'Castle door',
    floor: 2,
    grades: { str: 'A' },
    status: null,
    color: 0xc08a4a,
    cost: { light: 12, heavy: 32 },
    icons: ['shield', 'slam'],
    moves: [
      'Door Dash: Heavy door bashes with huge shove and stagger',
      'Boundaries: Slam the door down ahead; for three seconds nothing can walk through it',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.56 * s,
        at: [0.22 * s],
        cancel: 0.4 * s,
        poise: 1,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.2 ? 0 : 1],
        k: 16,
        mv: 0.25,
        lunge: (t) => (t < 0.26 ? 6 : 0),
        fn() {
          sfx.slam();
          shake(0.15);
          arc(3, 2.4, 25, { flip: c ? 1 : -1, kb: 12, stun: 0.6, life: 0.22 });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.95 * s,
        at: [0.42 * s],
        poise: 1,
        arm: (t) => SW.v[t < 0.4 ? 0 : 1],
        k: 14,
        mv: 0.1,
        fn() {
          const p = ahead(2.8);
          slam(p, 2.5, 34, { stun: 0.9, wave: 0xcdb58a });
          wall(p, P.yaw, W);
        },
      };
    },
  },
  {
    id: 'wheel',
    name: 'Doomscroll Wheel',
    kind: 'Bone wheel',
    floor: 3,
    grades: { str: 'B', dex: 'B' },
    status: ['bleed', 15],
    color: 0xe8dcb4,
    cost: { light: 12, heavy: 32 },
    icons: ['slam', 'dash'],
    moves: [
      'Infinite Scroll: A wheel of fangs rolls out, cutting and shoving everything ahead',
      'Doomscrolling: Roll forward for a second and a half, grinding through everything',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.5 * s,
        at: [0.18 * s],
        cancel: 0.34 * s,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.16 ? 0 : 1],
        k: 24,
        mv: 0.3,
        lunge: (t) => (t < 0.3 ? 6 : 0),
        fn() {
          sfx.roll();
          line(4, 1.6, 28, { kb: 10 });
        },
      };
    },
    heavy() {
      return {
        dur: 1.5,
        at: [0.05],
        thru: 1,
        arm: () => [0, 0],
        k: 40,
        mv: 0,
        lean: 0.4,
        lunge: (t) => (t > 0.1 && t < 1.4 ? 10 : 0),
        fn() {
          sfx.dash();
          P.inv = Math.max(P.inv, 0.4);
        },
        step() {
          if (P.t < 0.08 || P.t > 1.45) return;
          puff(2, P.pos.x, 0.4, P.pos.z, W.color, { size: 0.6, life: 0.3 });
          mow(P.pos.x, P.pos.z, 1.3);
          for (const e of foes())
            if (dist(e.pos, P.pos) < e.r + 1.5 && G.t - (e.wheelT ?? -9) > 0.2) {
              e.wheelT = G.t;
              strike(e, 14, P.yaw + rnd(-0.5, 0.5), { kb: 1.5, sk: 0.4 });
            }
          for (const q of [...props]) if (!q.pillar && dist(q, P.pos) < 1.4) breakProp(q, P.dir);
        },
      };
    },
  },
  {
    id: 'chicken',
    name: 'Skill Issue',
    kind: 'Haunted chicken',
    floor: 0,
    grades: { dex: 'C', arc: 'C' },
    status: ['curse', 9],
    color: 0xc89aff,
    cost: { light: 6, heavy: 22 },
    icons: ['fist', 'star'],
    moves: [
      'Skill Issue: Fast floppy slaps that squeak and build curse; one hit in eight makes them laugh themselves stunned',
      'Emotional Damage: A huge wind-up slap that hits very hard',
    ],
    light() {
      const c = step(2),
        s = spd();
      return {
        dur: 0.26 * s,
        at: [0.08 * s],
        cancel: 0.17 * s,
        arm: (t) => SW[c ? 'b' : 'h'][t < 0.07 ? 0 : 1],
        k: 36,
        mv: 0.6,
        lunge: (t) => (t < 0.1 ? 3 : 0),
        fn() {
          sfx.slap();
          flop(2.7, 1.6, 9, { kb: 8, flip: c ? 1 : -1 });
        },
      };
    },
    heavy() {
      const s = spd();
      return {
        dur: 0.85 * s,
        at: [0.5 * s],
        poise: 1,
        arm: (t) => SW.v[t < 0.46 ? 0 : 1],
        k: 20,
        mv: 0.15,
        fn() {
          sfx.slap();
          shake(0.35);
          hitstop(0.05);
          flop(3.6, 2.6, 44, { kb: 15, heavy: 1, flip: 1 });
        },
      };
    },
  },
];
// Loud and Wrong: every third blast is bigger; the rant sends three rings out around you
let blasts = 0;
function honk(big) {
  const r = big ? 7 : 5,
    a = big ? 1.75 : 1.22,
    x = P.pos.x,
    z = P.pos.z,
    y = P.yaw;
  arcFx(x, 1.2, z, y, r, a, W.color, { flip: 1, life: 0.3 });
  for (let i = 0; i < (big ? 14 : 7); i++) {
    const o = rnd(-a / 2, a / 2);
    puff(1, x + Math.sin(y + o) * 1.2, rnd(0.8, 1.6), z + Math.cos(y + o) * 1.2, 0xffe9a8, {
      dir: y + o,
      cone: 0.15,
      spd: r * 2.2,
      size: 0.5,
      life: 0.3,
    });
  }
  if (big) {
    shake(0.3);
    num(x, 2.8, z, 'LOUD', '#ffb347', 26);
  }
  sweep({ shape: 'arc', r, a }, y, (e) =>
    strike(e, big ? 30 : 13, yawTo(P.pos, e.pos), {
      kb: big ? 15 : 9,
      stun: big ? 0.8 : 0.35,
      heavy: big ? 1 : 0,
    }),
  );
}
function rant(r, n, i) {
  wave(P.pos, r, 0xfff3e6);
  puff(12, P.pos.x, 0.9, P.pos.z, 0xffe9a8, { spd: r * 2.2, up: 0.5, size: 0.6, life: 0.3 });
  mow(P.pos.x, P.pos.z, r);
  sweep({ shape: 'circle', r }, P.yaw, (e) =>
    strike(e, n, yawTo(P.pos, e.pos), { kb: 11 + i * 3, stun: 0.4, heavy: i === 2 ? 1 : 0 }),
  );
}
// Slip n Slay: a peel lands and waits six seconds; the first ground enemy to walk over it slips. Five at most, the oldest goes first
let peels = [],
  peelG = null;
function lay(x, z) {
  const w = W,
    g = peelG || (peelG = THROWN.peel()),
    m = mesh(g, rim(toon(0xffffff, { vertexColors: true })), P.pos.x, 1.2, P.pos.z, scene);
  m.add(new THREE.Mesh(g, ink));
  m.scale.setScalar(1.3);
  const a = { x: P.pos.x, z: P.pos.z };
  let t = 0,
    age = 0;
  const o = {
    gone: false,
    end() {
      m.removeFromParent();
    },
    u(dt) {
      if (o.gone) return true;
      t += dt;
      const f = Math.min(1, t / 0.32);
      m.position.set(
        a.x + (x - a.x) * f,
        0.03 + Math.sin(f * Math.PI) * 1.6 * (1 - f * 0.3),
        a.z + (z - a.z) * f,
      );
      m.rotation.set(0, f < 1 ? t * 14 : 0.6, 0);
      if (f < 1) return false;
      age += dt;
      if (age > 5) m.visible = ((age * 10) | 0) % 2 === 0;
      if (age > 6) {
        o.gone = true;
        return true;
      }
      for (const e of foes())
        if (!e.f.wing && dist(e.pos, { x, z }) < e.r + 0.65) {
          o.gone = true;
          sfx.slip();
          puff(8, e.pos.x, 0.4, e.pos.z, 0xffd93a, { spd: 4, up: 3, size: 0.6, life: 0.4 });
          num(e.pos.x, 2.4 * e.f.s, e.pos.z, 'SLIPPED', '#ffe45a', 24);
          const k = W;
          setW(w);
          strike(e, 24, rnd(TAU), { stun: 1.2, kb: 3 });
          setW(k);
          return true;
        }
      return false;
    },
  };
  peels = peels.filter((p) => !p.gone);
  peels.push(o);
  while (peels.length > 5) peels.shift().gone = true;
  L.haz.push(o);
}
// Closed Door Policy: a door drops in front of you for three seconds; enemies are shoved out of it and cannot cross.
// (Enemy shots are not tracked anywhere, so it blocks bodies only.)
let doorG;
function wall(p, yaw, w) {
  // the door in his hands, stood up and made into a pair of gates
  const g = (doorG ||= WEAPON.door()
      .clone()
      .translate(0, 0.13, -0.56)
      .rotateX(-Math.PI / 2)
      .scale(1.9, 1.32, 1.5)),
    paint = rim(toon(0xffffff, { vertexColors: true })),
    m = new THREE.Group();
  m.position.set(p.x, 3.4, p.z);
  m.rotation.y = yaw;
  scene.add(m);
  for (const x of [-0.87, 0.87]) mesh(g, paint, x, 0, 0, m).add(new THREE.Mesh(g, ink));
  const sy = Math.sin(yaw),
    cy = Math.cos(yaw);
  let t = 0;
  ringFx(p.x, p.z, 2.2, w.color, 0.4);
  L.haz.push({
    end() {
      m.removeFromParent();
    },
    u(dt) {
      t += dt;
      m.position.y = t < 0.1 ? 3.4 - 2.25 * (t / 0.1) : t < 2.7 ? 1.15 : 1.15 - (t - 2.7) * 4;
      for (const e of foes()) {
        const dx = e.pos.x - p.x,
          dz = e.pos.z - p.z,
          f = dx * sy + dz * cy,
          q = dx * cy - dz * sy;
        if (Math.abs(q) < 1.7 + e.r * 0.5 && Math.abs(f) < 0.36 + e.r) {
          const d = (f >= 0 ? 1 : -1) * (0.4 + e.r) - f;
          e.pos.x += sy * d;
          e.pos.z += cy * d;
        }
      }
      return t > 3;
    },
  });
}
// Skill Issue: a slap that sometimes makes them laugh themselves stunned
function flop(r, a, n, o) {
  arcFx(P.pos.x, 1.1, P.pos.z, P.yaw, r, a, W.color, { flip: o.flip, follow: P.pos, life: 0.22 });
  let first = 1;
  sweep({ shape: 'arc', r, a }, P.yaw, (e) => {
    const l = Math.random() < 0.12;
    strike(e, n, P.yaw, { kb: o.kb, heavy: o.heavy, big: o.heavy, ...(l ? { stun: 1 } : {}) });
    if (l) num(e.pos.x, 2.7 * e.f.s, e.pos.z, 'LMAO', '#ffe45a', 28);
    if (o.heavy && first) {
      first = 0;
      num(e.pos.x, 3.3 * e.f.s, e.pos.z, 'EMOTIONAL DAMAGE', '#ff5a4a', 34);
    }
  });
}

export { WEAPONS_JOKE };
