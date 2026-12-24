/* Every number the surface library uses, in one table. Change a value here (or live in tools/surface-lab.html) and reload.
   Kinds are the layers of assets/surface/atlas.png (baked by tools/bake_surfaces.py); a kind's name is its key everywhere.

   Colour rules pick a kind from a surface's own colour, so existing models need no tagging. Each rule is
   { k: kind, h: [from, to] hue in degrees (may wrap, e.g. [340, 20]), s: [min, max] saturation, l: [min, max] lightness },
   all in sRGB HSL, tested in order; the first match wins and `else` is the fallback. */
export const TUNE = {
  on: 1, // 0 switches every surface effect off without recompiling anything

  // texels per metre (the atlas tiles are 16 texels a side) and how hard the texture shows, per kind of surface
  scope: {
    figure: { texel: 40, strength: 0.75, low: 1 }, // heroes, NPCs, enemies, bosses, held weapons: object space
    world: { texel: 22, strength: 1, low: 1 }, // walls, rocks, trees, props: world space
    ground: { texel: 18, strength: 0.9, low: 0 }, // the painted ground squares: world space, plus the ground memory
  },

  // contrast of each kind's detail tile (0 = smooth, 0.5 = very rough)
  kinds: {
    plain: 0,
    stone: 0.26,
    brick: 0.26,
    wood: 0.28,
    planks: 0.26,
    metal: 0.22,
    cloth: 0.2,
    leather: 0.24,
    bone: 0.18,
    skin: 0.1,
    dirt: 0.22,
    grass: 0.2,
    leaves: 0.24,
    mud: 0.24,
    snow: 0.16,
    gravel: 0.24,
    ripple: 0.3,
    cobble: 0.26,
  },

  rules: {
    figure: [
      { k: 'skin', h: [8, 48], s: [0.2, 0.8], l: [0.55, 0.88] },
      { k: 'bone', s: [0, 0.16], l: [0.74, 1] },
      { k: 'metal', s: [0, 0.16] },
      { k: 'leather', h: [8, 50], s: [0.18, 1], l: [0, 0.46] },
      { else: 'cloth' },
    ],
    world: [
      { k: 'leaves', h: [60, 185], s: [0.12, 1] },
      { k: 'wood', h: [12, 50], s: [0.2, 1], l: [0, 0.62] },
      { k: 'bone', s: [0, 0.12], l: [0.8, 1] },
      { else: 'stone' },
    ],
    ground: [
      { k: 'grass', h: [55, 175], s: [0.1, 1] },
      { k: 'snow', s: [0, 0.3], l: [0.74, 1] },
      { k: 'gravel', s: [0, 0.2], l: [0.45, 1] },
      { else: 'dirt' },
    ],
  },

  // weathering: age 0 is new, 1 is very old. Each area may override it; wet areas grow moss
  age: 0.55,
  areas: {
    'Mire of Lanterns': { age: 0.8, moss: 1, wet: 0.6 },
    'Gallows Wood': { age: 0.75, moss: 0.7 },
    'Standing Stones': { age: 0.7, moss: 0.6 },
    'Burnt Chapel': { age: 0.85 },
    'Ossuary Steps': { age: 0.8 },
    'Frost Hollow': { age: 0.5, snow: 0.72 },
    'Salt Flats': { age: 0.45 },
  },
  moss: 0.25, // moss everywhere else
  colours: {
    moss: '#4d5e2c',
    rust: '#7a4127',
    mud: '#3b2c20',
    snow: '#e8eef4',
    water: '#223538', // rain water: dark, so the sky and the ground show in it
    waterLit: '#557579',
    murk: '#2b3622', // bog pools (they make you sick): murky green
    murkLit: '#5d6c3c',
    foam: '#d6e4e0',
    worm: '#b06a5e',
  },

  // the ground memory under the current chamber: dents, wetness and splashed mud
  memory: {
    size: 80, // metres covered, centred on the chamber
    res: { high: 512, medium: 384, low: 256 },
    refill: { snow: 18, mud: 7, bare: 2.5 }, // seconds for a dent to fill back in
    dry: 12, // seconds for wet ground to dry
    field: 160, // texels a side of the patch map (water, mud, snow drifts)
  },
  stamp: {
    // r: radius in metres, d: dent depth 0..1, w: wetness, m: mud splatter
    step: { r: 0.21, d: 0.9, w: 0.5, m: 0.4 },
    roll: { r: 0.42, d: 0.85, w: 0.7, m: 0.7 },
    dash: { r: 0.32, d: 0.6, w: 0.6, m: 0.6 },
    hit: { r: 1.6, d: 0.9, w: 0.4, m: 0.8 },
    fall: { r: 0.8, d: 0.7, w: 0.6, m: 0.6 },
    splash: { r: 1, d: 0, w: 1, m: 0.3 },
  },
  water: {
    res: { high: 256, medium: 160, low: 0 }, // ripple simulation texels a side (0 = drawn rings only)
    damp: 0.985, // how long ripples ring
    push: 0.55, // how hard a stamp pushes the water
    level: 0.035, // height of the water surface
    texel: 20, // water texels per metre: the pixel size of the water (the ground is 18)
    tile: 3.2, // metres one water tile covers (64 texels)
  },
  snow: { drifts: 1, puffs: 1 },
  worms: { max: 48, near: 2.6, back: 3.5 }, // count, burrow distance (m), seconds before coming back
  feet: { mud: 0.38, snow: 0.3, fade: 14 }, // height of the muddy or snowy band on legs (m), seconds to wear off
};
