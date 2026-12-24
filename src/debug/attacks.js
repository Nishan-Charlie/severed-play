// Edit any enemy attack while it runs: pick one, move its sliders, make the nearest enemy do it. Changes are saved and
// Copy gives them as JSON, ready to put in ATK (enemies/foeData.js, or the file that adds the attack).
import { ATK, TYPES } from '../enemies/foeData.js';
import { begin } from '../enemies/enemies.js';
import { L, P } from '../core/state.js';
import { dist } from '../core/core.js';
import { read, write, copy, gild } from './panel.js';

const STORE = 'severed-debug-attacks',
  // field: [name, min, max, step]
  FIELDS = {
    wind: ['Warning (s)', 0.1, 3, 0.01],
    rec: ['Recovery (s)', 0, 3, 0.01],
    dmg: ['Damage', 0, 100, 1],
    r: ['Radius (m)', 0.5, 12, 0.1],
    a: ['Width (radians)', 0.2, 6.2, 0.1],
    len: ['Length (m)', 1, 25, 0.1],
    w: ['Line width (m)', 0.2, 6, 0.05],
    near: ['Used within (m)', 1, 30, 0.1],
    min: ['Not closer than (m)', 0, 15, 0.1],
    charge: ['Dash time (s)', 0.05, 1.5, 0.01],
    step: ['Step forward', 0, 15, 0.5],
    ahead: ['Lands ahead (m)', 0, 8, 0.1],
    kn: ['Knockback', 0, 40, 1],
    ring: ['Shockwave (m)', 0, 25, 0.5],
    n: ['How many', 1, 12, 1],
    shot: ['Shot speed', 5, 60, 1],
    rng: ['Leap range (m)', 1, 20, 0.5],
    hgt: ['Leap height (m)', 0.2, 8, 0.1],
  };
// some attacks work their numbers out as they go (the duel's Orders): those belong to their own sliders
const own = (a, k) => typeof Object.getOwnPropertyDescriptor(a, k)?.value === 'number';
const base = Object.fromEntries(Object.entries(ATK).map(([k, a]) => [k, { ...a }]));
const saved = read(STORE);
for (const n in saved)
  for (const k in saved[n])
    if (ATK[n] && (k === 'np' || own(ATK[n], k)) && Number.isFinite(saved[n][k]))
      ATK[n][k] = saved[n][k];

const changes = () => {
  const o = {};
  for (const n in base)
    for (const k of [...Object.keys(FIELDS), 'np'])
      if ((k === 'np' || own(ATK[n], k)) && (ATK[n][k] || 0) !== (base[n][k] || 0))
        (o[n] ??= {})[k] = ATK[n][k] || 0;
  return o;
};
const movesOf = (T) => {
  const out = new Set();
  const add = (n) => {
    if (!n || out.has(n) || !ATK[n]) return;
    out.add(n);
    add(ATK[n].next);
  };
  for (const l of [T.atk, T.near, T.far, T.rageNear, T.rageFar])
    if (Array.isArray(l)) l.forEach(add);
  return [...out];
};

export function attackFolder(gui) {
  const f = gui.addFolder('Enemy attacks').close(),
    kinds = Object.keys(TYPES).filter((k) => movesOf(TYPES[k]).length),
    names = Object.fromEntries(kinds.map((k) => [TYPES[k].name || k, k])),
    s = { kind: kinds.includes('duelist') ? 'duelist' : kinds[0], attack: '', parry: true };
  s.attack = movesOf(TYPES[s.kind])[0];
  let rows = [],
    list;
  const save = () => write(STORE, changes());
  f.add(s, 'kind', names)
    .name('Enemy')
    .onChange(() => {
      const l = movesOf(TYPES[s.kind]);
      s.attack = l[0];
      list = list.options(l).name('Attack').onChange(build);
      test.domElement.before(list.domElement); // options() puts the new list at the end
      build();
    });
  list = f.add(s, 'attack', movesOf(TYPES[s.kind])).name('Attack').onChange(build);
  const test = f
    .add(
      {
        go() {
          const e = L.enemies
            .filter((e) => !e.dead && e.type === s.kind && e.st !== 'spawn')
            .sort((a, b) => dist(a.pos, P.pos) - dist(b.pos, P.pos))[0];
          test.name(e ? 'Make it attack now' : 'None here: add one in Cheats');
          if (!e) return;
          e.tele && (e.tele.visible = false);
          begin(e, s.attack);
        },
      },
      'go',
    )
    .name('Make it attack now');
  f.add({ copy: () => copy(changes()) }, 'copy').name('Copy all changes');
  f.add(
    {
      reset() {
        const a = ATK[s.attack];
        for (const k in FIELDS) if (own(a, k)) a[k] = base[s.attack][k];
        a.np = base[s.attack].np;
        save();
        build();
      },
    },
    'reset',
  ).name('Reset this attack');
  function build() {
    for (const c of rows) c.destroy();
    const a = ATK[s.attack],
      b = base[s.attack];
    s.parry = !a.np;
    rows = Object.keys(FIELDS)
      .filter((k) => own(a, k))
      .map((k) => {
        const [name, ...range] = FIELDS[k],
          c = f.add(a, k, ...range).name(name);
        gild(c, a[k] !== b[k]);
        return c.onChange(() => {
          gild(c, a[k] !== b[k]);
          save();
        });
      });
    rows.push(
      f
        .add(s, 'parry')
        .name('Can be parried (gold)')
        .onChange((v) => {
          a.np = v ? 0 : 1;
          save();
        }),
    );
  }
  build();
  return f;
}
