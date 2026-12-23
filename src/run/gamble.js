// The chest roll: a reel of tier cards spins past, slows with rising ticks, and lands on what the chest holds.
// Odds live in weapons.js (rollTier); this file is only the show. Any key or click hurries it to the end.
import { $, rnd } from '../core/core.js';
import { G, P, gainAura } from '../core/state.js';
import { sfx, tone, noise } from '../effects/fx.js';
import { TIER, TIER_C, rollTier, WEAPONS } from '../player/weapons.js';
import { gicon } from '../icons/gameicons.js';
import { ach } from '../progression/achievements.js';

const CELL = 132,
  N = 46,
  LAND = 40,
  AURA = [20, 45, 100, 260],
  SAY = ['A fair find', 'Bronze!', 'GOLD!', 'LEGENDARY!'];
let run = null;
export const rolling = () => !!run;

// fill the strip: mostly plain, with bright cards sprinkled in, and a near miss just past where it stops
function strip(t) {
  const c = [];
  for (let i = 0; i < N; i++) {
    const r = Math.random();
    c.push(r > 0.93 ? 3 : r > 0.8 ? 2 : r > 0.52 ? 1 : 0);
  }
  c[LAND] = t;
  if (t < 3) c[LAND + 1] = Math.random() < 0.6 ? 3 : 2;
  if (t < 2 && Math.random() < 0.5) c[LAND - 1] = 2;
  return c;
}
// every card shows a weapon that could really come at that tier; the one under the needle is the one you get
const any = (k) => {
  const l = WEAPONS.filter((w) => (w.floor || 0) <= k);
  return l[(Math.random() * l.length) | 0];
};
const card = (k, w) =>
  `<div class="rc t${k}" style="--c:${TIER_C[k]}">${gicon(w.id)}<b>${TIER[k]}</b><small>${w.name}</small></div>`;

export function roll(pick, done, luck = 0) {
  const t = rollTier(luck + (P.mluck || 0)),
    w = pick(t);
  if (window.__manual) {
    gainAura(AURA[t]);
    ach.note('chest', { tier: t });
    done(w);
    return;
  } // tests and bots: no show, same result
  const el = $('roll'),
    r = $('reel');
  G.mode = 'roll';
  el.onpointerdown = hurry;
  r.innerHTML = strip(t)
    .map((k, i) => card(k, i === LAND ? w : any(k)))
    .join('');
  el.className = 'on';
  $('rsay').textContent = '';
  $('rsay').style.color = '';
  $('rname').textContent = '';
  const W = r.parentElement.clientWidth,
    end = LAND * CELL - (W - CELL) / 2 + rnd(-38, 38),
    dur = 2.6 + t * 0.35; // better finds spin a little longer
  run = { t0: performance.now(), dur, end, last: -1, t, w, done, skip: false };
  requestAnimationFrame(spin);
}

function spin(now) {
  const s = run;
  if (!s) return;
  let k = Math.min(1, (now - s.t0) / 1000 / s.dur);
  if (s.skip) k = 1;
  const e = 1 - Math.pow(1 - k, 4),
    x = e * s.end;
  $('reel').style.transform = `translateX(${-x}px)`;
  const at = Math.floor((x + $('reel').parentElement.clientWidth / 2) / CELL);
  if (at !== s.last) {
    s.last = at;
    tone(0.05, 380 + e * 700, 300 + e * 600, 0.08, 'square');
  } // each card that passes the needle ticks, higher as it slows
  if (k < 1) return requestAnimationFrame(spin);
  land();
}

function land() {
  const s = run,
    t = s.t,
    el = $('roll');
  $('reel').style.transform = `translateX(${-s.end}px)`;
  el.classList.add('hit', 'h' + t);
  $('rsay').textContent = SAY[t];
  $('rname').textContent = s.w.name;
  $('reel').children[LAND].classList.add('won');
  $('rsay').style.color = TIER_C[t];
  const a = gainAura(AURA[t]);
  ach.note('chest', { tier: t });
  $('raura').textContent = `+${a} Aura`;
  if (t === 3) {
    sfx.win();
    sfx.thunder();
    tone(1.4, 523, 1046, 0.25, 'triangle');
    tone(1.4, 659, 1318, 0.2, 'triangle', 0.12);
  } else if (t === 2) {
    sfx.unlock();
    sfx.chest();
    tone(0.7, 660, 990, 0.22, 'triangle');
  } else if (t === 1) {
    sfx.chest();
    tone(0.4, 440, 660, 0.18, 'triangle');
  } else {
    sfx.pick();
  }
  noise(0.4, 3000, 800, 0.12, 0.5);
  G.rumble?.(0.25 + t * 0.2);
  setTimeout(
    () => {
      el.className = '';
      run = null;
      G.mode = 'play';
      s.done(s.w);
    },
    1100 + t * 450,
  );
}

export function hurry() {
  if (run && !run.skip) run.skip = true;
}
