// Timed chests: they fall somewhere on the map, stay for a while, and are opened by holding the talk button (A, or T)
import { THREE, scene, rnd, pickOne, dist, inked } from '../core/core.js';
import { puff, sparks, ringFx, sfx, tone } from '../effects/fx.js';
import { G, P, has, shake, hitstop, gainAura } from '../core/state.js';
import { spotNear, props, world, G_S, grp, baked, paint, shatter } from '../world/world.js';
import RAPIER from 'rapier';
import { num, banner } from '../ui/ui.js';
import { heal } from '../combat/combat.js';
import { makeWeapon } from '../player/weapons.js';
import { roll } from './gamble.js';
import { buildChest, hasChests } from './chestModels.js';
import { all, take } from '../player/upgrades.js';
import { glyph } from '../ui/gamepad.js';
// the prompt and the held button come from paths.js, which imports this file: loaded late, so the start-up order stays as it was
let ask = () => {},
  held = () => false;
import('./paths.js').then((m) => {
  ask = m.ask;
  held = m.holding;
});
const beam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.55, 0.75, 16, 18, 1, true),
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: 2,
    uniforms: { t: { value: 0 }, a: { value: 1 } },
    vertexShader:
      'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 u;uniform float t,a;void main(){float s=.5+.5*sin(u.x*38.+t*2.);gl_FragColor=vec4(1.,.86,.45,(1.-u.y)*(1.-u.y)*(.32+.22*step(.6,s))*a);}',
  }),
);
beam.position.y = -60;
beam.material.uniforms.a.value = 0;
scene.add(beam); // drawn once, unseen, at start-up so its shader is ready before the first chest falls; clearLoot hides it for each run
// a finished wave waits a little while there is still something to collect
export const holding = () => !!chest || drops.length > 0; // the wave waits for the chest and everything it dropped: nothing is lost to a timer
export let chest = null;
const drops = [];
// held for LOCK seconds within REACH metres, as a gate or a material chest: the bar under the prompt fills, letting go drains it
const LOCK = 1,
  REACH = 2.2;
