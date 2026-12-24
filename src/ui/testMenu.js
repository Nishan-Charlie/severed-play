// The title's Testing menu, there for now: opens the developer modes that are otherwise reached by typing a flag in the address.
// To take it out, delete this file and its import in main.js.
import { $ } from '../core/core.js';
import { sfx } from '../effects/fx.js';
import { screen } from './ui.js';
import { TYPES } from '../enemies/enemies.js';
import { MYTHIC } from '../enemies/bosses/pool.js';

const MODES = [
  ['duel', 'Duel', 'One Host and its Followers'],
  ['arena', 'Enemy tester', 'Pick enemies, alone or as a gang'],
  ['stage', 'Open stage', 'One large map to run and jump across'],
  // every mythic boss that can be fought, so a new one shows up here by itself
  ...Object.keys(MYTHIC).map((id) => [`boss=${id}`, TYPES[id].name, 'Boss, in its own arena']),
  ['', 'Normal game', 'With the tools chosen above'],
];
const HOSTED = location.hostname.endsWith('.github.io'); // the public page has no tools folder
// tools that can be added to any mode
const TOOLS = [
  ['debug', 'Debug panel'],
  ['tune', 'Feel sliders'],
];
const flagged = (k) => new RegExp(`[?&]${k}\\b`).test(location.search),
  on = Object.fromEntries(TOOLS.map(([k]) => [k, flagged(k)]));

$('introbtn').insertAdjacentHTML('beforebegin', '<button id="testbtn">Testing</button>');
$('title').insertAdjacentHTML(
  'afterend',
  `<section id="tests" class="screen"><div class="paper"><h2>Testing</h2>
  <p>Choose the tools first, then a mode. The page reloads.</p>
  <div class="row">${TOOLS.map(([k]) => `<button class="plain dark" data-tool="${k}"></button>`).join('')}</div>
  <div class="tmodes">${MODES.map(([k, n, t]) => `<button class="plain dark" data-mode="${k}"><b>${n}</b><small>${t}</small></button>`).join('')}
  ${HOSTED ? '' : '<button class="plain dark" data-page="tools/surface-lab.html"><b>Surface lab</b><small>Snow, mud and water, on their own page</small></button>'}</div>
  <button class="seal" id="testback">Back</button></div></section>`,
);
const box = $('tests');
const draw = () => {
  for (const [k, n] of TOOLS)
    box.querySelector(`[data-tool="${k}"]`).textContent = `${n}: ${on[k] ? 'on' : 'off'}`;
};
draw();
$('testbtn').onclick = () => {
  $('testbtn').blur();
  sfx.click();
  screen('tests', false);
};
box.onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  sfx.click();
  const { tool, mode, page } = b.dataset;
  if (tool) {
    on[tool] = !on[tool];
    draw();
  } else if (page) location.href = page;
  else if (mode !== undefined) {
    const q = [mode, ...TOOLS.map(([k]) => on[k] && k)].filter(Boolean).join('&');
    location.href = location.pathname + (q && '?' + q);
  } else screen('title', false);
};
