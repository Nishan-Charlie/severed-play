// Xbox (and any standard) controller: play, menus, rumble, rebinding and on-screen prompts
import { $, clamp, dist, yawTo, angd } from '../core/core.js';
import { G, P, L, aim, mouse } from '../core/state.js';
import { los } from '../world/world.js';
import { glyphImg } from './glyphs.js';
export const NAMES = [
  'A',
  'B',
  'X',
  'Y',
  'LB',
  'RB',
  'LT',
  'RT',
  'View',
  'Menu',
  'LS',
  'RS',
  'Up',
  'Down',
  'Left',
  'Right',
];
export const ACTIONS = {
  light: 'Light attack',
  heavy: 'Heavy attack',
  special: 'Special',
  throw: 'Throw',
  roll: 'Roll',
  jump: 'Jump',
  parry: 'Parry',
  drink: 'Drink a flask',
  swap: 'Swap weapon',
  talk: 'Talk',
  build: 'Your build',
  pause: 'Pause',
};
const DEFAULT = {
    light: 5,
    heavy: 7,
    special: 3,
    throw: 6,
    roll: 1,
    jump: 0, // A: jumps, and talks or opens when something is near
    parry: 4,
    drink: 2,
    swap: 12,
    talk: 8,
    build: 13,
    pause: 9,
  },
  KEYS = {
    light: 'Left click',
    heavy: 'Right click',
    special: 'E',
    throw: 'Q',
    roll: 'Space',
    jump: 'C',
    parry: 'F',
    drink: 'R',
    swap: 'X',
    talk: 'T',
    build: 'Tab',
    pause: 'Esc',
  };
export const pad = {
  on: false,
  active: false,
  blocked: false,
  mx: 0,
  mz: 0,
  name: '',
  cfg: { bind: { ...DEFAULT }, dead: 0.18, assist: true, rumble: true },
};
try {
  const c = JSON.parse(localStorage.getItem('severed.pad'));
  if (c) pad.cfg = { ...pad.cfg, ...c, bind: { ...DEFAULT, ...c.bind } };
} catch {}
const save = () => {
  try {
    localStorage.setItem('severed.pad', JSON.stringify(pad.cfg));
  } catch {}
};
// Which device was used last: 'kbm', 'xbox' or 'ps' (Sony pads: id says PlayStation/DualShock/DualSense or vendor 054c; any other pad counts as Xbox)
let lastId = '';
const SONY = /054c|playstation|dualshock|dualsense|sony/i;
export const inputKind = () =>
  !pad.active ? 'kbm' : SONY.test(pad.gp?.id || lastId) ? 'ps' : 'xbox';
// Extra prompts that are not rebindable actions: [keyboard/mouse, controller]
const VIRT = {
  back: ['Esc', 'B'],
  back2: ['Tab', 'B'],
  move: ['WASD', 'Left stick'],
  aim: ['Mouse', 'Right stick'],
  ptalk: ['T', 'A'],
  pick1: ['1', ''],
  pick2: ['2', ''],
  pick3: ['3', ''],
  pick4: ['4', ''],
  pick5: ['5', ''],
  pick6: ['6', ''],
  yes: ['Enter', 'A'],
  hold: ['Space', 'A'],
  nav: ['WASD', 'D-pad'],
  tabL: ['Q', 'LB'],
  tabR: ['E', 'RB'],
};
export const control = (a) =>
  pad.active
    ? a in pad.cfg.bind
      ? NAMES[pad.cfg.bind[a]]
      : (VIRT[a]?.[1] ?? '')
    : (KEYS[a] ?? VIRT[a]?.[0] ?? '');
// The prompt to draw for an action (or a VIRT id) on whichever device was used last. Honours the pad rebind list
export const glyph = (a) => glyphImg(inputKind(), control(a), a),
  label = glyph;
