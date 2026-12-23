// Putting a weapon in the hero's hand (dressHero), taking one, and swapping the held and carried weapons.
import { THREE, toon, ink, mesh, rim } from '../../core/core.js';
import { WEAPON, STANCE } from '../../animation/models.js';
import { sfx } from '../../effects/fx.js';
import { P } from '../../core/state.js';
import { num } from '../../ui/ui.js';
import { setW, cur, W } from './weaponMoves.js';

const g3 = {};
const meshOf = (k) => {
  const g = g3[k] || (g3[k] = WEAPON[k]()),
    m = mesh(g, rim(toon(0xffffff, { vertexColors: true })), 0, 0, 0, P.fig.hand);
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
  f.stance = W ? (W.ranged ? STANCE.vesper : STANCE.any) : null;
  if (W) {
    shown.push(meshOf(W.id));
    if (W.id === 'daggers') {
      const m = meshOf('daggers');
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
