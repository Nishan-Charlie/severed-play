/* Enemies. A new one needs: a figure in models.js, a row in TYPES, and attacks in ATK.
   Life of an enemy: camp (waits by the fire) > alert (sees you) > idle (holds its distance until given a turn) > wind > act */
import {THREE,scene,V,TAU,rnd,pickOne,clamp,damp,angd,dist,yawTo,RED,toon,mesh} from './core.js';
import {figure,pose,SW,ARROW} from './models.js';
import {puff,sparks,arcFx,cutFx,ringFx,telegraph,kill,sfx} from './fx.js';
import {G,P,L,has,shake,hitstop} from './state.js';
import {world,capsule,G_E,G_S,G_P,G_D,solid,open,los,toward,steps,props,breakProp,blast,mow,PLAZA,home,campSpots} from './world.js';
import {inside,flash,shoot,thrown,damage,die} from './combat.js';
import {hurt,parried} from './player.js';
import {num,banner,toast} from './ui.js';
import {meet} from './progress.js';
import {tickStatus,STATUS} from './status.js';
import {regroup} from './waves.js';
const tv=V(),bold=()=>[.8,1,1.28][G.diff??1];
/* Overall feel of the enemies. Fewer of them come (see DIAL in waves.js), each is tougher, hits harder and moves a little slower,
   so a fight is a handful of readable duels rather than a crowd. wind stretches every warning before an attack. */
export const FOE={hp:1.35,dmg:1.2,boss:1.12,spd:.86,wind:1.12};
export const ATK={
 chop:{shape:'arc',r:2.7,a:1.7,wind:.65,rec:.8,dmg:13,sw:'h',near:2.6},
 flurry:{shape:'arc',r:2.7,a:1.7,wind:.6,rec:.05,dmg:10,sw:'h',near:2.6,next:'flurry2',step:3},flurry2:{shape:'arc',r:2.8,a:1.9,wind:.42,rec:.95,dmg:12,sw:'b',step:3},
 pounce:{shape:'line',len:5,w:1.3,wind:.85,rec:1,dmg:16,sw:'v',near:5,charge:.24},
 thrust:{shape:'line',len:5,w:.95,wind:.7,rec:.75,dmg:15,sw:'t',near:4.7},
 twin:{shape:'line',len:5,w:.95,wind:.65,rec:.02,dmg:11,sw:'t',near:4.6,next:'twin2'},twin2:{shape:'line',len:5.6,w:.95,wind:.4,rec:.95,dmg:13,sw:'t'},
 scythe:{shape:'arc',r:4.1,a:2.7,wind:.95,rec:.95,dmg:16,sw:'h',near:3.6},
 smash:{shape:'circle',r:2.8,ahead:2.3,wind:1.2,rec:1.2,dmg:28,sw:'v',near:4,heavy:1,ring:7},
 rush:{shape:'line',len:11,w:2,wind:1.05,rec:.9,dmg:22,sw:'c',near:11,min:4,charge:.75},
 orbs:{kind:'orbs',n:3,wind:.9,rec:1.1,dmg:11,sw:'c',near:15},
 pyre:{kind:'pyre',wind:.75,rec:1.2,dmg:16,sw:'c',near:12},
 shove:{shape:'arc',r:2.5,a:1.3,wind:.45,rec:.3,dmg:7,sw:'t',near:2.5,kn:15,next:'chop'},
 lob:{kind:'lob',wind:.7,rec:.9,dmg:19,sw:'o',near:12},
 // light and quick
 nip:{shape:'arc',r:1.9,a:1.7,wind:.4,rec:.25,dmg:6,sw:'h',near:1.9},dart:{shape:'line',len:3.8,w:.9,wind:.5,rec:.35,dmg:7,sw:'t',near:3.8,charge:.16},
 flash:{shape:'line',len:6.5,w:1.2,wind:.6,rec:.5,dmg:14,sw:'h',near:6.3,min:2,charge:.17},stars:{kind:'stars',wind:.45,rec:.4,dmg:8,sw:'h',near:11,min:4},slip:{shape:'arc',r:2.6,a:2.2,wind:.42,rec:.4,dmg:11,sw:'b',near:2.5},
 // slow and heavy
 quake:{shape:'circle',r:3.7,ahead:2.7,wind:1.5,rec:1.1,dmg:32,sw:'v',near:5,heavy:1,ring:11},hurl:{kind:'lob',big:1,wind:1.25,rec:1.2,dmg:28,sw:'o',near:15,min:5},wallop:{shape:'arc',r:5,a:2.6,wind:1.2,rec:1,dmg:24,sw:'h',near:4.4,kn:18},
 // animals
 nibble:{shape:'arc',r:1.7,a:1.8,wind:.34,rec:.2,dmg:5,sw:'v',near:1.7},swoop:{shape:'line',len:5.2,w:.9,wind:.46,rec:.3,dmg:7,sw:'v',near:5,min:2,charge:.2},
 tusk:{shape:'arc',r:2.5,a:1.7,wind:.42,rec:.4,dmg:13,sw:'h',near:2.4,kn:14},gore:{shape:'line',len:13,w:1.8,wind:.78,rec:.6,dmg:20,sw:'c',near:12,min:3.4,charge:.62},
 swat1:{shape:'arc',r:3.6,a:2.3,wind:.55,rec:.04,dmg:18,sw:'h',near:3.5,next:'swat2',step:5},swat2:{shape:'arc',r:3.8,a:2.3,wind:.36,rec:.7,dmg:18,sw:'b',step:5,kn:14},pound:{shape:'circle',r:3.3,ahead:1.9,wind:1.05,rec:.9,dmg:30,sw:'v',near:4.4,heavy:1,ring:9},bearrush:{shape:'line',len:10,w:2.2,wind:.8,rec:.6,dmg:24,sw:'c',near:10,min:4.5,charge:.6},
 hop:{kind:'leap',r:2.1,wind:.8,rec:.55,dmg:14,sw:'v',near:8.5,small:1},spit:{kind:'orbs',n:2,wind:.55,rec:.6,dmg:8,sw:'c',near:11,min:3},
 // newer foes
 bite:{shape:'arc',r:2.1,a:1.5,wind:.38,rec:.3,dmg:9,sw:'v',near:2.1},maul:{shape:'line',len:5.6,w:1.1,wind:.52,rec:.45,dmg:13,sw:'v',near:5.4,min:2.2,charge:.2},
 snipe:{shape:'line',len:19,w:.55,wind:1.05,rec:.8,dmg:18,sw:'t',near:18,min:4,shot:27},volley:{kind:'orbs',n:4,wind:.7,rec:.8,dmg:9,sw:'t',near:13},
 swell:{shape:'circle',r:3.1,wind:.95,rec:.1,dmg:24,sw:'c',near:2.6,boom:1},
 hexbolt:{kind:'orbs',n:2,wind:.75,rec:.7,dmg:11,sw:'c',near:14},mend:{kind:'mend',wind:1.1,rec:.6,dmg:0,sw:'c',near:20},
 cut1:{shape:'arc',r:3.4,a:2.2,wind:.58,rec:.04,dmg:15,sw:'h',near:3.4,next:'cut2',step:5},cut2:{shape:'arc',r:3.4,a:2.2,wind:.34,rec:.04,dmg:15,sw:'b',next:'cut3',step:5},cut3:{shape:'line',len:5,w:1.6,wind:.72,rec:.8,dmg:22,sw:'v',heavy:1},rushcut:{shape:'line',len:8.5,w:1.6,wind:.72,rec:.7,dmg:20,sw:'t',near:8.5,min:3.5,charge:.34},
 // the Fallen Knight
 combo1:{shape:'arc',r:4.8,a:2.3,wind:.75,rec:.1,dmg:17,sw:'h',near:4.6,next:'combo2',step:4},combo2:{shape:'arc',r:4.8,a:2.3,wind:.45,rec:.1,dmg:17,sw:'b',next:'combo3',step:5},combo3:{shape:'line',len:5.8,w:2.1,wind:.85,rec:1.2,dmg:26,sw:'v',heavy:1},
 late:{shape:'line',len:6.2,w:2.4,wind:1.45,rec:1.25,dmg:32,sw:'v',near:5,heavy:1},bash:{shape:'arc',r:3.4,a:1.5,wind:.42,rec:.55,dmg:11,sw:'t',near:3.2,kn:16,next:'late'},
 charge:{shape:'line',len:15,w:2.3,wind:.95,rec:1,dmg:24,sw:'t',near:17,charge:.62},leap:{kind:'leap',r:3.9,wind:1.15,rec:1.15,dmg:28,sw:'v',near:18},
 whirl:{shape:'circle',r:5,wind:.95,rec:.12,dmg:19,sw:'s',near:5,next:'whirl2'},whirl2:{shape:'circle',r:5,wind:.55,rec:1.25,dmg:19,sw:'s'},
 waves:{kind:'waves',wind:.85,rec:1,dmg:19,sw:'h',near:20},rain:{kind:'rain',wind:.8,rec:.9,dmg:20,sw:'c',near:30},
 // the Antler Witch
 fan:{kind:'fan',wind:.85,rec:.5,dmg:14,sw:'c',near:30},thorns:{kind:'thorns',wind:.7,rec:1.1,dmg:20,sw:'v',near:30},blink:{kind:'blink',wind:.4,rec:.15,dmg:18,sw:'c',near:30,next:'nova'},nova:{shape:'circle',r:4.6,wind:.95,rec:1.1,dmg:22,sw:'s'},summon:{kind:'summon',wind:1.2,rec:1,dmg:0,sw:'c',near:30}};
