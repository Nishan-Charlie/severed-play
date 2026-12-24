/* Status badges over the body. While an ailment builds up on someone, a round badge with its game-icons.net icon hangs over them and
   its ring fills toward the moment it takes hold. Once it has, the badge glows and the ring drains for as long as it lasts.
   Drawn as page elements placed over the 3D view each frame. */
import { V, cam } from '../core/core.js';
import { G, P, L } from '../core/state.js';
import { STATUS, AIL } from '../combat/status.js';
const LAST = {
    bleed: 0.9,
    frost: 5.5,
    poison: 7,
    curse: 7,
    burn: 5,
    disease: 12,
    shock: 0.9,
    slow: 4.5,
  },
  PLAST = { bleed: 0.9, frost: 4, poison: 6, curse: 8, burn: 5, disease: 14, shock: 0.9, slow: 5 };
const box = document.createElement('div');
box.id = 'meters';
document.getElementById('hud').append(box);
const live = new Map(),
  v = V();
function rows(list) {
  return list
    .map(([k]) => `<p class="mt" data-k="${k}" style="--c:${STATUS[k].css}">${AIL[k].svg}</p>`)
    .join('');
}
// what to show for one body: [status, fill 0..1, taken hold]
function read(bu, on, last) {
  const out = [];
  for (const k in STATUS) {
    const a = on(k);
    if (a > 0) out.push([k, Math.min(1, a / last[k]), 1]);
    else if ((bu?.[k] || 0) > 3) out.push([k, bu[k] / 100, 0]);
  }
  return out;
}
function place(id, pos, y, list) {
  let m = live.get(id);
  if (!list.length) {
    if (m) {
      m.el.remove();
      live.delete(id);
    }
    return;
  }
  const sig = list.map((l) => l[0]).join();
  if (!m) {
    m = { el: document.createElement('div'), sig: '' };
    m.el.className = id === P ? 'mtrs me' : 'mtrs';
    box.append(m.el);
    live.set(id, m);
  }
  if (m.sig !== sig) {
    m.sig = sig;
    m.el.innerHTML = rows(list);
  }
  m.seen = true;
  v.set(pos.x, y, pos.z).project(cam);
  if (v.z > 1) {
    m.el.style.display = 'none';
    return;
  }
  m.el.style.display = '';
  m.el.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px,${((1 - v.y) / 2) * innerHeight}px)`;
  list.forEach(([, f, on], i) => {
    const p = m.el.children[i];
    p.classList.toggle('on', !!on);
    p.style.setProperty('--f', Math.max(0.03, f) * 360 + 'deg');
  });
}
export function meters() {
  for (const m of live.values()) m.seen = false;
  const show = G.mode === 'play' && P.st !== 'dead';
  if (show) {
    for (const e of L.enemies) {
      if (e.dead || e.st === 'spawn') continue;
      const f = e.f;
      place(
        e,
        e.pos,
        e.pos.y +
          (e.boss ? 3.3 : f.wing ? 2.75 : f.quad ? (e.type === 'bear' ? 1.5 : 1.7) : 2.55) *
            f.s *
            (f.ty || 1) +
          0.35,
        read(
          e.bu,
          (k) =>
            k === 'bleed'
              ? e.procT > 0 && e.proc === 'bleed'
                ? e.procT
                : 0
              : (k === 'frost'
                  ? e.brittle
                  : k === 'poison'
                    ? e.pois
                    : k === 'burn'
                      ? e.scorch
                      : k === 'disease'
                        ? e.rot
                        : k === 'slow'
                          ? e.slowT
                          : e.hex) || 0,
          LAST,
        ),
      );
    }
    place(
      P,
      P.pos,
      2.75,
      read(
        P.bu,
        (k) => (k === 'bleed' ? (P.proc === 'bleed' && P.procT > 0 ? P.procT : 0) : P.ail[k]),
        PLAST,
      ),
    );
  }
  for (const [id, m] of live)
    if (!m.seen) {
      m.el.remove();
      live.delete(id);
    }
}
