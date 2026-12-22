/* Status meters over the body. While bleed, frostbite, poison or curse builds up on someone, a small bar with the
   effect's sign hangs over them and fills toward the moment it bursts. When the effect takes hold, the bar turns full
   and bright and drains for as long as it lasts. Drawn as page elements placed over the 3D view each frame. */
import {V,cam} from './core.js';
import {G,P,L} from './state.js';
import {STATUS} from './status.js';
const SIGN={bleed:'M12 3C9 8 6 11 6 14.5a6 6 0 0 0 12 0C18 11 15 8 12 3z',frost:'M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 3 3-3M9 20l3-3 3 3',
 poison:'M7 21h10M12 21v-4M6 10a6 6 0 1 1 12 0c0 2.5-1.5 4-3 5H9c-1.5-1-3-2.5-3-5zM9.5 10h.01M14.5 10h.01',curse:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'};
const LAST={bleed:.9,frost:5.5,poison:7,curse:7},PLAST={bleed:.9,frost:4,poison:6,curse:8};
const box=document.createElement('div');box.id='meters';document.getElementById('hud').append(box);
const live=new Map(),v=V();
function rows(list){return list.map(([k])=>`<p class="mt" data-k="${k}" style="--c:${STATUS[k].css}"><svg viewBox="0 0 24 24"><path d="${SIGN[k]}"/></svg><b><u></u></b></p>`).join('')}
// what to show for one body: [status, fill 0..1, taken hold]
function read(bu,on,last){const out=[];for(const k in STATUS){const a=on(k);if(a>0)out.push([k,Math.min(1,a/last[k]),1]);else if((bu?.[k]||0)>3)out.push([k,bu[k]/100,0])}return out}
function place(id,pos,y,list){let m=live.get(id);if(!list.length){if(m){m.el.remove();live.delete(id)}return}
  const sig=list.map(l=>l[0]).join();if(!m){m={el:document.createElement('div'),sig:''};m.el.className='mtrs';box.append(m.el);live.set(id,m)}
  if(m.sig!==sig){m.sig=sig;m.el.innerHTML=rows(list)}m.seen=true;
  v.set(pos.x,y,pos.z).project(cam);if(v.z>1){m.el.style.display='none';return}m.el.style.display='';m.el.style.transform=`translate(${(v.x+1)/2*innerWidth}px,${(1-v.y)/2*innerHeight}px)`;
  list.forEach(([,f,on],i)=>{const p=m.el.children[i];p.classList.toggle('on',!!on);p.lastChild.firstChild.style.transform=`scaleX(${Math.max(.02,f)})`})}
export function meters(){for(const m of live.values())m.seen=false;const show=G.mode==='play'&&P.st!=='dead';
  if(show){for(const e of L.enemies){if(e.dead||e.st==='spawn')continue;const f=e.f;
      place(e,e.pos,e.pos.y+(e.boss?3.3:f.wing?2.75:f.quad?(e.type==='bear'?1.5:1.7):2.55)*f.s+.35,read(e.bu,k=>k==='bleed'?e.procT>0&&e.proc==='bleed'?e.procT:0:k==='frost'?e.brittle:k==='poison'?e.pois:e.hex,LAST))}
    place(P,P.pos,2.75,read(P.bu,k=>k==='bleed'?P.proc==='bleed'&&P.procT>0?P.procT:0:P.ail[k],PLAST))}
  for(const[id,m]of live)if(!m.seen){m.el.remove();live.delete(id)}}