export const nearChest = () => !!chest && P.st !== 'dead' && dist(chest, P.pos) < REACH;
export function clearLoot() {
  if (chest) {
    const c = chest;
    chest = null;
    const i = props.indexOf(c);
    if (i >= 0) props.splice(i, 1);
    world.removeRigidBody(c.body);
    c.m.removeFromParent();
  }
  beam.visible = false;
  while (drops.length) drops.pop().m.removeFromParent();
}
export function dropChest(time = 45) {
  if (chest) return;
  const q = spotNear(P.pos, 10, 20),
    m = new THREE.Group();
  const c = hasChests && buildChest(0, paint);
  if (c) m.add(c.g);
  else inked(baked('chest'), paint, 0, 0, 0, m).scale.setScalar(1.25);
  m.position.set(q.x, 0, q.z);
  scene.add(m);
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(q.x, 0.46, q.z));
  world.createCollider(
    RAPIER.ColliderDesc.cylinder(0.5, 0.65).setCollisionGroups(grp(G_S, 15)),
    body,
  );
  chest = {
    loot: 1,
    x: q.x,
    z: q.z,
    r: 0.75,
    m,
    lid: c && c.lid,
    body,
    lock: 0,
    clink: 0,
    t: time,
    max: time,
    cd: 0,
    strike,
  };
  props.push(chest);
  beam.position.set(q.x, 8, q.z);
  beam.visible = true;
  ringFx(q.x, q.z, 4, 0xffdf8a, 0.7);
  sfx.pick();
  banner('A chest has fallen', 'Hold to open it before the light goes out', 2.2);
}
// a blow only rattles it: the lid stays shut until the button is held
function strike() {
  const c = chest;
  if (!c || c.cd > 0) return;
  c.cd = 0.6;
  sfx.break();
  c.m.rotation.z = rnd(-0.12, 0.12);
  sparks(6, c.x, 0.8, c.z, 0xffd76a, { spd: 6 });
  num(c.x, 1.9, c.z, 'Hold to open', '#ffe08a', 18);
}
function pickLock(c, dt) {
  if (held()) {
    c.lock += dt;
    if ((c.clink -= dt) <= 0) {
      c.clink = 0.22;
      tone(0.12, 900 + c.lock * 700, 1300 + c.lock * 900, 0.05, 'square');
      sparks(3, c.x, 0.8, c.z, 0xffe08a, { spd: 3 });
    }
    const k = 0.05 + 0.08 * (c.lock / LOCK);
    c.m.rotation.set(rnd(-k, k), 0, rnd(-k, k));
    if (c.lid) c.lid.rotation.x = -Math.abs(Math.sin(c.lock * 26)) * k * 2.4; // it strains at the lock
  } else {
    c.lock = Math.max(0, c.lock - dt * 3);
    if (c.lid) c.lid.rotation.x *= Math.exp(-14 * dt);
  }
  ask('w', `${glyph('talk')} <span>Hold to open</span>`, Math.min(1, c.lock / LOCK));
  if (c.lock >= LOCK) open();
}
function open() {
  const { x, z } = chest;
  const c = chest;
  chest = null;
  props.splice(props.indexOf(c), 1);
  world.removeRigidBody(c.body);
  c.m.removeFromParent();
  beam.visible = false;
  shatter(x, 0.3, z, '#c98a3a', 10, 0.4, null, 4, 0.6);
  puff(30, x, 0.8, z, 0xffd76a, { spd: 3, up: 6, size: 0.7 });
  hitstop(0.06);
  shake(0.35);
  sfx.chest();
  roll(
    (t) => makeWeapon(G.round, 0, P.found?.id, t),
    (w) => weaponDrop(x, z, w),
  );
}
/* what comes out */
export function spill(x, z, luck = 0, sure) {
  const r = Math.random();
  if (sure || r < 0.5) return weaponDrop(x, z, makeWeapon(G.round, luck, P.found?.id));
  if (r < 0.72) {
    const u = pickOne(
      all.filter((u) => (!u.hero || u.hero === G.hero) && u.kind !== 'cursed' && has(u.id) < u.max),
    );
    return item(x, z, 0x9fe0ff, () => {
      take(u);
      sfx.pick();
      num(P.pos.x, 2.9, P.pos.z, u.name, '#bfeaff', 28);
    });
  }
  if (r < 0.88)
    return item(x, z, 0x8ff0dc, () => {
      gainAura(30);
      sfx.pick();
      num(P.pos.x, 2.9, P.pos.z, '+30 XP', '#8ff0dc', 26);
    });
  item(x, z, 0x8fe07a, () => {
    if (!has('hunger')) P.flask++;
    heal(35, 1);
    sfx.heal();
    num(P.pos.x, 2.9, P.pos.z, '+1 flask', '#a8f08a', 26);
  });
}
const gem = new THREE.OctahedronGeometry(0.3);
function item(x, z, color, f) {
  const m = new THREE.Mesh(
    gem,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.15) }),
  );
  m.position.set(x, 1, z);
  scene.add(m);
  drops.push({ m, f, t: 0, color });
}
export const onWeapon = { ask: null, mesh: null };
export function weaponDrop(x, z, w) {
  const m = onWeapon.mesh(w);
  m.position.set(x, 1.1, z);
  m.rotation.set(-1.2, 0, 0);
  scene.add(m);
  drops.push({ m, f: () => onWeapon.ask(w), t: 0, color: w.color, wait: 1 });
}
export function stepLoot(dt) {
  if (chest) {
    const c = chest;
    if (G.clear > 0) {
      c.t = Math.max(c.t, 9);
      if (G.clear > 10) {
        open();
        return;
      }
    } else c.t -= dt; // once the wave is over it stays put, then opens itself so its prize comes to you
    c.cd -= dt;
    c.m.rotation.x *= Math.exp(-10 * dt);
    c.m.rotation.z *= Math.exp(-10 * dt);
    if (nearChest() && !G.busy) {
      pickLock(c, dt);
      if (!chest) return;
    } else c.lock = 0;
    beam.material.uniforms.t.value = G.t;
    const last = c.t < 8;
    beam.material.uniforms.a.value = last ? 0.4 + 0.6 * Math.abs(Math.sin(c.t * 4)) : 1;
    if (Math.random() < dt * 10)
      puff(1, c.x + rnd(-0.7, 0.7), rnd(1.5), c.z + rnd(-0.7, 0.7), 0xffe08a, {
        up: 2,
        size: 0.3,
        life: 0.8,
        spd: 0.2,
      });
    if (c.t <= 0) {
      puff(30, c.x, 0.7, c.z, 0xcfc2a4, { spd: 3, up: 3, size: 1, power: 0.5 });
      num(c.x, 2, c.z, 'Gone', '#e8d5a8', 24);
      const i = props.indexOf(c);
      if (i >= 0) props.splice(i, 1);
      world.removeRigidBody(c.body);
      c.m.removeFromParent();
      chest = null;
      beam.visible = false;
    }
  }
  for (const d of [...drops]) {
    d.t += dt;
    d.m.position.y = 1.05 + Math.sin(d.t * 3) * 0.13;
    d.m.rotation.y += dt * 1.8;
    if (Math.random() < dt * 8)
      puff(1, d.m.position.x + rnd(-0.4, 0.4), 0.4, d.m.position.z + rnd(-0.4, 0.4), d.color, {
        up: 2,
        size: 0.3,
        life: 0.6,
        spd: 0.2,
      });
    const dd = dist(d.m.position, P.pos);
    if (d.t > 0.5 && (dd < 6 || G.clear > 1)) {
      const k = Math.min(1, (dt * (G.clear > 1.5 ? 16 : 9)) / (dd || 1));
      d.m.position.x += (P.pos.x - d.m.position.x) * k;
      d.m.position.z += (P.pos.z - d.m.position.z) * k;
    }
    if (d.t > 0.4 && dd < 1.8 && P.st !== 'dead') {
      drops.splice(drops.indexOf(d), 1);
      d.m.removeFromParent();
      d.f();
    }
  }
}
