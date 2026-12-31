import {icon} from './icons'
import {ids,catalogue,colours,tiers,type Relic} from '../gameplay/relics'
import type {Combat} from '../gameplay/combat'

export function abilityLab(c:Combat,clear:()=>void,resume:()=>void){
 const menu=document.createElement('dialog')
 menu.id='ability-lab';menu.setAttribute('aria-labelledby','lab-title')
 menu.innerHTML=`<header><small>IRONCLAD  ◆  PRACTICE ONLY</small>
 <h2 id="lab-title">Ability workshop</h2>
 <p>Combine automatic attacks and passive buffs. Practice XP stays here.</p></header>
 <div class="tools"><button id="all-gifts">Select all powers</button><button id="no-gifts">Clear trials</button>
 <button id="try-gifts">Play</button></div><section></section>`
 document.body.append(menu)
 const selected=new Set<Relic>(),apply=menu.querySelector<HTMLButtonElement>('#try-gifts')!
 function display(){
  const grid=menu.querySelector('section')!
  grid.replaceChildren()
  for(const id of ids){
   const [name,tier,,desc]=catalogue[id]
   const b=document.createElement('button')
   const earned=c.magic.owned.has(id)&&!c.magic.borrowed.has(id)
   b.style.setProperty('--rarity',colours[tier])
   b.innerHTML='<i aria-hidden="true">'+icon(id)+'</i><small>'+(earned?'Chest reward':tiers[tier])+'</small><strong>'+name+'</strong><span>'+desc+'</span>'
   b.disabled=earned;b.setAttribute('aria-pressed',String(selected.has(id)))
   b.onclick=()=>{
    if(selected.has(id))selected.delete(id);else selected.add(id)
    b.setAttribute('aria-pressed',String(selected.has(id)));label()
   }
   grid.append(b)
  }
  label()
 }
 function label(){apply.textContent='Play · '+selected.size+' active'}
 const all=menu.querySelector<HTMLButtonElement>('#all-gifts')!,none=menu.querySelector<HTMLButtonElement>('#no-gifts')!
 all.onclick=()=>{for(const id of ids)selected.add(id);display()}
 none.onclick=()=>{for(const id of c.magic.borrowed)selected.delete(id);for(const id of selected)if(!c.magic.owned.has(id))selected.delete(id);display()}
 apply.onclick=()=>{c.preview([...selected]);menu.close()}
 menu.onclose=()=>{clear();resume()}
 function open(){
  if(c.defeated||c.paused||menu.open)return
  clear();selected.clear()
  for(const id of c.magic.owned)selected.add(id)
  display();menu.showModal()
 }
 const launcher=document.querySelector<HTMLButtonElement>('#lab-launch')!
 launcher.hidden=false;launcher.onclick=open
 return {open,get active(){return menu.open},dispose(){menu.remove();launcher.hidden=true;launcher.onclick=null}}
}
