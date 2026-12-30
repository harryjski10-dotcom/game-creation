import type {Combat} from '../gameplay/combat'
import {upgrades} from '../gameplay/progression'
import {masteryCounter} from '../gameplay/mastery'

export function levelMenu(c:Combat,clear:()=>void,resume:()=>void){
 const run=c.run,save=masteryCounter(()=>localStorage)
 run.mastery=save.value
 const meter=document.querySelector<HTMLProgressElement>('#xp')!
 const caption=document.querySelector('#xp-caption')!,mastery=document.querySelector('#mastery')!
 const dialog=document.createElement('dialog')
 dialog.id='level-up';dialog.setAttribute('aria-labelledby','reward-title')
 dialog.innerHTML='<small>IRONCLAD &nbsp; ◆ &nbsp; RUN LEVEL</small><h2 id="reward-title"></h2><p>Choose one blessing for this run</p><div></div><footer>Paused &nbsp; · &nbsp; Press 1, 2 or 3 to choose</footer>'
 document.body.append(dialog)
 const cards=dialog.querySelector('div')!
 dialog.oncancel=e=>e.preventDefault()
 function choose(index:number){
  if(!run.paused)return
  c.choose(index);clear()
  if(run.paused)show()
  else {dialog.close();resume()}
 }
 function show(){
  clear()
  dialog.querySelector('h2')!.textContent='Level '+run.level
  cards.replaceChildren()
  run.choices.forEach((id,i)=>{
   const [title,desc,icon]=upgrades[id],b=document.createElement('button')
   b.innerHTML='<em aria-hidden="true">'+icon+'</em><strong>'+title+'</strong><span>'+desc+'</span><small>'+(i+1)+' · Rank '+(run.ranks[id]+1)+'</small>'
   b.onclick=()=>choose(i);cards.append(b)
  })
  if(!dialog.open)dialog.showModal()
  cards.querySelector('button')!.focus()
 }
 dialog.onkeydown=e=>{
  if(e.repeat){e.preventDefault();return}
  if(['1','2','3'].includes(e.key)){e.preventDefault();choose(Number(e.key)-1)}
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault()
   const i=Array.from(cards.children).findIndex(b=>b===document.activeElement)
   ;(cards.children[(i+(e.key==='ArrowRight'?1:2))%3] as HTMLButtonElement).focus()
  }
 }
 let previous=''
 return {dispose:()=>dialog.remove(),update(){
  if(run.mastery>save.value){save.add(run.mastery-save.value);run.mastery=save.value}
  const next='Lv '+run.level+'   ·   '+run.xp+' / '+run.target+' XP   ·   '+run.coins+' coins'
  if(previous!==next){
   previous=next;meter.max=run.target;meter.value=run.xp;caption.textContent=next
   mastery.textContent='Mastery '+run.masteryLevel+'  ·  '+run.mastery+' XP'+(save.failed?'  ·  Save unavailable':'')
  }
  if(run.paused&&!dialog.open)show()
 }}
}