/* from: the wave that introduces it, one or two new kinds per wave so each can be learned (bosses on waves 5, 10, 15...).
   vuln: the status that builds twice as fast on it ('wind': gusts hit it half again as hard). weak: the advice on its card.
   pool: light, melee and ranged foes take turns separately.
   stam: attacks in a row before it runs out of breath. rest: seconds it needs to recover (kept short, the game is fast). */
// from: first wave it appears in. cost: how much of the wave budget it uses. keep: distance it likes to hold.
export const TYPES={
 bat:{vuln:'wind',weak:'Fragile. A gust or a wide swing knocks bats out of the air.',name:'Dusk Bat',from:6,cost:.38,group:4,pool:'light',hp:12,spd:6.9,r:.36,h:.45,fly:1,hold:3.4,stam:2,rest:.5,atk:['nibble','nibble','swoop']},
 boar:{vuln:'bleed',weak:'Stand in front of a wall and step aside: it stuns itself.',name:'Bristle Boar',from:8,cost:2,hp:110,spd:5,r:.55,h:.25,mass:2.5,ram:1,hold:7,stam:2,rest:.9,atk:['gore','gore','tusk'],tip:'Put a wall or a tree behind you, then step aside'},
 toad:{vuln:'frost',weak:'Watch the shadow of its leap and step out of the ring.',name:'Mire Toad',from:9,cost:1.4,hp:66,spd:3.8,r:.5,h:.2,hold:6,stam:3,rest:.7,inflict:['poison',38],atk:['hop','hop','spit']},
 spider:{vuln:'bleed',weak:'Quick but soft. Bleed brings it down in a few cuts.',name:'Rime Spider',from:11,cost:.95,group:2,pool:'light',hp:38,spd:6.6,r:.45,h:.2,hold:4.4,stam:2,rest:.6,inflict:['frost',34],atk:['bite','maul']},
 bear:{vuln:'frost',weak:'Fast for its size. Walls stun it, frostbite slows it.',name:'Moss Bear',from:13,cost:4.6,hp:340,spd:4.7,r:.9,h:.6,mass:4,ram:1,hold:4.5,stam:3,rest:1,atk:['swat1','swat1','pound','bearrush'],tip:'Fast for its size'},
 hound:{vuln:'frost',weak:'Hunts in pairs. Roll through the lunge; frostbite slows the pack.',name:'Ash Hound',from:3,cost:.9,group:2,pool:'light',hp:34,spd:7.4,r:.42,h:.2,hold:4.8,stam:2,rest:.7,inflict:['bleed',26],atk:['bite','bite','maul']},
 gourd:{vuln:'wind',weak:'Burst it from afar with throws. Never stand next to it.',name:'Bitter Gourd',from:8,cost:.8,pool:'light',hp:26,spd:5.8,r:.42,h:.4,hold:3,stam:1,rest:.5,inflict:['poison',70],atk:['swell'],tip:'It swells and bursts with poison. Keep your distance'},
 archer:{vuln:'poison',weak:'Put stone between you, then rush it while it nocks.',name:'Rime Archer',from:11,cost:1.7,hp:46,spd:3.8,r:.42,h:.55,keep:12,ranged:1,stam:3,rest:.8,inflict:['frost',40],atk:['snipe','snipe','volley'],tip:'Put stone between you'},
 hexer:{vuln:'bleed',weak:'Mends the others. Find it and kill it first.',name:'Hexer',from:12,cost:2.2,hp:60,spd:3.4,r:.45,h:.55,keep:10,ranged:1,stam:2,rest:.9,inflict:['curse',36],atk:['hexbolt','mend'],tip:'It heals the others. Deal with it first'},
 duelist:{vuln:'poison',weak:'Three cuts, then a pause. Parry the last cut.',name:'Errant Knight',from:14,cost:4.4,fig:'knight',scale:.62,hp:230,spd:4.6,r:.55,h:.6,mass:2,hold:5,stam:3,rest:.9,atk:['cut1','cut1','rushcut'],tip:'A knight without a throne. He fights like the other one'},
 thistle:{vuln:'wind',weak:'Light as straw: wide swings and gusts scatter the whole bunch.',name:'Thistle',from:2,cost:.45,group:3,pool:'light',hp:20,spd:6.6,r:.36,h:.25,hold:4.6,stam:2,rest:.8,atk:['nip','nip','dart']},
 stalker:{vuln:'curse',weak:'Parry its dash, the slip after it is easy to read.',name:'Reed Stalker',from:12,cost:1.9,hp:52,spd:6.4,r:.42,h:.5,hold:7,stam:3,rest:.9,atk:['flash','slip','stars']},
 warden:{vuln:'curse',weak:'One hit hurts. Strike only while it stops for breath.',name:'Hill Warden',from:13,cost:5,hp:420,spd:2.1,r:1,h:1,mass:5,hold:5.5,stam:2,rest:1.5,atk:['quake','wallop','hurl'],tip:'Slow, but one hit hurts. Strike when it stops for breath'},
 grunt:{vuln:'bleed',weak:'Parry its slow overhead chop, then strike while it reels. Bleeds easily.',name:'Hollow',from:1,cost:1,hp:58,spd:4.2,r:.45,h:.5,atk:['chop','flurry','pounce']},
 spear:{vuln:'poison',weak:'Long reach, slow to turn. Step inside the spear and stay there.',name:'Reed Spear',from:4,cost:1.4,stam:3,hp:54,spd:4,r:.42,h:.6,hold:4.4,atk:['thrust','twin','scythe']},
 caster:{vuln:'bleed',weak:'Stone blocks its fire. Close the distance and it has no answer.',name:'Lantern Priest',from:6,stam:2,cost:1.7,hp:44,spd:3.1,r:.45,h:.55,keep:9,ranged:1,atk:['orbs','pyre']},
 bomber:{vuln:'frost',weak:'Its bombs hurt its friends. Keep moving and lure them in.',name:'Potbelly',from:7,cost:1.5,hp:38,spd:4.6,r:.42,h:.35,keep:7.5,ranged:1,atk:['lob']},
 shield:{vuln:'curse',weak:'Heavy attacks break the guard, or strike it from behind.',name:'Gatekeeper',from:7,cost:1.9,hp:72,spd:3.4,r:.5,h:.55,guard:1,atk:['shove','chop'],tip:'Go around the shield, or break it with a heavy attack'},
 brute:{vuln:'poison',weak:'Let him charge into a wall. Poison eats through clay.',name:'Old Clay',ram:1,from:9,stam:2,rest:1.2,cost:3.2,hp:190,spd:3,r:.75,h:.8,mass:3,atk:['smash','smash','rush'],tip:'Let him charge into a wall'},
 knight:{vuln:'bleed',weak:'Parry the combo. When the blade ignites, keep your distance from the whirl.',name:'The Fallen Knight',say:'He guards a throne no one remembers',hp:1500,spd:3.8,r:.85,h:.8,boss:1,brk:'The blade ignites',near:['combo1','combo1','late','bash'],far:['charge','leap'],rageNear:['whirl','whirl','leap'],rageFar:['waves','waves','rain']},
 witch:{vuln:'frost',weak:'Stay close: her roots and stars are deadliest from afar.',name:'The Antler Witch',say:'The forest was hers before it was a forest',hp:1300,spd:3.4,r:.75,h:.9,boss:1,keep:8,brk:'The roots wake',near:['blink','blink','nova','fan'],far:['fan','fan','thorns','rain'],rageNear:['thorns'],rageFar:['summon','thorns','blink']}};
