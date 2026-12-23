// Add a hero: create a file beside this one, draw it in models.js, and list it here.
import ren from './ren.js';
import isolde from './isolde.js';
import vesper from './vesper.js';
import kael from './kael.js';
import juno from './juno.js';
import mortimer from './mortimer.js';
import barnaby from './barnaby.js';
import bit from './bit.js';
import { addUpgrades } from '../player/upgrades.js';
// Ren, Isolde and Kael are open from the start; the rest are earned (see each hero's unlock)
export const HEROES = [ren, isolde, kael, vesper, juno, mortimer, barnaby, bit];
for (const h of HEROES) addUpgrades(h.upgrades, h.id);
