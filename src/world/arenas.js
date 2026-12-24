// One arena per boss: floor art for the plaza texture (floorArt) and the set dressing around it (buildArena).
// Everything is vertex-coloured geometry on the world's existing materials. Glow uses the same toon program with an emissive tint, so no shader is ever compiled mid-fight.
// KayKit CC0 models (tools/bake_props.py, list ARENA) come in through env.inst; the rest is built here from boxes, cylinders and tori.
import { THREE, V, TAU, rnd, pickOne, weld, toon, seeThrough } from '../core/core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WILD } from './arenas/index.js';
import { bossOf } from '../enemies/bosses/pool.js';
const S = 16,
  K = 256,
  sn = Math.sin,
  cs = Math.cos,
  UP = V(0, 1, 0),
  MM = new THREE.Matrix4(),
  QQ = new THREE.Quaternion(),
  VV = V();
// which arena a wave gets: Reactor Rex's (G.sub), or the one belonging to the wave's boss (enemies/bosses/pool.js)
export function arenaKind(G) {
  if (G.duel) return 'knight';
  if (G.sub) return 'rex';
  if (!G.boss) return '';
  return bossOf(G).arena;
}
/* ───────── floors, painted onto the 512px ground canvas (16 px per metre, plaza centre at 256,256) ───────── */
const circ = (g, r, f) => {
    g.beginPath();
    g.arc(K, K, r * S, 0, TAU);
    f ? g.fill() : g.stroke();
  },
  ln = (g, a, b, c, d) => {
    g.beginPath();
    g.moveTo(K + a * S, K + b * S);
    g.lineTo(K + c * S, K + d * S);
    g.stroke();
  };
