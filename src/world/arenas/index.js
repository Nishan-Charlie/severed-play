// The mythic bosses' arenas: one module each. None is a circle or mirrors itself; each is laid out for its boss's own moves.
// An arena gives: poly (its floor, metres round the plaza's centre), floor() (paint on the ground), build() (what stands on
// and round it), solids ({x, z, r, id}: things to walk round and charge into) mud(x, z), true where the ground is slow,
// and ice(x, z), true where it is slippery. What build() gives back is the arena's `set`, for its boss to use.
import { bakedPart } from '../../animation/models/kit.js';
import { HOLLOW } from './hollow.js';
import { BARROW } from './barrow.js';

export const WILD = { hollow: HOLLOW, barrow: BARROW };
const J = await fetch('assets/arenas.json')
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({})),
  geo = {};
/** a modelled piece (tools/blender/build_arena_props.py), or null if the file is missing */
export const piece = (n) => geo[n] || (J[n] ? (geo[n] = bakedPart(J[n])) : null);
