// A chamber's blocks as things: lips along the edge, ledges with ramps, chasms, pillars, cover, low walls, spike grates, breakables.
import RAPIER from 'rapier';
import { THREE, scene, TAU, rnd, pickOne, inkWorld as ink, inked } from '../core/core.js';
import { placeRuin } from './ruins.js';
import { biomeIndex } from './terrainNoise.js';
import { fix, world, grp, G_D } from './worldPhysics.js';
import {
  CA,
  stoneC,
  CO,
  raw,
  QT,
  EU,
  baked,
  paint,
  pillarG,
  batch,
  mB,
  jarG,
  jarC,
  blockG,
} from './sceneryKit.js';
import { EB } from './regions.js';
import { props } from './debris.js';
import { RUD } from './stage.js';
import { chunks } from './chunks.js';

/* a chamber's blocks as things: lips along the edge, ledges with ramps of steps, chasms with dark walls, pillars, cover, low walls, spike grates, breakables.
   All of it lives in one chunk-like record ('room' in chunks), so raster() sees its walls and rocks and drop() frees its bodies, props and instanced meshes. */
const spikeG = (() => {
  const g = new THREE.ConeGeometry(0.15, 0.72, 5);
  g.translate(0, 0.36, 0);
  return g;
})();
function dressRoom(R) {
  const c = {
      i: 0,
      j: 0,
      X: 0,
      Z: 0,
      bi: biomeIndex(0, 0),
      plaza: false,
      walls: [],
      rocks: [],
      bodies: [],
      g: new THREE.Group(),
      fires: [],
      step: 2,
      props: [],
      room: 1,
    },
    B = EB[c.bi],
    S = R.BS,
    bl = [],
    dk = [],
    lip = [],
    deco = {},
    lv = [];
  scene.add(c.g);
  chunks.set('room', c);
  R.taken = []; // what the dressing stands on the floor, so the ground layout (groundLayout.js) keeps clear of it
  const stn = (k = 0) => {
      CA.set(pickOne(stoneC)).offsetHSL(0, 0, rnd(-0.05, 0.05) - k);
      return '#' + CA.getHexString();
    },
    top = () => {
      CA.set(pickOne(stoneC)).lerp(CO.set(B.ground[0]), 0.28).offsetHSL(0, 0, rnd(-0.03, 0.05));
      return '#' + CA.getHexString();
    };
  const put = (n, x, z, o = {}) => {
    if (!raw?.[n]) return false;
    (deco[n] || (deco[n] = [])).push([
      x,
      o.y ?? 0,
      z,
      o.s ?? 1,
      (o.s ?? 1) * (o.h ?? 1),
      o.s ?? 1,
      0,
      o.yaw ?? rnd(TAU),
      0,
      o.col ?? '#ffffff',
    ]);
    if (o.rad) c.rocks.push({ x, z, r: o.rad });
    R.taken.push({ x, z, r: o.rad || 0.5 * (o.s ?? 1) });
    return true;
  };
  // a stone lip along every edge, one piece per block so the blocks read
  for (const e of R.shape.E) {
    const n = Math.round(e.l / S);
    for (let q = 0; q < n; q++) {
      const u = (q + 0.5) / n,
        x = e.x0 + e.dx * u + e.nx * 0.12,
        z = e.z0 + e.dz * u + e.nz * 0.12,
        hz = Math.abs(e.dx) > Math.abs(e.dz);
      lip.push([
        x,
        0.13,
        z,
        hz ? e.l / n - 0.06 : 0.46,
        0.3 + rnd(0.06),
        hz ? 0.46 : e.l / n - 0.06,
        0,
        0,
        0,
        stn(),
      ]);
    }
  }
  // the Ruins (region 1): baked ruin modules (ruins.js) stand just outside the edge, a wall or a gap per block, pillars on the outer corners, low pieces on the camera side, and slabs on some floor blocks
  const ru = (role, x, z, y, o) => {
      const p = placeRuin(role, x, z, y, Math.random, { noBody: 1, ...o });
      for (const i of p.items) (deco[i.prop] || (deco[i.prop] = [])).push(i.m);
      R.taken.push(role === 'paving' ? { x, z, box: S / 2 } : { x, z, r: 1.3 });
      return p;
    },
    DR = [R.entry, ...R.doors],
    nearD = (x, z, r) => DR.some((d) => Math.hypot(x - d.ex, z - d.ez) < r);
  if (RUD) {
    const E = R.shape.E;
    E.forEach((e, i) => {
      const f = E[(i + E.length - 1) % E.length],
        n = Math.round(e.l / S),
        cam = e.nz > 0.3,
        y = Math.atan2(-e.tz, e.tx),
        cx = e.x0 + (e.nx + f.nx) * 0.62,
        cz = e.z0 + (e.nz + f.nz) * 0.62;
      if (R.shape.depth(cx, cz) < -0.3 && !nearD(cx, cz, 4.4))
        ru('pillar', cx, cz, 0, {
          id: cam || f.nz > 0.3 ? 'colStump' : Math.random() < 0.6 ? 'colTall' : 'colMid',
        });
      for (let q = 0; q < n; q++) {
        const u = (q + 0.5) / n,
          x = e.x0 + e.dx * u + e.nx * 0.75,
          z = e.z0 + e.dz * u + e.nz * 0.75,
          v = Math.random();
        if (nearD(x, z, 5.4)) continue;
        if (cam) {
          if (v < 0.45) ru('wall', x, z, y, { id: 'wallLow' });
          else if (v < 0.7) ru('rubble', x, z, rnd(TAU));
        } else if (v < 0.08) ru('arch', x, z, y);
        else if (v < 0.86) ru('wall', x, z, y);
        else ru('rubble', x, z, rnd(TAU));
        if (Math.random() < 0.2)
          ru(
            'overgrowth',
            x - e.nx * 0.3 + e.tx * rnd(-1.5, 1.5),
            z - e.nz * 0.3 + e.tz * rnd(-1.5, 1.5),
            rnd(TAU),
            { loose: 1 },
          );
      }
    });
    for (const d of DR)
      if (d.nz <= 0.3)
        for (const sg of [-1, 1]) {
          const x = d.ex + d.nz * sg * 5 + d.nx * 0.75,
            z = d.ez - d.nx * sg * 5 + d.nz * 0.75,
            g = R.shape.edge(x, z).e;
          if (g && Math.abs(g.nx - d.nx) < 0.1 && Math.abs(g.nz - d.nz) < 0.1)
            ru('wallEnd', x, z, Math.atan2(d.nx, d.nz));
        }
    for (let k = 0; k < R.GW * R.GW; k++)
      if (R.T[k] === 1 && Math.random() < 0.13)
        ru(
          'paving',
          ((k % R.GW) + 0.5 - R.ox) * S,
          (((k / R.GW) | 0) + 0.5 - R.oy) * S,
          (((Math.random() * 4) | 0) * Math.PI) / 2,
        );
  }
  // ledges: a stone cliff under a flagstone slab whose lip overhangs a little, a collider per block
  for (const L of R.ledges)
    for (const q of L.cells) {
      const h = L.h;
      bl.push(
        [q.x, h / 2 - 0.08, q.z, S, h - 0.16, S, 0, 0, 0, stn(0.06)],
        [q.x, h - 0.12, q.z, S + 0.14, 0.26, S + 0.14, 0, 0, 0, top()],
      );
      c.bodies.push(
        fix(RAPIER.ColliderDesc.cuboid(S / 2, h / 2, S / 2).setFriction(0.6), q.x, h / 2, q.z),
      );
      if (Math.random() < 0.5)
        put(
          pickOne(['bushRound', 'bushLump', 'fern', 'tall']),
          q.x + rnd(-1.2, 1.2),
          q.z + rnd(-1.2, 1.2),
          { y: h, s: rnd(0.9, 1.3), col: B.leaf[0] },
        );
    }
  // ramps: five steps to look at, one smooth slope to walk on
  for (const p of R.ramps) {
    const { dx, dz, h } = p,
      a = Math.atan2(h, S),
      th = 0.3,
      L = Math.hypot(S, h) + 0.5;
    for (let k = 1; k <= 5; k++) {
      const u = -S / 2 + ((k - 0.5) * S) / 5,
        y = (h * (k - 0.5)) / 5;
      bl.push([
        p.x + dx * u,
        y / 2,
        p.z + dz * u,
        dx ? S / 5 + 0.02 : S - 0.5,
        y,
        dx ? S - 0.5 : S / 5 + 0.02,
        0,
        0,
        0,
        k % 2 ? stn(-0.04) : stn(),
      ]);
    }
    QT.setFromEuler(EU.set(0, Math.atan2(-dz, dx), a, 'YXZ'));
    const ox_ = Math.sin(a) * th - Math.cos(a) * 0.25,
      oy = h / 2 - Math.cos(a) * th - Math.sin(a) * 0.25;
    c.bodies.push(
      fix(
        RAPIER.ColliderDesc.cuboid(L / 2, th, S / 2 - 0.25)
          .setRotation({ x: QT.x, y: QT.y, z: QT.z, w: QT.w })
          .setFriction(1),
        p.x + dx * ox_,
        oy,
        p.z + dz * ox_,
      ),
    );
  }
  // chasms: a stone lip round the hole, walls that darken as they drop, and black at the bottom
  for (const p of R.pits) {
    const w = p.hw * 2,
      d = p.hd * 2;
    for (const [x, z, sx, sz] of [
      [p.x, p.z - p.hd - 0.16, w + 0.64, 0.32],
      [p.x, p.z + p.hd + 0.16, w + 0.64, 0.32],
      [p.x - p.hw - 0.16, p.z, 0.32, d],
      [p.x + p.hw + 0.16, p.z, 0.32, d],
    ])
      lip.push([x, 0.09, z, sx, 0.2, sz, 0, 0, 0, stn()]);
    for (let y = 0; y < 3; y++) {
      const col =
          '#' +
          CA.set(stoneC[2])
            .multiplyScalar(0.55 - y * 0.17)
            .getHexString(),
        cy = -0.5 - y;
      dk.push(
        [p.x, cy, p.z - p.hd - 0.2, w + 0.4, 1, 0.4, 0, 0, 0, col],
        [p.x, cy, p.z + p.hd + 0.2, w + 0.4, 1, 0.4, 0, 0, 0, col],
        [p.x - p.hw - 0.2, cy, p.z, 0.4, 1, d, 0, 0, 0, col],
        [p.x + p.hw + 0.2, cy, p.z, 0.4, 1, d, 0, 0, 0, col],
      );
    }
    dk.push([p.x, -3.2, p.z, w + 0.4, 0.4, d + 0.4, 0, 0, 0, '#050608']);
  }
  // obstacles on their blocks
  for (const o of R.obst) {
    if (o.type === 5) {
      const m = new THREE.Group();
      m.position.set(o.x, 0, o.z);
      c.g.add(m);
      if (RUD) {
        m.scale.set(1.8, 1.15, 1.8);
        m.rotation.y = rnd(TAU);
        inked(baked(pickOne(['colTall', 'colTall', 'colMid'])), paint, 0, 0, 0, m, ink);
      } else inked(pillarG, paint, 0, 0, 0, m, ink);
      const p = {
        pillar: 1,
        x: o.x,
        z: o.z,
        r: 0.8,
        m,
        body: fix(RAPIER.ColliderDesc.cylinder(2, 0.8), o.x, 2, o.z),
      };
      c.props.push(p);
      props.push(p);
    } else {
      const w =
        o.type === 6
          ? { x: o.x, z: o.z, w: 2.6, d: 2.6, h: 1.9 }
          : { x: o.x, z: o.z, w: o.ax ? 0.9 : 3.4, d: o.ax ? 3.4 : 0.9, h: 1 };
      c.walls.push(w);
      if (RUD) {
        w.ru = 1;
        const y = (((Math.random() * 4) | 0) * Math.PI) / 2;
        if (o.type === 6) {
          (deco.plinth || (deco.plinth = [])).push([
            o.x,
            0,
            o.z,
            1.18,
            2.4,
            1.18,
            0,
            y,
            0,
            '#e2dccc',
          ]);
          if (Math.random() < 0.55)
            ru('statue', o.x, o.z, y, { id: pickOne(['statue', 'statueBroken']) }).items.length &&
              0;
          else ru('rubble', o.x + rnd(-0.5, 0.5), o.z + rnd(-0.5, 0.5), rnd(TAU), { y: 1.85 });
        } else
          (deco.wallLow || (deco.wallLow = [])).push([
            o.x,
            0,
            o.z,
            0.85,
            0.7,
            0.82,
            0,
            o.ax ? Math.PI / 2 : 0,
            0,
            '#e2dccc',
          ]);
      }
      if (o.type === 6 && Math.random() < 0.6)
        put(
          pickOne(['rockA', 'rockE', 'rockH']),
          o.x + rnd(-1.6, 1.6),
          o.z + 1.7 * (Math.random() < 0.5 ? -1 : 1),
          { s: rnd(0.5, 0.8), h: 0.6, col: stn(), rad: 0 },
        );
    }
  }
  for (const w of c.walls) {
    const lx = w.w >= w.d,
      Ln = lx ? w.w : w.d,
      D = lx ? w.w : w.w,
      rows = w.ru ? 0 : Math.max(2, Math.round(w.h / 0.5)),
      m = Math.max(2, Math.round(Ln / 1.2)),
      hh = w.h / rows;
    for (let a = 0; a < rows; a++)
      for (let b = 0; b <= m; b++) {
        const o = ((b - (a % 2 ? 0.5 : 0)) * Ln) / m - Ln / 2 + Ln / m / 2;
        if (o > Ln / 2 || o < -Ln / 2 || (a === rows - 1 && Math.random() < 0.3)) continue;
        const bw = Math.min((Ln / m) * 0.99, Ln / 2 - Math.abs(o) + Ln / m / 2);
        CA.set(pickOne(stoneC));
        if (a >= rows - 2 && Math.random() < 0.3) CA.lerp(CO.set(B.leaf[1]), 0.32);
        bl.push([
          w.x + (lx ? o : 0),
          hh * (a + 0.5),
          w.z + (lx ? 0 : o),
          lx ? bw : D,
          hh * 0.99,
          lx ? D : bw,
          0,
          rnd(-0.03, 0.03),
          0,
          '#' + CA.getHexString(),
        ]);
      }
    c.bodies.push(
      fix(
        RAPIER.ColliderDesc.roundCuboid(
          Math.max(0.05, w.w / 2 - 0.3),
          Math.max(0.3, w.h / 2),
          Math.max(0.05, w.d / 2 - 0.3),
          0.3,
        ),
        w.x,
        w.h / 2,
        w.z,
      ),
    );
  }
  // spike grates (raised and lowered together, see stepWorld) and bog reeds
  const sp = [];
  for (const hz of R.hazards) {
    if (hz.type === 'spike') {
      bl.push([hz.x, 0.03, hz.z, S - 0.3, 0.06, S - 0.3, 0, 0, 0, '#3d3733']);
      for (let a = 0; a < 4; a++)
        for (let b = 0; b < 4; b++)
          sp.push([
            hz.x + ((a - 1.5) * S) / 4,
            0,
            hz.z + ((b - 1.5) * S) / 4,
            1,
            rnd(0.85, 1.15),
            1,
            0,
            rnd(TAU),
            0,
            '#cfc6b4',
          ]);
    } else
      for (let k = 0; k < 5; k++) {
        const a = rnd(TAU),
          d = rnd(1.4, 2.1);
        put(pickOne(['tall', 'sprig', 'fern']), hz.x + Math.sin(a) * d, hz.z + Math.cos(a) * d, {
          s: rnd(1, 1.5),
          col: B.grass[0],
        });
      }
  }
  if (sp.length) {
    const s = { g: new THREE.Group() };
    s.g.position.y = -0.8;
    c.g.add(s.g);
    batch(s, spikeG, mB, sp, true, false);
    R.spk = s.g;
  }
  // breakables, and two posts framing every doorway
  for (const q of R.jars) {
    const k = raw && Math.random() < 0.62 ? pickOne(['barrel', 'crate', 'keg']) : null,
      t = Math.floor(rnd(3)),
      m = inked(k ? baked(k) : jarG[t], paint, q.x, q.y, q.z, c.g);
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(q.x, q.y + 0.47, q.z)
        .setLinearDamping(0.8)
        .setAngularDamping(1.5),
    );
    world.createCollider(
      RAPIER.ColliderDesc.cylinder(0.46, 0.38)
        .setDensity(0.4)
        .setFriction(0.8)
        .setCollisionGroups(grp(G_D, 15)),
      body,
    );
    const p = { x: q.x, z: q.z, r: 0.45, m, body, c: k ? '#a8703c' : jarC[t] };
    c.props.push(p);
    props.push(p);
  }
  for (const d of [R.entry, ...R.doors])
    for (const s of [-1, 1]) {
      const x = d.ex + d.nz * s * 3.1 + d.nx * 0.7,
        z = d.ez - d.nx * s * 3.1 + d.nz * 0.7,
        m = new THREE.Group();
      m.position.set(x, 0, z);
      m.scale.setScalar(RUD ? 1.25 : 0.8);
      c.g.add(m);
      inked(RUD ? baked('colMid') : pillarG, paint, 0, 0, 0, m, ink);
    }
  batch(c, blockG, mB, bl);
  batch(c, blockG, mB, lip);
  batch(c, blockG, mB, dk, false, false);
  for (const k in deco) batch(c, baked(k), paint, deco[k]);
  c.g.visible = true;
}

export { dressRoom };
