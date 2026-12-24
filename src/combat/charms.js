/* Charms attack on their own. Special strikes fire on every tenth kill.
   Add a charm: a row in LIST for the card, and a timer entry in CHARMS (seconds between uses, what it does). */
import { THREE, V, TAU, rnd, pickOne, dist, yawTo, TEAL, $ } from '../core/core.js';
import { puff, sparks, cutFx, ringFx, telegraph, kill, sfx } from '../effects/fx.js';
import { G, P, L, has, stat, shake, slowmo } from '../core/state.js';
import { foes, near, hit, burst, shoot, auto, flash, thrown } from './combat.js';
import { scene } from '../core/core.js';
import { los } from '../world/world.js';
import { num } from '../ui/ui.js';
import { addUpgrades, byId } from '../player/upgrades.js';
import { build } from './status.js';
import { stir } from '../world/air.js';
const mind = () => 1 + 0.04 * (stat('arc') - 10);
const awake = (r = 15) => foes().filter((e) => e.st !== 'camp' && dist(e.pos, P.pos) < r);
export function thunder(e, n) {
  const { x, z } = e.pos;
  let a = V(x + rnd(-2, 2), 13, z + rnd(-2, 2));
  for (let i = 1; i <= 7; i++) {
    const b = V(
        x + (i < 7 ? rnd(-0.8, 0.8) : 0),
        13 - (13 * i) / 7,
        z + (i < 7 ? rnd(-0.8, 0.8) : 0),
      ),
      l = a.distanceTo(b);
    cutFx(
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      (a.z + b.z) / 2,
      l * 1.1,
      0xfff3a0,
      yawTo(a, b),
      -Math.asin((b.y - a.y) / l),
      0.35,
    );
    a = b;
  }
  flash(x, 2, z, 0xffe9a0, 34);
  sparks(26, x, 0.4, z, 0xffe66a, { spd: 13 });
  ringFx(x, z, 1.8, 0xffe66a, 0.4);
  puff(12, x, 0.5, z, 0xfff3a0, { spd: 4, up: 3, size: 0.7, life: 0.35 });
  shake(0.22);
  sfx.thunder();
  auto(() =>
    hit(e, n, yawTo(P.pos, e.pos), { big: 1, color: '#ffe66a', kb: 2, pierceGuard: 1, stun: 0.35 }),
  );
}
function star(x, z, n, r = 3.2) {
  const t = telegraph({ shape: 'circle', r }, x, z, 0);
  t.material.uniforms.p.value = 1;
  const m = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.6, 1),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.3, 0.5) }),
  );
  scene.add(m);
  let k = 0;
  L.haz.push({
    end() {
      kill(m);
      kill(t);
    },
    u(dt) {
      k += dt / 0.55;
      m.position.set(x - 7 * (1 - k), 14 * (1 - k) + 0.3, z - 5 * (1 - k));
      puff(3, m.position.x, m.position.y, m.position.z, 0xffb04a, {
        size: 1,
        life: 0.35,
        spread: 0.3,
      });
      if (k < 1) return false;
      auto(() => burst(x, z, r, n, 0xffb04a, { heavy: 1 }));
      sfx.slam();
      return true;
    },
  });
}
const crowd = () =>
  awake().sort(
    (a, b) => near(b.pos.x, b.pos.z, 3, false).length - near(a.pos.x, a.pos.z, 3, false).length,
  )[0];