export const TRAITS={gory:['Gory',0xe0283c,'bleed'],rimed:['Rimed',0xa8e4ff,'frost'],venomous:['Venomous',0x9ccc3a,'poison'],cursed:['Cursed',0xa468e0,'curse'],swift:['Swift',0x59b7ff],volatile:['Volatile',0xffc020],armoured:['Armoured',0xd8d8e8]};
const barMat={};const bar=(c,o,shared=true)=>{const m=shared?(barMat[c]||(barMat[c]=new THREE.SpriteMaterial({color:c,depthTest:false,fog:false}))):new THREE.SpriteMaterial({color:c,depthTest:false,fog:false});const b=new THREE.Sprite(m);b.renderOrder=o;b.visible=false;scene.add(b);return b};
{const b=bar(0xffffff,0);b.visible=true;b.frustumCulled=false;b.scale.setScalar(1e-4);b.position.y=-50} // a speck of a bar is always drawn, so the sprite shader compiles at start-up and not on the first hit
export function spawn(type,x,z,{elite=null,squad=null,yaw=0}={}){const T=TYPES[type],s=T.boss?1:elite?1.22:rnd(.95,1.05),f=figure(T.fig||type,s*(T.scale||1)),lv=G.round-1;
  const e={type,...T,f,r:T.r*s,hp:T.hp*(elite?1.9:1)*(T.boss?(1+.38*Math.max(0,Math.floor(G.round/5)-1)*1.15)*FOE.boss:(1+lv*.1+lv*lv*.003)*FOE.hp)*bold(),dmgX:((T.boss?1.1:1.08)+lv*.04)*bold()*FOE.dmg,spd:T.spd*FOE.spd*(G.buff?.foeSpd||1),elite,squad,st:'spawn',t:0,yaw,marks:0,kn:V(),cd:rnd(.3,1),pos:V(x,0,z),sp:(elite==='swift'?1.3:1)*(1+Math.min(.12,lv*.008)),side:pickOne([-1,1]),turn:false,wait:rnd(2),home:V(x,0,z)};
  if(elite&&TRAITS[elite][2])e.inflict=[TRAITS[elite][2],45];if(T.fig&&!elite)f.m.color.set(0xb8a8d8);e.max=e.hp;const cr=T.boss?e.r:Math.min(.42,e.r);Object.assign(e,capsule(x,z,cr,T.h*s,G_E,T.fly?G_E|G_P:G_S|G_E|G_P|G_D));if(T.fly)e.body.setGravityScale(0,true);e.off=cr+T.h*s;if(elite)e.f.m.color.set(TRAITS[elite][1]).lerp(new THREE.Color(0xffffff),.5);f.g.position.set(x,0,z);f.g.rotation.y=yaw;f.g.scale.setScalar(.01);
  e.stam=e.stamMax=T.boss?99:(T.stam||2)+(G.round>10?1:0);e.pool=T.pool||(T.ranged?'ranged':'melee');if(!T.boss){e.bb=bar(0x2b2233,8);e.ub=bar(0xffffff,9,false);e.sb=bar(0xffd35a,9);e.bar=bar(elite?0xf0b53a:0xd8452f,9)}L.enemies.push(e);puff(18,x,.4,z,0xe8d9b0,{spd:2,up:3,size:.8,life:.7,power:.5});return e}
