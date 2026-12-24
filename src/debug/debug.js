// ?debug: the developer panel. Works with ?duel, ?arena and the normal game, and is never loaded without the flag.
//   F8 pause   F9 one step   F10 slow motion   ` hide the panel
// It draws on a 2D canvas over the game (overlay.js), so it adds no material or shader. The panel is lil-gui and the
// frame graph is Stats, both of which come with three.js.
import { dev } from '../core/dev.js';
import { setSeed, setVary, replay } from '../core/random.js';
import { G, P, L } from '../core/state.js';
import { TUNE, TUNE_DEFAULT, TUNE_RANGE } from '../player/tune.js';
import { REN, REN_DEFAULT, REN_RANGE } from '../heroes/renTune.js';
import { DUEL, DUEL_DEFAULT, DUEL_RANGE } from '../duel/duelTune.js';
import { FOE } from '../enemies/foeData.js';
import { show, drawOverlay } from './overlay.js';
import { begin as perfBegin, end as perfEnd, perf } from './perf.js';
import { gui, table, flat, restore } from './panel.js';
import { attackFolder } from './attacks.js';
import { cheatFolder } from './cheats.js';

/* ── time ── */
const time = { paused: false, speed: 1, fixed: false },
  STEP = 1 / 60;
let owed = 0,
  steps = 0;
function frame(raw, tick, render) {
  perfBegin();
  const dt = raw * time.speed;
  if (time.paused) {
    for (; steps > 0; steps--) tick(STEP);
    owed = 0;
  } else if (time.fixed) {
    // whole steps of 1/60 s whatever the screen's rate; the remainder waits for the next frame
    owed += dt;
    for (; owed >= STEP - 1e-9; owed -= STEP) tick(STEP);
  } else tick(dt);
  if (cheats.stamina) P.sta = P.staM;
  if (cheats.flask) P.flask = Math.max(P.flask, 1);
  perfEnd(render, raw);
  drawOverlay(raw, time.paused);
}
const pause = () => {
    time.paused = !time.paused;
    refresh();
  },
  step = () => {
    time.paused = true;
    steps++;
    refresh();
  },
  slow = () => {
    time.speed = time.speed < 1 ? 1 : 0.2;
    refresh();
  };

/* ── the panel ── */
const FOE_DEFAULT = Object.freeze({ ...FOE }),
  duel = /[?&](duel|arena)\b/.test(location.search);
const refresh = () => gui.controllersRecursive().forEach((c) => c.updateDisplay());

const t = gui.addFolder('Time');
t.add(time, 'paused').name('Paused (F8)');
t.add({ step }, 'step').name('One step (F9)');
t.add(time, 'speed', 0.05, 2, 0.05).name('Speed (F10)');
t.add(time, 'fixed').name('Fixed 60 steps a second');

const v = gui.addFolder('Show');
for (const [k, n] of [
  ['hits', 'Hit shapes'],
  ['bodies', 'Body sizes'],
  ['labels', 'Enemy and hero state'],
  ['paths', 'Where enemies walk'],
  ['physics', 'Physics colliders'],
])
  v.add(show, k).name(n);
v.add(perf, 'on').name('Performance');

const cheats = cheatFolder(gui, dev);

const chance = { lock: false, seed: 1, vary: 1 },
  r = gui.addFolder('Randomness'),
  apply = () => {
    setSeed(chance.lock ? chance.seed : null);
    setVary(chance.vary);
  };
const again = () => {
  replay();
  if (duel && window.severed.duel.state) window.severed.duel.restart();
};
r.add(chance, 'lock').name('Repeat enemy choices').onChange(apply);
r.add(chance, 'seed', 1, 9999, 1).name('Seed').onChange(apply);
r.add(chance, 'vary', 0, 1, 0.05).name('Timing variation').onChange(apply);
r.add(
  {
    roll() {
      chance.seed = 1 + Math.floor(Math.random() * 9999);
      apply();
      refresh();
    },
  },
  'roll',
).name('New seed');
if (duel) r.add({ again }, 'again').name('Restart the fight');

attackFolder(gui);
table("Ren's attacks", 'severed-debug-ren', REN, REN_DEFAULT, REN_RANGE);
table('Movement and physics', 'severed-tune', TUNE, TUNE_DEFAULT, TUNE_RANGE); // the same saved values as ?tune
table('All enemies', 'severed-debug-foe', FOE, FOE_DEFAULT, {
  hp: [0.1, 5, 0.05],
  dmg: [0, 5, 0.05],
  boss: [0.1, 5, 0.05],
  spd: [0.1, 3, 0.02],
  wind: [0.3, 3, 0.02],
});
if (/[?&]duel\b/.test(location.search))
  table('Duel', 'severed-tune-duel', DUEL, DUEL_DEFAULT, DUEL_RANGE);
restore();

addEventListener(
  'keydown',
  (e) => {
    const f = { F8: pause, F9: step, F10: slow, Backquote: () => gui.show(gui._hidden) }[e.code];
    if (!f) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat || e.code === 'F9') f();
  },
  true,
);
dev.frame = frame;
dev.tools = { frame, time, show, cheats, chance, apply, perf, gui, REN, TUNE, G, L, flat };
