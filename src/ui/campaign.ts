import {talents} from '../gameplay/talents'
import {characters,playable,type CharacterId} from '../gameplay/characters'
import {waveHud} from './hud-state'
import {resultsMarkup,formatTime} from './results'
import {settingsMarkup,wireSettings} from './game-settings'
import type {Preferences} from './ui-preferences'
import {abilityDiscovery} from '../gameplay/ability-discovery'
import {drawRealmMap,mapLegend} from './realm-map'
import {catalogue,tiers,colours} from '../gameplay/relics'
import {characterRoster,startingKits,allowedKit,masteryProgress,checkpointWave,type StartingKit} from './menu-state'
import {upgrades} from '../gameplay/progression'
import {bossNames} from '../gameplay/boss'
import {icon} from './icons'
import '../styles/campaign-hud.css'
import '../styles/game-menu.css'
import '../styles/nightwood.css'
import {runeCodex} from '../gameplay/exploration'
import {recipes,type RuneId} from '../gameplay/runes'
import type {createMovementScene} from '../rendering/movement-scene'
type Game=ReturnType<typeof createMovementScene>

export function campaignMenu(game:Game,resume:()=>void,clear:()=>void,prefs:Preferences,refresh:()=>void,sandbox=false){
 const {combat:c,saves}=game
 saves.profile.mastery=Math.max(c.run.mastery,saves.profile.mastery);c.run.mastery=saves.profile.mastery
 const panel=document.createElement('dialog'),banner=document.createElement('output')
 panel.id='campaign';banner.id='objective';banner.setAttribute('aria-label','Current wave and objective')
 const app=document.querySelector<HTMLElement>('#app')!
 app.classList.add('campaign-ui')
 const cinema=document.createElement('section');cinema.id='boss-cinema';cinema.hidden=true
 cinema.innerHTML='<div class="cinema-top"></div><div class="cinema-bottom"><small></small><h2></h2><button type="button">Skip cinematic</button></div>'
 cinema.querySelector('button')!.onclick=()=>{game.skipCinematic();clear();resume()};app.append(cinema)
 document.body.append(panel);app.append(banner)
 banner.innerHTML='<strong></strong><span></span><small></small>'
 const results=document.createElement('dialog');results.id='run-results';results.className='hud-dialog';results.setAttribute('aria-labelledby','results-title');document.body.append(results)
 const menu=document.createElement('dialog')
 menu.id='title-screen'
 menu.setAttribute('aria-label','Ashwrought main menu')
 document.body.append(menu)
 const graphics=document.querySelector<HTMLSelectElement>('#graphics')!
 let turn=0,section='Home',kit:StartingKit='balanced',codexTab='Abilities'
 let selected:CharacterId='Ironclad'
 let confirmReplace=false,initialMenu=new URLSearchParams(location.search).get('menu')==='characters'?'Characters':'Home'
 const pages=['Home','Characters','Codex','Records','Settings']
 // Existing original ability sigils identify planned classes, not finished portraits.
 const plannedSigils=['universal.fireball','universal.root','speed','universal.iron','universal.guardian','power','universal.chain','universal.regrowth','shield','universal.swift','universal.bolt'] as const
 let excluded=4
 let endless=false
 function play(continuing:boolean){
  if(continuing&&!saves.profile.active)return
  if(!continuing&&!saves.unlocked(selected)&&!sandbox)return
  menu.close()
  game.campaign(continuing,selected==='Ironclad'?allowedKit(kit,c.run.masteryLevel):'balanced',!sandbox,selected,endless&&!continuing,excluded)
  resume()
 }
 const stat=(name:string,value:string|number)=>'<div class="menu-stat"><span>'+name+'</span><strong>'+value+'</strong></div>'
 const button=(label:string,action:string,classes='',disabled=false)=>'<button type="button" class="'+classes+'" data-action="'+action+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
 function page(next=section){
  section=pages.includes(next)?next:'Home'
  const level=c.run.masteryLevel,profile=saves.profile,save=profile.active,progress=masteryProgress(c.run.mastery,level)
  kit=allowedKit(kit,level)
  const codex=runeCodex(()=>localStorage),abilityBook=abilityDiscovery(()=>localStorage)
  if(save)abilityBook.remember(save.owned)
  const spec=characters[selected],health=spec.hp
  const checkpoint=save?'Wave '+checkpointWave(save.ticks,save.phase)+' / 40 · Run level '+save.run.level:'No saved run'
  const progressMarkup='<div class="mastery-line"><span>Character level '+level+'</span><strong>'+(level===30?'Max level':progress.value+' / '+progress.max+' XP')+'</strong></div><progress class="mastery-progress" max="'+progress.max+'" value="'+progress.value+'" aria-label="Character mastery"></progress>'
  const progressFor=(name:CharacterId):string=>{
   switch(name){
    case 'Thornwalker':return 'Chests '+Math.min(15,profile.completedChests)+' / 15'
    case 'Rift Rider':return Math.min(10000,Math.floor(profile.travelMetres))+' / 10,000 m'
    case 'Runegolem':return profile.minibossWon?'Sentinel defeated':'Defeat the first miniboss'
    case 'Gravecaller':return Math.min(1000,profile.enemyDefeats)+' / 1,000 enemies'
    case 'Bloodforged':return profile.cleared?'Eldergrove cleared':'Clear Eldergrove'
    case 'Scrapling':return Math.min(250,profile.jumps)+' / 250 jumps'
    case 'Rootkeeper':return Math.min(20,profile.shrines)+' / 20 shrines'
    case 'Runesmith':return profile.forgedRecipes.length+' / 5 distinct recipes'
    case 'Windstrider':return profile.fastClear?'Fast clear achieved':'Clear within 10 minutes'
    case 'Frostweaver':return profile.frostAbilities.length+' / 5 frost abilities'
    default:return characters[name].unlock
   }
  }
  const roster=characterRoster.map((name,i)=>{
   const form=characters[name],unlocked=playable(name)&&(sandbox||saves.unlocked(name)),active=name===selected
   const xp=saves.masteryFor(name),mastery=Math.min(30,1+Math.floor((Math.sqrt(1+xp*8/100)-1)/2))
   const description=unlocked?'Lv. '+mastery+(name==='Ironclad'?'':' · Prototype'):progressFor(name)+(form.implemented?'':' · Planned')
   return '<button type="button" class="roster-card'+(active?' selected':'')+(!unlocked?' unavailable':'')+'" aria-pressed="'+active+'" data-form="'+name+'"'+(!unlocked?' disabled':'')+'><span class="portrait '+(i===0?'ironclad-portrait':'locked-portrait')+'">'+(i?icon(plannedSigils[i-1]!):'')+(!unlocked?'<i class="roster-lock" aria-hidden="true"></i>':'')+'</span><span class="roster-name">'+name+'</span><small>'+description+'</small></button>'
  }).join('')
  const passives=talents(selected).map(({name,description},i)=>'<button class="kit-option '+(i!==excluded?'active':'')+'" aria-pressed="'+(i!==excluded)+'" data-passive="'+i+'"><strong>'+(i===excluded?'○ ':'◆ ')+name+'</strong><small>'+description+'</small></button>').join('')
  const kitCards=selected!=='Ironclad'?'<div class="kit-option active"><strong>'+spec.weapon+'</strong><small>'+spec.guard+' · '+spec.ability+'</small></div>':startingKits.map(k=>'<button type="button" class="kit-option'+(kit===k.id?' active':'')+'" data-kit="'+k.id+'" aria-pressed="'+(kit===k.id)+'"'+(level<k.mastery?' disabled':'')+'><strong>'+k.name+'</strong><small>'+(level<k.mastery?'Character Lv. '+k.mastery:k.description)+'</small></button>').join('')
  const actions='<div class="preview-actions">'+button(endless?'Begin Endless':'Begin run','begin','menu-primary')+button('Continue','continue','menu-secondary',!save)+'</div>'
  const confirm=confirmReplace?'<div class="replace-confirm" role="alert"><h3>Replace saved run?</h3><p>Your current run will be lost. Character progress is kept.</p><div>'+button('Replace run','replace','menu-primary')+button('Cancel','cancel','menu-secondary')+'</div></div>':''
  const content:Record<string,string>={
   Home:'<div class="home-panel"><p class="realm-label">The Ashen Seal &nbsp; / &nbsp; Realm I</p><h2>Eldergrove</h2><div class="home-actions">'+(save?button('Continue','continue','menu-primary'):'')+button('Campaign','play',save?'menu-secondary':'menu-primary')+button('Endless Survival','survival','menu-secondary')+(save?'':button('Characters','Characters','menu-secondary'))+'</div><div class="save-strip"><span>'+(save?'Checkpoint':'Endless best')+'</span><strong>'+(save?checkpoint:formatTime(profile.bestSurvival??0))+'</strong></div></div>',
   Characters:'<div class="menu-panel roster-panel"><div class="panel-heading"><h2>Select character</h2><span>'+characterRoster.filter(id=>playable(id)&&(sandbox||saves.unlocked(id))).length+' / '+characterRoster.length+' available</span></div><div class="roster-grid">'+roster+'</div><div class="panel-heading kit-heading"><h3>Starting kit</h3></div><div class="kit-grid">'+kitCards+'</div><div class="panel-heading kit-heading"><h3>Passives · choose one to leave behind</h3></div><div class="kit-grid">'+passives+'</div></div>',
   Codex:'<div class="menu-panel data-panel"><div class="panel-heading"><h2>Codex</h2><div class="subtabs">'+button('Abilities','abilities',codexTab==='Abilities'?'active':'')+button('Runes','runes',codexTab==='Runes'?'active':'')+'</div></div><div class="codex-grid">'+(codexTab==='Abilities'?Object.entries(catalogue).map(([id,[name,tier,,desc]])=>'<article class="codex-card" style="--rarity:'+colours[tier]+'">'+icon(id as keyof typeof catalogue)+'<div><h3>'+name+'</h3><small>'+tiers[tier]+' · '+(abilityBook.entries.has(id as keyof typeof catalogue)?'Discovered':'Undiscovered')+'</small><p>'+desc+'</p></div></article>').join(''):Object.entries(recipes).map(([id,r])=>'<article class="codex-card">'+icon(r.requires[0]!)+'<div><h3>'+r.name+'</h3><p>'+(codex.entries.has(id as RuneId)?r.description:'Undiscovered · Forge at an anvil')+'</p></div></article>').join(''))+'</div></div>',
   Records:'<div class="menu-panel data-panel"><div class="panel-heading"><h2>Records</h2></div><div class="record-sheet"><h3>Character</h3>'+stat('Player level',1+Math.floor((profile.mastery+Object.values(profile.formMastery).reduce<number>((sum,x)=>sum+(x??0),0))/500))+stat('Endless best',formatTime(saves.profile.bestSurvival??0))+stat(selected+' level',level)+stat('Lifetime XP',c.run.mastery)+stat('Mastery health',4*Math.floor(level/5))+stat('Fragments',Number(profile.cleared))+'<h3>Achievements</h3>'+stat('First fragment',profile.cleared?'Earned':'Clear Eldergrove')+stat('Runesmith',codex.entries.size+' / '+Object.keys(recipes).length)+stat('Fortress',level>=10?'Unlocked':'Lv. 10')+stat('Warlord',level>=20?'Unlocked':'Lv. 20')+'<h3>Current run</h3>'+(save?stat('Wave',checkpointWave(save.ticks,save.phase))+stat('Run level',save.run.level)+stat('Enemies defeated',save.combat.kills)+stat('Coins',save.run.coins)+stat('Time',Math.floor(save.combat.elapsed/60)+'m '+Math.floor(save.combat.elapsed%60)+'s'):'<p>No saved run</p>')+(profile.lastResult?'<h3>Last run</h3>'+stat('Outcome',profile.lastResult.outcome==='clear'?'Realm cleared':'Defeat')+stat('Waves cleared',profile.lastResult.waves+' / 40')+stat('Time',formatTime(profile.lastResult.elapsed))+stat('Run level',profile.lastResult.level)+stat('Run XP',profile.lastResult.xp):'')+'</div></div>',
   Settings:'<div class="menu-panel data-panel"><div class="panel-heading"><h2>Settings</h2></div>'+settingsMarkup(graphics,window.matchMedia('(prefers-reduced-motion: reduce)').matches)+'</div>'
  }
  const preview=section==='Characters'?'<div class="character-preview-controls"><div class="rotate-controls">'+button('◀','rotate-left','turn-button')+'<span>Rotate</span>'+button('▶','rotate-right','turn-button')+'</div><div class="character-info"><h2>'+selected+'</h2>'+progressMarkup+'<div class="equipment-line"><span>'+icon('power')+' '+spec.weapon+'</span><span>'+icon('shield')+' '+spec.ability+'</span><span>'+icon('life')+' '+health+' HP</span><span>'+spec.range+' m range</span></div>'+(selected==='Windstrider'?'<small>Gale Step · Dodge / Whirlwind Guard · Block / Tempest Sweep · Block + attack</small>':selected!=='Ironclad'?'<small>Playable development prototype · approved model pending</small>':'')+actions+confirm+'</div></div>':
   section==='Home'?'<div class="home-preview"><span>'+selected+'</span><b>Character Lv. '+level+'</b></div>':''
  menu.dataset.page=section.toLowerCase()
  menu.innerHTML='<div class="menu-shell"><header class="menu-header"><div class="menu-wordmark">ASHWROUGHT</div><nav aria-label="Main menu">'+pages.map(p=>'<button type="button" data-action="'+p+'"'+(section===p?' aria-current="page"':'')+'>'+p+'</button>').join('')+'</nav></header><div class="menu-layout"><section class="menu-left">'+content[section]+'</section><section class="menu-right" aria-label="Live selected character model"><div class="preview-drag" aria-label="Drag to rotate selected character"></div>'+preview+'</section></div><footer class="menu-footer"><a href="?test=dev">Development Lab</a><span>'+(saves.failed?'Storage unavailable':'ELDERGROVE')+'</span></footer></div>'
  menu.querySelectorAll<HTMLButtonElement>('[data-passive]').forEach(b=>b.onclick=()=>{
   excluded=Number(b.dataset.passive);page();menu.querySelector<HTMLButtonElement>('[data-passive="'+excluded+'"]')?.focus()
  })
  if(section==='Settings')wireSettings(menu,game,graphics,prefs,refresh)
  menu.querySelectorAll<HTMLButtonElement>('[data-form]').forEach(b=>b.onclick=()=>{
   const id=b.dataset.form
   if(playable(id)&&game.selectCharacter(id)){selected=id;kit='balanced';confirmReplace=false;page('Characters');menu.querySelector<HTMLButtonElement>('[data-form="'+id+'"]')?.focus()}
  })
  menu.querySelectorAll<HTMLButtonElement>('[data-kit]').forEach(b=>b.onclick=()=>{kit=allowedKit(b.dataset.kit!,level);page();menu.querySelector<HTMLButtonElement>('[data-kit="'+kit+'"]')?.focus()})
  menu.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(b=>b.onclick=()=>{
   const action=b.dataset.action!
   if(action==='survival'||action==='play'){endless=action==='survival';page('Characters');return}
   if(action==='continue'){play(true);return}
   if(action==='rotate-left'||action==='rotate-right'){turn+=(action==='rotate-left'?-1:1)*Math.PI/4;return}
   if(action==='ironclad')return
   if(action==='begin'){if(save&&!endless){confirmReplace=true;page();menu.querySelector<HTMLButtonElement>('[data-action="cancel"]')?.focus()}else play(false);return}
   if(action==='replace'){confirmReplace=false;play(false);return}
   if(action==='cancel'){confirmReplace=false;page();return}
   if(action==='abilities'||action==='runes'){codexTab=action==='abilities'?'Abilities':'Runes';page('Codex');return}
   confirmReplace=false;page(action==='play'?'Characters':action)
  })
  menu.querySelector('[data-action=rotate-left]')?.setAttribute('aria-label','Rotate '+selected+' left')
  menu.querySelector('[data-action=rotate-right]')?.setAttribute('aria-label','Rotate '+selected+' right')
  const drag=menu.querySelector<HTMLElement>('.preview-drag')!
  let pointer:number|undefined,lastX=0
  drag.onpointerdown=e=>{if(section!=='Characters'||e.button!==0)return;pointer=e.pointerId;lastX=e.clientX;drag.setPointerCapture(e.pointerId)}
  drag.onpointermove=e=>{if(pointer!==e.pointerId)return;turn+=(e.clientX-lastX)*.012;lastX=e.clientX}
  drag.onpointerup=drag.onpointercancel=()=>{pointer=undefined}
  if(!menu.open)menu.showModal()
  menu.scrollTop=0
  menu.querySelector<HTMLButtonElement>('nav button[aria-current]')?.focus({preventScroll:true})
 }
 menu.oncancel=e=>{e.preventDefault();if(confirmReplace){confirmReplace=false;page()}else page('Home')}
 function open(){
  if(sandbox){location.href='?test=dev';return}
  if(game.round||c.defeated||game.gates.stage==='complete')game.suspend()
  selected=c.character;turn=0;confirmReplace=false;page(initialMenu);initialMenu='Home'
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
 shortcuts.innerHTML='<button id="map-run"><kbd data-input-action="map">Tab</kbd> Map</button><button id="pause-run"><kbd data-input-action="pause">Esc</kbd> Menu</button><span><kbd data-input-action="camera">C</kbd> Camera <b id="hud-camera">Normal</b></span>'
 app.append(shortcuts)
 const vitals=document.querySelector('#vitals')!,guard=document.querySelector('.guard-meter')!
 const actions=document.createElement('div');actions.className='vital-actions'
 actions.append(document.querySelector('#shieldquake')!,guard);vitals.prepend(actions)
 function canPause(){return !results.open&&!menu.open&&!panel.open&&!pause.open&&!map.open&&!c.paused&&!c.defeated&&!game.cinematic.active}
 function pauseRun(){
  if(!canPause())return
  clear()
  const r=c.run
  const time=Math.floor(c.elapsed/60)+':'+String(Math.floor(c.elapsed%60)).padStart(2,'0')
  const stat=(name:string,value:string|number)=>'<div class="pause-stat"><span>'+name+'</span><strong>'+value+'</strong></div>'
  const cards='<div class="pause-ability">'+icon('power')+'<div><strong>'+c.spec.weapon+'</strong><small>'+c.swordDamage+' damage · Auto / F</small></div></div><div class="pause-ability">'+icon('shield')+'<div><strong>'+c.spec.ability+'</strong><small>'+c.shieldDamage+' damage · Q</small></div></div>'+
  (c.monk?'<div class="pause-ability">'+icon('shield')+'<div><strong>Whirlwind Guard</strong><small>Hold block · Gale Step on dodge</small></div></div><div class="pause-ability">'+icon('power')+'<div><strong>Tempest Sweep</strong><small>'+c.tempestDamage+' damage · Block + attack</small></div></div>':'')+
  [...c.magic.owned].map(id=>'<div class="pause-ability">'+icon(id)+'<div><strong>'+catalogue[id][0]+'</strong><small>'+catalogue[id][3]+'</small></div></div>').join('')+
  [...c.magic.forged].map(id=>'<div class="pause-ability">'+icon(recipes[id].requires[0]!)+'<div><strong>'+recipes[id].name+'</strong><small>'+recipes[id].description+'</small></div></div>').join('')
  pause.innerHTML='<header><small>'+(sandbox?'PRACTICE · NOT SAVED':'ELDERGROVE')+'</small><h2>Run paused</h2><button data-action="resume">Resume <kbd data-input-action="pause">Esc</kbd></button></header><div class="pause-grid"><section><h3>This run</h3>'+stat('Run level',r.level)+stat('Run XP collected',r.earned)+stat('Waves cleared',game.round?.completed??(game.gates.stage==='complete'?40:0))+stat('Enemies defeated',c.kills)+stat('Time survived',time)+stat('Coins',r.coins)+stat('Health',c.hp+' / '+c.maxHP)+stat(c.spec.weapon+' damage',c.swordDamage)+stat(c.spec.ability+' damage',c.shieldDamage)+'<h3>Permanent character</h3>'+stat(c.character+' level',r.masteryLevel)+stat('Lifetime XP',r.mastery)+'</section><section><h3>Current build</h3><div class="pause-build">'+cards+'</div><h3>Run ranks</h3>'+Object.entries(r.ranks).map(([id,value])=>stat(upgrades[id as keyof typeof upgrades][0],value)).join('')+'</section></div><details class="pause-settings"><summary>Settings &amp; controls</summary>'+settingsMarkup(graphics,window.matchMedia('(prefers-reduced-motion: reduce)').matches)+'</details><footer><button data-action="leave">Save &amp; leave</button><button data-action="resume">Resume run</button></footer>'
  if(game.round?.endless)pause.querySelector<HTMLButtonElement>('[data-action=leave]')!.textContent='Abandon Endless'
  if(sandbox){pause.querySelector<HTMLButtonElement>('[data-action=leave]')!.textContent='Return to Dev Lab';pause.querySelector('.pause-grid section h3:nth-of-type(2)')!.textContent='Practice character (not saved)'}
  wireSettings(pause,game,graphics,prefs,refresh)
  pause.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button=>button.onclick=()=>{
   if(button.dataset.action==='leave'){pause.close();open()}
   else pause.close()
  })
  pause.showModal()
 }
 function showMap(){
  if(!canPause())return
  clear()
  const state=game.mapState()
  map.innerHTML='<header><small>REALM I</small><h2>'+(state.arena?'Forest Beast arena':'Eldergrove map')+'</h2><button>Close <kbd data-input-action="map">Tab</kbd></button></header><canvas aria-label="Map showing your location, routes and landmarks"></canvas><div class="map-legend">'+(state.arena?'<span style="--marker:#88d6b7">Healing crystal</span><span style="--marker:#df7566">Boss</span>':mapLegend)+'<span style="--marker:#fff4c8">You</span></div>'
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
  dev.innerHTML='<strong>HUD sandbox</strong><small>No campaign saves</small><label>Wave <select aria-label="Test wave">'+Array.from({length:40},(_,i)=>'<option>'+String(i+1)+'</option>').join('')+'</select></label><button data-test="wave">Start wave</button><button data-test="sentinel">Spawn Sentinel</button><button data-test="beast">Spawn Beast</button><details><summary>Cinematics</summary><button data-test="intro">Realm introduction</button><button data-test="phase2">Preview phase II</button><button data-test="phase3">Preview phase III</button></details><details><summary>UI tests</summary><button data-test="upgrade">Upgrade reward</button><button data-test="chest">Chest reveal</button><button data-test="defeat">Defeat results</button><button data-test="clear">Victory results</button></details><label><input type="checkbox"> Invincible</label>'
  app.append(dev)
  const inv=dev.querySelector('input')!
  inv.onchange=()=>{c.invincible=inv.checked;resume()}
  for(const button of dev.querySelectorAll('button'))button.onclick=()=>{
   if(pause.open||map.open||panel.open||c.paused)return
   const action=button.dataset.test
   if(action==='wave')game.devWave(Number(dev.querySelector('select')!.value))
   else if(action==='intro')game.devIntro()
   else if(action==='phase2'||action==='phase3')game.devTransform(action==='phase2'?2:3)
   else if(action==='upgrade'||action==='chest')game.devReward(action)
   else if(action==='defeat'||action==='clear')game.devResult(action)
   else game.devBoss(action==='sentinel'?'sentinel':'beast')
   c.invincible=inv.checked;resume()
  }
  game.devWave(1);resume()
 }else open()
 let shownResult:typeof game.result
 function showResults(){
  const result=game.result
  if(!result||shownResult===result||results.open)return
  shownResult=result;clear()
  results.dataset.outcome=result.outcome
  results.innerHTML=resultsMarkup(result,sandbox)
  function finish(again:boolean){
   results.close()
   if(sandbox){if(again){game.devWave(1);c.invincible=dev.querySelector<HTMLInputElement>('input')!.checked;resume()}else open();return}
   game.suspend();selected=c.character;turn=0;confirmReplace=false;page(again?'Characters':'Home')
  }
  results.querySelector<HTMLButtonElement>('[data-result=menu]')!.onclick=()=>finish(false)
  results.querySelector<HTMLButtonElement>('[data-result=again]')!.onclick=()=>finish(true)
  results.oncancel=e=>{e.preventDefault();finish(false)}
  results.showModal();results.querySelector<HTMLButtonElement>('[data-result=again]')?.focus()
 }
 let previous=''
 function update(){
  game.checkpoint()
  if(game.result&&!game.cinematic.active){cinema.hidden=true;app.classList.remove('cinematic-active');showResults();return}
  const r=game.round,b=game.boss
  const objective=waveHud(r,game.gates.stage==='complete')
  if(r?.endless){
   objective.title='Endless · '+formatTime(Math.floor(c.elapsed))
   objective.detail='Wave '+r.wave+' · '+r.remaining+' remaining'
   objective.extra='Best '+formatTime(saves.profile.bestSurvival??0)+(b&&!b.finished?' · Roaming boss nearby':' · Eldergrove')
  }
  const cinematic=game.cinematic.active
  app.classList.toggle('cinematic-active',cinematic)
  const shot=game.cinematic.sample;cinema.hidden=!shot;
  if(shot){cinema.querySelector('small')!.textContent=shot.subtitle;cinema.querySelector('h2')!.textContent=shot.title}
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
   if(!cinematic&&r.phase==='rest'&&c.character==='Ironclad'&&c.path==='none'&&c.run.masteryLevel>=10&&!panel.open&&!c.paused){
    panel.innerHTML='<h2>Ascend Ironclad</h2><button>Fortress · stronger blocks</button><button>Warlord · +40% charged damage (M20)</button>'
    const buttons=panel.querySelectorAll('button')
    buttons[1]!.disabled=c.run.masteryLevel<20
    buttons.forEach((button,i)=>button.onclick=()=>{c.path=i?'warlord':'fortress';game.checkpoint(true);panel.close();resume()})
    panel.oncancel=e=>e.preventDefault()
    clear();panel.showModal()
   }
  }
 }
 return {open,pauseRun,showMap,update,get preview(){return menu.open},get turn(){return turn},get paused(){return results.open||panel.open||menu.open||pause.open||map.open},dispose(){cinema.remove();results.remove();menu.remove();encounter.remove();panel.remove();banner.remove();pause.remove();map.remove();shortcuts.remove();dev.remove()}}
}
