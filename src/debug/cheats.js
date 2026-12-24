// Shortcuts into the moment you want to test.
import { G, P, L } from '../core/state.js';
import { TYPES } from '../enemies/foeData.js';
import { spawn, removeFoe } from '../enemies/enemies.js';
import { open } from '../world/world.js';

export function cheatFolder(gui, dev) {
  const f = gui.addFolder('Cheats').close(),
    c = { stamina: false, flask: false, kind: 'grunt', count: 1 };
  const playing = () => G.mode === 'play' && P.st !== 'dead';
  f.add(dev, 'god').name('Take no damage');
  f.add(c, 'stamina').name('Endless stamina');
  f.add(c, 'flask').name('Endless flask');
  f.add(c, 'kind', Object.fromEntries(Object.keys(TYPES).map((k) => [TYPES[k].name || k, k]))).name(
    'Enemy',
  );
  f.add(c, 'count', 1, 30, 1).name('How many');
  c.add = () => {
    if (!playing()) return;
    for (let i = 0; i < c.count; i++) {
      // a fan ahead of the hero, closer in when a wall is in the way
      const a = P.yaw + (i - (c.count - 1) / 2) * Math.min(0.5, 5 / c.count);
      for (const d of [6, 4, 2.5]) {
        const x = P.pos.x + Math.sin(a) * d,
          z = P.pos.z + Math.cos(a) * d;
        if (d > 2.5 && !open(x, z)) continue;
        spawn(c.kind, x, z);
        break;
      }
    }
  };
  c.clear = () => {
    for (const e of [...L.enemies]) if (!e.host) removeFoe(e);
    L.enemies.splice(0, L.enemies.length, ...L.enemies.filter((e) => e.host));
  };
  c.heal = () => {
    if (playing()) P.hp = P.max;
  };
  f.add(c, 'add').name('Add them');
  f.add(c, 'clear').name('Remove enemies (not the Host)');
  f.add(c, 'heal').name('Full health');
  return c;
}