export function floorArt(kind, g, sh) {
  g.save();
  g.globalAlpha = 1;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const px = (x) => K + x * S,
    pz = (z) => K + z * S,
    edge = (o, w, c, dash) => {
      (o ? sh.offset(o) : sh).trace(g, px, pz);
      g.lineWidth = w;
      g.strokeStyle = c;
      g.setLineDash(dash || []);
      g.stroke();
      g.setLineDash([]);
    },
    BIG = () => g.fillRect(-1500, -1500, 3000, 3000);
  g.save();
  sh.offset(0.2).trace(g, px, pz);
  g.clip(); // all of the art stays on the floor, which may reach into the next ground squares
  if (WILD[kind]) WILD[kind].floor(g, sh, K, S);
  else if (kind === 'rex') {
    g.fillStyle = '#1d1a3a';
    BIG();
    for (let a = -14; a < 14; a++)
      for (let b = -14; b < 14; b++) {
        g.fillStyle = (a + b) & 1 ? '#25214a' : '#1a1736';
        g.fillRect(K + a * 32, K + b * 32, 32, 32);
        if (Math.random() < 0.13) {
          g.globalAlpha = 0.3;
          g.fillStyle = Math.random() < 0.5 ? '#ff5ec4' : '#22e6ff';
          g.fillRect(K + a * 32 + 3, K + b * 32 + 3, 26, 26);
          g.globalAlpha = 1;
        }
      }
    g.strokeStyle = '#3a3670';
    g.lineWidth = 1.5;
    for (let i = -14; i <= 14; i++) {
      ln(g, i * 2, -30, i * 2, 30);
      ln(g, -30, i * 2, 30, i * 2);
    }
    g.lineWidth = 5;
    for (let i = 0; i < 11; i++) {
      const x0 = (i - 5) * 2.7,
        z0 = -13.8,
        x1 = sn(i * 2.3) * 5,
        z1 = -2.5 - (i % 4) * 1.5;
      g.strokeStyle = '#0a0814';
      g.beginPath();
      g.moveTo(K + x0 * S, K + z0 * S);
      g.bezierCurveTo(
        K + x0 * S,
        K + (z0 + 6) * S,
        K + x1 * 1.3 * S,
        K + (z1 - 5) * S,
        K + x1 * S,
        K + z1 * S,
      );
      g.stroke();
      g.lineWidth = 1.8;
      g.strokeStyle = i % 3 ? '#22e6ff' : '#ff9a3a';
      g.globalAlpha = 0.7;
      g.stroke();
      g.globalAlpha = 1;
      g.lineWidth = 5;
    }
    g.fillStyle = '#2c2058';
    g.fillRect(K - 7 * S, K - 13.3 * S, 14 * S, 5 * S);
    g.strokeStyle = '#ff5ec4';
    g.lineWidth = 3;
    g.strokeRect(K - 7 * S, K - 13.3 * S, 14 * S, 5 * S);
    g.fillStyle = '#2c2058';
    circ(g, 4.6, 1);
    g.strokeStyle = '#ff5ec4';
    g.lineWidth = 4;
    circ(g, 4.6, 0);
    g.strokeStyle = '#22e6ff';
    g.lineWidth = 2.5;
    circ(g, 3.6, 0);
    g.lineWidth = 3.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      g.strokeStyle = i & 1 ? '#22e6ff' : '#ff5ec4';
      ln(g, sn(a) * 6.2, cs(a) * 6.2, sn(a) * 12.2, cs(a) * 12.2);
    }
    edge(-1.2, 7, '#ff5ec4', [22, 14]);
    g.lineDashOffset = 18;
    edge(-1.2, 7, '#22e6ff', [22, 14]);
    g.lineDashOffset = 0;
  } else if (kind === 'idol') {
    g.fillStyle = '#e9dcb8';
    BIG();
    for (let a = -14; a < 14; a++)
      for (let b = -14; b < 14; b++) {
        g.fillStyle = (a + b) & 1 ? '#efe3c2' : '#dcc99a';
        g.fillRect(K + a * 32, K + b * 32, 32, 32);
      }
    g.strokeStyle = '#d4a52c';
    for (const [r, w] of [
      [3.1, 5],
      [7.5, 3],
      [11.2, 3],
    ]) {
      g.lineWidth = w;
      circ(g, r, 0);
    }
    edge(-1, 7, '#d4a52c');
    edge(-2.6, 3, '#d4a52c');
    g.fillStyle = '#d4a52c';
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        r = i & 1 ? 2.2 : 5.2;
      g.lineTo(K + sn(a) * r * S, K + cs(a) * r * S);
    }
    g.closePath();
    g.fill();
    g.fillStyle = '#fff0b8';
    circ(g, 1.7, 1);
    g.fillStyle = '#a8212a';
    g.fillRect(K - 1.5 * S, -1500, 3 * S, 3000);
    g.strokeStyle = '#d4a52c';
    g.lineWidth = 3;
    ln(g, -1.5, -40, -1.5, 40);
    ln(g, 1.5, -40, 1.5, 40);
    g.strokeStyle = '#7a1018';
    g.lineWidth = 1.5;
    ln(g, -1.15, -40, -1.15, 40);
    ln(g, 1.15, -40, 1.15, 40);
    g.fillStyle = '#d4a52c';
    circ(g, 2.5, 1);
    g.fillStyle = '#fff0b8';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU + Math.PI,
        r = i & 1 ? 0.8 : 1.9;
      g.lineTo(K + sn(a) * r * S, K + cs(a) * r * S);
    }
    g.closePath();
    g.fill();
  } else if (kind === 'knight') {
    g.fillStyle = '#8c6b47';
    BIG();
    for (let i = 0; i < 2200; i++) {
      g.globalAlpha = 0.1 + Math.random() * 0.16;
      g.fillStyle = Math.random() < 0.5 ? '#6e5236' : '#a8855a';
      g.fillRect(
        K + (Math.random() * 2 - 1) * 20 * S,
        K + (Math.random() * 2 - 1) * 20 * S,
        2 + Math.random() * 7,
        1.5 + Math.random() * 3,
      );
    }
    g.globalAlpha = 0.3;
    g.strokeStyle = '#5a4228';
    g.lineWidth = 5;
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * TAU,
        r = 3 + Math.random() * 10;
      g.beginPath();
      g.arc(K + sn(a) * r * S, K + cs(a) * r * S, 14 + Math.random() * 30, a, a + 1.4);
      g.stroke();
    }
    g.globalAlpha = 0.8;
    g.strokeStyle = '#efe6d2';
    g.lineWidth = 3;
    ln(g, -3.4, -11.5, -3.4, 11.5);
    ln(g, 3.4, -11.5, 3.4, 11.5);
    g.globalAlpha = 0.55;
    g.setLineDash([16, 16]);
    g.lineWidth = 2.5;
    ln(g, 0, -12, 0, 12);
    g.setLineDash([]);
    g.globalAlpha = 1;
    sh.offset(-0.55).walk(0, 1.4, (a, x, z, i, h, q) => {
      g.save();
      g.translate(px(x), pz(z));
      g.rotate(Math.atan2(q.tz, q.tx));
      g.fillStyle = i & 1 ? '#9c2430' : '#e9dfc8';
      g.fillRect((-h * S) / 2, -0.45 * S, h * S, 0.9 * S);
      g.restore();
    });
    g.fillStyle = '#e9dfc8';
    g.strokeStyle = '#3a2a1a';
    g.lineWidth = 3;
    circ(g, 2.6, 0);
    g.globalAlpha = 0.9;
    g.fillStyle = '#9c2430';
    for (let i = 0; i < 8; i++) {
      g.save();
      g.translate(K, K);
      g.rotate((i * TAU) / 8);
      g.beginPath();
      g.moveTo(0, -2.2 * S);
      g.lineTo(5, -0.6 * S);
      g.lineTo(-5, -0.6 * S);
      g.fill();
      g.restore();
    }
  } else if (kind === 'witch') {
    g.fillStyle = '#17211a';
    BIG();
    for (let i = 0; i < 220; i++) {
      const a = Math.random() * TAU,
        r = Math.random() * 18;
      g.globalAlpha = 0.3 + Math.random() * 0.4;
      g.fillStyle = ['#2b4030', '#162018', '#34503a', '#1f2c22'][i & 3];
      g.beginPath();
      g.ellipse(
        K + sn(a) * r * S,
        K + cs(a) * r * S,
        (0.5 + Math.random() * 1.6) * S,
        (0.3 + Math.random() * 1) * S,
        Math.random() * 3,
        0,
        TAU,
      );
      g.fill();
    }
    g.globalAlpha = 0.9;
    edge(-1.4, (3.6 * S) / 2, '#0d1f24');
    g.globalAlpha = 0.4;
    edge(-0.9, (1.5 * S) / 2, '#7dbfa8');
    g.globalAlpha = 1;
    sh.offset(-2).walk(0, 3.3, (a, x, z, i) => {
      if (i % 2) return;
      const rx = (1 + Math.random() * 1.5) * S;
      g.globalAlpha = 0.9;
      g.fillStyle = '#0d1f24';
      g.beginPath();
      g.ellipse(px(x), pz(z), rx, rx * 0.6, a, 0, TAU);
      g.fill();
      g.globalAlpha = 0.4;
      g.fillStyle = '#7dbfa8';
      g.beginPath();
      g.ellipse(px(x) - rx * 0.15, pz(z) - rx * 0.1, rx * 0.55, rx * 0.25, a, 0, TAU);
      g.fill();
    });
    g.globalAlpha = 0.9;
    g.lineWidth = 4;
    g.strokeStyle = '#7dffd0';
    circ(g, 9.4, 0);
    g.lineWidth = 2;
    g.strokeStyle = '#b49cff';
    circ(g, 8.6, 0);
    g.lineWidth = 3;
    g.strokeStyle = '#7dffd0';
    g.beginPath();
    for (let i = 0; i <= 5; i++) {
      const a = ((i * 2) / 5) * TAU + Math.PI;
      g.lineTo(K + sn(a) * 8.6 * S, K + cs(a) * 8.6 * S);
    }
    g.stroke();
    g.lineWidth = 3;
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU,
        r0 = 9.7,
        l = 0.5 + (i % 3) * 0.25;
      g.strokeStyle = i % 2 ? '#b49cff' : '#7dffd0';
      ln(g, sn(a) * r0, cs(a) * r0, sn(a) * (r0 + l), cs(a) * (r0 + l));
    }
    g.fillStyle = '#3a2f66';
    circ(g, 2.4, 1);
    g.strokeStyle = '#b49cff';
    g.lineWidth = 3;
    circ(g, 2.4, 0);
    circ(g, 1.2, 0);
  }
  g.restore();
  if (kind === 'rex') edge(0.1, 10, '#0a0814');
  if (kind === 'idol') edge(0.1, 8, '#8a6414');
  if (kind === 'knight') edge(0.1, 8, '#3a2a1a');
  g.restore();
}
/* ───────── set dressing ───────── */
const GM = {};
const glowM = (hex, k = 0.55) =>
  GM[hex] ||
  (GM[hex] = seeThrough(
    toon(0xffffff, { vertexColors: true, emissive: hex, emissiveIntensity: k, flatShading: false }),
  ));
