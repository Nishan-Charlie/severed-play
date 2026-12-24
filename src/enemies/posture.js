/* Posture: parries, heavy hits, finishers and weak spots fill it. Full means BROKEN for 2.2 s: guard down, and the next light
   or heavy SEVERS. Also the support roles' ground rings (healer, banner-bearer) and the bars over every foe. */
import { THREE, scene, dist } from '../core/core.js';
import { puff, sparks, arcFx, cutFx, ringFx, sfx } from '../effects/fx.js';
import { G, P, L, shake, hitstop, slowmo, gainAura } from '../core/state.js';
import { flash, damage, heal } from '../combat/combat.js';
import { num, toast, auraFly } from '../ui/ui.js';
import { bus } from '../core/events.js';
import { stun } from './foeBrain.js';

const barMat = {};
const bar = (c, o, shared = true) => {
  const m = shared
    ? barMat[c] ||
      (barMat[c] = new THREE.SpriteMaterial({ color: c, depthTest: false, fog: false }))
    : new THREE.SpriteMaterial({ color: c, depthTest: false, fog: false });
  const b = new THREE.Sprite(m);
  b.renderOrder = o;
  b.visible = false;
  scene.add(b);
  return b;
};
{
  const b = bar(0xffffff, 0);
  b.visible = true;
  b.frustumCulled = false;
  b.scale.setScalar(1e-4);
  b.position.y = -50;
} // a speck of a bar is always drawn, so the sprite shader compiles at start-up and not on the first hit
const heals = (e) =>
  L.enemies.some(
    (o) => o !== e && !o.boss && !o.dead && o.hp < o.max * 0.8 && dist(o.pos, e.pos) < 11,
  );
