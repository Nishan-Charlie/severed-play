/* Areas and paths. A run is a string of areas of five chambers each; the fifth chamber of an area holds its boss.
   Each chamber is a freshly built map in the area's region. When one is cleared, one to three gates rise around the hero,
   each showing what the next chamber will give once it is cleared. Walking through a gate chooses it.
   Add a reward: a row in REWARDS, and what it does in grant(). */
import {THREE,scene,V,TAU,rnd,dist,yawTo,toon,inked,box} from './core.js';
import {G,P,L,gainAura} from './state.js';
import {spotNear,regionName} from './world.js';
import {ICON,banner,num} from './ui.js';
import {puff,ringFx,sfx} from './fx.js';
import {heal} from './combat.js';
import {spill} from './loot.js';
import {loopOf} from './waves.js';
export const REWARDS={
 boon:{name:'Keepsake',say:'Choose one of three',icon:'charm',color:'#8fd8ff',w:4},
 weapon:{name:'Weapon',say:'A weapon falls',icon:'slash',color:'#ffd27a',w:1.4},
 heart:{name:'Vigour',say:'15 more health',icon:'heart',color:'#ff6a74',w:1.4},
 flask:{name:'Flask',say:'One more flask',icon:'flask',color:'#9fe07a',w:1.4},
 insight:{name:'Insight',say:'A rush of Aura',icon:'star',color:'#d9b8ff',w:1.4}};
export const area=r=>loopOf(r)+1,chamber=r=>(r-1)%5+1;
// what the chamber just cleared gives. Returns true when the reward is something to go and pick up first.
export function grant(k){const R=REWARDS[k];if(!R||k==='boon')return false;const x=P.pos.x,z=P.pos.z;
  if(k==='weapon'){spill(x+rnd(-1.5,1.5),z+rnd(-1.5,1.5),.25,true);return true}
  if(k==='heart'){P.max+=15;heal(15,1);sfx.heal()}
  if(k==='flask'){P.flask++;heal(30,1);sfx.heal()}
  if(k==='insight'){gainAura(70+G.round*4);sfx.pick()}
  num(x,3,z,R.name,R.color,30);puff(24,x,1,z,new THREE.Color(R.color).getHex(),{spd:3,up:4,size:.7});return false}
/* gates: two stone posts, a lintel, a coloured veil between them and the reward's sign floating in the doorway */
const stone=toon('#6f685d'),dark=toon('#4d4740'),post=box(.55,3.3,.55),beam=box(2.9,.5,.7),cap=box(.8,.3,.8),veilG=new THREE.PlaneGeometry(1.9,2.7),veils={},signs={};
const veilM=c=>veils[c]||(veils[c]=new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(.9),transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
function sign(k){if(signs[k])return signs[k];const R=REWARDS[k],c=document.createElement('canvas');c.width=256;c.height=300;const g=c.getContext('2d');
  g.fillStyle='#120d14e6';g.strokeStyle=R.color;g.lineWidth=7;g.beginPath();g.arc(128,112,92,0,TAU);g.fill();g.stroke();
  g.save();g.translate(128-72,112-72);g.scale(6,6);g.lineWidth=1.6;g.lineCap=g.lineJoin='round';g.strokeStyle='#f6ecd8';g.fillStyle=R.color+'55';const p=new Path2D(ICON[R.icon]);g.fill(p);g.stroke(p);g.restore();
  g.font='700 42px Grenze, Georgia, serif';g.textAlign='center';g.lineWidth=8;g.strokeStyle='#120d14';g.strokeText(R.name,128,272);g.fillStyle='#f6ecd8';g.fillText(R.name,128,272);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return signs[k]=new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false})}
function gateAt(x,z,k){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yawTo({x,z},P.pos);
  for(const s of[-1,1]){inked(post,stone,s*1.2,1.65,0,g);inked(cap,dark,s*1.2,3.4,0,g)}inked(beam,dark,0,3.55,0,g);
  const v=new THREE.Mesh(veilG,veilM(REWARDS[k].color));v.position.y=1.4;g.add(v);const s=new THREE.Sprite(sign(k));s.scale.set(1.85,2.17,1);s.position.y=1.8;g.add(s);scene.add(g);return{x,z,k,g,v,s,t:0}}
// built once at start-up below the ground so every material here is compiled before the first gate rises
{const g=gateAt(0,0,'boon');g.g.position.y=-80;g.g.traverse(o=>o.frustumCulled=false);for(const k in REWARDS){const s=new THREE.Sprite(sign(k));s.frustumCulled=false;s.scale.setScalar(1e-4);g.g.add(s);g.g.add(Object.assign(new THREE.Mesh(veilG,veilM(REWARDS[k].color)),{frustumCulled:false}))}}
export let paths=[];
function roll(n){const ks=Object.keys(REWARDS),out=[];while(out.length<n){let r=Math.random()*ks.reduce((s,k)=>s+(out.includes(k)?0:REWARDS[k].w),0);for(const k of ks){if(out.includes(k))continue;if((r-=REWARDS[k].w)<=0){out.push(k);break}}}return out}
export function openPaths(){clearPaths();const r=G.round,last=r%5===0,n=last?1:[1,2,2,3,3][Math.random()*5|0],ks=last?['boon']:roll(n),h=Math.PI+rnd(-.25,.25),spread=[[0],[-.5,.5],[-.85,0,.85]][n-1]; // fanned out toward the top of the screen, where the camera can see them
  ks.forEach((k,i)=>{let q=spotNear(P.pos,5.5,7,h+spread[i],.15);for(let t=0;t<20&&paths.some(p=>dist(p,q)<4.2);t++)q=spotNear(P.pos,5.5,8.5,h+spread[i],.4);const g=gateAt(q.x,q.z,k);ringFx(q.x,q.z,2,new THREE.Color(REWARDS[k].color).getHex(),.6);puff(30,q.x,.4,q.z,0xcfc2a4,{spd:3,up:2,size:1,power:.5});paths.push(g)});
  sfx.horn?.();banner(last?`Onward to ${regionName(loopOf(r)+1)}`:n>1?'Choose your path':'The way on',last?'The next area waits beyond the gate':`Walk through a gate. Its reward comes when the next chamber is cleared`,3.4)}
export function clearPaths(){for(const p of paths)p.g.removeFromParent();paths=[]}
export function stepPaths(dt,go){for(const p of paths){p.t+=dt;p.s.position.y=1.8+Math.sin(p.t*2.2)*.12;p.v.material.opacity=.22+.1*Math.sin(p.t*3);p.g.rotation.y+=Math.atan2(Math.sin(yawTo(p,P.pos)-p.g.rotation.y),Math.cos(yawTo(p,P.pos)-p.g.rotation.y))*Math.min(1,dt*1.5);
    if(Math.random()<dt*6)puff(1,p.x+rnd(-1,1),rnd(.3,2.6),p.z+rnd(-1,1),new THREE.Color(REWARDS[p.k].color).getHex(),{up:1.5,size:.35,life:.8,spd:.3});
    if(P.st!=='dead'&&p.t>.8&&dist(p,P.pos)<1.35)return go(paths.indexOf(p))}}
