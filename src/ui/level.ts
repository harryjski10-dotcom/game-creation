import '../styles/rewards.css'
import {icon} from './icons'
import {catalogue,colours,tiers} from '../gameplay/relics'
import type {Combat} from '../gameplay/combat'
import {upgrades} from '../gameplay/progression'
import {recipes} from '../gameplay/runes'
import {masteryCounter} from '../gameplay/mastery'

export function levelMenu(c:Combat,clear:()=>void,resume:()=>void,open:()=>void,practice=false){
 const run=c.run,save=masteryCounter(()=>localStorage)
 run.mastery=practice?0:save.value
 const meter=document.querySelector<HTMLProgressElement>('#xp')!
 const caption=document.querySelector('#xp-caption')!,mastery=document.querySelector('#mastery')!
 const runLevel=document.querySelector('#run-level')!,upgradeCaption=document.querySelector('#upgrade-caption')!
 const build=document.createElement('details'),prompt=document.createElement('button')
 build.id='ability-build';build.open=true;prompt.id='chest-prompt';prompt.type='button';prompt.onclick=open
 prompt.innerHTML=icon('chest')+'<kbd>B</kbd> Open chest · Free'
 prompt.hidden=build.hidden=true
 document.querySelector('#app')!.append(build,prompt)
 const toast=document.createElement('output')
 toast.id='loot-gain';toast.hidden=true;document.querySelector('#rank')!.append(toast)
 let priorLevel=run.level,levelUntil=0
 let previousEarned=0,previousCoins=0,until=0,signature=''
 let count=-1
 const dialog=document.createElement('dialog')
 dialog.id='level-up';dialog.setAttribute('aria-labelledby','reward-title')
 dialog.innerHTML='<small>ELDERGROVE &nbsp; ◆ &nbsp; RUN LEVEL</small><h2 id="reward-title"></h2><p>Choose one blessing for this run</p><div></div><footer>Paused &nbsp; · &nbsp; Press 1, 2 or 3 to choose</footer>'
 document.body.append(dialog)
 const cards=dialog.querySelector('div')!
 dialog.oncancel=e=>e.preventDefault()
 function choose(index:number){
  if(!c.paused)return
  c.choose(index);clear()
  if(c.paused)show()
  else {dialog.close();resume()}
 }
 function show(){
  clear()
  const chest=c.magic.offers.length>0
  dialog.dataset.gift=chest?'chest':'level'
  dialog.querySelector('small')!.textContent=chest?'ELDERGROVE   ◆   ABILITY REWARD':'ELDERGROVE   ◆   RUN UPGRADE'
  dialog.querySelector('h2')!.textContent=chest?'Choose an ability':'Run level '+run.level
  dialog.querySelector('p')!.textContent=chest?'Pick one gift. Its effect is automatic for this run.':'Choose a blessing for this run. Your next upgrade is at run level '+run.nextBlessing+'.'
  cards.replaceChildren()
  c.magic.offers.forEach((id,i)=>{
   const [name,tier,,desc]=catalogue[id],b=document.createElement('button')
   b.className='ability-card';b.style.setProperty('--rarity',colours[tier])
   b.innerHTML='<em aria-hidden="true">'+icon(id)+'</em><strong>'+name+'</strong><span>'+desc+'</span><small>'+(i+1)+' · '+tiers[tier]+'</small>'
   b.onclick=()=>choose(i);cards.append(b)
  })
  if(!chest)run.choices.forEach((id,i)=>{
   const [title,desc]=upgrades[id],b=document.createElement('button')
   b.innerHTML='<em aria-hidden="true">'+icon(id)+'</em><strong>'+title+'</strong><span>'+desc+'</span><small>'+(i+1)+' · Rank '+(run.ranks[id]+1)+'</small>'
   b.onclick=()=>choose(i);cards.append(b)
  })
  if(!dialog.open)dialog.showModal()
  cards.querySelector('button')!.focus()
 }
 dialog.onkeydown=e=>{
  if(e.repeat){e.preventDefault();return}
  if(['1','2','3'].includes(e.key)){e.preventDefault();if(Number(e.key)<=cards.children.length)choose(Number(e.key)-1)}
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault()
   const i=Array.from(cards.children).findIndex(b=>b===document.activeElement)
   const n=cards.children.length
   if(n)(cards.children[(i+(e.key==='ArrowRight'?1:n-1))%n] as HTMLButtonElement).focus()
  }
 }
 let previous=''
 return {dispose(){toast.remove();dialog.remove();prompt.remove();build.remove()},update(){
  prompt.hidden=c.magic.nearby<0||c.paused||c.defeated
  prompt.disabled=c.magic.available===0
  if(prompt.dataset.full!==String(prompt.disabled)){prompt.dataset.full=String(prompt.disabled);prompt.innerHTML=icon('chest')+(prompt.disabled?'All abilities collected':'<kbd>B</kbd> Open chest · Free')}
  const key=[...c.magic.owned,...c.magic.forged,c.swordDamage,c.shieldDamage,run.ranks.power,run.ranks.haste,run.ranks.shield].join(',')
  if(count!==c.magic.owned.size||key!==signature){
   signature=key
   count=c.magic.owned.size;build.hidden=practice&&!document.querySelector('#app.campaign-ui')&&!count&&!c.magic.forged.size
   build.innerHTML='<summary>Abilities · '+(count+2)+(c.magic.forged.size?' · Runes '+c.magic.forged.size:'')+'</summary>'+
    '<p class="ability-row">'+icon('power')+'<span>Bastion Blade <small>Auto / F · Rank '+(run.ranks.power+1)+'</small></span><b>'+c.swordDamage+' dmg</b></p>'+
    '<p class="ability-row">'+icon('shield')+'<span>Shieldquake <small>Q · '+c.shieldDamage+' dmg</small></span><b id="ability-shield-status">Ready</b></p>'
   for(const id of c.magic.owned){
    const [name,tier,,desc]=catalogue[id],row=document.createElement('p')
    row.className='ability-row';row.style.color=colours[tier];row.innerHTML=icon(id)+'<span>'+name+'<small>Automatic</small></span><b data-ability="'+id+'"></b>'
    row.title=tiers[tier]+' · '+desc;build.append(row)
   }
   for(const id of c.magic.forged){const r=recipes[id],row=document.createElement('p');row.className='ability-row';row.style.color='#ffcf83';row.innerHTML=icon(r.requires[0]!)+'<span>'+r.name+'<small>Forged rune</small></span><b>Active</b>';row.title=r.description;build.append(row)}
  }
  const shield=build.querySelector('#ability-shield-status')
  if(shield)shield.textContent=c.cooldown>0?c.cooldown.toFixed(1)+'s':'Ready'
  for(const id of c.magic.owned){
   const state=build.querySelector('[data-ability="'+id+'"]')
   if(state){
    const wait=c.magic.remaining(id)
    state.textContent=wait>.25?wait.toFixed(1)+'s':(['universal.fireball','universal.bolt','universal.guardian','universal.storm','universal.chain','universal.thunder','universal.root','universal.well','universal.oath'].includes(id)?'Ready':'Active')
   }
  }
  const now=performance.now()
  if(run.level>priorLevel&&run.level%run.interval!==0)levelUntil=now+1700
  if(run.level<priorLevel||c.paused){until=levelUntil=0}
  if(!c.paused&&(run.earned>previousEarned||run.coins>previousCoins||run.level>priorLevel)){
   const xp=run.earned-previousEarned,coins=run.coins-previousCoins
   toast.innerHTML=(now<levelUntil?icon('level')+'Level '+run.level+'  ':'')+
    (xp>0?'+'+xp+' XP':'')+(coins>0?icon('coin')+'+'+coins+' coins':'')
   until=Math.max(levelUntil,now+1250)
  }
  priorLevel=run.level
  if(!run.earned&&!run.coins)until=levelUntil=0
  previousEarned=run.earned;previousCoins=run.coins
  toast.hidden=performance.now()>=until
  if(!practice&&run.mastery>save.value){save.add(run.mastery-save.value);run.mastery=save.value}
  const next='Run level '+run.level+' · '+run.xp+' / '+run.target+' run XP · Upgrade at '+run.nextBlessing
  if(previous!==next+run.mastery){
   previous=next+run.mastery;meter.max=run.target;meter.value=run.xp;caption.textContent=document.querySelector('#app.campaign-ui')?run.xp+' / '+run.target+' XP':next;runLevel.textContent='Run level '+run.level;upgradeCaption.textContent='Upgrade at level '+run.nextBlessing
   mastery.textContent=practice?'Practice · '+run.earned+' XP earned · Not saved':
    'Ironclad Lv '+run.masteryLevel+' · '+run.mastery+' lifetime XP (permanent)'+(save.failed?'  ·  Save unavailable':'')
  }
  if(c.paused&&!dialog.open)show()
 }}
}