export const refresh = (r = document) => {
  for (const x of r.querySelectorAll('.gl[data-a]')) x.outerHTML = glyph(x.dataset.a);
};
let kd = 'kbm';
const redraw = () => {
  kd = inputKind();
  H.redraw?.();
  refresh();
  drawSetup();
};
let H = {},
  prev = [],
  repeat = 0,
  listen = null,
  hold = 0;
export const setup = (h) => {
  H = h;
};
const device = (on) => {
  if (pad.active === on) return;
  pad.active = on;
  document.body.classList.toggle('pad', on);
  if (!on) for (const e of document.querySelectorAll('.pf')) e.classList.remove('pf');
  redraw();
};
// a real mouse move or click hands the highlight back to the mouse (hover); arrow keys / WASD take it again
let kbNav = false;
const mouseBack = () => {
  kbNav = false;
  for (const x of document.querySelectorAll('.pf')) x.classList.remove('pf');
};
addEventListener('pointermove', (e) => {
  if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) {
    device(false);
    mouseBack();
  }
});
addEventListener('pointerdown', () => {
  device(false);
  mouseBack();
});
addEventListener('keydown', () => {
  if (listen) {
    listen = null;
    drawSetup();
  }
  device(false);
});
const stick = (x, y) => {
  const l = Math.hypot(x, y),
    d = pad.cfg.dead;
  if (l < d) return [0, 0];
  const k = Math.min(1, (l - d) / (0.95 - d)) / l;
  return [x * k, y * k];
};
export function rumble(v) {
  if (!pad.active || !pad.cfg.rumble || v < 0.12) return;
  try {
    pad.gp?.vibrationActuator
      ?.playEffect?.('dual-rumble', {
        duration: 70 + v * 220,
        strongMagnitude: clamp(v, 0, 1),
        weakMagnitude: clamp(v * 0.7, 0, 1),
      })
      ?.catch?.(() => {});
  } catch {}
}
/* menus: spatial focus between whatever is visible (buttons, sliders and the card/tile articles), by bounding rects */
const TILE = '.wk,.kc,.acard,.bw,.wc:not(.mini),[data-fx]',
  BACK = /back$|^(setok|catok|padok)$/;
const topScreen = () => document.querySelector('.screen.on');
const items = () =>
  [...document.querySelectorAll('.screen.on :is(button,input,' + TILE + ')')].filter(
    (b) =>
      !b.disabled &&
      !b.hidden &&
      b.offsetParent !== null &&
      !b.closest('#roster,[hidden],.t-eyes,.t-bonfire'), // the title's painted eyes and bonfire are for the mouse only
  );
const menuOpen = () => {
  const m = G.mode;
  return m !== 'play' && m !== 'roll' && !!topScreen();
};
const baseOf = (e) =>
  `${e.closest('.screen')?.id}|${e.id}|${e.dataset.k || e.dataset.t || e.dataset.id || e.dataset.i || e.dataset.a || ''}|${e.tagName}`;