const bx = (w, h, d, c, p = [0, 0, 0], r = [0, 0, 0]) => [new THREE.BoxGeometry(w, h, d), c, p, r],
  cy = (a, b, h, c, p = [0, 0, 0], r = [0, 0, 0], n = 8) => [
    new THREE.CylinderGeometry(a, b, h, n),
    c,
    p,
    r,
  ],
  sp = (r, c, p = [0, 0, 0], s = [1, 1, 1]) => [
    new THREE.SphereGeometry(r, 8, 6),
    c,
    p,
    [0, 0, 0],
    s,
  ],
  to = (R, t, c, p = [0, 0, 0], r = [0, 0, 0], arc = TAU) => [
    new THREE.TorusGeometry(R, t, 6, 30, arc),
    c,
    p,
    r,
  ];
// move a welded group to (x,y,z) turned by yaw; the outline normals turn with it
function xf(g, x, y, z, yaw = 0, s = 1) {
  MM.compose(VV.set(x, y, z), QQ.setFromAxisAngle(UP, yaw), V(s, s, s));
  g.applyMatrix4(MM);
  const o = g.attributes.on;
  for (let i = 0; i < o.count; i++) {
    VV.fromBufferAttribute(o, i).applyQuaternion(QQ);
    o.setXYZ(i, VV.x, VV.y, VV.z);
  }
  return g;
}
const ring = (n, r, o, f) => {
  for (let i = 0; i < n; i++) {
    const a = o + (i / n) * TAU;
    f(a, sn(a) * r, cs(a) * r, i);
  }
};
const facing = (a) => a + Math.PI; // yaw that turns a piece standing at angle a to look at the centre
export function buildArena(kind, home, env) {
  const W = WILD[kind];
  if (!A[kind] && !W) return null;
  const grp = new THREE.Group();
  grp.position.set(home.x, 0, home.z);
  env.scene.add(grp);
  const solid = [],
    plain = [],
    glows = {},
    own = [],
    ticks = [],
    { paint, ink, baked, puff } = env;
  const sol = (list, x, y, z, yaw, s) => solid.push(xf(weld(list), x, y, z, yaw, s)),
    pl = (list, x, y, z, yaw, s) => plain.push(xf(weld(list), x, y, z, yaw, s)); // sol: inked; pl: small and many, no outline
  const glo = (hex, k, list, x, y, z, yaw, s) => {
    (glows[hex + '|' + k] || (glows[hex + '|' + k] = [])).push(xf(weld(list), x, y, z, yaw, s));
  };
  // a baked KayKit model, optionally recoloured: the shade of the model kept, the hue replaced by tint
  const tinted = {},
    tint = (n, c) => {
      const key = n + c;
      if (tinted[key]) return tinted[key];
      const g = baked(n).clone(),
        C = g.attributes.color,
        t = new THREE.Color(c);
      for (let i = 0; i < C.count; i++) {
        const l = Math.min(1, 0.25 + (C.getX(i) * 0.3 + C.getY(i) * 0.59 + C.getZ(i) * 0.11) * 1.5);
        C.setXYZ(i, t.r * l, t.g * l, t.b * l);
      }
      own.push(g);
      return (tinted[key] = g);
    };
  const inst = (n, x, z, yaw = 0, s = 1, y = 0, c = null) => {
    solid.push(xf((c ? tint(n, c) : baked(n)).clone(), x, y, z, yaw, s));
  };
  const mesh = (g, m, x, y, z) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = false;
    grp.add(o);
    own.push(g);
    return o;
  };
  const sh = env.shape.local(),
    rim = (d, step, f) => sh.walk(d, step, f),
    rimN = (d, n, f) => {
      const o = sh.offset(d);
      o.walk(0, o.per / n, f);
    },
    c = {
      sol,
      pl,
      glo,
      inst,
      tint,
      mesh,
      ticks,
      glowM,
      puff,
      grp,
      ring,
      home,
      env,
      sh,
      rim,
      rimN,
      own,
    };
  {
    const sk = { rex: ['#17132b', 8], witch: ['#1b261d', 8], idol: ['#cdbf9c', 8] }[kind];
    if (sk) {
      const sh = env.shape.local(),
        f = (Q) => Q.poly.map((p) => new THREE.Vector2(p[0], -p[1])),
        shp = new THREE.Shape(f(sh.offset(sk[1])));
      shp.holes.push(new THREE.Path(f(sh.offset(0.3))));
      const g = weld([[new THREE.ShapeGeometry(shp).rotateX(-Math.PI / 2), sk[0], [0, 0.035, 0]]]);
      own.push(g);
      const m = new THREE.Mesh(g, paint);
      m.receiveShadow = true;
      grp.add(m);
    }
  }
  let set = null;
  const loose = {}; // things that stand alone, so they can break or shake
  if (W) {
    Object.assign(c, {
      put: (g, x, y, z, yaw = 0, s = 1) => g && solid.push(xf(g.clone(), x, y, z, yaw, s)),
      thin: (g, x, y, z, yaw = 0, s = 1) => g && plain.push(xf(g.clone(), x, y, z, yaw, s)), // reeds and rice: no ink, it would swallow them
      ground(g) {
        own.push(g);
        const m = new THREE.Mesh(g, paint);
        m.receiveShadow = true;
        grp.add(m);
      },
      // a strip of still water: pairs of points along it
      water(v, hex) {
        const g = new THREE.BufferGeometry(),
          n = v.length / 3,
          C = new THREE.Color(hex),
          ix = [];
        for (let i = 0; i + 3 < n; i += 2) ix.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
        g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        g.setAttribute(
          'normal',
          new THREE.Float32BufferAttribute(
            v.map((_, i) => (i % 3 === 1 ? 1 : 0)),
            3,
          ),
        );
        g.setAttribute(
          'color',
          new THREE.Float32BufferAttribute(
            v.map((_, i) => [C.r, C.g, C.b][i % 3]),
            3,
          ),
        );
        g.setIndex(ix);
        c.ground(g);
      },
      single(id, g, x, z, yaw = 0, s = 1) {
        if (!g) return;
        const q = xf(g.clone(), 0, 0, 0, yaw, s);
        own.push(q);
        loose[id] = env.inked(q, paint, x, 0, z, grp, ink);
        loose[id].castShadow = true;
      },
    });
    set = W.build(c);
  } else A[kind](c);
  if (solid.length) {
    const g = mergeGeometries(solid);
    own.push(g);
    env.inked(g, paint, 0, 0, 0, grp, ink).castShadow = false;
  }
  if (plain.length) {
    const g = mergeGeometries(plain);
    own.push(g);
    const m = new THREE.Mesh(g, paint);
    m.receiveShadow = true;
    grp.add(m);
  }
  for (const k in glows) {
    const [hex, i] = k.split('|'),
      g = mergeGeometries(glows[k]);
    own.push(g);
    const m = new THREE.Mesh(g, glowM(hex, +i));
    m.castShadow = false;
    grp.add(m);
  }
  return {
    solids: W?.solids || [],
    set,
    mud: (x, z) => !!W?.mud?.(x - home.x, z - home.z),
    ice: (x, z) => !!W?.ice?.(x - home.x, z - home.z),
    loose,
    tick(t, dt) {
      for (const f of ticks) f(t, dt);
    },
    dispose() {
      grp.removeFromParent();
      for (const g of own) g.dispose();
      grp.traverse((o) => {
        if (o.material && o.material.isShaderMaterial) return;
      });
    },
  };
}
const A = {
  /* Reactor Rex: a rectangular studio stage, monitor walls on three sides, a raised dais at the back */
  rex(c) {
    const { sol, pl, glo, inst, glowM, sh, rim } = c,
      P = '#ff5ec4',
      Cy = '#22e6ff',
      D = '#14101f',
      cols = [P, Cy, '#ffd84a', '#8cff7a', '#b49cff', '#ff8a5a'],
      hx = sh.x1,
      hz = sh.z1,
      fc = (x, z) => Math.atan2(x, z) + Math.PI;
    const panel = (x, z, yaw, y, seed) => {
      const L = [bx(4.3, 3.1, 0.4, D, [0, 1.55, 0])],
        G = [bx(3.9, 2.7, 0.1, '#12305a', [0, 1.55, 0.22])];
      let q = seed;
      const rn = () => (q = (q * 9301 + 49297) % 233280) / 233280;
      G.push(bx(3.7, 0.2, 0.06, '#ff3a55', [0, 2.7, 0.28]));
      for (let i = 0; i < 7; i++) {
        const ro = 2.4 - i * 0.3,
          w = 0.5 + rn() * 1.9;
        G.push(
          bx(0.42, 0.15, 0.05, cols[(rn() * 6) | 0], [-1.55, ro, 0.27]),
          bx(w, 0.12, 0.05, '#e8f4ff', [-1.25 + 0.2 + w / 2, ro, 0.27]),
        );
      }
      sol(L, x, y, z, yaw);
      glo('#4a7aa0', 0.7, G, x, y, z, yaw);
    };
    for (let i = 0; i < 6; i++) panel((i - 2.5) * 4.8, -hz - 0.55, 0, 0.3, i * 7 + 3);
    for (let i = 0; i < 5; i++) panel((i - 2) * 4.8, -hz - 0.9, 0, 3.5, i * 5 + 11); // back wall, two rows
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        panel(s * (hx + 0.55), -10 + i * 5, (-s * Math.PI) / 2, 0.3, i * 3 + s * 40 + 60);
      for (let i = 0; i < 3; i++)
        panel(s * (hx + 0.9), -7.5 + i * 5, (-s * Math.PI) / 2, 3.5, i * 4 + s * 30 + 90);
    } // both side walls
    {
      const L = [bx(9.6, 3.4, 0.4, D, [0, 0, -0.1])],
        G = [
          bx(0.5, 2.2, 0.3, '#ff2a3a', [-3.15, 0, 0.1]),
          bx(1.2, 0.5, 0.3, '#ff2a3a', [-2.8, -0.85, 0.1]),
          bx(0.5, 2.2, 0.3, '#ff2a3a', [-1.45, 0, 0.1]),
          bx(0.5, 2.5, 0.3, '#ff2a3a', [-0.35, 0, 0.1], [0, 0, 0.26]),
          bx(0.5, 2.5, 0.3, '#ff2a3a', [0.75, 0, 0.1], [0, 0, -0.26]),
          bx(0.5, 2.2, 0.3, '#ff2a3a', [2.1, 0, 0.1]),
          bx(1.1, 0.45, 0.3, '#ff2a3a', [2.7, 0.88, 0.1]),
          bx(1.0, 0.45, 0.3, '#ff2a3a', [2.65, 0, 0.1]),
          bx(1.1, 0.45, 0.3, '#ff2a3a', [2.7, -0.88, 0.1]),
          cy(0.42, 0.42, 0.3, '#ff2a3a', [-4.25, 0, 0.1], [Math.PI / 2, 0, 0], 14),
        ];
      sol(L, 0, 8.9, -hz - 1.6, 0);
      glo('#ff2a3a', 0.9, G, 0, 8.9, -hz - 1.6, 0);
      c.ticks.push((t) => {
        glowM('#ff2a3a', 0.9).emissiveIntensity = 0.55 + 0.45 * (sn(t * 3) > -0.3 ? 1 : 0.15);
      });
    }
    for (const [x, z] of [
      [-1, -10],
      [1, -10],
      [-1, 0],
      [1, 0],
      [-1, 9.5],
      [1, 9.5],
    ].map(([s, z]) => [s * (hx - 1.3), z])) {
      sol(
        [
          cy(0.05, 0.06, 2.4, D, [0, 1.2, 0]),
          cy(0.5, 0.62, 0.1, D, [0, 0.05, 0]),
          bx(0.2, 0.3, 0.1, D, [0, 2.45, -0.12]),
        ],
        x,
        0,
        z,
        fc(x, z),
      );
      glo(
        '#fff2d8',
        0.9,
        [to(0.78, 0.1, '#fffbe8', [0, 2.6, 0.1], [-0.12, 0, 0])],
        x,
        0,
        z,
        fc(x, z),
      );
    } // ring lights on stands
    rim(-0.55, 2.4, (a, x, z, i) =>
      glo(
        i & 1 ? Cy : P,
        0.8,
        [bx(2.1, 0.05, 0.22, i & 1 ? Cy : P, [0, 0.05, 0])],
        x,
        0,
        z,
        a + Math.PI / 2,
      ),
    ); // LED ticks round the floor edge, pink and cyan in turn
    c.ticks.push((t) => {
      glowM('#ff5ec4', 0.8).emissiveIntensity = 0.45 + 0.5 * (0.5 + 0.5 * sn(t * 2.4));
      glowM('#22e6ff', 0.8).emissiveIntensity = 0.45 + 0.5 * (0.5 + 0.5 * sn(t * 2.4 + Math.PI));
    });
    {
      const z = -hz + 2.6;
      sol(
        [bx(14, 0.25, 5, D, [0, 0.12, 0]), bx(12.8, 0.25, 4.2, '#2b2243', [0, 0.37, -0.1])],
        0,
        0,
        z,
        0,
      );
      glo(
        '#ff5ec4',
        0.8,
        [bx(14.1, 0.07, 0.1, P, [0, 0.27, 2.5]), bx(12.9, 0.06, 0.1, Cy, [0, 0.52, 2.0])],
        0,
        0,
        z,
        0,
      );
      inst('armch', 0, z - 0.6, 0, 1.9, 0.5, '#c63a92');
    } // the dais
    for (const s of [-1, 1]) {
      inst('cabS', s * 9, -hz + 1.4, -s * 0.3, 2.2, 0, '#2b2243');
      inst('lampS', s * 11.4, -hz + 3.4, 0, 1.15, 0, '#3a3150');
    }
    glo(Cy, 0.8, [bx(28.8, 0.06, 0.2, Cy, [0, 0.06, 0])], 0, 0, hz - 0.4, 0);
    for (let i = 0; i < 11; i++) {
      const x0 = (i - 5) * 2.7,
        z0 = -hz + 0.5,
        x1 = rnd(-4, 4),
        z1 = rnd(-8, -3),
        pts = [...Array(7)].map((_, k) => {
          const f = k / 6;
          return V(x0 + (x1 - x0) * f + sn(f * 5 + i) * 0.5, 0.09, z0 + (z1 - z0) * f);
        });
      const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 0.09, 5);
      pl([[g, i % 3 ? '#15111f' : '#ff9a3a']], 0, 0, 0, 0);
    }
  },
  /* the Golden Idol: a long oval hall of fame, stands following the oval, the carpet down the long axis */
  idol(c) {
    const { sol, pl, glo, inst, glowM, puff, ticks, home, sh, rim, rimN } = c,
      G = '#e0b040',
      GD = '#a8782a',
      CR = '#efe3c4',
      up = (a, d) => {
        const o = sh.offset(d),
          r = o.ray(a),
          x = sn(a) * r,
          z = cs(a) * r,
          e = o.edge(x, z).e;
        return [x, z, Math.atan2(e.nx, e.nz) + Math.PI];
      };
    const tiers = [1.6, 3.5, 5.4];
    tiers.forEach((d, t) => {
      const h = 0.9 * (t + 1);
      rim(d, 2.7, (a, x, z, i, w) => {
        sol(
          [
            bx(w * 1.05, h, 1.9, i & 1 ? CR : '#e4d4ac', [0, h / 2, 0]),
            bx(w * 1.05, 0.08, 1.95, G, [0, h + 0.02, 0]),
          ],
          x,
          0,
          z,
          facing(a),
        );
      });
    });
    tiers.forEach((d, t) => {
      const h = 0.9 * (t + 1);
      rim(d + 0.1, 2.7, (a, x, z, i) => {
        if (i % 2 || Math.random() < 0.12) return;
        const up = Math.random() < 0.4;
        pl(
          [
            cy(0.2, 0.26, 0.7, '#d9d2c4', [0, h + 0.4, 0]),
            sp(0.19, '#ece6da', [0, h + 0.9, 0]),
            bx(0.2, 0.26, 0.06, '#26202c', [0, h + 0.45, 0.2]),
            bx(
              0.08,
              0.5,
              0.08,
              '#d9d2c4',
              [-0.3, h + (up ? 0.95 : 0.45), 0],
              [0, 0, up ? 0.35 : 0],
            ),
            bx(
              0.08,
              0.5,
              0.08,
              '#d9d2c4',
              [0.3, h + (up ? 0.95 : 0.45), 0],
              [0, 0, up ? -0.35 : 0],
            ),
          ],
          x,
          0,
          z,
          facing(a) + rnd(-0.1, 0.1),
          1.55,
        );
      });
    });
    rim(7.1, 3.9, (a, x, z, i, w) =>
      sol(
        [
          bx(w + 0.05, 6.6, 0.9, i & 1 ? '#e6d8b4' : '#dccb9e', [0, 3.3, 0]),
          bx(w + 0.1, 0.4, 1.1, G, [0, 6.7, 0]),
        ],
        x,
        0,
        z,
        facing(a),
      ),
    );
    rimN(5.4, 8, (a, x, z) => {
      inst('pillarD', x, z, facing(a), 1.15, 2.7, '#f0e2b8');
    });
    rimN(6.4, 8, (a, x, z) => inst('bnTri', x, z, facing(a), 1.15, 3, null));
    const bg = ['#e0222f', '#ffd020', '#1f7fe0', '#ff5ec4', '#27c26a'];
    [
      [Math.PI, 0],
      [Math.PI - 0.62, 1],
      [Math.PI + 0.62, 2],
      [Math.PI - 1.3, 3],
      [Math.PI + 1.3, 4],
      [Math.PI / 2, 0],
      [Math.PI * 1.5, 1],
    ].forEach(([a, k], j) => {
      const [x, z, yaw] = up(a, 6.7),
        e = j > 4 ? 0.1 : 0,
        L = [bx(7.6, 4.5, 0.5, G, [0, 0, -0.1])],
        B = [
          bx(7.1, 4, 0.1, bg[k], [0, 0, 0.2]),
          cy(1.4, 1.4, 0.1, '#ffd9a8', [-1.3, -0.1, 0.28], [Math.PI / 2, 0, 0], 18),
          cy(0.4, 0.4, 0.1, '#ffffff', [-1.9, 0.35, 0.34], [Math.PI / 2, 0, 0], 12),
          cy(0.4, 0.4, 0.1, '#ffffff', [-0.7, 0.35, 0.34], [Math.PI / 2, 0, 0], 12),
          cy(0.16, 0.16, 0.1, '#111', [-1.85, 0.3, 0.4], [Math.PI / 2, 0, 0], 8),
          cy(0.16, 0.16, 0.1, '#111', [-0.65, 0.3, 0.4], [Math.PI / 2, 0, 0], 8),
          cy(0.45, 0.45, 0.1, '#1a1018', [-1.3, -0.65, 0.36], [Math.PI / 2, 0, 0], 14),
          bx(2.3, 0.55, 0.1, '#ff2a2a', [1.9, -0.9, 0.3], [0, 0, 0.5]),
          bx(0.7, 0.7, 0.1, '#ff2a2a', [0.9, -1.35, 0.3], [0, 0, 0.78]),
          bx(0.35, 1.5, 0.1, '#ffffff', [2.5, 0.9, 0.3]),
          bx(0.35, 1.5, 0.1, '#ffffff', [3.05, 0.9, 0.3]),
          sp(0.2, '#ffffff', [2.5, -0.1, 0.3]),
          sp(0.2, '#ffffff', [3.05, -0.1, 0.3]),
        ];
      sol(L, x, j > 4 ? 7.9 : 8.6 + e, z, yaw);
      glo('#777777', 0.22, B, x, j > 4 ? 7.9 : 8.6 + e, z, yaw);
    });
    rimN(-1.9, 10, (a, x, z, i) => {
      if (Math.abs(x) < 3) return;
      const hl = i % 3 === 1,
        L = [bx(1.3, 0.9, 1.3, '#cdbf9c', [0, 0.45, 0]), bx(1.4, 0.12, 1.4, GD, [0, 0.95, 0])],
        Gd = [
          cy(0.3, 0.38, 1.1, G, [0, 1.6, 0]),
          cy(0.34, 0.28, 0.9, G, [0, 2.55, 0]),
          bx(0.14, 1.0, 0.14, G, [-0.5, 2.7, 0], [0, 0, 0.5]),
          bx(0.14, 1, 0.14, G, [0.5, 2.7, 0], [0, 0, -0.5]),
        ];
      if (!hl) Gd.push(sp(0.26, G, [0, 3.28, 0]));
      else Gd.push(sp(0.26, G, [0.9, 0.4, 0.9]));
      sol(L, x, 0, z, facing(a));
      glo('#a07018', 0.4, Gd, x, 0, z, facing(a) + (i & 1 ? 0.3 : -0.3));
      inst('coins', x * 0.9, z * 0.9, rnd(TAU), 1.1);
    });
    ticks.push((t, dt) => {
      if (Math.random() < dt * 14) {
        const a = rnd(TAU),
          r = Math.sqrt(Math.random()) * 13;
        puff(
          1,
          home.x + sn(a) * r,
          rnd(9, 12),
          home.z + cs(a) * r * 1.3,
          pickOne([0xffd76a, 0xffe9a0, 0xf0b838, 0xfff6d0]),
          { spd: 0.3, up: 0, size: 0.14, life: 7, grav: 2.4, spread: 0.2, power: 1.4 },
        );
      }
    });
  },
  /* the knight: a ruined rectangular tilting yard, a tower at every corner */
  knight(c) {
    const { sol, inst, rim, sh } = c,
      hx = sh.x1,
      hz = sh.z1,
      ST = ['#8f8a80', '#7c786f', '#9a948a'],
      mo = '#6e7f4a';
    for (const [ax, s] of [
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 1],
    ]) {
      const Lh = ax ? hz + 0.8 : hx + 1.8,
        off = ax ? hx + 1.8 : hz + 0.8;
      for (let i = 0; i < 9; i++) {
        if (Math.random() < 0.14) continue;
        const o = -Lh + (i * Lh) / 4 + 0.1,
          h = 1.5 + Math.random() * 2,
          w = 3.9,
          L = [
            bx(w, h, 1.1, pickOne(ST), [0, h / 2, 0]),
            bx(w * 0.7, 0.35, 1.2, mo, [rnd(-1, 1), h + 0.1, 0]),
          ];
        const x = ax ? s * off : o,
          z = ax ? o : s * off;
        sol(L, x, 0, z, ax ? Math.PI / 2 : 0);
        if (i % 2 && Math.abs(o) < hx - 0.6 && h > 1.8)
          inst(
            i % 4 === 1 ? 'bnShieldR' : 'bnShieldB',
            ax ? x - s * 0.7 : x,
            ax ? z : z - s * 0.7,
            ax ? (s > 0 ? -Math.PI / 2 : Math.PI / 2) : s > 0 ? Math.PI : 0,
            1.05,
            0.5,
          );
      }
    }
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const h = 6 + Math.random() * 2.5,
          x = sx * (hx + 1.8),
          z = sz * (hz + 0.8);
        sol(
          [
            cy(2, 2.3, h, '#85807a', [0, h / 2, 0], [0, 0, 0], 9),
            bx(1.2, 1.2, 1.2, '#85807a', [1.2, h + 0.4, 0]),
            bx(1.4, 0.9, 1.4, '#716d66', [-0.9, h + 0.2, 0.5]),
            cy(2.2, 2.2, 0.25, '#9c2430', [0, h * 0.75, 0], [0, 0, 0], 9),
          ],
          x,
          0,
          z,
          0,
        );
        inst('rubble', x - sx * 2.8, z - sz * 1.2, rnd(TAU), 1.3);
        inst('rubble', x - sx * 1.2, z - sz * 3, rnd(TAU), 1.1);
      }
    rim(-1.7, 4.4, (a, x, z, i) => {
      if (i % 5 === 3) {
        inst('rubble', x, z, a, 0.8);
        return;
      }
      inst(i % 3 ? 'barrier' : 'barrierCol', x, z, a, 1.05);
    }); // tilt rails along the edge, with gaps where they have fallen
    for (let i = 0; i < 4; i++) {
      const a = (i * TAU) / 4 + 0.7;
      inst('swordBr', sn(a) * 11.3, cs(a) * 11.3, rnd(TAU), 1.8);
    }
    for (const [x, z] of [
      [-10, -11],
      [11, -9.5],
      [-11.5, 9],
      [9.5, 11.5],
    ])
      inst('column', x, z, 0, 0.55);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        sol(
          [
            cy(0.06, 0.08, 4.6, '#4a3a2a', [0, 2.3, 0], [0, 0, 0], 6),
            bx(1.5, 0.7, 0.05, sx * sz > 0 ? '#9c2430' : '#2a5aa8', [0.78, 4.1, 0]),
          ],
          sx * 11.4,
          0,
          sz * 12.8,
          0,
        );
      }
  },
  /* the witch: a ritual in an irregular bog pentagon, a standing stone on every vertex, bog water along the edge */
  witch(c) {
    const { sol, pl, glo, inst, mesh, ring, rimN, ticks, glowM, puff, home, sh } = c,
      TL = '#7dffd0',
      VI = '#b49cff',
      V5 = sh.verts || [];
    V5.forEach((v, i) => {
      const l = Math.hypot(v[0], v[1]),
        x = (v[0] * (l - 1.1)) / l,
        z = (v[1] * (l - 1.1)) / l,
        h = 3.8 + Math.random() * 1,
        tl = rnd(-0.1, 0.1),
        a = Math.atan2(x, z),
        k = i & 1 ? TL : VI;
      sol(
        [
          bx(
            1.9,
            h,
            1,
            ['#58625a', '#4c564e', '#646e62'][i % 3],
            [0, h / 2 - 0.1, 0],
            [tl, 0, tl * 0.6],
          ),
          bx(1.4, 0.35, 0.9, '#44503c', [0.1, h - 0.1, 0], [tl, 0, tl * 0.6]),
        ],
        x,
        0,
        z,
        facing(a),
      );
      glo(
        k,
        0.9,
        [
          bx(0.26, 1.1, 0.06, k, [0, h * 0.55, 0.52]),
          bx(0.6, 0.14, 0.06, k, [0, h * 0.82, 0.52]),
          bx(0.14, 0.6, 0.06, k, [0.3, h * 0.3, 0.52]),
        ],
        x,
        0,
        z,
        facing(a),
      );
      const w = V5[(i + 1) % V5.length],
        mx = (v[0] + w[0]) * 0.44,
        mz = (v[1] + w[1]) * 0.44,
        h2 = 2.3 + Math.random() * 0.9;
      sol(
        [
          bx(1.2, h2, 0.7, '#4c564e', [0, h2 / 2 - 0.1, 0], [rnd(-0.1, 0.1), 0, 0]),
          bx(0.9, 0.25, 0.6, '#44503c', [0.05, h2 - 0.1, 0]),
        ],
        mx,
        0,
        mz,
        facing(Math.atan2(mx, mz)),
      );
    });
    rimN(3.2, 7, (a, x, z) =>
      inst('deadL', x + rnd(-1.5, 1.5), z + rnd(-1.5, 1.5), rnd(TAU), rnd(0.95, 1.35)),
    );
    rimN(1.1, 6, (a, x, z) => inst('postSkull', x, z, facing(a), 1.05));
    inst('crypt', 0, (V5[0] ? V5[0][1] : -18) - 4.4, 0, 1.9, 0, '#4e5c52');
    ring(5, 8.6, Math.PI, (a, x, z, i) => {
      inst('candle3', x, z, rnd(TAU), 1.6);
      glo('#ffb870', 0.9, [sp(0.1, '#fff0b0', [0, 1.1, 0])], x, 0, z, 0);
    });
    ring(6, 10.6, 0.3, (a, x, z, i) => {
      inst(i % 2 ? 'skullC' : 'boneA', x + rnd(-1, 1), z + rnd(-1, 1), rnd(TAU), i % 2 ? 1.1 : 0.9);
    });
    for (let i = 0; i < 12; i++) {
      const a = rnd(TAU),
        r = rnd(9.5, 11.5);
      inst('boneA', sn(a) * r, cs(a) * r, rnd(TAU), rnd(0.6, 1));
    }
    for (let i = 0; i < 70; i++) {
      const q = sh.at(rnd(sh.per)),
        d = rnd(-0.5, 3.2),
        h = rnd(1.3, 2.4);
      pl(
        [
          [
            new THREE.ConeGeometry(0.05, h, 4),
            pickOne(['#56683a', '#3f4f2c', '#6a7a46']),
            [0, h / 2, 0],
            [rnd(-0.2, 0.2), 0, rnd(-0.25, 0.25)],
          ],
        ],
        q.x + q.nx * d,
        0,
        q.z + q.nz * d,
        0,
      );
    }
    {
      const x = sn(-0.9) * 10.2,
        z = cs(-0.9) * 10.2;
      sol(
        [
          sp(0.95, '#2a2830', [0, 1.05, 0], [1, 0.8, 1]),
          to(0.9, 0.1, '#3a3842', [0, 1.5, 0], [Math.PI / 2, 0, 0]),
          ...[0, 1, 2].map((i) =>
            cy(
              0.07,
              0.09,
              0.5,
              '#2a2830',
              [sn(i * 2.1) * 0.55, 0.25, cs(i * 2.1) * 0.55],
              [0, 0, 0],
              6,
            ),
          ),
          bx(0.9, 0.12, 0.12, '#5a4028', [0.1, 0.1, 0.9], [0, 0.4, 0]),
          bx(0.9, 0.12, 0.12, '#5a4028', [-0.1, 0.1, 0.95], [0, -0.5, 0]),
        ],
        x,
        0,
        z,
        0,
      );
      glo(
        '#7dff9a',
        0.9,
        [cy(0.84, 0.84, 0.06, '#7dff9a', [0, 1.45, 0], [0, 0, 0], 14)],
        x,
        0,
        z,
        0,
      );
      ticks.push((t, dt) => {
        if (Math.random() < dt * 7)
          puff(1, home.x + x, 1.5, home.z + z, 0x7dff9a, {
            spd: 0.2,
            up: 1.8,
            size: 0.3,
            life: 0.9,
            power: 0.9,
          });
      });
    }
    glo(TL, 0.9, [to(9.4, 0.06, TL, [0, 0.06, 0], [Math.PI / 2, 0, 0])], 0, 0, 0, 0);
    ticks.push((t) => {
      glowM(TL, 0.9).emissiveIntensity = 0.5 + 0.5 * (0.5 + 0.5 * sn(t * 1.7));
      glowM(VI, 0.9).emissiveIntensity = 0.5 + 0.5 * (0.5 + 0.5 * sn(t * 1.7 + 2));
    });
    const orbs = [...Array(6)].map((_, i) =>
      mesh(new THREE.SphereGeometry(0.22, 10, 8), glowM(i & 1 ? TL : VI, 0.9), 0, 1.6, 0),
    );
    ticks.push((t, dt) => {
      orbs.forEach((o, i) => {
        const a = t * 0.18 + (i * TAU) / 6,
          r = 10.8 + sn(t * 0.5 + i) * 1.1;
        o.position.set(sn(a) * r, 1.5 + sn(t * 1.1 + i * 2) * 0.5, cs(a) * r);
      });
      if (Math.random() < dt * 3.5) {
        const q = sh.at(rnd(sh.per)),
          d = rnd(-3, 3);
        puff(1, home.x + q.x + q.nx * d, 0.3, home.z + q.z + q.nz * d, 0x9fc4aa, {
          spd: 0.15,
          up: 0.5,
          size: 1.5,
          life: 3.2,
          power: 0.55,
        });
      }
    });
  },
};
