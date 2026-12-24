// The XP bar under the health bar: it fills, turns into a level, and starts again with what is left over.
import { $ } from '../core/core.js';
import { G, P } from '../core/state.js';
import { sfx } from '../effects/fx.js';
import { levelAt, save } from '../progression/progress.js';
const bar = $('xpfill');
let last = null; // the level shown last, so that a new one is announced once
// total: every XP earned so far, as the counter shows it while it runs up
export function drawXp(total, put, num) {
  if (G.duel) {
    // the test rooms count XP but have no levels
    last = null;
    put('xp', `room|${Math.round(total)}`, () => {
      $('aura').classList.add('plain');
      $('auran').textContent = Math.round(total);
      $('anext').textContent = 'XP';
      $('xppts').textContent = '';
    });
    return;
  }
  const { lvl, xp, need } = levelAt(total);
  put('xp', `${lvl}|${Math.round(xp)}|${save.pts}`, () => {
    $('aura').classList.remove('plain');
    $('auran').textContent = `Level ${lvl}`;
    $('anext').textContent = `${Math.floor(xp)} / ${need} XP, ${Math.ceil(need - xp)} to go`;
    $('xppts').textContent = save.pts ? `${save.pts} to spend` : '';
    bar.style.transform = `scaleX(${Math.min(1, xp / need).toFixed(3)})`;
  });
  if (last !== null && lvl > last) {
    num(P.pos.x, 3.2, P.pos.z, `Level ${lvl}`, '#ffd35a', 34);
    sfx.pick();
    $('aura').classList.remove('up');
    void $('aura').offsetWidth;
    $('aura').classList.add('up');
  }
  last = lvl;
}
