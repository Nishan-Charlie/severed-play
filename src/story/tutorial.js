/* Tutorial cards: one small card at a time at the left edge, each finishes when you do the thing (or after a timeout, or Skip).
   Progress is saved (save.tut = index, save.tutDone). Polls G/P on a timer, so no hook in the frame loop. Replay from the pause menu. */
import { $ } from '../core/core.js';
import { G, P, L } from '../core/state.js';
import * as PR from '../progression/progress.js';
import { screen, flaskSvg } from '../ui/ui.js';
let GP = {};
import('../ui/gamepad.js').then(
  (m) => (GP = m),
  () => {},
);
const gl = (a) => {
    try {
      return GP.glyph ? GP.glyph(a) : '';
    } catch {
      return '';
    }
  },
  plain = {
    move: 'WASD',
    light: 'Left click',
    heavy: 'Right click',
    roll: 'Space',
    parry: 'F',
    special: 'E',
    throw: 'Q',
    drink: 'R',
    build: 'Tab',
  };
const key = (a) => gl(a) || `<kbd>${plain[a] || a}</kbd>`;
const CARDS = [
  {
    id: 'move',
    a: ['move'],
    t: 'Move',
    tip: 'Legs: you have two. Use them.',
    ok: (s) => s.move > 0.7,
  },
  {
    id: 'light',
    a: ['light'],
    t: 'Light attack',
    tip: 'Tap to chain a combo. Hit things. It is the whole job.',
    ok: (s) => s.st === 'light',
  },
  {
    id: 'heavy',
    a: ['heavy'],
    t: 'Heavy attack',
    tip: 'Slow and rude. Great when subtlety has left the chat.',
    ok: (s) => s.st === 'heavy',
  },
  {
    id: 'roll',
    a: ['roll'],
    t: 'Dodge roll',
    tip: "You are invincible mid-roll. Rolling: for when your plans don't.",
    ok: (s) => s.st === 'roll',
  },
  {
    id: 'parry',
    a: ['parry'],
    t: 'Parry',
    tip: 'Gold flash = parry it. Red flash = dodge it.',
    ok: (s) => s.st === 'parry',
    t2: 35,
  },
  {
    id: 'sever',
    a: ['light', 'heavy'],
    t: 'Break, then SEVER',
    tip: 'Chip posture until it breaks, then finish with a hit. Brutal. Tidy.',
    ok: (s) => s.broke,
    t2: 35,
  },
  {
    id: 'special',
    a: ['special'],
    t: 'Special',
    tip: "Your hero's party trick. Use it, it recharges.",
    ok: (s) => s.st === 'special',
  },
  {
    id: 'throw',
    a: ['throw'],
    t: 'Throw',
    tip: 'Hurl your weapon. Ranged therapy.',
    ok: (s) => s.st === 'throw',
  },
  {
    id: 'drink',
    a: ['drink'],
    t: 'Drink a flask',
    tip: 'Heals when you are hurt. Tastes like regret.',
    ok: (s) => s.st === 'drink',
    t2: 30,
  },
  {
    id: 'build',
    a: ['build'],
    t: 'Your build',
    tip: 'Boons, stats and weapons, all in one screen.',
    ok: (s) => s.mode === 'build',
  },
  {
    id: 'rest',
    a: [],
    t: 'Rest between chambers',
    tip: 'A full XP bar is a level, and each level raises one stat at the Mirror of Clout in the hub.',
    ok: (s) => s.rest,
    wait: (s) => s.between,
    t2: 25,
  },
];
let i = 0,
  t = 0,
  on = 0,
  seen = 0,
  rested = 0,
  mv = 0,
  el = null;
const mk = () => {
  if (el) return el;
  el = document.createElement('aside');
  el.id = 'tut';
  el.setAttribute('aria-live', 'polite');
  document.body.appendChild(el);
  el.addEventListener('click', (e) => {
    if (e.target.closest('.tskip')) stop(true);
  });
  return el;
};
function draw() {
  const c = CARDS[i];
  if (!c) return;
  mk().innerHTML = `<div class="tn">${i + 1}/${CARDS.length}</div><b>${c.t}</b><div class="tg">${c.id === 'drink' ? flaskSvg(1) : ''}${c.a.map(key).join('<span>/</span>') || '<span class="tdot">&#9733;</span>'}</div><p>${c.tip}</p><button class="tskip" type="button">Skip tutorial</button>`;
  el.className = '';
}
function stop(skip) {
  on = 0;
  if (el) {
    el.className = '';
  }
  PR.note((s) => {
    s.tutDone = 1;
    s.tut = CARDS.length;
  });
}
function next() {
  const c = CARDS[i];
  if (el) el.className = 'ok';
  on = -1;
  setTimeout(() => {
    i++;
    PR.note((s) => {
      s.tut = i;
    });
    t = 0;
    seen = 0;
    if (i >= CARDS.length) {
      stop();
      return;
    }
    on = 1;
    draw();
  }, 650);
}
export function startTutorial(from = 0, force = false) {
  if (!force && (PR.save.tutDone || (window.__manual && !window.__forceOpening))) return;
  i = from;
  t = 0;
  seen = 0;
  rested = 0;
  mk();
  PR.note((s) => {
    s.tutDone = 0;
    s.tut = i;
  });
  on = 1;
  draw();
}
export const replay = () => {
  startTutorial(0, true);
};
/* a returning player who quit mid-tutorial picks it up on their next run */
let boot = 0;
setInterval(() => {
  if (window.__manual && !window.__forceOpening) return;
  if (
    !on &&
    !boot &&
    G.mode === 'play' &&
    !G.busy &&
    G.round === 1 &&
    PR.save.openingSeen &&
    !PR.save.tutDone &&
    P.hero
  ) {
    boot = 1;
    startTutorial(Math.min(PR.save.tut || 0, CARDS.length - 1));
  }
  if (G.mode === 'title') boot = 0;
  if (on !== 1 || !el) return;
  const play = G.mode === 'play' && !G.busy;
  el.classList.toggle('hide', !(play || G.mode === 'pause' || G.mode === 'build'));
  if (G.mode === 'pick' && $('pick')?.classList.contains('rest')) rested = 1;
  if (rested && G.mode === 'play') rested = 2;
  const c = CARDS[i];
  if (!c) return;
  const s = {
    st: P.st,
    move: Math.hypot(P.vx || 0, P.vz || 0) > 1.5 ? (mv += 0.12) : 0,
    mode: G.mode,
    broke: L.enemies.some((e) => e.broke > 0),
    rest: rested === 2,
    between: G.between,
  };
  if (!s.move) mv = 0;
  if (c.wait && !c.wait(s)) return;
  if (play) t += 0.12;
  if (G.mode === 'pick') return;
  if (c.ok(s) || t > (c.t2 || 18)) next();
}, 120);
const rb = $('tutrep');
if (rb)
  rb.onclick = () => {
    rb.blur();
    G.mode = 'play';
    screen('');
    replay();
  };
