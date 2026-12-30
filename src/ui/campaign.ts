import {waveRoster} from '../gameplay/swarm'
import {runeCodex} from '../gameplay/exploration'
import {recipes,type RuneId} from '../gameplay/runes'
import type {createMovementScene} from '../rendering/movement-scene'
type Game=ReturnType<typeof createMovementScene>

export function campaignMenu(game:Game,resume:()=>void){
 const {combat:c,saves}=game
 c.run.mastery=Math.max(c.run.mastery,saves.profile.mastery)
 const panel=document.createElement('dialog'),banner=document.createElement('output')
 panel.id='campaign';banner.id='objective';banner.setAttribute('aria-label','Current wave and objective')
 document.body.append(panel,banner)
 const menu=document.createElement('dialog')
 menu.id='title-screen'
 menu.setAttribute('aria-label','Ashwrought main menu')
 document.body.append(menu)
 const graphics=document.querySelector<HTMLSelectElement>('#graphics')!
 let turn=0
 function play(continuing:boolean){
  const style=menu.querySelector('select')?.value
  menu.close()
  game.campaign(continuing,style==='blade'||style==='ward'?style:'balanced')
  resume()
 }
 function page(section='Home'){
  const level=c.run.masteryLevel,profile=saves.profile,save=profile.active
  const codex=runeCodex(()=>localStorage)
  const home=section==='Home'
  const button=(name:string,disabled=false)=>'<button '+(disabled?'disabled':'')+'>'+name+'</button>'
  const detail=(name:string,value:string|number)=>'<div class="ledger"><span>'+name+'</span><b>'+value+'</b></div>'
  const contents:Record<string,string>={
   Home:button('Play')+button('Continue',!save)+['Characters','Rune Codex','Achievements','Statistics','Settings'].map(n=>button(n)).join(''),
   Characters:'<h3>Ironclad</h3><p>Heavy knight · Bastion Blade &amp; Shieldquake</p>'+detail('Base health',160)+detail('Ironclad level (permanent)',level)+detail('Next Ironclad level',level===30?'Maximum':(50*level*(level+1)-c.run.mastery)+' XP')+
     '<label>Starting kit<select aria-label="Starting kit"><option value="balanced">Balanced</option><option value="blade" '+(level<3?'disabled':'')+'>M3 · Blade (+10% damage)</option><option value="ward" '+(level<5?'disabled':'')+'>M5 · Ward (20% shorter cooldown)</option></select></label><p>After the Sentinel, ascend to Fortress at mastery 10 or Warlord at 20.</p>'+button(save?'Replace checkpoint and start':'Begin run')+button('Turn model'),
   'Rune Codex':Object.entries(recipes).map(([key,r])=>'<h3>'+r.name+'</h3><p>'+(codex.entries.has(key as RuneId)?r.description:'Undiscovered · Forge at an anvil')+'</p>').join(''),
   Achievements:detail('First fragment',profile.cleared?'Earned':'Clear Eldergrove')+detail('Runesmith',codex.entries.size+' / 3 recipes')+detail('Fortress',level>=10?'Unlocked':'Mastery 10')+detail('Warlord',level>=20?'Unlocked':'Mastery 20'),
   Statistics:detail('Ironclad lifetime XP',c.run.mastery)+detail('Seal fragments',Number(profile.cleared))+(save?'<h3>Current checkpoint</h3>'+detail('Run level',save.run.level)+detail('Enemies defeated',save.combat.kills)+detail('Coins',save.run.coins)+detail('Time survived',Math.floor(save.combat.elapsed/60)+'m '+Math.floor(save.combat.elapsed%60)+'s'):'<p>No active checkpoint</p>'),
   Settings:'<label>Graphics<select aria-label="Graphics">'+graphics.innerHTML+'</select></label><p>WASD move · Shift sprint · Space jump<br>E dash · V roll · X slide · C cycle camera (normal, close, tactical)<br>F sword · Q Shieldquake · B interact<br>H save and leave · Esc skip cinematic</p><p>Motion follows your device preference. Progress is stored in this browser.</p><details><summary>Practice workshops</summary>'+['movement','abilities','exploration','bosses'].map(n=>'<a href="?test='+n+'#'+n+'">'+n+'</a>').join('')+'</details>'
  }
  menu.innerHTML='<section><small>◆　REALM I　/　ELDERGROVE</small><h2>'+(home?'ASHWROUGHT':section)+'</h2>'+contents[section]+(home?'':button('Back'))+'<footer>'+(saves.failed?'Storage unavailable · progress may be lost':'IRONCLAD　 /　 MASTERY '+level)+'</footer></section>'
  if(section==='Settings'){
   const control=menu.querySelector('select')!
   control.value=graphics.value
   control.onchange=()=>{graphics.value=control.value;graphics.dispatchEvent(new Event('change'))}
  }
  menu.querySelectorAll('button').forEach(b=>b.onclick=()=>{
   const name=b.textContent!
   if(name==='Continue')play(true)
   else if(name==='Turn model')turn+=Math.PI/2
   else if(name==='Begin run'||name==='Replace checkpoint and start')play(false)
   else page(name==='Back'?'Home':name==='Play'?'Characters':name)
  })
  if(!menu.open)menu.showModal()
  menu.scrollTop=0
  menu.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({preventScroll:true})
 }
 menu.oncancel=e=>{e.preventDefault();page()}
 function open(){
  if(game.round||c.defeated||game.gates.stage==='complete')game.suspend()
  turn=0;page()
 }
 const bar=document.createElement('progress')
 bar.id='encounter-hp';bar.hidden=true;bar.setAttribute('aria-label','Boss health')
 document.body.append(bar)
 open()
 function update(){
  game.checkpoint()
  const r=game.round,b=game.boss
  bar.hidden=!r||!b||b.finished||game.cinematic.active
  if(b&&!bar.hidden){bar.max=b.maxHp;bar.value=b.hp}
  let label=game.gates.stage==='complete'?'Eldergrove cleared · Seal fragment recovered':''
  if(r){
   label={first:'Survive the forest',sentinel:'Rootbound Sentinel',rest:'Sanctuary · +25 coins',second:'Hold the clearing',gate:'North Gate · travel north to the amber light',beast:'Ancient Forest Beast',exit:'Return through the turquoise gate · +50 coins'}[r.phase]
   if(r.fighting){
    const role=['Goblin · melee','Duskfang · fast strikes','Barkbound · heavy slam','Thornstalker · ranged arrows','Blightwisp · enemy buffs','Ruinboar · charging attack','Sporekeeper · hazardous cloud'][r.wave-1]
    label=r.breakTicks>0?'✓ Wave '+r.completed+' complete · Wave '+r.wave+' in '+Math.ceil(r.breakTicks/60)+'s':'Wave '+r.wave+' / 40 · '+r.defeated+' / '+r.total+' defeated · '+r.remaining+' remaining'+(r.completed?' · ✓ Wave '+r.completed+' complete':'')
    if(role&&r.wave<=waveRoster.length)label+='\n'+(r.wave===1?'Hollowling (':'New enemy: ')+role+(r.wave===1?')':'')
   }
   else if(r.phase==='sentinel'||r.phase==='gate')label='✓ Wave '+r.completed+' complete · '+label
   if(game.cinematic.active)label+=' · Esc to skip'
   else if(b&&!b.finished)label+='\nPhase '+b.phase+' / '+b.phases+' · '+b.title+(b.armoured?' · Armoured':'')+' · '+b.hp+' / '+b.maxHp
   if(r.phase==='rest'&&c.path==='none'&&c.run.masteryLevel>=10&&!panel.open&&!c.paused){
    panel.innerHTML='<h2>Ascend Ironclad</h2><button>Fortress · stronger blocks</button><button>Warlord · +40% charged damage (M20)</button>'
    const buttons=panel.querySelectorAll('button')
    buttons[1]!.disabled=c.run.masteryLevel<20
    buttons.forEach((button,i)=>button.onclick=()=>{c.path=i?'warlord':'fortress';game.checkpoint(true);panel.close();resume()})
    panel.oncancel=e=>e.preventDefault()
    panel.showModal()
   }
  }
  if(saves.failed)label+=' · Checkpoint unavailable'
  if(banner.textContent!==label)banner.textContent=label
  banner.hidden=!label
 }
 return {open,update,get preview(){return menu.open},get turn(){return turn},get paused(){return panel.open||menu.open},dispose(){menu.remove();bar.remove();panel.remove();banner.remove()}}
}