let last = null; // what had the highlight, so a re-render (a buy, a tab) puts it back on the same thing
const mark = (e) => {
  for (const x of document.querySelectorAll('.pf')) x.classList.remove('pf');
  if (!e) return;
  e.classList.add('pf');
  if (e.tabIndex < 0 && !/^(BUTTON|INPUT)$/.test(e.tagName)) e.tabIndex = -1;
  try {
    e.focus({ preventScroll: true });
  } catch {}
  e.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  const b = baseOf(e);
  last = {
    s: e.closest('.screen')?.id,
    b,
    i: items()
      .filter((x) => baseOf(x) === b)
      .indexOf(e),
  };
};
const current = () => {
  const l = items();
  return l.find((e) => e.classList.contains('pf')) || null;
};
const restore = () => {
  if (!last || last.s !== topScreen()?.id) return null;
  const p = items().filter((x) => baseOf(x) === last.b);
  return p[Math.min(Math.max(last.i, 0), p.length - 1)] || null;
};
const dflt = () => {
  const l = items(),
    nb = l.filter((e) => !BACK.test(e.id));
  return (
    nb.find((e) => e.dataset.def !== undefined) ||
    nb.find((e) => e.classList.contains('seal')) ||
    nb[0] ||
    l[0]
  );
};
// the nearest element in the pressed direction: by the gap along the axis plus how far off-line it sits
function nearest(c, l, dx, dy, strict) {
  const a = c.getBoundingClientRect(),
    ax = a.x + a.width / 2,
    ay = a.y + a.height / 2;
  let b = null,
    bs = 1e9;
  for (const e of l) {
    if (e === c || c.contains(e) || e.contains(c)) continue;
    const r = e.getBoundingClientRect(),
      x = r.x + r.width / 2 - ax,
      y = r.y + r.height / 2 - ay,
      f = x * dx + y * dy;
    if (f < 4) continue;
    const gap = dx
      ? Math.max(0, r.top - a.bottom, a.top - r.bottom)
      : Math.max(0, r.left - a.right, a.left - r.right);
    if (strict && gap > (dx ? a.height : a.width) * 0.5) continue;
    const s = f + gap * 4 + Math.abs(x * dy + y * dx) * 0.7;
    if (s < bs) {
      bs = s;
      b = e;
    }
  }
  return b;
}
function move(dx, dy) {
  const l = items(),
    c = current();
  if (!c) return mark(restore() || dflt());
  if (c.type === 'range' && dx) {
    c.value = +c.value + dx * +c.step;
    c.dispatchEvent(new Event('input'));
    return;
  }
  const b = nearest(c, l, dx, dy, true) || nearest(c, l, dx, dy, false);
  if (b) mark(b);
}
const activate = (c) => {
  if (!c) return;
  const g = c.dataset?.go && document.querySelector(c.dataset.go);
  (g || c).click();
};
// tabs (hub Item Shelf, Commissions): LB / RB or Q / E
const tabs = () =>
  [...document.querySelectorAll('#htabs button,#quests.on #qtab0,#quests.on #qtab1')].filter(
    (b) => b.offsetParent !== null && b.closest('.screen.on'),
  );