// warning time before an attack lands: a little shorter in later waves, never under 80% of the listed time
const windT=a=>a.wind*FOE.wind*Math.max(.8,1-G.round*.01);
const untele=e=>{if(e.tele){kill(e.tele);e.tele=null}};
export function foeDied(e){untele(e);world.removeRigidBody(e.body);for(const b of[e.bb,e.bar,e.sb,e.ub])if(b)b.removeFromParent();e.ub?.material.dispose();const i=L.enemies.indexOf(e);if(i>=0)L.enemies.splice(i,1);if(e.elite==='volatile')pillarFire(e.pos.x,e.pos.z,3,.95,22,{pos:e.pos.clone(),dead:true});if(e.boss)for(const o of[...L.enemies])o.hp=Math.min(o.hp,1)}
export function removeFoe(e){untele(e);world.removeRigidBody(e.body);e.f.g.removeFromParent();for(const b of[e.bb,e.bar,e.sb,e.ub])if(b)b.removeFromParent();e.ub?.material.dispose()}
export function stun(e,t){if(e.dead)return;untele(e);e.st='stun';e.t=t;e.turn=false}
export function wake(e){if(e.st==='camp'||e.st==='alert'){const l=e.squad?L.enemies.filter(o=>o.squad===e.squad&&o.st==='camp'):[e];for(const o of l){o.st='alert';o.t=o===e?0:-rnd(.1,.6);num(o.pos.x,2.6*o.f.s,o.pos.z,'!','#ffcf3a',38)}if(l.length)sfx.horn()}}
export function begin(e,name){const a=ATK[name];e.atk=a;e.an=name;e.st='wind';e.t=0;e.hitP=false;if(a.kind==='leap'){e.from=e.pos.clone();e.to=P.pos.clone();if(G.boss){tv.subVectors(e.to,home);if(tv.length()>PLAZA-2)e.to.copy(home).add(tv.setLength(PLAZA-2))}if(!open(e.to.x,e.to.z)&&!G.boss)e.to.copy(e.pos);e.tele=telegraph({shape:'circle',r:a.r},e.to.x,e.to.z,0)}else if(a.shape)e.tele=telegraph(a,e.pos.x,e.pos.z,e.yaw)}
const D=(e,n)=>Math.round(n*(e.dmgX||1));
const seen=(x,z,fly)=>fly||dist({x,z},P.pos)<1.6||los({x,z},P.pos);
function strike(e){const a=e.atk;let{x,z}=e.pos;untele(e);e.st='act';e.t=0;const col=0xff6a34;if(a.charge){e.st='charge';sfx.dash();return}
  if(a.shot){sfx.cut();orb(e,e.yaw,D(e,a.dmg),a.shot,2);return}
  if(a.boom){const r=a.r;burstFx(x,z,r);if(dist(e.pos,P.pos)<r+.3)hurt(D(e,a.dmg),e,0,12);for(const o of[...L.enemies])if(o!==e&&!o.boss&&dist(o.pos,e.pos)<r)damage(o,30,{raw:1});e.hp=0;if(!e.dead)die(e);return}
  if(a.kind==='mend'){const l=L.enemies.filter(o=>o!==e&&!o.boss&&o.hp<o.max&&dist(o.pos,e.pos)<11);for(const o of l){o.hp=Math.min(o.max,o.hp+o.max*.3);num(o.pos.x,2.4*o.f.s,o.pos.z,'Mended','#d79aff',18);puff(14,o.pos.x,1,o.pos.z,0xc48aff,{up:4,size:.7,power:.7})}ringFx(x,z,11,0xc48aff,.6);sfx.pick();return}
  if(a.shape){sfx.swing();if(a.ahead){x+=Math.sin(e.yaw)*a.ahead;z+=Math.cos(e.yaw)*a.ahead}
    if(a.shape==='line'){const L_=a.len;for(let i=1;i<6;i++)sparks(a.heavy?8:2,x+Math.sin(e.yaw)*L_*i/6,.1,z+Math.cos(e.yaw)*L_*i/6,col,{spd:6,up:1});cutFx(x+Math.sin(e.yaw)*L_/2,a.heavy?.25:1.1,z+Math.cos(e.yaw)*L_/2,L_,col,e.yaw,0,.28)}
    else if(!a.ahead)arcFx(x,e.boss?1.6:1.1,z,e.yaw,a.r,Math.min(a.a||6.2,6.2),col,{flip:a.sw==='b'?1:-1,life:.3});
    if(a.heavy){const k=a.ahead?0:3;sfx.slam();shake(.4);blast(x+Math.sin(e.yaw)*k,z+Math.cos(e.yaw)*k,3.5,7);puff(24,x+Math.sin(e.yaw)*k,.2,z+Math.cos(e.yaw)*k,0xcdb58a,{spd:7,up:2,size:1.2,power:.4});if(a.ring)ringHaz(x,z,e,a.ring,D(e,12))}
    if(inside(a,x,z,e.yaw,P.pos,.4)&&seen(e.pos.x,e.pos.z,e.fly))hurt(D(e,a.dmg),e,1,a.kn);for(const p of[...props])if(!p.pillar&&inside(a,x,z,e.yaw,p,.4))breakProp(p,{x:Math.sin(e.yaw),z:Math.cos(e.yaw)});mow(x,z,a.r||a.len,(u,v)=>inside(a,x,z,e.yaw,{x:u,z:v},0));return}
  if(a.kind==='leap'&&a.small){sfx.hit();puff(16,x,.2,z,0x9ccc3a,{spd:4,up:1.5,size:.8,power:.5});ringFx(x,z,a.r,0x9ccc3a,.3);if(dist(e.pos,P.pos)<a.r+.3)hurt(D(e,a.dmg),e,0,8);return}
  if(a.kind==='leap'){sfx.slam();shake(.8);hitstop(.04);blast(x,z,6,12);puff(50,x,.3,z,0xcdb58a,{spd:9,up:2,size:1.3,power:.4});flash(x,2,z,RED,140);if(dist(e.pos,P.pos)<a.r+.3)hurt(D(e,a.dmg),e,0,14);ringHaz(x,z,e,15,D(e,17))}
  if(a.kind==='orbs')e.shots=a.n;
  if(a.kind==='pyre')for(let i=0;i<(e.elite?3:1);i++)pillarFire(P.pos.x+(i?rnd(-3,3):P.vx*.25),P.pos.z+(i?rnd(-3,3):P.vz*.25),1.9,1,D(e,a.dmg),e);
  if(a.kind==='rain'){for(let i=0;i<9;i++)pillarFire(P.pos.x+(i?rnd(-8,8):0),P.pos.z+(i?rnd(-8,8):0),2.1,.95+i*.14,D(e,a.dmg),e);sfx.shot()}
  if(a.kind==='waves'){sfx.swing();for(const o of[-.38,0,.38])waveHaz(x,z,e.yaw+o,13,D(e,a.dmg),e)}
  if(a.kind==='fan'){const n=e.rage?9:7;for(let i=0;i<n;i++)orb(e,e.yaw+(i-(n-1)/2)*.24,D(e,a.dmg),9.5)}
  if(a.kind==='thorns'){for(let i=0;i<3;i++)L.timers.push({t:i*.38,f:()=>{if(!e.dead)lineHaz(e.pos.x,e.pos.z,yawTo(e.pos,P.pos),17,1.9,.85,D(e,a.dmg),e)}})}
  if(a.kind==='lob')lob(e,D(e,a.dmg),a.big);
  if(a.kind==='stars'){sfx.cut();for(const o of[-.2,0,.2])orb(e,yawTo(e.pos,P.pos)+o,D(e,a.dmg),15,1)}
  if(a.kind==='blink'){puff(40,x,1.2,z,0xb8ff5a,{spd:4,up:3,size:1.1});sfx.dash();const y=yawTo(P.pos,e.pos)+rnd(1.6,4.6),r=3;let nx=P.pos.x+Math.sin(y)*r,nz=P.pos.z+Math.cos(y)*r;const l=Math.hypot(nx-home.x,nz-home.z);if(l>PLAZA-2){nx=home.x+(nx-home.x)*(PLAZA-2)/l;nz=home.z+(nz-home.z)*(PLAZA-2)/l}e.body.setTranslation({x:nx,y:e.off+.02,z:nz},true);e.pos.set(nx,0,nz);puff(40,nx,1.2,nz,0xb8ff5a,{spd:4,up:3,size:1.1});ringFx(nx,nz,3,0xb8ff5a)}
  if(a.kind==='summon'&&L.enemies.length<4)for(const s of[-1,1])spawn(pickOne(['grunt','spear','bomber']),home.x+clamp(x-home.x+s*3,-9,9),home.z+clamp(z-home.z+2,-9,9))}