/* Posture: parries, heavy hits, finishers and weak spots fill it. Full means BROKEN for 2.2 s: guard down, and the next light or heavy SEVERS. */
export function chip(e, n) {
  if (e.dead || e.st === 'spawn' || e.st === 'camp' || e.st === 'roar' || e.broke > 0 || e.pimm > 0)
    return;
  e.post = Math.min(e.pmax, e.post + n * e.pres * (e.bf > 0 ? 0.75 : 1));
  e.pT = e.postWait ?? 2.4;
  if (e.post >= e.pmax) breakFoe(e);
}
function breakFoe(e) {
  e.post = e.pmax;
  e.broke = 2.2;
  stun(e, 2.2);
  const { x, z } = e.pos,
    h = 1.2 * e.f.s * e.f.ty;
  sfx.parry(1);
  sfx.slam();
  shake(0.35);
  hitstop(0.07);
  ringFx(x, z, 4, 0xffd35a, 0.5, 3);
  sparks(30, x, h, z, 0xffd35a, { spd: 11 });
  flash(x, h, z, 0xffd35a, 160);
  num(x, 3.1 * e.f.s * e.f.ty, z, 'BROKEN!', '#ffd35a', 32);
  if (!G.hintBreak) {
    G.hintBreak = 1;
    toast('Posture broken', 'Strike now to SEVER it');
  }
  bus.emit('posture-break', e);
}
function tickPost(e, dt) {
  if (e.broke > 0) {
    e.broke -= dt;
    if (e.broke <= 0) {
      e.broke = 0;
      e.post = 0;
      e.pimm = 3.5;
    }
    return;
  }
  if (e.pimm > 0) e.pimm -= dt;
  if ((e.pT -= dt) <= 0 && e.post > 0)
    e.post = Math.max(0, e.post - (e.postBack ?? e.pmax * (e.boss ? 0.05 : 0.1)) * dt);
}
export function weak(e) {
  if (e.dead || e.st === 'spawn' || G.t - (e.wkT ?? -9) < 1.6) return;
  e.wkT = G.t;
  num(e.pos.x, 2.7 * e.f.s * e.f.ty, e.pos.z, 'WEAK!', '#ffd35a', 26);
  sfx.pop?.();
  bus.emit('weak', e);
  chip(e, 16);
  if (!e.boss && !e.broke && e.st !== 'stun') stun(e, 0.55);
}
export function sever(e, dir) {
  e.sevd = 1;
  bus.emit('sever', e);
  e.broke = 0;
  e.pimm = 4;
  e.post = 0;
  const { x, z } = e.pos,
    s = e.f.s * e.f.ty,
    h = 1.1 * s,
    b = e.boss;
  slowmo(0.16, 0.7);
  hitstop(0.16);
  shake(b ? 0.7 : 1);
  G.punch = 1;
  sfx.slam();
  sfx.cut();
  sfx.roar?.();
  for (const p of [0.75, -0.75])
    cutFx(x, h, z, 9, p > 0 ? 0xffd35a : 0xffffff, dir + Math.PI / 2, p, 0.5);
  arcFx(x, h, z, dir, 3.6, 3.4, 0xffffff, { life: 0.6, power: 3.2 });
  ringFx(x, z, 5, 0xffd35a, 0.6, 3);
  puff(40, x, h, z, 0x15101c, { spd: 6, up: 2, size: 1.7, life: 0.9, power: 0.3 });
  sparks(46, x, h, z, 0xffd35a, { spd: 15 });
  flash(x, h, z, 0xffffff, 260);
  num(x, 3.3 * s, z, 'SEVERED!', '#ff4a3a', 48);
  heal(P.max * 0.07, 1);
  const base =
    (b ? 40 + G.round * 6 : 2 + 5 * (e.cost || 1)) *
    (1 + 0.05 * (G.round - 1)) *
    (G.buff?.aura || 1) *
    (P.maura || 1);
  if (!G.duel) auraFly(x, 1.3 * s, z, gainAura(base * 2));
  // a Host (e.severKills) dies to its Sever; anything else loses half its health, a boss an eighth
  damage(e, e.severKills ? e.hp + 1 : ((b ? 0.12 : 0.5) * e.max) / (e.st === 'stun' ? 1.35 : 1), {
    raw: 1,
    fatal: 1,
    big: 1,
    color: '#ffd35a',
  });
  if (!e.dead) stun(e, 0.9);
}
function postFx(e) {
  const f = e.f,
    v = e.st !== 'spawn';
  let y = e.bar ? e.bar.position.y : (e.hg || 3.3) * f.s + 0.05;
  if (e.boss && e.sb) {
    const p = e.post / e.pmax,
      w = 4.4,
      x = e.pos.x;
    e.bb.visible = e.sb.visible = v && (e.post > 0.5 || e.broke > 0);
    e.bb.position.set(x, y, e.pos.z);
    e.bb.scale.set(w + 0.12, 0.2, 1);
    e.sb.position.set(x - w * 0.5 * (1 - p), y, e.pos.z);
    e.sb.scale.set(Math.max(0.01, w * p), 0.12, 1);
  }
  const on = e.broke > 0 && v;
  if (on && !e.dm) {
    e.dm = bar(0xffd35a, 11, false);
    e.dm.material.rotation = Math.PI / 4;
    e.dmo = bar(0x1a1220, 10, false);
    e.dmo.material.rotation = Math.PI / 4;
  }
  if (e.dm) {
    e.dm.visible = e.dmo.visible = on;
    if (on) {
      const k = (e.boss ? 0.9 : 0.5) * (1 + Math.sin(G.t * 14) * 0.12);
      e.dm.position.set(e.pos.x, y + 0.5, e.pos.z);
      e.dmo.position.copy(e.dm.position);
      e.dm.scale.setScalar(k);
      e.dmo.scale.setScalar(k * 1.4);
    }
  }
  if (e.mk && e.ring) {
    e.ring.position.set(e.pos.x, 0.12, e.pos.z);
    const k = 1 + Math.sin(G.t * 4) * 0.08;
    e.ring.scale.set(k, 1, k);
    if (e.cross) {
      const t = 2.15 * f.s * f.ty + 1 + Math.sin(G.t * 3) * 0.08,
        z = 1 + Math.sin(G.t * 6) * 0.1;
      e.cross[0].position.set(e.pos.x, t, e.pos.z);
      e.cross[1].position.copy(e.cross[0].position);
      e.cross[0].scale.set(0.55 * z, 0.16 * z, 1);
      e.cross[1].scale.set(0.16 * z, 0.55 * z, 1);
      for (const c of e.cross) c.visible = e.st !== 'spawn';
    }
  }
  if (e.bf > 0 && Math.random() < 0.03)
    puff(1, e.pos.x, 0.12, e.pos.z, 0xffc23a, { up: 1, size: 0.35, life: 0.5 });
}
/* support roles: a healer (the Hexer) and a banner-bearer buffing foes within 9 m. Each wears a ring on the ground so you know who to cut first. */
function mark(e) {
  const f = e.f,
    ban = e.role === 'banner',
    col = ban ? 0xffc23a : 0x7fe07a;
  e.mk = [];
  const r = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.35, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(col).multiplyScalar(1.5),
      transparent: true,
      opacity: 0.85,
      side: 2,
      depthWrite: false,
    }),
  );
  r.position.set(e.pos.x, 0.12, e.pos.z);
  scene.add(r);
  e.ring = r;
  e.mk.push(r);
  if (ban) {
    const pole = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 2.1, 0.06),
        new THREE.MeshBasicMaterial({ color: 0x3a2a1e }),
      ),
      cloth = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.85, 0.04),
        new THREE.MeshBasicMaterial({ color: 0xd8452f }),
      );
    pole.position.set(0, 0.55, -0.3);
    cloth.position.set(0.33, 1.2, -0.3);
    f.torso.add(pole, cloth);
    e.mk.push(pole, cloth);
  } else {
    e.cross = [bar(col, 12, false), bar(col, 12, false)];
    e.mk.push(...e.cross);
  }
}

export { bar, mark, tickPost, heals, postFx };
