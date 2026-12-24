// The shapes a blade arc can take (arcFx in fx.js) and which weapon draws which. All of them live in one shader, chosen by the
// uniform `s`, so a new look never compiles anything in play.
const ALL = 'crescent razor heavy brush whip claws flame frost bolt reaper'.split(' ');
export const LOOK = Object.fromEntries(ALL.map((n, i) => [n, i]));

/** found weapons by id; anything missing keeps the plain crescent. */
export const WEAPON_LOOK = {
  daggers: 'claws',
  icicles: 'claws',
  gauntlets: 'heavy',
  katana: 'brush',
  rapier: 'razor',
  buckler: 'razor',
  encore: 'razor',
  spear: 'razor',
  scythe: 'reaper',
  sickle: 'reaper',
  moonblade: 'reaper',
  whip: 'whip',
  ribbons: 'whip',
  censer: 'whip',
  hammer: 'heavy',
  chopped: 'heavy',
  cleaver: 'heavy',
  idolbreaker: 'heavy',
  door: 'heavy',
  wheel: 'heavy',
  halberd: 'frost',
  magma: 'flame',
  skillet: 'flame',
  lanterns: 'flame',
  stormfork: 'bolt',
  glaive: 'bolt',
  tonfa: 'bolt',
  comeback: 'bolt',
};

// s 0 to 9 are the arcs below; 10 and up are the straight shapes. u: 0 to 1 along the swing. d: 0 at the hero, 1 at the rim. e: depth in from the rim. q: 0 at the blade, 1 at the tail.
// th: how thick the arc is here. core: how much of that is white hot.
export const ARC_FS = `
varying vec3 v;
uniform float p, r, a, f, k, s;
uniform vec3 c;
float h1(float x) { return fract(sin(x * 91.7) * 4375.5); }
float n1(float x) { float i = floor(x), t = fract(x); return mix(h1(i), h1(i + 1.), t * t * (3. - 2. * t)); }
void main() {
  if (s > 9.5) { // straight shapes (lanceFx): a flat unit square, u 0 at the tail to 1 at the tip, x -1 to 1 across
    float x = v.x * 2., u = v.z + .5, w, hot;
    if (s > 19.5) { // dash: an ink brush, full at the head, coming apart into dry strands towards the tail
      w = pow(u, .6) * sqrt(max(0., 1. - pow(max(0., u - .86) / .14, 2.))) * (1. - p * .5);
      if (n1(x * 7. + n1(u * 4.) * 1.5) < (1. - u) * .9 + p * .6 - .12) discard;
      hot = step(.55, u) * step(abs(x + .15), w * .3);
    } else { // thrust: a lance that shoots out to a point, marked by the weapon's look (s - 10)
      float l = floor(s - 9.5);
      u /= min(1., .4 + p * 3.5);
      if (u > 1.) discard;
      w = (u < .72 ? pow(u / .72, .8) * .7 : (1. - u) / .28 * .8) * (1. - p * .65);
      if (l == 4.) x += sin(u * 16. - p * 9.) * .35 * (1. - u); // whip
      else if (l == 6.) w *= .55 + 1.1 * n1(u * 11. - p * 9.); // flame
      else if (l == 7.) w *= .45 + 1.1 * abs(fract(u * 5.) - .5) * 2.; // frost
      else if (l == 8.) x += (mix(h1(floor(u * 9.)), h1(floor(u * 9.) + 1.), fract(u * 9.)) - .5) * 1.3 * (1. - u); // bolt
      hot = max(step(.74, u), step(abs(x), w * .28));
    }
    if (abs(x) > w) discard;
    gl_FragColor = vec4(mix(c, vec3(1., 1., .96), hot) * 1.05, (1. - p * p) * .95);
    return;
  }
  float u = atan(v.x, v.z) / a * f + .5;
  float d = length(v.xz) / r;
  float h = min(1., p * 2.6);
  float q = clamp((h - u) / .85, 0., 1.);
  if (u > h) discard;
  float body = max(0., sin(min(1., q * 1.15 + .04) * 3.1416)), fade = 1. - p * .75;
  float e = .97 - d, th = .42 * body * fade, core = .5;
  if (s < .5) {
  } else if (s < 1.5) { // razor: a hairline, with a fainter one inside it
    th *= .3;
    if (e > .15) { e -= .17 + .1 * q; th *= .45; core = 0.; }
  } else if (s < 2.5) { // heavy: a thick slab, blunt in front, its inner edge torn
    th = .56 * sqrt(max(0., min(1., q * 7.) * (1. - q))) * fade;
    th *= .72 + .4 * n1(u * 17.);
    core = .24;
  } else if (s < 3.5) { // brush: dry ink strokes that come apart towards the tail
    th *= 1.15;
    if (n1(d * 46. + n1(u * 5.) * 1.5) < q * .75 + p * .45 - .12) discard;
    core = .3;
  } else if (s < 4.5) { // whip: a thin line that snakes
    e -= .13 + .1 * sin(u * 25. - p * 9.) * (.35 + q);
    th = .11 * sqrt(body) * fade;
  } else if (s < 5.5) { // claws: three cuts side by side
    float b = e / .17, w = floor(b);
    if (b < 0. || w > 2.) discard;
    e = abs(fract(b) - .4) * .17;
    th = .062 * body * fade * (1. - w * .18);
    core = .45;
  } else if (s < 6.5) { // flame: tongues licking inwards
    th = (.1 + .52 * pow(n1(u * 15. + p * 5.), 1.6)) * sqrt(body) * fade;
    core = .3;
  } else if (s < 7.5) { // frost: straight-sided shards of uneven length
    float b = u * a * 3.4, i = floor(b), t = abs(fract(b) - .5) * 2.;
    th = (.2 + .42 * h1(i + 3.)) * (1. - t) * sqrt(body) * fade;
    core = .35;
  } else if (s < 8.5) { // bolt: a jagged line and a second, broken one
    float b = u * a * 5., i = floor(b), z = mix(h1(i), h1(i + 1.), fract(b));
    float g = abs(e - .06 - z * .2), g2 = abs(e - .3 - (1. - z) * .16);
    float w = .042 * sqrt(body) * fade;
    e = g < g2 ? g : g2 * 1.7 + step(.5, h1(i + 9.));
    th = w;
    core = .5;
  } else { // reaper: a wide hollow moon, bright rim, faint inside
    th *= 1.3;
    if (e > th * .28 && e < th * .8) discard;
    core = .2;
  }
  if (e < 0. || e > th) discard;
  vec3 o = e < th * core ? vec3(1., 1., .96) : c;
  gl_FragColor = vec4(o * 1.05, (1. - p * p) * .95);
}`;