const burstFx=(x,z,r)=>{sfx.boom(1);puff(40,x,.8,z,0x9ccc3a,{spd:7,up:4,size:1.3,life:.8,power:.7});sparks(20,x,.8,z,0xe8903a,{spd:12});ringFx(x,z,r,0x9ccc3a);shake(.3);blast(x,z,r,8);mow(x,z,r)};
/* hazards */
export function pillarFire(x,z,r,delay,dmg,e){const tele=telegraph({shape:'circle',r},x,z,0);let t=0;L.haz.push({end(){kill(tele)},u(dt){t+=dt;tele.material.uniforms.p.value=t/delay;if(t<delay)return false;puff(30,x,.2,z,0xff6a20,{spd:2.4,up:10,size:1.2,life:.6,spread:r*.45});sparks(14,x,.2,z,0xffa040,{spd:6,up:2});flash(x,1.6,z,0xff6a20,60);ringFx(x,z,r,RED);sfx.hit();mow(x,z,r);if(dist({x,z},P.pos)<r+.25)hurt(dmg,e,0);return true}})}
function lineHaz(x,z,yaw,len,w,delay,dmg,e){const s={shape:'line',len,w},tele=telegraph(s,x,z,yaw);let t=0;L.haz.push({end(){kill(tele)},u(dt){t+=dt;tele.material.uniforms.p.value=t/delay;if(t<delay)return false;for(let i=1;i<14;i++){const a=x+Math.sin(yaw)*len*i/14,b=z+Math.cos(yaw)*len*i/14;puff(4,a,.3,b,0x7fb04a,{spd:1.5,up:6,size:.8,life:.5});for(const o of[-.4,.4])cutFx(a+o*Math.cos(yaw),.8,b-o*Math.sin(yaw),1.9,0x9fd05a,yaw+rnd(-.4,.4),-1.2,.35)}sfx.slam();shake(.3);if(inside(s,x,z,yaw,P.pos,.3))hurt(dmg,e,0);return true}})}
function ringHaz(x,z,e,max,dmg){const m=new THREE.Mesh(new THREE.TorusGeometry(1,.028,6,72).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,.5,.15)}));m.position.set(x,.25,z);scene.add(m);let r=1.6,done=false;L.haz.push({end(){kill(m)},u(dt){r+=10*dt;m.scale.set(r,3,r);if(!done&&Math.abs(dist({x,z},P.pos)-r)<.5){done=true;if(los({x,z},P.pos))hurt(dmg,e,0)}return r>max}})}
function waveHaz(x,z,yaw,v,dmg,e){const m=new THREE.Mesh(new THREE.RingGeometry(1.35,1.9,24,1,-Math.PI/2-1.1,2.2).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(1.8,.5,.15),side:2}));m.position.set(x,.8,z);m.rotation.y=yaw;scene.add(m);let t=0,h=false;L.haz.push({end(){kill(m)},u(dt){t+=dt;m.position.x+=Math.sin(yaw)*v*dt;m.position.z+=Math.cos(yaw)*v*dt;puff(1,m.position.x,.4,m.position.z,RED,{size:.6,life:.35,spread:.8});if(!h&&dist(P.pos,m.position)<1.7){h=true;hurt(dmg,e,0)}return t>1.8||solid(m.position.x,m.position.z)}})}
function orb(e,yaw,dmg,v=10.5,star){const m=star===2?shaft():star?thrown('star',1.1):new THREE.Mesh(new THREE.IcosahedronGeometry(.25,1),new THREE.MeshBasicMaterial({color:new THREE.Color(e.type==='witch'?0x9fe04a:0xff8a2a).multiplyScalar(1.7)}));m.position.set(e.pos.x+Math.sin(yaw)*.6,1.15,e.pos.z+Math.cos(yaw)*.6);m.rotation.y=yaw;scene.add(m);sfx.shot();let t=0;const c=star===2?0xa8e4ff:e.type==='hexer'?0xc48aff:e.type==='witch'?0x9fe04a:0xff8030;
  L.haz.push({end(){star?m.removeFromParent():kill(m)},u(dt){t+=dt;const q=m.position;q.x+=Math.sin(yaw)*v*dt;q.z+=Math.cos(yaw)*v*dt;puff(1,q.x,q.y,q.z,c,{spd:.5,up:.4,size:.55,life:.35});const pop=()=>{sparks(10,q.x,q.y,q.z,c,{spd:7});return true};
    if(dist(P.pos,q)<.7){if(P.parry>0){parried(null);const y=e.dead?yaw+Math.PI:yawTo(q,e.pos);shoot({x:q.x,z:q.z,yaw:y,v:24,life:1.2,r:.5,dmg:30,color:P.hero.color,size:.28,opts:{big:1}});return true}if(P.inv>0)hurt(0,e,0);else{hurt(dmg,e,0);return pop()}}
    const p=props.find(p=>!p.pillar&&dist(p,q)<p.r+.2);if(star===1)m.rotation.y+=26*dt;if(p){breakProp(p);return pop()}return solid(q.x,q.z)?pop():t>3}})}
