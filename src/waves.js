/* Endless waves. Five waves make an area: four of hunting parties, then a boss. Every wave is a chamber on a new map,
   reached through a gate (paths.js); all chambers of an area share its region.
   Parties arrive one after another from different directions, so there is always a moment to split them. */
import {rnd,pickOne,TAU,V,dist} from './core.js';
import {G,P,L,S,has} from './state.js';
import {newWorld,makeArena,home,arena,phase,setPlace,spotNear,open,biomeIndex,REGIONS} from './world.js';
import {spawn,TYPES,TRAITS,removeFoe} from './enemies.js';
import {num,banner,fade,foeCard} from './ui.js';
import {kill,sfx} from './fx.js';
import {clearLoot,dropChest} from './loot.js';
export const BOSSES=['knight','witch'];              // add a boss here once it exists in TYPES
export const loopOf=r=>Math.floor((r-1)/5);
/* ── difficulty dials ── */
export const DIAL={
 budget:r=>Math.min(140,(9+r*4.2+r*r*.16)*[.72,1,1.3][G.diff??1]),         // how much enemy cost a wave may use
 count:r=>Math.round(Math.min(46,7+r*2.4)*[.8,1,1.25][G.diff??1]), // most enemies in a whole wave, so cheap swarms stay small
 alive:r=>Math.min(26,8+Math.round(r*1.3)),             // most enemies on the field at once
 attackers:r=>2+(r>=3)+(r>=6)+(r>=10)+(r>=15)+(G.diff===2?1:0),        // melee enemies allowed to attack together
 party:r=>Math.max(3.4,6.2-r*.16),                   // seconds between parties
 elite:r=>r<3?0:Math.min(.42,.06+r*.022),
 window:r=>90+Math.min(60,Math.floor((r-1)/5)*10)}; // seconds a wave keeps sending parties: 90 in the first area, longer deeper in. Kill fast and more come, so more Aura
export function clearField(){for(const e of L.enemies)removeFoe(e);L.enemies.length=0;for(const h of L.haz)h.end();L.haz.length=0;L.timers.length=0;clearLoot()}
const put=(x,z)=>{P.body.setTranslation({x,y:.95,z},true);P.pos.set(x,0,z)};let biome=0;
let parties=[],next=0,from=0;export const left=()=>L.enemies.length+parties.reduce((s,p)=>s+p.length,0);
export function startWave(r){G.round=r;G.onWave?.(r);G.clear=0;G.spawnT=0;G.hold=0;G.between=false;G.granted=false;G.boss=r%5===0;G.addT=14;G.tokens=DIAL.attackers(r)+(has('wrath')?1:0);P.sta=P.staM;clearField();P.hero.onWave?.();parties=[];
  const enter=()=>{if(G.fresh){const a=loopOf(r)%REGIONS();newWorld(undefined,a);put(0,4);biome=a;for(const s of L.souls)kill(s.m);L.souls.length=0}if(G.boss){const h=makeArena(P.pos);put(h.x,h.z+8)}G.fresh=false;arena(G.boss);phase([4,0,1,2,3][r%5],r%5===1);G.boss?boss(r):hunt(r)};
  if(G.boss||G.fresh)fade(enter);else enter()}
function boss(r){const n=r/5-1,two=n>=3,list=two?BOSSES:[BOSSES[n%BOSSES.length]];if(!two)foeCard([TYPES[list[0]]],5);list.forEach((t,i)=>{const e=spawn(t,home.x+(two?(i?6:-6):0),home.z-8);e.cd=two?2:3.5;if(two){e.hp*=.62;e.max=e.hp}});const T=TYPES[list[0]];sfx.roar();banner(two?'Both of them':T.name,two?'They have been talking':T.say,3.4)}
/* Choose what comes, then deal it into parties. A wave brings the kinds it introduces plus at most three familiar ones,
   favouring the most recently learned, so the field never turns into a crowd of everything at once. */
export const freshAt=r=>Object.values(TYPES).filter(t=>t.from===r&&!t.boss);
export function compose(r){let b=DIAL.budget(r);const known=Object.entries(TYPES).filter(([,t])=>t.from&&t.from<=r),list=[],add=k=>{const g=TYPES[k].group||1;for(let i=0;i<g;i++)list.push(k);b-=TYPES[k].cost*g};
  const fresh=known.filter(([,t])=>t.from===r).map(([k])=>k),old=known.filter(([,t])=>t.from<r).sort((a,b)=>b[1].from-a[1].from).map(([k])=>k),cast=[];
  while(cast.length<Math.min(3,old.length)){const k=old[Math.min(old.length-1,Math.floor(Math.random()**1.6*old.length))];if(!cast.includes(k))cast.push(k)}
  for(const k of fresh)for(let i=0;i<(TYPES[k].group?1:2);i++)add(k);
  const pool=[...fresh,...cast],count=k=>list.filter(n=>n===k).length;let guard=0;
  while(b>.6&&list.length<DIAL.count(r)&&guard++<400){const k=fresh.length&&Math.random()<.35?pickOne(fresh):pickOne(pool),t=TYPES[k],c=t.cost*(t.group||1);if(c>b+.6||list.length+(t.group||1)>DIAL.count(r)+1)continue;if(t.ranged&&list.filter(n=>TYPES[n].ranged).length>=2+list.length*.3)continue;if((k==='warden'||k==='bear')&&count(k)>=1+(r>16)+(r>21))continue;if(k==='hexer'&&count(k)>=1+(r>16))continue;if(k==='duelist'&&count(k)>=1+(r>16)+(r>21))continue;add(k)}return list}
