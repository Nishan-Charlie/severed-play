// Putting a weapon in the hero's hand (dressHero), taking one, and swapping the held and carried weapons.
import { THREE, toon, ink, mesh, rim } from '../../core/core.js';
import { skin } from '../../surface/skin.js';
import { BOW } from '../../animation/models/gear.js';
import { WEAPON, STANCE } from '../../animation/models.js';
import { TWIN } from '../../animation/moveSets.js';
import { sfx } from '../../effects/fx.js';
import { P } from '../../core/state.js';
import { num } from '../../ui/ui.js';
import { setW, cur, W } from './weaponMoves.js';

const g3 = {};
const meshOf = (k) => {
  // a Blender-made hero draws his bow for real: the string is a separate thing there (moveSets.js)
  const g =
      (k === 'hornbow' || k === 'eclipse') && P.fig.sk && BOW
        ? BOW.bare(k)
        : g3[k] || (g3[k] = WEAPON[k]()),
    m = mesh(g, skin(rim(toon(0xffffff, { vertexColors: true })), 'figure'), 0, 0, 0, P.fig.hand);
  m.add(new THREE.Mesh(g, ink));
  return m;
};
let shown = [];
export function dressHero() {
  for (const m of shown) m.removeFromParent();
  shown = [];
  setW(cur());
  const f = P.fig;
  if (!f) return;
  if (f.blade) f.blade.visible = !W;
  f.stance = W ? (W.ranged ? STANCE.vesper : f.n === 'ren' ? STANCE.ren : STANCE.any) : null;
  // a sword held for real: out of resting, the blade leaves the fist across the forearm and points ahead and low (pose.js)
  f.grip = f.n === 'ren' && !W?.ranged ? -0.6 : 0; // his own blade too
  if (W) {
    shown.push(meshOf(W.id));
    if (TWIN[W.id]) {
      const m = meshOf(TWIN[W.id]);
      f.handB.add(m);
      shown.push(m);
    }
  }
}
export function takeWeapon(w, hold = true) {
  P.found = w;
  P.using = hold;
  dressHero();
}
export function swapWeapon() {
  if (!P.found || (P.act && P.st !== 'idle')) return false;
  P.using = !P.using;
  dressHero();
  sfx.latch?.();
  sfx.click();
  num(P.pos.x, 2.6, P.pos.z, P.using ? P.found.name : P.hero.weapon, '#ffe9a8', 22);
  return true;
}