const ag=ARROW(),am=toon(0xffffff,{vertexColors:true}),shaft=()=>{const m=mesh(ag,am);m.scale.setScalar(1.3);return m};
function lob(e,dmg,big){const RR=big?3.2:2.3,m=new THREE.Mesh(big?new THREE.DodecahedronGeometry(.75):new THREE.SphereGeometry(.24,12,10),big?toon(0xa59c8c):new THREE.MeshBasicMaterial({color:0x33303c}));scene.add(m);const a=e.pos.clone(),b={x:P.pos.x+P.vx*.4,z:P.pos.z+P.vz*.4},T=1.05;let t=0;const tele=telegraph({shape:'circle',r:RR},b.x,b.z,0);sfx.roll();
  L.haz.push({end(){kill(m);kill(tele)},u(dt){t+=dt;const k=Math.min(1,t/T);m.position.set(a.x+(b.x-a.x)*k,1.4*(1-k)+Math.sin(k*Math.PI)*4.2+.2,a.z+(b.z-a.z)*k);sparks(1,m.position.x,m.position.y+.25,m.position.z,0xffd060,{spd:2});tele.material.uniforms.p.value=k;if(k<1)return false;puff(30,b.x,.4,b.z,0xff8a30,{spd:6,up:5,size:1.3,life:.5});sparks(24,b.x,.4,b.z,0xffc060,{spd:12});ringFx(b.x,b.z,RR,RED);flash(b.x,1.5,b.z,0xff8a30,90);sfx.boom(1);shake(.25);blast(b.x,b.z,3,8);mow(b.x,b.z,RR);if(dist(b,P.pos)<RR+.2&&los(b,P.pos))hurt(dmg,e,0,11);return true}})}
/* Turn-taking: only a few enemies may press the attack. The rest hold back and circle. */
export function assignTurns(dt){const on=L.enemies.filter(e=>!e.boss&&!['camp','alert','spawn'].includes(e.st));for(const pool of['light','melee','ranged']){const l=on.filter(e=>e.pool===pool&&e.st!=='winded'),busy=l.filter(e=>e.turn),lim={light:3+(G.round>2)+(G.round>6)+(G.round>12),melee:G.tokens,ranged:1+(G.round>2)+(G.round>7)+(G.round>13)}[pool];G['gap_'+pool]=(G['gap_'+pool]||0)-dt;for(const e of busy)if((e.turnT-=dt)<=0&&e.st==='idle')e.turn=false;
    if(G['gap_'+pool]<=0&&l.filter(e=>e.turn).length<lim){const c=l.filter(e=>!e.turn&&e.st==='idle'&&(!e.boss)).sort((a,b)=>(dist(a.pos,P.pos)-a.wait*2.5)-(dist(b.pos,P.pos)-b.wait*2.5))[0];if(c){c.turn=true;c.turnT=5;c.wait=0}}}}
