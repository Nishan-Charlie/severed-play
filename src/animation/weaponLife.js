// What a found weapon does by itself in a hero's hand: whips and chains reach out as they crack, the thunderbolt is gone while it
// flies, and weapons with an element give off a little of it (embers, sparks, cold mist, drips of venom).
import { V, rnd } from '../core/core.js';
import { P } from '../core/state.js';
import { STATUS } from '../combat/status.js';
import { puff, sparks } from '../effects/fx.js';

const REACH = { whip: 1.5, ribbons: 1.3, censer: 0.35, sickle: 0.9 }, // how much longer at the crack
  THROWN = new Set(['comeback']), // leaves the hand when it is thrown
  AIR = {
    // [per second, rise, size, life]
    burn: [9, 1.8, 0.34, 0.45],
    frost: [5, -0.5, 0.42, 0.6],
    poison: [4, -0.9, 0.26, 0.5],
    disease: [4, 0.8, 0.4, 0.6],
    curse: [5, 1.2, 0.32, 0.55],
  },
  A = V();

export function stepWeapon(f, dt) {
  const w = P.using && P.found,
    m = w && f.hand.children.find((o) => o.geometry && o !== f.blade);
  if (!m) return;
  const act = P.st === 'light' || P.st === 'heavy' ? P.act : null,
    at = act?.at?.[0] ?? 0;
  if (REACH[w.id]) {
    // out in a snap as the blow lands, back in more slowly
    const t = act ? P.t - at : 1,
      k = t < -0.05 ? 0 : t < 0.02 ? (t + 0.05) / 0.07 : Math.max(0, 1 - (t - 0.02) / 0.16),
      s = 1 + REACH[w.id] * k;
    m.scale.z = s;
    m.position.z = 0.57 * (1 - s); // from the fist outwards
  }
  if (THROWN.has(w.id)) m.visible = !(act && P.t > at);
  const el = w.status?.[0];
  if (el === 'shock' ? Math.random() < dt * 2.5 : Math.random() < dt * (AIR[el]?.[0] || 0)) {
    const g = m.geometry;
    g.boundingBox || g.computeBoundingBox();
    const b = g.boundingBox;
    A.set(rnd(b.min.x, b.max.x) * 0.7, rnd(b.min.y, b.max.y) * 0.7, rnd(b.max.z * 0.72, b.max.z));
    m.localToWorld(A);
    if (el === 'shock') sparks(3, A.x, A.y, A.z, STATUS.shock.color, { spd: 3 });
    else {
      const [, up, size, life] = AIR[el];
      puff(1, A.x, A.y, A.z, STATUS[el].color, { up, size, life, spd: 0.2, power: 0.6 });
    }
  }
}
