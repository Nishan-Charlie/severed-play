/* skin(material, scope): folds worn pixel texture into an existing toon material.
   The texture is projected from whichever side a face looks toward (one lookup, no texture coordinates needed), so it
   works on the merged primitive figures, baked props and instanced scenery alike. It only scales brightness, so every
   model keeps its own colours; the kind of surface (stone, cloth, metal...) is read from that colour by TUNE.rules.

   scope 'figure': object space, so the texture rides with a moving body. 'world': world space, seamless across chunks.
   'ground': world space plus the ground memory (snow, dents, mud, wetness).

   Programs: one per (existing material variant x scope), all keyed by customProgramCacheKey so every material of the same
   variant shares one program. Nothing here changes during play; quality and tuning only move uniform values. */
import { THREE } from '../core/core.js';
import { TUNE } from './tune.js';
import { SU, SCOPE } from './shared.js';
import { KIND } from './atlas.js';

const kindOf = (n) => KIND[n] ?? 0;
// GLSL for one scope's colour rules: first match wins
function rulesGLSL(list) {
  let s = '',
    fallback = 0;
  for (const R of list) {
    if (R.else) {
      fallback = kindOf(R.else);
      continue;
    }
    let c = 'true';
    if (R.h)
      c +=
        R.h[0] <= R.h[1]
          ? `&&q.x>=${f(R.h[0])}&&q.x<=${f(R.h[1])}`
          : `&&(q.x>=${f(R.h[0])}||q.x<=${f(R.h[1])})`;
    if (R.s) c += `&&q.y>=${f(R.s[0])}&&q.y<=${f(R.s[1])}`;
    if (R.l) c += `&&q.z>=${f(R.l[0])}&&q.z<=${f(R.l[1])}`;
    s += `if(${c})return ${kindOf(R.k)};`;
  }
  return s + `return ${fallback};`;
}
const f = (n) => (Number.isInteger(n) ? n + '.' : String(n));

const HSL = `vec3 sHsl(vec3 c){float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),l=(mx+mn)*.5,d=mx-mn,h=0.,s=0.;
if(d>1e-4){s=d/(1.-abs(2.*l-1.));h=mx==c.r?mod((c.g-c.b)/d,6.):mx==c.g?(c.b-c.r)/d+2.:(c.r-c.g)/d+4.;h*=60.;}return vec3(h,s,l);}
`;
const K = (n) => kindOf(n) + '.';

/* fragment: after the vertex/instance colour is applied, before lighting, so the three toon bands stay flat */
function fragMain(scope) {
  let s = `{vec3 sC=sqrt(max(diffuseColor.rgb,vec3(0.)));
float sK=sKindOver>=0.?sKindOver:float(sKind(sHsl(sC)));
vec3 sAn=abs(vSN);
vec2 sUv=sAn.y>max(sAn.x,sAn.z)?vSP.xz:sAn.x>sAn.z?vSP.zy:vSP.xy;
float sAmt=sArea.w*sScope.z*sStrength;
float sT=texture(sAtlas,vec3(sUv*sScope.x,sK)).r;
diffuseColor.rgb*=1.+(sT-.5)*2.*sKc[int(sK)]*sAmt;
vec3 sN=texture(sNoise,vSP.xz*.045+vSP.yy*.03).rgb;
float sAge=sArea.x*sAmt;
float sG=smoothstep(.5,.85,sN.r)*.3+(1.-smoothstep(0.,.55,vSY-sFloor))*.2*sScope.w;
diffuseColor.rgb*=1.-sG*sAge;
float sB=smoothstep(.55,.8,sN.g)*sAge;
if(sK==${K('metal')})diffuseColor.rgb=mix(diffuseColor.rgb,sRust*(.8+.4*sN.b),sB*.55);
if((sK==${K('stone')}||sK==${K('brick')}||sK==${K('wood')}||sK==${K('cobble')})&&vSN.y>.25)diffuseColor.rgb=mix(diffuseColor.rgb,sMoss*(.8+.4*sN.b),sB*sArea.y*smoothstep(.25,.7,vSN.y));
`;
  if (scope === 'figure')
    // a muddy or snowy band on the legs after walking through it (sFeet: x height above the floor, y amount; sFeetC its colour)
    s += `diffuseColor.rgb=mix(diffuseColor.rgb,sFeetC*(.85+.3*sT),sFeet.y*(1.-smoothstep(sFeet.x-.06,sFeet.x,vSY-sFloor)));
`;
  if (scope === 'ground')
    s += `vec2 sM=(vSP.xz-sMem.xy)*sMem.z+.5;
if(sMem.w>0.&&sM.x>0.&&sM.y>0.&&sM.x<1.&&sM.y<1.){
vec4 sF=texture(sField,sM),sR=texture(sMemT,sM);
float sDx=texture(sMemT,sM+vec2(sTex,0.)).r-sR.r,sDz=texture(sMemT,sM+vec2(0.,sTex)).r-sR.r;
float sMud=max(smoothstep(.3,.65,sF.g),sR.b);
float sSn=smoothstep(.12,.42,max(sArea.z,sF.b))*sArea.w;
float sMt=texture(sAtlas,vec3(vSP.xz*sScope.x,${K('mud')})).r,sSt=texture(sAtlas,vec3(vSP.xz*sScope.x,${K('snow')})).r;
vec3 sCol=mix(diffuseColor.rgb,sMudC*(1.+(sMt-.5)*.6),sMud*sArea.w);
sCol=mix(sCol,sSnowC*(1.+(sSt-.5)*.35),sSn);
float sDent=sR.r*max(sSn,sMud);
sCol*=1.-sDent*.36-clamp((sDx*sLight.x+sDz*sLight.y)*14.,-.34,.34)*max(sSn,sMud);
sCol=mix(sCol,sCol*vec3(.78,.86,1.),sDent*sSn);
sCol*=1.-.32*max(sR.g,sF.r*.6)*(1.-sSn);
sCol+=vec3(.09)*sMud*step(.82,sN.b)*(1.-sDent);
diffuseColor.rgb=sCol;}
`;
  return s + '}';
}

