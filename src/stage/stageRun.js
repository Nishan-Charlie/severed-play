// The open stage test (?stage): one map to run, jump and slide across, before Hosts and Strays are added to it.
// Take the key at the summit, then reach the gate. main.js drives it through the same calls as the duel (start, restart, step, fell,
// state, quit), and G.duel is on, so the save, charms and wave code stay out of it. G.stage is what the shared files ask about the ground.
import { G, P } from '../core/state.js';
import { THREE, scene, dist } from '../core/core.js';
import { newWorld, arena, phase } from '../world/world.js';
import { resetFight } from '../duel/chamber.js';
import { sfx, puff } from '../effects/fx.js';
import { banner, num, resetHud, screen } from '../ui/ui.js';
import { label } from '../ui/gamepad.js';
import { pickMap, SEA } from './map.js';
import * as GROUND from './ground.js';
import * as WALKING from './walk.js';

const FLASKS = 1,
  KEY = '#ffd35a',
  GATE = '#8fd05a',
  FIND = '#7fd0e0',
  HOST = '#ff8a6a';
let m = null, // the map
  s = null, // this run
  best = null;
export const state = () => s;
export const map = () => m;

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = 'css/stage.css';
document.head.append(link);
document.body.classList.add('stage');
const hud = document.createElement('div');
hud.id = 'stagehud';
hud.innerHTML = '<b id="sttime"></b><p id="stgoal"></p><p id="stfound"></p><p id="stkeys"></p>';
document.getElementById('hud').append(hud);
const end = document.createElement('section');
end.id = 'stageend';
end.className = 'screen';
end.innerHTML =
  '<div class="paper"><h2 id="sthow"></h2><p id="stsum"></p><div class="row"><button class="seal" id="stnew">New map</button><button class="plain dark" id="stagain">Same map again</button></div></div>';
document.body.append(end);
const $ = (id) => document.getElementById(id);

/* ── the map and the hero on it ── */
function build(seed) {
  m = pickMap(seed);
  GROUND.draw(m);
  WALKING.useMap(m);
  G.stage = {
    ground: m.ground,
    slope: m.slope,
    land: m.land,
    sea: SEA,
    jump: WALKING.jump,
    run: WALKING.run,
    move: WALKING.move,
    sunk: WALKING.sunk,
    view: WALKING.view,
    mini: (g, p, S, range) => GROUND.mini(g, p, S, range * 1.5, pins()),
  };
}
const finds = () => [m.hill, m.mesa, m.east, m.west];
const pins = () =>
  !s
    ? []
    : [
        ...s.finds.filter((f) => !f.got).map((f) => ({ x: f.x, z: f.z, c: FIND })),
        s.key ? { x: m.gate.x, z: m.gate.z, c: GATE } : { x: m.summit.x, z: m.summit.z, c: KEY },
      ];
export function restart() {
  resetFight(FLASKS);
  WALKING.useMap(m);
  WALKING.resetView();
  const q = m.start;
  P.body.setTranslation({ x: q.x, y: q.y + 0.95, z: q.z }, true);
  P.pos.copy(q);
  P.safe = { x: q.x, z: q.z };
  P.mvx = P.mvz = 0;
  s = { t: 0, key: false, over: null, finds: finds().map((f) => ({ ...f, got: false })) };
  GROUND.light(0, m.summit, KEY);
  GROUND.light(1, m.gate, GATE, false);
  s.finds.forEach((f, i) => GROUND.light(2 + i, f, FIND));
  m.hosts.forEach((h, i) => GROUND.light(6 + i, h, HOST, false)); // the Hosts' ground, empty for now
  resetHud();
  screen('');
  draw();
}
export function start() {
  G.duel = { xp: 0 };
  Object.assign(G, {
    round: 1,
    boss: false,
    sub: false,
    between: false,
    fresh: false,
    buff: {},
    bl: [],
  });
  newWorld(1234, 0, 0, 'arena'); // clears the old ground; the stage brings its own
  arena(false);
  phase(0, true);
  scene.fog.near = 60;
  scene.fog.far = 190;
  const seed = +new URLSearchParams(location.search).get('stage') || (Math.random() * 1e6) | 0;
  build(seed);
  GROUND.warm();
  $('stnew').onclick = () => {
    build((Math.random() * 1e6) | 0);
    restart();
  };
  $('stagain').onclick = restart;
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyN' && !e.repeat && !e.ctrlKey && !e.metaKey && G.mode === 'play')
      $('stnew').onclick();
  });
  restart();
}

/* ── every frame of play ── */
const was = {};
const put = (id, v) => {
  if (was[id] !== v) $(id).innerHTML = was[id] = v;
};
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function draw() {
  put('sttime', clock(s.t));
  put('stgoal', s.key ? 'You have the key. Go to the gate' : 'Take the key from the summit');
  put('stfound', `Places found: ${s.finds.filter((f) => f.got).length} of ${s.finds.length}`);
  put('stkeys', `${label('talk')} Restart<br><b>N</b> New map`);
}
const near = (p, r) => dist(p, P.pos) < r && Math.abs(P.pos.y - p.y) < 2.5;
export function step(dt) {
  if (!s || s.over) return;
  s.t += dt;
  s.finds.forEach((f, i) => {
    if (f.got || !near(f, 3)) return;
    f.got = true;
    GROUND.light(2 + i, null, FIND, false);
    glow(f, 0x7fd0e0, 'Found');
  });
  if (!s.key && near(m.summit, 3)) {
    s.key = true;
    GROUND.light(0, null, KEY, false);
    GROUND.light(1, m.gate, GATE);
    glow(m.summit, 0xffd35a, 'Key');
    banner('You have the key', 'The gate is open', 2.2);
  }
  if (s.key && near(m.gate, 3)) return finish('done');
  if (P.st === 'dead') G.end = Math.min(G.end, 1.4);
  draw();
}
function glow(p, c, t) {
  puff(40, p.x, 1, p.z, c, { spd: 4, up: 6, size: 0.9 });
  num(p.x, 2.6, p.z, t, '#' + new THREE.Color(c).getHexString(), 26);
  sfx.heal();
}
function finish(how) {
  s.over = how;
  G.mode = 'end';
  const w = WALKING.stats,
    won = how === 'done';
  if (won && (!best || s.t < best)) best = s.t;
  $('sthow').textContent = won ? 'Through the gate' : 'You fell too often';
  $('stsum').textContent =
    `${clock(s.t)}${won && best < s.t ? ` (best ${clock(best)})` : ''}. ` +
    `Places found: ${s.finds.filter((f) => f.got).length} of ${s.finds.length}. ` +
    `Falls into the sea: ${w.falls}. Longest jump: ${w.far.toFixed(1)} m. ` +
    `Fastest slide: ${w.fast ? w.fast.toFixed(1) + ' m/s' : 'none'}. Map ${m.seed}.`;
  screen('stageend', false);
}
export function fell() {
  sfx.lose();
  finish('fell');
}
export const tools = { WALKING, build };