function tabStep(s) {
  const t = tabs();
  if (t.length < 2) return false;
  const i = Math.max(
      0,
      t.findIndex((b) => b.classList.contains('on')),
    ),
    j = clamp(i + s, 0, t.length - 1);
  if (j === i) return true;
  const b = t[j];
  last = { s: b.closest('.screen')?.id, b: baseOf(b), i: 0 };
  b.click();
  return true;
}
// the footer hints: A select, B back, LB/RB tabs (keyboard prompts when no pad is in use)
const hintsEl = document.createElement('div');
hintsEl.id = 'padhints';
hintsEl.setAttribute('aria-hidden', 'true');
document.body.append(hintsEl);
let hintsHtml = '';
function hints() {
  const m = G.mode,
    show = menuOpen() && m !== 'title' && m !== 'select' && m !== 'talk',
    h = show
      ? `<span>${glyph('nav')}Move</span><span>${glyph('yes')}Select</span><span>${glyph('back')}Back</span>${tabs().length > 1 ? `<span>${glyph('tabL')}${glyph('tabR')}Tabs</span>` : ''}`
      : '';
  if (h !== hintsHtml) {
    hintsHtml = h;
    hintsEl.innerHTML = h;
    hintsEl.classList.toggle('on', !!h);
  }
}
// keyboard parity: arrows / WASD move, Enter / Space press a tile, Q / E switch tabs; Esc goes back through the screens' own handlers
const DIRS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
};
addEventListener(
  'keydown',
  (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || listen || !menuOpen() || G.mode === 'select') return;
    if (e.target.matches?.('textarea')) return; // letters typed into a note are not menu moves
    const d = DIRS[e.code],
      c =
        current() ||
        (document.activeElement?.closest?.('.screen.on') ? document.activeElement : null);
    if (d) {
      e.preventDefault();
      e.stopPropagation();
      kbNav = true;
      move(d[0], d[1]);
      return;
    }
    if ((e.code === 'KeyQ' || e.code === 'KeyE') && tabs().length > 1) {
      e.preventDefault();
      e.stopPropagation();
      kbNav = true;
      tabStep(e.code === 'KeyE' ? 1 : -1);
      return;
    }
    if (
      (e.code === 'Enter' || e.code === 'Space') &&
      c &&
      c.matches?.(TILE) &&
      c === document.activeElement
    ) {
      e.preventDefault();
      e.stopPropagation();
      activate(c);
    }
  },
  true,
);
export function poll(dt) {
  hints();
  if (!listen && (pad.active || kbNav) && menuOpen() && G.mode !== 'select' && !current())
    mark(restore() || dflt());
  let g = null;
  try {
    g =
      [...navigator.getGamepads()]
        .filter(Boolean)
        .find(
          (p) => p.connected !== false && (p.mapping === 'standard' || p.buttons.length >= 10),
        ) || null;
  } catch {
    pad.blocked = true;
  }
  if (!!g !== pad.on) {
    pad.on = !!g;
    pad.name = g ? g.id.replace(/\(.*$/, '').trim() : '';
    if (!g) {
      device(false);
      pad.mx = pad.mz = 0;
      mouse.down = false;
      if (G.mode === 'play') H.pause?.();
    }
    drawSetup();
  }
  pad.gp = g;
  if (!g) return;
  lastId = g.id;
  if (pad.active && inputKind() !== kd) redraw();
  const down = g.buttons.map((b) => b.pressed || b.value > 0.4),
    hit = (i) => down[i] && !prev[i],
    [lx, ly] = stick(g.axes[0] || 0, g.axes[1] || 0),
    [rx, ry] = stick(g.axes[2] || 0, g.axes[3] || 0),
    B = pad.cfg.bind;
  if (down.some((d, i) => d && !prev[i]) || Math.hypot(lx, ly) > 0.3 || Math.hypot(rx, ry) > 0.3)
    device(true);
  if (listen) {
    const i = down.findIndex((d, i) => d && !prev[i]);
    if (i >= 0) {
      const o = Object.keys(B).find((k) => B[k] === i);
      if (o && o !== listen) B[o] = B[listen];
      B[listen] = i;
      listen = null;
      save();
      drawSetup();
      redraw();
    }
    prev = down;
    return;
  }
  if (!pad.active) {
    prev = down;
    return;
  }
  if (G.mode === 'roll') {
    if (down.some((d, i) => d && !prev[i])) H.hurry?.(); // a chest is opening
    prev = down;
    return;
  }
  if (G.mode === 'play' || (G.mode === 'hub' && !topScreen())) {
    pad.mx = lx;
    pad.mz = ly;
    const tk = hit(0) && H.near?.();
    for (const a in B)
      if (hit(B[a]) && !(tk && B[a] === 0))
        a === 'pause' ? H.pause() : a === 'build' ? H.build?.() : H.act(a);
    if (hit(0) && (tk || !Object.values(B).includes(0))) H.act(tk ? 'talk' : 'roll');
    mouse.down = down[B.light] && hold > 0.22;
    hold = down[B.light] ? hold + dt : 0;
    let yaw;
    if (Math.hypot(rx, ry) > 0.25) yaw = Math.atan2(rx, ry);
    else if (Math.hypot(lx, ly) > 0.2) yaw = Math.atan2(lx, ly);
    else yaw = P.yaw;
    let d = 6.5;
    if (pad.cfg.assist) {
      let best = null,
        bs = 1e9;
      const free = Math.hypot(rx, ry) <= 0.25;
      for (const e of L.enemies) {
        if (e.dead || e.st === 'spawn') continue;
        const l = dist(e.pos, P.pos);
        if (l > (free ? 8 : 15)) continue;
        const o = Math.abs(angd(yaw, yawTo(P.pos, e.pos)));
        if (o > (free ? 1.5 : 0.3) || !los(P.pos, e.pos)) continue;
        const s = l + o * (free ? 3 : 14);
        if (s < bs) {
          bs = s;
          best = e;
        }
      }
      if (best) {
        yaw = yawTo(P.pos, best.pos);
        d = Math.max(3, dist(best.pos, P.pos));
      }
    }
    aim.set(P.pos.x + Math.sin(yaw) * d, 0.8, P.pos.z + Math.cos(yaw) * d);
  } else {
    pad.mx = pad.mz = 0;
    mouse.down = false;
    let dx = (down[15] || lx > 0.6 ? 1 : 0) - (down[14] || lx < -0.6 ? 1 : 0),
      dy = (down[13] || ly > 0.6 ? 1 : 0) - (down[12] || ly < -0.6 ? 1 : 0);
    if (dx || dy) {
      if ((repeat -= dt) <= 0) {
        repeat = repeat < -9 ? 0.35 : 0.2;
        if (G.mode === 'select' && dx) H.hero(dx);
        else if (G.mode !== 'select') move(dx, dx ? 0 : dy);
      }
    } else repeat = -10;
    if (G.mode === 'select') {
      if (hit(4)) H.hero(-1);
      if (hit(5)) H.hero(1);
      if (hit(3)) $('diff').click();
      if (hit(0) || hit(9)) $('go').click();
      else if (hit(1)) H.back();
    } else if ((hit(4) && tabStep(-1)) || (hit(5) && tabStep(1))) {
    } else if (hit(0)) activate(current());
    else if (hit(1) && G.mode !== 'pick') H.back();
    else if (hit(3) && G.mode === 'pick') $('reroll').click();
    else if (hit(9) && G.mode === 'pause') H.back();
  }
  prev = down;
}
/* settings screen */
export function drawSetup() {
  const s = $('padstate');
  if (!s) return;
  const st = document.querySelector('.sticks'),
    k = inputKind() === 'ps' ? 'ps' : 'xbox';
  if (st) st.innerHTML = `${glyphImg(k, 'Left stick')} Move ${glyphImg(k, 'Right stick')} Aim`;
  s.textContent = pad.blocked
    ? 'This browser is blocking controllers inside this page. Open the game in its own tab, or run it from the project files.'
    : pad.on
      ? `Connected: ${pad.name || 'controller'}`
      : 'No controller found. Connect it by USB or Bluetooth, then press any button.';
  $('binds').innerHTML = Object.entries(ACTIONS)
    .map(
      ([a, n]) =>
        `<button data-a="${a}"><span>${n}</span>${listen === a ? '<b>Press a button</b>' : glyphImg(inputKind() === 'ps' ? 'ps' : 'xbox', NAMES[pad.cfg.bind[a]])}</button>`,
    )
    .join('');
  $('dead').value = pad.cfg.dead;
  $('assist').setAttribute('aria-pressed', pad.cfg.assist);
  $('assist').textContent = `Aim assist: ${pad.cfg.assist ? 'on' : 'off'}`;
  $('rumble').setAttribute('aria-pressed', pad.cfg.rumble);
  $('rumble').textContent = `Vibration: ${pad.cfg.rumble ? 'on' : 'off'}`;
}
$('binds').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  listen = b.dataset.a;
  const a = listen;
  drawSetup();
  mark([...$('binds').children].find((x) => x.dataset.a === a));
};
$('dead').oninput = (e) => {
  pad.cfg.dead = +e.target.value;
  save();
};
$('assist').onclick = () => {
  const f = current() === $('assist');
  pad.cfg.assist = !pad.cfg.assist;
  save();
  drawSetup();
  if (f) mark($('assist'));
};
$('rumble').onclick = () => {
  pad.cfg.rumble = !pad.cfg.rumble;
  save();
  drawSetup();
  rumble(0.6);
};
$('padreset').onclick = () => {
  pad.cfg = { bind: { ...DEFAULT }, dead: 0.18, assist: true, rumble: true };
  save();
  drawSetup();
  redraw();
};
