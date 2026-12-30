import {waveHud} from './hud-state'
import {drawRealmMap,mapLegend} from './realm-map'
import {catalogue} from '../gameplay/relics'
import {upgrades} from '../gameplay/progression'
import {bossNames} from '../gameplay/boss'
import {icon} from './icons'
import '../styles/campaign-hud.css'
import {runeCodex} from '../gameplay/exploration'
import {recipes,type RuneId} from '../gameplay/runes'
import type {createMovementScene} from '../rendering/movement-scene'
type Game=ReturnType<typeof createMovementScene>

export function campaignMenu(game:Game,resume:()=>void,clear:()=>void,sandbox=false){
 const {combat:c,saves}=game
 c.run.mastery=Math.max(c.run.mastery,saves.profile.mastery)
 const panel=document.createElement('dialog'),banner=document.createElement('output')
 panel.id='campaign';banner.id='objective';banner.setAttribute('aria-label','Current wave and objective')
 const app=document.querySelector<HTMLElement>('#app')!
 app.classList.add('campaign-ui')
 document.body.append(panel);app.append(banner)
 banner.innerHTML='<strong></strong><span></span><small></small>'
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
   Home:button('Play')+button('Continue',!save)+['Characters','Rune Codex','Achievements','Statistics','Settings'].map(n=>button(n)).join('')+'<a class="dev-entry" href="?test=dev">Development Lab</a>',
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
  if(sandbox){location.href='?test=dev';return}
  if(game.round||c.defeated||game.gates.stage==='complete')game.suspend()
  turn=0;page()
 }
 const encounter=document.createElement('section')
 encounter.id='encounter-hud';encounter.hidden=true
 encounter.innerHTML='<div class="boss-heading"><strong id="encounter-name"></strong><span id="encounter-phase"></span><b id="encounter-value"></b></div><progress id="encounter-hp" aria-label="Boss health"></progress><small id="encounter-move"></small>'
 app.append(encounter)
 const bar=encounter.querySelector('progress')!
 const pause=document.createElement('dialog'),map=document.createElement('dialog')
 pause.id='run-pause';map.id='realm-map'
 pause.className=map.className='hud-dialog'
 pause.setAttribute('aria-label','Run paused');map.setAttribute('aria-label','Realm map')
 document.body.append(pause,map)
 const shortcuts=document.createElement('nav')
 shortcuts.id='hud-shortcuts';shortcuts.setAttribute('aria-label','In-game menu controls')
 shortcuts.innerHTML='<button id="map-run"><kbd>Tab</kbd> Map</button><button id="pause-run"><kbd>Esc</kbd> Menu</button><span><kbd>C</kbd> Camera <b id="hud-camera">Normal</b></span>'
 app.append(shortcuts)
 const vitals=document.querySelector('#vitals')!,guard=document.querySelector('.guard-meter')!
 const actions=document.createElement('div');actions.className='vital-actions'
 actions.append(document.querySelector('#shieldquake')!,guard);vitals.prepend(actions)
 function canPause(){return !menu.open&&!panel.open&&!pause.open&&!map.open&&!c.paused&&!c.defeated&&!game.cinematic.active}
 function pauseRun(){
  if(!canPause())return
  clear()
  const r=c.run
  const time=Math.floor(c.elapsed/60)+':'+String(Math.floor(c.elapsed%60)).padStart(2,'0')
  const stat=(name:string,value:string|number)=>'<div class="pause-stat"><span>'+name+'</span><strong>'+value+'</strong></div>'
  const cards='<div class="pause-ability">'+icon('power')+'<div><strong>Bastion Blade</strong><small>'+c.swordDamage+' damage · Auto / F</small></div></div><div class="pause-ability">'+icon('shield')+'<div><strong>Shieldquake</strong><small>'+c.shieldDamage+' damage · Q</small></div></div>'+
  [...c.magic.owned].map(id=>'<div class="pause-ability">'+icon(id)+'<div><strong>'+catalogue[id][0]+'</strong><small>'+catalogue[id][3]+'</small></div></div>').join('')+
  [...c.magic.forged].map(id=>'<div class="pause-ability">'+icon(recipes[id].requires[0]!)+'<div><strong>'+recipes[id].name+'</strong><small>'+recipes[id].description+'</small></div></div>').join('')
  pause.innerHTML='<header><small>'+(sandbox?'PRACTICE · NOT SAVED':'ELDERGROVE')+'</small><h2>Run paused</h2><button data-action="resume">Resume <kbd>Esc</kbd></button></header><div class="pause-grid"><section><h3>This run</h3>'+stat('Run level',r.level)+stat('Run XP collected',r.earned)+stat('Waves cleared',game.round?.completed??(game.gates.stage==='complete'?40:0))+stat('Enemies defeated',c.kills)+stat('Time survived',time)+stat('Coins',r.coins)+stat('Health',c.hp+' / '+c.maxHP)+stat('Sword damage',c.swordDamage)+stat('Shieldquake damage',c.shieldDamage)+'<h3>Permanent character</h3>'+stat('Ironclad level',r.masteryLevel)+stat('Lifetime XP',r.mastery)+'</section><section><h3>Current build</h3><div class="pause-build">'+cards+'</div><h3>Run ranks</h3>'+Object.entries(r.ranks).map(([id,value])=>stat(upgrades[id as keyof typeof upgrades][0],value)).join('')+'</section></div><section class="pause-settings"><h3>Settings &amp; controls</h3><label>Graphics <select id="pause-graphics">'+graphics.innerHTML+'</select></label><button data-action="camera">Camera: '+game.cameraMode+'</button><p>WASD move · Shift sprint · Space jump · E dash · V roll · X slide · F / click sword · Q Shieldquake · B interact · C camera · Tab map · H save &amp; leave</p></section><footer><button data-action="leave">Save &amp; leave</button><button data-action="resume">Resume run</button></footer>'
  if(sandbox){pause.querySelector<HTMLButtonElement>('[data-action=leave]')!.textContent='Return to Dev Lab';pause.querySelector('.pause-grid section h3:nth-of-type(2)')!.textContent='Practice character (not saved)'}
  const g=pause.querySelector<HTMLSelectElement>('#pause-graphics')!
  g.value=graphics.value;g.onchange=()=>{graphics.value=g.value;graphics.dispatchEvent(new Event('change'));g.focus()}
  pause.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button=>button.onclick=()=>{
   if(button.dataset.action==='camera'){game.toggleView();button.textContent='Camera: '+game.cameraMode}
   else if(button.dataset.action==='leave'){pause.close();open()}
   else pause.close()
  })
  pause.showModal()
 }
 function showMap(){
  if(!canPause())return
  clear()
  const state=game.mapState()
  map.innerHTML='<header><small>REALM I</small><h2>'+(state.arena?'Forest Beast arena':'Eldergrove map')+'</h2><button>Close <kbd>Tab</kbd></button></header><canvas aria-label="Map showing your location, routes and landmarks"></canvas><div class="map-legend">'+(state.arena?'<span style="--marker:#88d6b7">Healing crystal</span><span style="--marker:#df7566">Boss</span>':mapLegend)+'<span style="--marker:#fff4c8">You</span></div>'
  drawRealmMap(map.querySelector('canvas')!,state)
  map.querySelector('button')!.onclick=()=>map.close()
  map.showModal()
 }
 pause.onclose=map.onclose=()=>{if(!menu.open)resume()}
 map.onkeydown=e=>{if(e.code==='Tab'&&!e.repeat){e.preventDefault();map.close()}}
 shortcuts.querySelector<HTMLButtonElement>('#map-run')!.onclick=showMap
 shortcuts.querySelector<HTMLButtonElement>('#pause-run')!.onclick=pauseRun
 const dev=document.createElement('aside')
 if(sandbox){
  app.classList.add('hud-trial');dev.id='hud-dev-controls'
  dev.innerHTML='<strong>HUD sandbox</strong><small>No campaign saves</small><label>Wave <select aria-label="Test wave">'+Array.from({length:40},(_,i)=>'<option>'+String(i+1)+'</option>').join('')+'</select></label><button data-test="wave">Start wave</button><button data-test="sentinel">Spawn Sentinel</button><button data-test="beast">Spawn Beast</button><label><input type="checkbox"> Invincible</label>'
  app.append(dev)
  const inv=dev.querySelector('input')!
  inv.onchange=()=>{c.invincible=inv.checked;resume()}
  for(const button of dev.querySelectorAll('button'))button.onclick=()=>{
   if(pause.open||map.open||panel.open||c.paused)return
   const action=button.dataset.test
   if(action==='wave')game.devWave(Number(dev.querySelector('select')!.value))
   else game.devBoss(action==='sentinel'?'sentinel':'beast')
   c.invincible=inv.checked;resume()
  }
  game.devWave(1);resume()
 }else open()
 let previous=''
 function update(){
  game.checkpoint()
  const r=game.round,b=game.boss
  const objective=waveHud(r,game.gates.stage==='complete')
  const cinematic=game.cinematic.active
  app.classList.toggle('cinematic-active',cinematic)
  encounter.hidden=!r||!b||b.finished||cinematic
  if(b&&!encounter.hidden){
   bar.max=b.maxHp;bar.value=b.hp
   encounter.querySelector('#encounter-name')!.textContent=bossNames[b.kind]
   encounter.querySelector('#encounter-phase')!.textContent='Phase '+b.phase+' / '+b.phases
   encounter.querySelector('#encounter-value')!.textContent=b.hp+' / '+b.maxHp
   encounter.querySelector('#encounter-move')!.textContent=b.title+(b.armoured?' · Armoured':'')
  }
  const detail=cinematic?'Esc to skip':objective.detail
  const extra=saves.failed?'Checkpoint unavailable':objective.extra
  const key=[objective.title,detail,extra].join('|')
  if(previous!==key){
   previous=key
   banner.querySelector('strong')!.textContent=objective.title
   banner.querySelector('span')!.textContent=detail
   banner.querySelector('small')!.textContent=extra
  }
  shortcuts.querySelector('#hud-camera')!.textContent=game.cameraMode
  if(r){
   if(r.phase==='rest'&&c.path==='none'&&c.run.masteryLevel>=10&&!panel.open&&!c.paused){
    panel.innerHTML='<h2>Ascend Ironclad</h2><button>Fortress · stronger blocks</button><button>Warlord · +40% charged damage (M20)</button>'
    const buttons=panel.querySelectorAll('button')
    buttons[1]!.disabled=c.run.masteryLevel<20
    buttons.forEach((button,i)=>button.onclick=()=>{c.path=i?'warlord':'fortress';game.checkpoint(true);panel.close();resume()})
    panel.oncancel=e=>e.preventDefault()
    clear();panel.showModal()
   }
  }
 }
 return {open,pauseRun,showMap,update,get preview(){return menu.open},get turn(){return turn},get paused(){return panel.open||menu.open||pause.open||map.open},dispose(){menu.remove();encounter.remove();panel.remove();banner.remove();pause.remove();map.remove();shortcuts.remove();dev.remove()}}
}