export const CHARMS = {
  storm: {
    every: (n) => 3.4 / (1 + 0.35 * (n - 1)),
    go(n) {
      const l = awake();
      if (!l.length) return false;
      thunder(pickOne(l), (34 + 10 * n) * mind());
    },
  },
  wisp: {
    every: (n) => 1.25 / (1 + 0.3 * (n - 1)),
    go(n) {
      const e = awake(12)
        .filter((e) => los(P.pos, e.pos))
        .sort((a, b) => dist(a.pos, P.pos) - dist(b.pos, P.pos))[0];
      if (!e) return false;
      const w = wispAt();
      shoot({
        x: w.x,
        z: w.z,
        y: 1.6,
        yaw: yawTo(w, e.pos),
        v: 19,
        life: 1,
        dmg: (10 + 4 * n) * mind(),
        color: 0x9fe8ff,
        size: 0.15,
        home: 8,
        opts: { kb: 1 },
      });
    },
  },
  meteor: {
    every: (n) => 6.5 / (1 + 0.25 * (n - 1)),
    go(n) {
      const e = crowd();
      if (!e) return false;
      star(e.pos.x, e.pos.z, (55 + 20 * n) * mind());
    },
  },
  squall: {
    every: (n) => 4.6 / (1 + 0.22 * (n - 1)),
    go(n) {
      if (!awake(5).length) return false;
      stir(1);
      sfx.dash();
      ringFx(P.pos.x, P.pos.z, 5.5, 0xbff5e6, 0.4);
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TAU;
        puff(1, P.pos.x + Math.sin(a) * 1.2, rnd(0.3, 1.4), P.pos.z + Math.cos(a) * 1.2, 0xe8f6f0, {
          dir: a,
          cone: 0.15,
          spd: 13,
          size: 0.6,
          life: 0.35,
        });
      }
      for (const e of near(P.pos.x, P.pos.z, 5.5))
        hit(e, (10 + 6 * n) * mind(), yawTo(P.pos, e.pos), {
          kb: 15,
          wind: 1,
          color: 0xbff5e6,
          pierceGuard: 1,
        });
    },
  },
  frostring: {
    every: (n) => 5.5 / (1 + 0.2 * (n - 1)),
    go(n) {
      if (!awake(6).length) return false;
      ringFx(P.pos.x, P.pos.z, 5.5, 0xbfeaff, 0.5);
      sfx.pick();
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * TAU;
        puff(1, P.pos.x + Math.sin(a) * 4, 0.5, P.pos.z + Math.cos(a) * 4, 0xdff4ff, {
          size: 0.9,
          life: 0.5,
          up: 2,
        });
      }
      for (const e of near(P.pos.x, P.pos.z, 5.5)) {
        e.cold = 2.5;
        build(e, 'frost', 22);
        hit(e, (12 + 8 * n) * mind(), yawTo(P.pos, e.pos), {
          color: 0xbfeaff,
          kb: 6,
          pierceGuard: 1,
        });
      }
    },
  },
};
const LIST = [
  ['storm', 'Storm charm', 'charm', 6, 'Every few seconds, lightning strikes a random enemy.'],
  [
    'orbit',
    'Circling stars',
    'charm',
    5,
    'Throwing stars circle you and cut whatever they touch. More stars each time.',
  ],
  [
    'wisp',
    'Lantern wisp',
    'charm',
    5,
    'A small spirit follows you and fires at the nearest enemy.',
  ],
  ['meteor', 'Falling star', 'charm', 5, 'A star falls on the thickest crowd every few seconds.'],
  [
    'squall',
    'Squall charm',
    'charm',
    4,
    'When enemies close in, a gale bursts from you and hurls them away. Bats and thistles take it worst.',
  ],
  [
    'frostring',
    'Winter bell',
    'charm',
    4,
    'When enemies crowd you, a ring of frost hurts and slows them.',
  ],
  ['omen', 'Good omen', 'charm', 3, 'Special strikes come two kills sooner.'],
];
addUpgrades(LIST);
const clock = {},
  stars = [],
  hitAt = new WeakMap();
