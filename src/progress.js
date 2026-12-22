// What the player has done across runs, saved in this browser. Heroes declare what unlocks them.
import {G} from './state.js';
const KEY='severed.save',blank={best:{},kills:0,bosses:{},broken:0,runs:0,chambers:0,perfects:0,seen:[],met:{},foes:{}};
let s={...blank};try{s={...blank,...JSON.parse(localStorage.getItem(KEY)||'{}')};const old=JSON.parse(localStorage.getItem('severed.best')||'null');if(old&&!Object.keys(s.best).length)s.best=old}catch{}
export const save=s;let heroes=[],told=()=>{};
export function store(){try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}}
export const amount=h=>h.unlock?Math.min(h.unlock.goal,h.unlock.value(s)):0,unlocked=h=>!h.unlock||amount(h)>=h.unlock.goal;
export function begin(list,f){heroes=list;told=f;for(const h of list)if(h.unlock&&unlocked(h)&&!s.seen.includes(h.id))s.seen.push(h.id)}
// Call after anything that could unlock a hero
export function note(f){f(s);store();for(const h of heroes)if(h.unlock&&unlocked(h)&&!s.seen.includes(h.id)){s.seen.push(h.id);store();told(h)}}
export function meet(type){const first=!s.met?.[type];note(d=>{d.met=d.met||{};d.met[type]=(d.met[type]||0)+1});return first}
export const reached=()=>note(s=>{s.best[G.hero]=Math.max(s.best[G.hero]||0,G.round)});