const HEAD = `uniform sampler2DArray sAtlas;uniform sampler2D sNoise,sMemT,sField;uniform float sKc[32],sKindOver,sStrength,sFloor,sTex,sTime;
uniform vec4 sArea,sScope,sMem;uniform vec2 sLight,sFeet;uniform vec3 sMoss,sRust,sMudC,sSnowC,sFeetC;
varying vec3 vSP,vSN;varying float vSY;
`;
const VERT = (scope) =>
  `{vec4 sW=vec4(transformed,1.);vec3 sNo=objectNormal;
#ifdef USE_INSTANCING
sW=instanceMatrix*sW;sNo=mat3(instanceMatrix)*sNo;
#endif
sW=modelMatrix*sW;vSY=sW.y;` +
  (scope === 'figure'
    ? 'vSP=transformed;vSN=objectNormal;}'
    : 'vSP=sW.xyz;vSN=normalize(mat3(modelMatrix)*sNo);}');

const rules = {};
const kindFn = (scope) => (rules[scope] ||= `int sKind(vec3 q){${rulesGLSL(TUNE.rules[scope])}}\n`);

/**
 * Give a toon material worn pixel texture. Returns the material.
 * @param {THREE.Material} m   a MeshToonMaterial (from toon()), possibly already patched by rim(), seeThrough(), fadeable()...
 * @param {'figure'|'world'|'ground'} scope
 * @param {{kind?: string, strength?: number, floor?: number}} o
 *   kind: force one kind instead of reading it from colour; strength: scales this material only (0..1.5);
 *   floor: world height of the ground under it (for the dirt band and the feet band; figures update it as they move)
 */
export function skin(m, scope = 'world', o = {}) {
  if (!m || m.userData.surf) return m;
  const key = m.customProgramCacheKey() + '|surf-' + scope,
    old = m.onBeforeCompile,
    own = {
      sKindOver: { value: o.kind ? kindOf(o.kind) : -1 },
      sStrength: { value: o.strength ?? 1 },
      sFloor: { value: o.floor ?? 0 },
      sFeet: { value: new THREE.Vector2(0, 0) },
      sFeetC: { value: SU.sMudC.value.clone() },
      sScope: SCOPE[scope],
    };
  m.userData.surf = own;
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s, r) => {
    old?.call(m, s, r);
    Object.assign(s.uniforms, SU, own);
    s.vertexShader =
      'varying vec3 vSP,vSN;varying float vSY;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n' + VERT(scope),
      );
    s.fragmentShader =
      HEAD +
      HSL +
      kindFn(scope) +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n' + fragMain(scope),
      );
  };
  m.needsUpdate = true;
  return m;
}

/** the per-material values skin() added (kind, strength, floor, feet), or null */
export const surfOf = (m) => m?.userData.surf || null;
