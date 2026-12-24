// Heroes, enemies, bosses, NPCs and gear. Every figure faces +z and is built from seven bones.
// The code lives in models/, one file per kind of thing; this file only re-exports it, so imports elsewhere stay the same.
//   kit.js              geometry shorthands, faces, limbs, smooth re-cut (hi), gold paint, shared colours
//   heroFigures.js      hero bodies (HERO)          foeFigures.js      regular enemies (FOE)
//   folkFigures.js      enemies modelled in Blender (FOLK, from assets/foes.json)
//   figure.js           builds a figure from its bones (figure, STANCE, shade)
//   pose.js             springs and posing (pose, react, SW, kick)
//   gear.js             weapons, thrown things, arrows
//   npcFigures.js       talking NPCs             creatureFigures.js the Big Slime and the Gallows wraith
//   bossFigures.js      Reactor Rex, the Golden Idol and their props        ruinFigures.js the Ruins bosses
// A new figure: add its bones to HERO or FOE (or a new *Figures.js that adds to DEF), and export it here if other modules need it.
export { HEAD0, figure, shade, dropFigure, STANCE } from './models/figure.js';
export { SW, kick, react, pose, spring, FEET } from './models/pose.js';
export { THROWN, WEAPON, ARROW } from './models/gear.js';
export { NPC } from './models/npcFigures.js';
export { slimeFigure, wraithFigure } from './models/creatureFigures.js';
export { rexFigure, prop, idolFigure, thumbFace, crownOn } from './models/bossFigures.js';
export { ruinFigure } from './models/ruinFigures.js';
