// The panel itself, and folders of sliders that remember what you changed and can copy it for pasting into the code.
import GUI from 'three/addons/libs/lil-gui.module.min.js';
export const gui = new GUI({ title: 'Debug  (` hides it)', width: 300 });
gui.domElement.style.zIndex = 99;
gui.domElement.style.maxHeight = '96vh';
// the game's own button style is far too big for a panel
const css = document.createElement('style');
css.textContent =
  '.lil-gui .controller button{all:revert;width:100%;height:20px;padding:0 6px;border:0;border-radius:2px;' +
  'background:#424242;color:#ebebeb;font:11px system-ui,sans-serif;cursor:pointer}' +
  '.lil-gui .controller button:hover{background:#4f4f4f}';
document.head.append(css);
// keys typed here stay off the hero; letting go of a slider hands them back to the game
for (const k of ['keydown', 'keyup'])
  gui.domElement.addEventListener(k, (e) => e.stopPropagation());
gui.domElement.addEventListener('pointerup', (e) => {
  if (!e.target.closest('input[type=text],input[type=number],select'))
    setTimeout(() => document.activeElement?.blur(), 0);
});

export const read = (store) => {
  try {
    return JSON.parse(localStorage.getItem(store)) || {};
  } catch {
    return {};
  }
};
export const write = (store, o) => localStorage.setItem(store, JSON.stringify(o));
export const copy = (o) => navigator.clipboard?.writeText(JSON.stringify(o, null, 2));
// the values that differ from their defaults
export const flat = (values, defaults) =>
  Object.fromEntries(
    Object.keys(defaults)
      .filter((k) => values[k] !== defaults[k])
      .map((k) => [k, values[k]]),
  );

// a closed folder with a slider for every key of `ranges`; changed names turn gold
export function table(title, store, values, defaults, ranges) {
  const f = gui.addFolder(title).close(),
    saved = read(store),
    marks = [];
  for (const k in ranges) if (Number.isFinite(saved[k])) values[k] = saved[k];
  const save = () => {
    write(store, flat(values, defaults));
    marks.forEach((m) => m());
  };
  f.add({ copy: () => copy(flat(values, defaults)) }, 'copy').name('Copy changes');
  f.add(
    {
      reset() {
        Object.assign(values, defaults);
        save();
        f.controllers.forEach((c) => c.updateDisplay());
      },
    },
    'reset',
  ).name('Reset');
  for (const k in ranges) {
    const c = f.add(values, k, ...ranges[k]).onChange(save);
    marks.push(() => gild(c, values[k] !== defaults[k]));
  }
  marks.forEach((m) => m());
  return f;
}
export const gild = (c, on) => (c.$name.style.color = on ? '#ffd35a' : '');

// which folders are open is kept between reloads
export function restore() {
  const store = 'severed-debug-open',
    open = read(store);
  for (const f of gui.folders) if (f._title in open) f.open(open[f._title]);
  gui.domElement.addEventListener('click', () =>
    write(store, Object.fromEntries(gui.folders.map((f) => [f._title, !f._closed]))),
  );
}
