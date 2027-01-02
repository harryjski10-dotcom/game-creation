import '../styles/rewards.css'
import {icon} from './icons'
import {catalogue,colours,tiers} from '../gameplay/relics'
import type {Combat} from '../gameplay/combat'
import {recipes} from '../gameplay/runes'
import {masteryCounter} from '../gameplay/mastery'
import {abilityDiscovery} from '../gameplay/ability-discovery'
import {rewardState} from './reward-state'
import '../styles/finish-ui.css'

export function levelMenu(c:Combat,clear:()=>void,resume:()=>void,open:()=>void,practice=false,signal:(rare:boolean)=>void=()=>{}){
 const run=c.run,save=masteryCounter(()=>localStorage)
 const discovered=practice?undefined:abilityDiscovery(()=>localStorage)
 run.mastery=practice?0:save.value
 const meter=document.querySelector<HTMLProgressElement>('#xp')!
 const caption=document.querySelector('#xp-caption')!,mastery=document.querySelector('#mastery')!
 const runLevel=document.querySelector('#run-level')!,upgradeCaption=document.querySelector('#upgrade-caption')!
 const build=document.createElement('details'),prompt=document.createElement('button')
 build.id='ability-build';build.open=true;prompt.id='chest-prompt';prompt.type='button';prompt.onclick=open
 prompt.innerHTML=icon('chest')+'<kbd data-input-action="interact">E</kbd> Open chest · Free'
 prompt.hidden=build.hidden=true
 document.querySelector('#app')!.append(build,prompt)
 const toast=document.createElement('output')
 toast.id='loot-gain';toast.hidden=true;document.querySelector('#rank')!.append(toast)
 let priorLevel=run.level,levelUntil=0
 let previousEarned=0,previousCoins=0,until=0,signature=''
 let count=-1
 const dialog=document.createElement('dialog')
 dialog.id='level-up';dialog.setAttribute('aria-labelledby','reward-title')
 dialog.innerHTML='<header class="reward-header"><small id="reward-kicker"></small><h2 id="reward-title"></h2><p id="reward-description"></p></header><section id="chest-reveal" hidden aria-label="Chest opening"><div class="chest-art"><span class="chest-base">'+icon('chest')+'</span><span class="chest-lid">'+icon('chest')+'</span></div><button type="button" id="skip-reveal">Skip reveal</button></section><div id="reward-cards"></div><footer id="reward-footer">Choose with 1–3 or click</footer>'
 document.body.append(dialog)
 const cards=dialog.querySelector<HTMLElement>('#reward-cards')!,reveal=dialog.querySelector<HTMLElement>('#chest-reveal')!
 const skip=dialog.querySelector<HTMLButtonElement>('#skip-reveal')!,footer=dialog.querySelector<HTMLElement>('#reward-footer')!
 let timer:ReturnType<typeof setTimeout>|undefined,revealing=false
 function finishReveal(){
  if(revealing)signal(dialog.dataset.precious==='true')
  if(timer!==undefined)clearTimeout(timer);timer=undefined;revealing=false;reveal.hidden=true;cards.hidden=footer.hidden=false
  cards.querySelector<HTMLButtonElement>('button')?.focus()
 }
 skip.onclick=finishReveal
 dialog.oncancel=e=>{e.preventDefault();if(revealing)finishReveal()}
 function choose(index:number){
  if(revealing||!c.paused||index<0||index>=cards.children.length)return
  c.choose(index);discovered?.remember([...c.magic.owned].filter(id=>!c.magic.borrowed.has(id)));clear()
  if(c.paused)show(false)
  else {dialog.close();resume()}
 }
 function show(animateChest=true){
  clear()
  const {chest,cards:choices}=rewardState(c)
  if(!choices.length)return
  const treasure=chest&&c.magic.fromChest
  dialog.dataset.gift=treasure?'chest':chest?'ability':'level'
  dialog.dataset.precious=String(choices.some(x=>x.label==='Legendary'||x.label==='Mythic'))
  dialog.style.setProperty('--prize',dialog.dataset.precious==='true'?'#ffd173':'#91c9b6')
  cards.style.setProperty('--choices',String(choices.length))
  dialog.querySelector('#reward-kicker')!.textContent=treasure?'Treasure found':chest?'Ashen gifts':'Run level '+run.level
  dialog.querySelector('h2')!.textContent=chest?'Choose an ability':'Choose an upgrade'
  dialog.querySelector('#reward-description')!.textContent=chest?'Choose one for this run.':'Next upgrade at level '+run.nextBlessing
  cards.replaceChildren()
  choices.forEach(({id,name,description,label,colour,synergy},i)=>{
   const b=document.createElement('button');b.type='button';b.className='reward-choice';b.style.setProperty('--rarity',colour)
   b.dataset.tier=label
   b.style.setProperty('--delay',i*105+'ms')
   b.innerHTML='<em aria-hidden="true">'+icon(id)+'</em><span class="reward-copy"><strong>'+name+'</strong><span>'+description+'</span></span><span class="reward-key"><small>'+label+'</small><kbd>'+(i+1)+'</kbd></span>'
   if(synergy){const hint=document.createElement('span');hint.className='reward-synergy';hint.textContent=synergy;b.querySelector('.reward-copy')!.append(hint)}
   b.onclick=()=>choose(i);cards.append(b)
  })
  const reduce=document.documentElement.classList.contains('ui-reduced-motion')||window.matchMedia('(prefers-reduced-motion: reduce)').matches
  revealing=treasure&&animateChest&&!reduce
  reveal.hidden=!revealing;cards.hidden=footer.hidden=revealing
  if(!dialog.open)dialog.showModal()
  if(revealing){skip.focus();timer=setTimeout(finishReveal,950)}
  else cards.querySelector<HTMLButtonElement>('button')?.focus()
 }
 dialog.onkeydown=e=>{
  if(e.repeat)return
  if(revealing&&['Escape','Enter',' ','1','2','3'].includes(e.key)){e.preventDefault();finishReveal();return}
  if(['1','2','3'].includes(e.key)){e.preventDefault();choose(Number(e.key)-1)}
  if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault()
   const i=Array.from(cards.children).findIndex(b=>b===document.activeElement),n=cards.children.length
   if(n&&!revealing)(cards.children[(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:n-1))%n] as HTMLButtonElement).focus()
  }
 }
 let previous=''
 return {dispose(){if(timer!==undefined)clearTimeout(timer);toast.remove();dialog.remove();prompt.remove();build.remove()},update(){
  prompt.hidden=c.magic.nearby<0||c.paused||c.defeated
  prompt.disabled=c.magic.available===0
  if(prompt.dataset.full!==String(prompt.disabled)){prompt.dataset.full=String(prompt.disabled);prompt.innerHTML=icon('chest')+(prompt.disabled?'All abilities collected':'<kbd data-input-action="interact">E</kbd> Open chest · Free')}
  const key=[c.magic.owned.size,c.magic.forged.size,c.weaponIndex,c.swordDamage,c.shieldDamage,run.ranks.power,run.ranks.haste,run.ranks.shield].join(',')
  if(count!==c.magic.owned.size||key!==signature){
   signature=key
   discovered?.remember([...c.magic.owned].filter(id=>!c.magic.borrowed.has(id)))
   count=c.magic.owned.size;build.hidden=practice&&!document.querySelector('#app.campaign-ui')&&!count&&!c.magic.forged.size
   build.innerHTML='<summary>Recent abilities · '+count+(c.magic.forged.size?' · Runes '+c.magic.forged.size:'')+'</summary>'+
    '<p class="ability-row">'+icon('power')+'<span>'+(c.smith?c.weapon.name:c.spec.weapon)+' <small>Manual / Auto option · Rank '+(run.ranks.power+1)+'</small></span><b>'+c.swordDamage+' dmg</b></p>'+
    '<p class="ability-row">'+icon('shield')+'<span>'+c.spec.ability+' <small>Q · '+c.shieldDamage+' dmg</small></span><b id="ability-shield-status">Ready</b></p>'
   for(const id of [...c.magic.owned].slice(-4).reverse()){
    const [name,tier,,desc]=catalogue[id],row=document.createElement('p')
    row.className='ability-row';row.style.color=colours[tier];row.innerHTML=icon(id)+'<span>'+name+'<small>Automatic</small></span><b data-ability="'+id+'"></b>'
    row.title=tiers[tier]+' · '+desc;build.append(row)
   }
   for(const id of c.magic.forged){const r=recipes[id],row=document.createElement('p');row.className='ability-row';row.style.color='#ffcf83';row.innerHTML=icon(r.requires[0]!)+'<span>'+r.name+'<small>Forged rune</small></span><b>Active</b>';row.title=r.description;build.append(row)}
  }
  if(build.hasAttribute('open')){
  const shield=build.querySelector('#ability-shield-status')
  if(shield)shield.textContent=c.cooldown>0?c.cooldown.toFixed(1)+'s':'Ready'
  for(const id of [...c.magic.owned].slice(-4).reverse()){
   const state=build.querySelector('[data-ability="'+id+'"]')
   if(state){
    const wait=c.magic.remaining(id)
    state.textContent=wait>.25?wait.toFixed(1)+'s':(['universal.fireball','universal.bolt','universal.guardian','universal.storm','universal.chain','universal.thunder','universal.root','universal.well','universal.oath'].includes(id)?'Ready':'Active')
   }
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
  if(!practice&&!document.querySelector('#app.campaign-ui')&&run.mastery>save.value){save.add(run.mastery-save.value);run.mastery=save.value}
  const next='Run level '+run.level+' · '+run.xp+' / '+run.target+' run XP · Upgrade at '+run.nextBlessing
  if(previous!==next+run.mastery){
   previous=next+run.mastery;meter.max=run.target;meter.value=run.xp;caption.textContent=document.querySelector('#app.campaign-ui')?run.xp+' / '+run.target+' XP':next;runLevel.textContent='Run level '+run.level;upgradeCaption.textContent='Upgrade at level '+run.nextBlessing
   mastery.textContent=practice?'Practice · '+run.earned+' XP earned · Not saved':
    c.character+' Lv '+run.masteryLevel+' · '+run.mastery+' lifetime XP (permanent)'+(save.failed?'  ·  Save unavailable':'')
  }
  if(c.paused&&!dialog.open&&!document.querySelector('#run-results[open]'))show()
 }}
}