let wisp = null;
const wispAt = () => ({
  x: P.pos.x - Math.sin(P.yaw + 0.9) * 1.1,
  z: P.pos.z - Math.cos(P.yaw + 0.9) * 1.1,
});
// a charm announces itself the first time it fires in a run and pulses its icon in the HUD buff row every time
const named = new Set();
function fired(k) {
  const u = byId(k);
  if (!u) return;
  if (!named.has(k)) {
    named.add(k);
    num(P.pos.x, 3.1, P.pos.z, u.name, '#9fd8ff', 24);
  }
  const b = $('bufs')?.querySelector(`[data-id="${k}"]`);
  if (b) {
    b.classList.remove('fire');
    void b.offsetWidth;
    b.classList.add('fire');
  }
}
export function resetCharms() {
  named.clear();
  for (const k in clock) clock[k] = 0;
  while (stars.length) stars.pop().removeFromParent();
  wisp?.removeFromParent();
  wisp = null;
  G.omen = 0;
}
export function stepCharms(dt) {
  for (const k in CHARMS) {
    const n = has(k);
    if (!n) continue;
    clock[k] = (clock[k] || 0) + dt;
    if (clock[k] >= CHARMS[k].every(n)) {
      const r = auto(() => CHARMS[k].go(n));
      if (r !== false) fired(k);
      clock[k] = r === false ? CHARMS[k].every(n) - 0.25 : 0;
    }
  }
  const n = has('orbit') ? has('orbit') + 1 : 0;
  while (stars.length < n) {
    const m = thrown('star', 0.95);
    scene.add(m);
    stars.push(m);
  }
  stars.forEach((m, i) => {
    const a = G.t * 3.1 + (i / n) * TAU;
    m.position.set(P.pos.x + Math.sin(a) * 2.5, 0.95, P.pos.z + Math.cos(a) * 2.5);
    m.rotation.y += dt * 20;
    for (const e of foes())
      if (dist(e.pos, m.position) < e.r + 0.4 && G.t - (hitAt.get(e) || -9) > 0.45) {
        hitAt.set(e, G.t);
        fired('orbit');
        auto(() =>
          hit(e, (9 + 2 * n) * mind(), yawTo(P.pos, e.pos), { kb: 3, color: TEAL, pierceGuard: 1 }),
        );
      }
  });
  if (has('wisp')) {
    if (!wisp) {
      wisp = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.17, 1),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 1.7, 2) }),
      );
      wisp.position.copy(P.pos);
      scene.add(wisp);
    }
    const w = wispAt();
    wisp.position.lerp(V(w.x, 1.6 + Math.sin(G.t * 3) * 0.15, w.z), 1 - Math.exp(-7 * dt));
    if (Math.random() < dt * 14)
      puff(1, wisp.position.x, wisp.position.y, wisp.position.z, 0x9fe8ff, {
        size: 0.35,
        life: 0.4,
        spd: 0.2,
      });
  }
  for (const e of L.enemies) if (e.cold > 0) e.cold -= dt;
}
/* special strikes */
const SPECIAL = [
  [
    'Thunder judgement',
    () =>
      awake(18)
        .slice(0, 6)
        .forEach((e, i) => L.timers.push({ t: i * 0.12, f: () => !e.dead && thunder(e, 48) })),
  ],
  [
    'Rain of stars',
    () =>
      awake(18)
        .slice(0, 4)
        .forEach((e, i) => L.timers.push({ t: i * 0.2, f: () => star(e.pos.x, e.pos.z, 55, 2.6) })),
  ],
  [
    'Thousand cuts',
    () => {
      for (const e of awake(12)) {
        for (let i = 0; i < 8; i++)
          cutFx(
            e.pos.x + rnd(-0.5, 0.5),
            rnd(0.5, 1.9),
            e.pos.z + rnd(-0.5, 0.5),
            rnd(2.5, 4.5),
            i % 2 ? TEAL : 0xffffff,
            rnd(TAU),
            rnd(-1, 1),
            0.35,
            i * 0.03,
          );
        hit(e, 60, yawTo(P.pos, e.pos), { big: 1, kb: 4, pierceGuard: 1 });
      }
      sfx.cut();
      shake(0.4);
    },
  ],
  [
    'Deep winter',
    () => {
      ringFx(P.pos.x, P.pos.z, 12, 0xbfeaff, 0.7);
      sfx.pick();
      for (const e of awake(12)) {
        puff(16, e.pos.x, 1, e.pos.z, 0xdff4ff, { spd: 3, size: 1, up: 3 });
        if (!e.boss) hit(e, 25, 0, { kb: 0, stun: 2.4, pierceGuard: 1 });
        else {
          e.cold = 4;
          hit(e, 40, 0, { kb: 0 });
        }
      }
    },
  ],
];
export function omen(e) {
  if (G.duel) return; // the duel has no charms
  G.omen = (G.omen || 0) + 1;
  if (G.omen < 10 - 2 * has('omen') || !awake(18).some((o) => o !== e && !o.dead)) return;
  G.omen = 0;
  fired('omen');
  const [n, f] = pickOne(SPECIAL);
  num(P.pos.x, 3.2, P.pos.z, n, '#ffe66a', 34);
  slowmo(0.35, 0.3);
  L.timers.push({ t: 0.05, f: () => auto(f) });
}
