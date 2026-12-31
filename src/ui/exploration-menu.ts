import '../styles/exploration.css'
import {icon} from './icons'
import {catalogue} from '../gameplay/relics'
import {recipes,type RuneId} from '../gameplay/runes'
import {runeCodex} from '../gameplay/exploration'
import type {createMovementScene} from '../rendering/movement-scene'

type Game=ReturnType<typeof createMovementScene>
export function explorationMenu(game:Game,clear:()=>void,resume:()=>void,trial=false,practice=false){
 const app=document.querySelector('#app')!,actions=app.querySelector('.combat-actions')!
 const exp=game.exploration,c=game.combat
 // Practice never reads or writes the permanent Codex.
 const codex=practice?undefined:runeCodex(()=>localStorage)
 const prompt=document.createElement('button');prompt.id='station-prompt';prompt.hidden=true
 const toast=document.createElement('output');toast.id='explore-toast';toast.hidden=true;toast.setAttribute('aria-live','polite')
 const registry=document.createElement('button');registry.id='codex-link';registry.textContent='Rune Codex'
 const dialog=document.createElement('dialog');dialog.id='station-menu';dialog.setAttribute('aria-labelledby','station-title')
 const kicker=document.createElement('small'),heading=document.createElement('h2'),intro=document.createElement('p'),stock=document.createElement('div'),footer=document.createElement('footer'),close=document.createElement('button')
 heading.id='station-title';stock.className='station-stock';close.className='station-close';close.textContent='Return to game'
 footer.append(close);dialog.append(kicker,heading,intro,stock,footer);document.body.append(dialog)
 app.append(prompt,toast);actions.prepend(registry)
 let lease='',revision=exp.messageRevision,until=0
 const recipeRows=Object.entries(recipes) as [RuneId,(typeof recipes)[RuneId]][]
 function remember(){
  if(codex)for(const id of c.magic.forged)codex.remember(id)
 }
 function card(name:string,description:string,label:string,art:string,disabled=false,act?:()=>void){
  const b=document.createElement('button'),picture=document.createElement('div'),title=document.createElement('strong'),desc=document.createElement('span'),status=document.createElement('small')
  picture.className='station-art';picture.innerHTML=art;title.textContent=name;desc.textContent=description;status.textContent=label
  b.className='station-card';b.disabled=disabled;b.append(picture,title,desc,status);if(act)b.onclick=act
  return b
 }
 function showStation(){
  const s=exp.nearby
  if(!s||s.id!==lease){dialog.close();return}
  kicker.textContent='ELDERGROVE · '+({forge:'RUNE FORGING',shrine:'SHRINE',merchant:'MERCHANT',fountain:'HEALING SPRING'}[s.kind])
  heading.textContent=s.name
  intro.textContent=s.kind==='forge'?'Combine two compatible abilities. Keep both originals and unlock an automatic third effect.':
    s.kind==='merchant'?'Choose a fixed-price item using coins earned in this run.':
    s.kind==='shrine'?'Receive a free blessing once per run.':'Recover your health once per run.'
  stock.replaceChildren()
  for(const item of exp.options(c,s)){
   const r=s.kind==='forge'?recipes[item.id as RuneId]:undefined
   const art=r?r.requires.map(id=>icon(id)).join('<b>+</b>'):icon(s.kind==='fountain'?'life':s.kind==='shrine'?'level':'coin')
   const description=r?r.requires.map(id=>catalogue[id][0]).join(' + ')+' — '+item.description:item.description
   const label=item.disabled??(item.price?item.price+' coins':'Free')
   stock.append(card(item.name,description,label,art,!!item.disabled,()=>{
    if(game.useStation(lease,item.id)){remember();if(c.magic.offers.length){dialog.close();return}showStation();close.focus()}
    else {showStation()}
   }))
  }
  const balance=document.createElement('span');balance.textContent=c.run.coins+' coins available'
  footer.replaceChildren(balance,close)
 }
 function showCodex(){
  kicker.textContent=practice?'PRACTICE · NOT SAVED':'ELDERGROVE · DISCOVERIES'
  heading.textContent='Rune Codex'
  intro.textContent=practice?'Test recipes at the forge. Trial combinations do not update your real Codex.':
    (codex?.failed?'Saving unavailable in this browser. ':'')+'Discovered recipes are remembered between runs. Forged powers themselves last only for the current run.'
  stock.replaceChildren()
  for(const [id,r] of recipeRows){
   const known=!!codex?.entries.has(id)||c.magic.forged.has(id)
   const list=r.requires.map(j=>catalogue[j][0]).join(' + ')
   const article=document.createElement('article');article.className='station-card codex-card'
   const art=document.createElement('div');art.className='station-art';art.innerHTML=known?r.requires.map(j=>icon(j)).join('<b>+</b>'):'<b>?</b>'
   const title=document.createElement('strong');title.textContent=known?r.name:'Undiscovered rune'
   const desc=document.createElement('span');desc.textContent=known?list+' — '+r.description:'Combine compatible abilities at a forge to discover this rune.'
   const label=document.createElement('small');label.textContent=c.magic.forged.has(id)?'Active this run':known?'Discovered':'Not discovered'
   article.append(art,title,desc,label);stock.append(article)
  }
  footer.replaceChildren(close)
 }
 function open(){
  if(c.paused||c.defeated||dialog.open)return
  game.scanExploration()
  if(!exp.nearby)return
  lease=exp.nearby.id;clear();showStation();dialog.showModal();close.focus()
 }
 function openCodex(){
  if(c.paused||c.defeated||dialog.open)return
  clear();remember();showCodex();dialog.showModal();close.focus()
 }
 prompt.onclick=open;registry.onclick=openCodex;close.onclick=()=>dialog.close()
 dialog.onclose=()=>{lease='';clear();resume()}
 let trialPanel:HTMLElement|undefined
 if(trial){
  trialPanel=document.createElement('section');trialPanel.id='explore-trial'
  const title=document.createElement('strong');title.textContent='Exploration playtest'
  const desc=document.createElement('small');desc.textContent='100 test coins · six ingredients · no saved progress'
  const select=document.createElement('select');select.setAttribute('aria-label','Test location')
  for(const site of [...exp.stations,...exp.secrets]){
   const option=document.createElement('option');option.value=site.id;option.textContent=site.name;select.append(option)
  }
  select.value='forge:0'
  const visit=document.createElement('button');visit.textContent='Visit location'
  visit.onclick=()=>{if(!game.visitTrial(select.value))exp.notify('Location not available. Reset the trial and try again.');resume()}
  const fight=document.createElement('button');fight.textContent='Test forged effects'
  fight.onclick=()=>{game.testForgingSwarm();resume()}
  const reset=document.createElement('button');reset.textContent='Reset trial'
  reset.onclick=()=>{game.startExplorationTrial();game.visitTrial(select.value);resume()}
  trialPanel.append(title,desc,select,visit,fight,reset);app.append(trialPanel)
 }
 function update(){
  const s=exp.nearby
  prompt.hidden=!s||c.magic.nearby>=0||c.paused||c.defeated||dialog.open
  if(s){
   const name={forge:'Forge runes',shrine:'Visit shrine',fountain:'Healing spring',merchant:'Trade'}[s.kind]
   const exhausted=exp.options(c,s).every(item=>!!item.disabled)
   const text='B '+name+' · '+s.name+(exhausted?' · View status':'')
   if(prompt.textContent!==text)prompt.textContent=text
  }
  if(revision!==exp.messageRevision){revision=exp.messageRevision;toast.textContent=exp.message;until=performance.now()+3000}
  toast.hidden=!exp.message||performance.now()>until||dialog.open||c.defeated
  registry.textContent='Rune Codex · '+(codex?.entries.size??c.magic.forged.size)+'/'+recipeRows.length
 }
 return {get active(){return dialog.open},get available(){return !prompt.hidden},open,update,dispose(){
  dialog.remove();prompt.remove();toast.remove();registry.remove();trialPanel?.remove()
 }}
}
