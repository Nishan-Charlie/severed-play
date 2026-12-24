// The folk of clay, straw, stone and bronze: enemies modelled in Blender (tools/blender/build_foes.py), baked to
// assets/foes.json with one vertex-coloured part per bone. They use the same rig, material and ink as every other figure.
// sk holds each one's joint lengths, and must match SK in build_foes.py. rag sizes the bigger ones' ragdoll capsules.
import { FOE } from './foeFigures.js';
import { bakedPart } from './kit.js';

const J = await fetch('assets/foes.json')
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);
const BONES = ['torso', 'chest', 'head', 'A', 'B', 'AA', 'AH', 'L', 'LL', 'LF'];
/** the parts of one foe, already cut and welded; an older code-built foe stands in if the file is missing or damaged */
function folk(id, standIn, o) {
  try {
    const bones = {};
    for (const b of BONES) if (J[`${id}.${b}`]) bones[b] = bakedPart(J[`${id}.${b}`]);
    if (!bones.torso || !bones.head || !bones.A || !bones.L) throw Error('parts missing');
    if (bones.AA) bones.BB = bones.AA;
    return { pre: 1, bones, ...o };
  } catch (e) {
    console.warn('foe model', id, e);
    return FOE[standIn];
  }
}
export const FOLK = {
  mudling: folk('mudling', 'grunt', {
    s: 1.05,
    sk: { hip: 0.38, hx: 0.14, KN: 0.13, AN: 0.12, head: 0.42, sx: 0.3, sy: 0.36 },
  }),
  ragmoth: folk('ragmoth', 'bat', { wing: 1, s: 1.05 }),
  cairnling: folk('cairnling', 'grunt', {
    s: 1.15,
    sk: { hip: 0.36, hx: 0.17, KN: 0.13, AN: 0.12, head: 0.66, sx: 0.32, sy: 0.38 },
  }),
  noonstalk: folk('noonstalk', 'stalker', {
    s: 1.15,
    sk: {
      hip: 0.95,
      hx: 0.1,
      SP: 0.18,
      EL: 0.3,
      WR: 0.3,
      KN: 0.4,
      AN: 0.4,
      AH: 0.15,
      head: 0.78,
      sx: 0.22,
      sy: 0.56,
      rag: { L: [0.07, 0.13, 0, -0.2, 0, 'y', 1], LL: [0.06, 0.2, 0, -0.28, 0, 'y', 1] },
    },
  }),
  knell: folk('knell', 'warden', {
    s: 1.4,
    sk: {
      hip: 0.63,
      hx: 0.22,
      SP: 0.16,
      EL: 0.27,
      WR: 0.32,
      KN: 0.21,
      AN: 0.26,
      AH: 0.16,
      head: 0.6,
      sx: 0.52,
      sy: 0.46,
      rag: {
        torso: [0.32, 0.05, 0, 0.02, 0, 'y', 2],
        chest: [0.38, 0.05, 0, 0.22, 0, 'y', 1.6],
        head: [0.3, 0.1, 0, 0.27, 0.15, 'y', 0.8],
      },
    },
  }),
};