// Keep pressing while there is breath left, then rest briefly and let someone else in
const endTurn=e=>{e.stam--;if(e.stam>0){e.cd=rnd(.1,.35);e.turnT=3;return}e.turn=false;e.st='winded';e.t=0;e.restT=(e.rest||.9)*rnd(.8,1.05)*Math.max(.6,1-G.round*.02);G['gap_'+e.pool]=rnd(.05,.25)};
export function stepEnemy(e,dt){const p=e.body.translation();e.pos.set(p.x,Math.max(0,p.y-e.off),p.z);if(!e._met&&e.st!=='spawn'&&e.st!=='camp'){e._met=true;if(meet(e.type))toast(e.name,'card activated in Enemy Catalog')}const f=e.f,d=dist(e.pos,P.pos),to=yawTo(e.pos,P.pos);
  const slow=(P.hero.slow?.(e)??1)*(e.cold>0?.6:1)*e.sp*(e.rage?1.18:1);let vx=0,vz=0,arm=null,k=14,armB=e.guard?[.45,.05]:null;e.t+=dt;e.cd-=dt*slow;f.crouch=1;P.hero.foeTick?.(e,dt);tickStatus(e,dt);if(e.dead)return;
  const turn=s=>e.yaw+=clamp(angd(e.yaw,to),-s*dt,s*dt);
  const go=(s)=>{if(d>13)s*=1.4;const sight=e.fly||d<16&&los(e.pos,P.pos)&&open(e.pos.x+Math.sin(to)*1.2,e.pos.z+Math.cos(to)*1.2);const w=sight||e.boss?{x:Math.sin(to),z:Math.cos(to)}:toward(e.pos);vx+=w.x*s;vz+=w.z*s;if(!sight&&!e.boss)e.yaw+=clamp(angd(e.yaw,Math.atan2(w.x,w.z)),-8*dt,8*dt);else turn(7)};
  if(e.boss&&!e.rage&&e.hp<e.max*.5&&e.st!=='charge'&&!(e.st==='wind'&&e.atk.kind==='leap')){e.rage=1;untele(e);e.st='roar';e.t=0;sfx.roar();shake(.7);banner(e.brk,'',1.8);f.wm.emissive.set(e.type==='witch'?0x4a8a10:0xb03000);ringFx(e.pos.x,e.pos.z,9,RED,.9,3);puff(90,e.pos.x,1.5,e.pos.z,e.type==='witch'?0x9fe04a:0xff5a20,{spd:8,up:7,size:1.1,life:1.3});if(d<6&&d>.001)P.kn.set((P.pos.x-e.pos.x)/d*15,0,(P.pos.z-e.pos.z)/d*15)}
  switch(e.st){
  case'spawn':{const q=Math.min(1,e.t/.5);f.g.scale.setScalar(f.s*q);if(q>=1)e.st=e.squad?'camp':'idle';break}
  case'camp':{armB=null;e.yaw+=angd(e.yaw,yawTo(e.pos,e.squad)+Math.sin(G.t*.5+e.wait*5)*.5)*2*dt;if((d<10.5&&los(e.pos,P.pos))||d<3.5)wake(e);break}
  case'alert':turn(9);arm=[.3,-1.2];if(e.t>.65){e.st='idle';e.cd=rnd(.2,.8)}break;
  case'roar':arm=[0,-2.2];if(e.t>1.5){e.st='idle';e.cd=.1}break;
  case'stun':e.t-=dt*2;f.crouch=.8;if(Math.random()<.2)sparks(1,e.pos.x,f.s*2,e.pos.z,0xffe07a,{spd:3});if(e.t<=0){e.st='idle';e.cd=.4}break;
  case'winded':{const q=e.t/e.restT;e.stam=e.stamMax*Math.min(1,q);arm=null;f.crouch=.86;k=8;if(Math.random()<dt*7)puff(1,e.pos.x,1.7*f.s,e.pos.z,0xffffff,{spd:.8,up:1,size:.3,life:.4,power:.5});if(d<4){vx=-Math.sin(to)*e.spd*.22;vz=-Math.cos(to)*e.spd*.22}turn(3);if(q>=1){e.stam=e.stamMax;e.st='idle';e.cd=rnd(.05,.3)}break}
  case'idle':{e.wait+=dt;const s=e.spd*slow;
    if(e.boss){turn(5);const list=d<5.2?[...e.near,...(e.rage?e.rageNear:[])]:[...e.far,...(e.near.includes('combo1')&&d<8?['combo1']:[]),...(e.rage?e.rageFar:[])];if(e.cd<=0&&P.st!=='dead'){let n=pickOne(list);if(n===e.last)n=pickOne(list);if(d<(ATK[n].near??30)+1.4){e.last=n;begin(e,n);break}}
      const want=e.keep?(d>e.keep+2?1:d<e.keep-3?-.7:0):d>2.9?1:0,sd=e.keep&&!want?.5*e.side:0;vx=(Math.sin(to)*want+Math.cos(to)*sd)*s*(d>8?1.35:1);vz=(Math.cos(to)*want-Math.sin(to)*sd)*s*(d>8?1.35:1);
      for(const q of props)if(q.pillar){const dx=e.pos.x-q.x,dz=e.pos.z-q.z,l=Math.hypot(dx,dz);if(l<q.r+e.r+1.3){const c=(vx*dz-vz*dx)>0?1:-1;vx+=(dz/l*c*.9+dx/l*.3)*s;vz+=(-dx/l*c*.9+dz/l*.3)*s}}break}
    const sight=e.fly||los(e.pos,P.pos);if(d>37){regroup(e);return}
    if(e.turn){if(e.cd<=0&&sight&&P.st!=='dead'){const l=e.atk0.filter(n=>d<ATK[n].near&&d>(ATK[n].min||0));if(l.length){begin(e,pickOne(l));break}}const want=e.ranged?e.keep:1.9;if(d>want||!sight)go(s*1.1);else turn(8);if(sight&&e.ranged&&d<e.keep-3.5){vx=-Math.sin(to)*s;vz=-Math.cos(to)*s}}
    else{ // hold back: circle at a distance, guard up, watching
      const hold=e.keep||e.hold||4.8;if(d>hold+1.2||!sight&&d>3)go(s*(d>12?1.2:1));else{turn(6);const c=e.side*s*.5,b=d<hold-1?-.6*s:0;vx=Math.cos(to)*c+Math.sin(to)*b;vz=-Math.sin(to)*c+Math.cos(to)*b;if(!e.fly&&!open(e.pos.x+vx*.35,e.pos.z+vz*.35)){e.side*=-1;vx=vz=0}if(Math.random()<dt*.25)e.side*=-1}}
    // unstick: sidestep if pinned on a corner, vault back in if walled off entirely
    if((e.jt=(e.jt||0)-dt)<=0){const want=Math.hypot(vx,vz)>1.5;if(want&&e.jp&&dist(e.pos,e.jp)<.45){e.jig=.55;e.ja=rnd(TAU)}e.jp=e.pos.clone();e.jt=.8}if(e.jig>0){e.jig-=dt;vx=Math.sin(e.ja)*s;vz=Math.cos(e.ja)*s}
    if(!sight&&steps(e.pos.x,e.pos.z)>9999){if((e.lost=(e.lost||0)+dt)>3){const c=campSpots(1,P.pos)[0];e.lost=0;e.body.setTranslation({x:c.x,y:e.off+.05,z:c.z},true);puff(18,c.x,.5,c.z,0xe8d9b0,{spd:3,up:3,size:.9,power:.5})}}else e.lost=0;
    for(const o of L.enemies)if(o!==e){const dx=e.pos.x-o.pos.x,dz=e.pos.z-o.pos.z,l=Math.hypot(dx,dz);if(l<2.4&&l>.01){vx+=dx/l*(2.4-l)*1.4;vz+=dz/l*(2.4-l)*1.4}}break}
  case'wind':{const a=e.atk,w=windT(a)/slow,q=e.t/w;if(q<.62)turn(a.next||a.sw==='h'?6:4.4);arm=SW[a.sw][0];k=9;armB=null;if(a.sw==='s')arm=[2.4+q*1.5,0];
    if(e.tele){e.tele.material.uniforms.p.value=q;if(a.kind!=='leap'){const h=a.ahead||0;e.tele.position.x=e.pos.x+Math.sin(e.yaw)*h;e.tele.position.z=e.pos.z+Math.cos(e.yaw)*h;e.tele.rotation.y=e.yaw}}
    if(a.step&&q<.7&&d>2.4){vx=Math.sin(e.yaw)*a.step;vz=Math.cos(e.yaw)*a.step}
    if(a.kind==='leap'&&q>.3){const u=(q-.3)/.7,y=Math.sin(Math.min(1,u)*Math.PI)*(e.atk.small?2.6:6);e.body.setTranslation({x:e.from.x+(e.to.x-e.from.x)*u,y:e.off+.02+y,z:e.from.z+(e.to.z-e.from.z)*u},true)}
    if(a.kind&&a.kind!=='leap'&&Math.random()<.5)puff(1,e.pos.x+Math.sin(e.yaw)*.8,f.s*1.9,e.pos.z+Math.cos(e.yaw)*.8,e.type==='witch'?0x9fe04a:0xff7a30,{size:.7,life:.3,spread:.3});
    if(q>=1){if(a.kind==='leap')e.pos.set(e.to.x,0,e.to.z);strike(e)}break}
  case'charge':{const a=e.atk,s=a.len/a.charge;arm=a.sw==='v'?SW.v[1]:SW.t[1];vx=Math.sin(e.yaw)*s;vz=Math.cos(e.yaw)*s;puff(2,e.pos.x,.3,e.pos.z,0xcdb58a,{size:.9,life:.4,power:.4});mow(e.pos.x,e.pos.z,1);if(!e.hitP&&d<e.r+.4+a.w*.35){e.hitP=true;hurt(D(e,a.dmg),e,1,12);if(e.st==='stun'||e.dead)return}
    for(const q of[...props])if(dist(q,e.pos)<q.r+e.r+.4){if(!q.pillar)breakProp(q,{x:vx/s,z:vz/s});else if(e.boss||e.ram){breakProp(q,{x:vx/s,z:vz/s});stun(e,2.8);num(e.pos.x,4,e.pos.z,'Staggered','#ffd97a',30);return}}
    if(e.ram&&solid(e.pos.x+Math.sin(e.yaw)*1.4,e.pos.z+Math.cos(e.yaw)*1.4)){sfx.slam();shake(.5);puff(24,e.pos.x+Math.sin(e.yaw),1,e.pos.z+Math.cos(e.yaw),0xcfc2a4,{spd:5,size:1.2,power:.4});stun(e,3);num(e.pos.x,4,e.pos.z,'Staggered','#ffd97a',28);return}
    if(e.t>a.charge){e.st='act';e.t=0}break}
  case'act':{const a=e.atk;armB=null;arm=a.shape||['leap','waves','thorns','lob'].includes(a.kind)?SW[a.sw][1]:SW.c[1];k=30;if(e.shots>0){turn(5);if(e.t>.17){e.t=0;e.shots--;const ld=d/10.5*.4;orb(e,yawTo(e.pos,{x:P.pos.x+P.vx*ld,z:P.pos.z+P.vz*ld}),D(e,a.dmg))}}
    else if(e.t>.2+a.rec/slow){if(a.next&&P.st!=='dead'&&(a.next!=='late'||Math.random()<.7))begin(e,a.next);else{e.st='idle';if(e.boss)e.cd=rnd(.3,.9)*(e.rage?.65:1);else endTurn(e)}}break}}
  if(e.dead)return; // a parry can kill the attacker mid-swing
  e.kn.multiplyScalar(Math.exp(-7*dt));const lv=e.body.linvel();if(e.st==='wind'&&e.atk.kind==='leap'&&e.t/(windT(e.atk)/slow)>.3)e.body.setLinvel({x:0,y:0,z:0},true);else e.body.setLinvel({x:vx+e.kn.x,y:e.fly?(e.off+.02-p.y)*8:Math.min(lv.y,2),z:vz+e.kn.z},true);
  f.g.position.copy(e.pos);f.g.rotation.y=e.yaw;f.vx=vx;f.vz=vz;f.look=e.st==='camp'||e.st==='stun'?null:yawTo(e.pos,P.pos);pose(f,Math.hypot(vx,vz),dt,arm,k,armB);f.b.rotation.x=damp(f.b.rotation.x,e.st==='stun'?.3:e.st==='winded'?.2+Math.sin(G.t*9)*.07:e.st==='charge'?.4:0,10,dt);
  if(e.bar){const v=e.st!=='spawn',w=e.type==='warden'||e.type==='bear'?2.2:e.type==='brute'||e.type==='duelist'?1.7:e.pool==='light'?.8:1.15,y=(e.type==='thistle'||f.wing?2.35:f.quad?(e.type==='bear'?1:1.25):2.15)*f.s+.3;e.bar.visible=e.bb.visible=v;e.sb.visible=v&&e.st!=='camp';e.sb.position.set(e.pos.x-.0,y-.13,e.pos.z);e.sb.scale.set(Math.max(.01,w*e.stam/e.stamMax),.055,1);e.bb.position.set(e.pos.x,y,e.pos.z);e.bar.position.copy(e.bb.position);e.bb.scale.set(w+.1,.3,1);e.bar.position.y+=.045;e.bar.scale.set(Math.max(.01,w*e.hp/e.max),.13,1);let bk=null,bv=0;for(const q in e.bu||{})if(e.bu[q]>bv){bv=e.bu[q];bk=q}e.ub.visible=v&&bv>4;if(bk){e.ub.material.color.set(STATUS[bk].color);e.ub.position.set(e.pos.x,y+.24,e.pos.z);e.ub.scale.set(Math.max(.01,w*bv/100),.08,1)}}}
for(const t of Object.values(TYPES))t.atk0=t.atk||[];
