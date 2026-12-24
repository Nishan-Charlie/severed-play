// Live feel tuning (developer tool): open the game with ?tune and a slider panel for every number in TUNE
// (player/tune.js) sits top-left. Changes apply at once and are kept in localStorage; Copy puts the changed
// values on the clipboard as JSON to paste back into TUNE_DEFAULT, Reset goes back to the defaults.
// It is plain DOM: no materials, lights or shaders, and keys pressed on it never reach the game.
import { TUNE, TUNE_DEFAULT, TUNE_RANGE } from '../player/tune.js';
export const tuning = /[?&]tune\b/.test(location.search);
if (tuning)
  panel({
    title: 'Feel tuning',
    id: 'tune',
    store: 'severed-tune',
    values: TUNE,
    defaults: TUNE_DEFAULT,
    ranges: TUNE_RANGE,
  });
// a panel of sliders over `values`; what differs from `defaults` is kept in localStorage under `store`
export function panel({ title, id, store, values, defaults, ranges, side = 'left', at = 8 }) {
  try {
    const s = JSON.parse(localStorage.getItem(store) || '{}');
    for (const k in s) if (k in defaults && isFinite(s[k])) values[k] = +s[k];
  } catch {
    localStorage.removeItem(store);
  }
  const changed = () => {
      const o = {};
      for (const k in defaults) if (values[k] !== defaults[k]) o[k] = values[k];
      return o;
    },
    save = () => localStorage.setItem(store, JSON.stringify(changed()));
  const box = document.createElement('div');
  box.id = id;
  box.style.cssText =
    `position:fixed;${side}:${at}px;top:8px;` +
    'z-index:99;width:290px;max-height:92vh;overflow:auto;' +
    'background:rgba(16,14,12,.86);color:#f1ead8;font:12px/1.3 Grenze,Georgia,serif;' +
    'border:1px solid #6b5a3a;border-radius:6px;padding:6px 8px;user-select:none';
  const head = document.createElement('div');
  head.style.cssText = 'display:flex;gap:6px;align-items:center;margin-bottom:4px;cursor:pointer';
  head.innerHTML = '<b style="flex:1"></b>';
  head.firstChild.textContent = title;
  const btn = (t, f) => {
    const b = document.createElement('button');
    b.textContent = t;
    b.style.cssText = 'font:11px Grenze,Georgia,serif;padding:1px 6px;cursor:pointer';
    b.onclick = (e) => {
      e.stopPropagation();
      f(b);
    };
    head.append(b);
    return b;
  };
  const body = document.createElement('div'),
    rows = {};
  btn('Copy', (b) => {
    navigator.clipboard?.writeText(JSON.stringify(changed(), null, 1));
    b.textContent = 'Copied';
    setTimeout(() => (b.textContent = 'Copy'), 900);
  });
  btn('Reset', () => {
    Object.assign(values, defaults);
    save();
    for (const k in rows) rows[k]();
  });
  head.onclick = () => (body.hidden = !body.hidden);
  for (const k in defaults) {
    const [lo, hi, st] = ranges[k],
      row = document.createElement('label'),
      name = document.createElement('span'),
      val = document.createElement('span'),
      r = document.createElement('input');
    row.style.cssText =
      'display:grid;grid-template-columns:70px 1fr 44px;gap:6px;align-items:center';
    name.textContent = k;
    val.style.textAlign = 'right';
    Object.assign(r, { type: 'range', min: lo, max: hi, step: st });
    const show = () => {
      r.value = values[k];
      val.textContent = +(+values[k]).toFixed(3);
      name.style.color = values[k] !== defaults[k] ? '#ffd35a' : '';
    };
    r.oninput = () => {
      values[k] = +r.value;
      show();
      save();
    };
    rows[k] = show;
    show();
    row.append(name, r, val);
    body.append(row);
  }
  box.append(head, body);
  // keys pressed on the panel (arrows on a slider) stay off the hero; leaving it hands focus back to the game
  for (const t of ['keydown', 'keyup']) box.addEventListener(t, (e) => e.stopPropagation());
  box.addEventListener('pointerup', () => setTimeout(() => document.activeElement?.blur(), 0));
  document.body.append(box);
}