function enlist(r){const list=compose(r).sort(()=>Math.random()-.5).sort((a,b)=>(TYPES[b].from===r)-(TYPES[a].from===r)),size=Math.min(8,3+Math.floor(r/3));while(list.length)parties.push(list.splice(0,size));if(parties.length>1&&parties.at(-1).length<2)parties.at(-2).push(...parties.pop())}
function hunt(r){const fresh=freshAt(r);enlist(r);G.spawnT=DIAL.window(r);next=.4;from=rnd(TAU);
  G.chestT=r%5===1&&r===1?14:rnd(7,16);G.chestOn=r===1||Math.random()<.85;
  // new kinds come first, after a card that says how to beat them; the hunt waits until it is read
  if(fresh.length)foeCard(fresh,7);
  const first=r%5===1;banner(first?setPlace(P.pos).name:`Wave ${r}`,first&&!fresh.length?`Area ${loopOf(r)+1}`:fresh.length?`${fresh.map(t=>t.name).join(' and ')} join${fresh.length>1?'':'s'} the hunt`:`${left()} are coming for you`,fresh.length?3.4:2.6)}
// Parties appear just out of sight. If the player is running, most of them appear ahead.
function gate(){const v=Math.hypot(P.vx,P.vz),ahead=v>3&&Math.random()<.6;return spotNear(P.pos,17,24,ahead?Math.atan2(P.vx,P.vz):from,.7)}
// left far behind: come back in from the front, so nobody can simply be outrun
export function regroup(e){const g=spotNear(P.pos,18,25,Math.hypot(P.vx,P.vz)>2?Math.atan2(P.vx,P.vz):null,.9);e.body.setTranslation({x:g.x,y:e.off+.05,z:g.z},true);e.st='idle';e.turn=false}
function arrive(){const p=parties[0],room=DIAL.alive(G.round)-L.enemies.length;if(room<Math.min(2,p.length))return false;const g=gate(),now=p.splice(0,room);if(!p.length)parties.shift();from+=TAU*rnd(.28,.72);
  now.forEach((k,i)=>{let x=g.x,z=g.z;for(let q=0;q<12;q++){const a=rnd(TAU),d=rnd(.6,2.8),u=g.x+Math.sin(a)*d,v=g.z+Math.cos(a)*d;if(open(u,v)){x=u;z=v;break}}const T=TYPES[k],elite=!TYPES[k].group&&!['warden','bear','gourd'].includes(k)&&Math.random()<DIAL.elite(G.round)?pickOne(Object.keys(TRAITS)):null;spawn(k,x,z,{elite,yaw:Math.atan2(P.pos.x-x,P.pos.z-z)})});return true}
export function stepWaves(dt){const b=biomeIndex(P.pos.x,P.pos.z);if(b!==biome){biome=b;const n=setPlace(P.pos).name;if(!G.boss)banner(n,'',2.2)}
  if(G.boss){if(!L.enemies.length)G.clear+=dt;else if(G.round>=10&&(G.addT=(G.addT??14)-dt)<=0&&L.enemies.length<4){G.addT=16;from=rnd(TAU);for(let i=0;i<2+(G.round>=20);i++)spawn(pickOne(['thistle','grunt','hound','bat','bat']),home.x+rnd(-9,9),home.z+rnd(-9,9))}return}
  if(G.hold<=0&&G.spawnT>0){if((G.spawnT-=dt)<=0)parties=[];else if(!parties.length)enlist(G.round)} // the window closes: whoever is still out there is the last of the wave
  if(G.hold>0)G.hold-=dt;else if(parties.length){next-=dt;if(next<=0||L.enemies.length<=1&&next<DIAL.party(G.round)-1.2)next=arrive()?DIAL.party(G.round):.6}
  if(G.chestOn&&(G.chestT-=dt)<=0&&(parties.length||L.enemies.length>2)){G.chestOn=false;dropChest(Math.max(20,32-G.round*.4))}
  if(!L.enemies.length&&!parties.length)G.clear+=dt;else G.clear=0}
