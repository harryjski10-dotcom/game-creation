import {maxPlaytest} from '../gameplay/playtest'
import {choice,forms,gates,levelAt,masteryHealth,saveChoice,xpAt} from '../gameplay/expansion'
import {keysFor,keyLabel,padButton,buttonLabel} from '../gameplay/input'
import {ids} from '../gameplay/relics'
import {inscriptions} from '../gameplay/inscriptions'
import {arts,descriptions,equippedAt,milestones} from '../gameplay/mastery-arts'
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
 const pages=['Home','Characters','Unlocks','Quests','Codex','Settings']
 let tab='Roster'
 // Existing original ability sigils identify planned classes, not finished portraits.
 const plannedSigils=['universal.fireball','universal.root','speed','universal.iron','universal.guardian','power','universal.chain','universal.regrowth','shield','universal.swift','universal.bolt'] as const
 function equipped(id:CharacterId){
  try{const raw=localStorage.getItem('ash.arts.'+id);return raw&&/^[0-4]$/.test(raw)?Number(raw):0}catch{return 0}
 }
 let excluded=equipped(selected)
 let endless=false
 function play(continuing:boolean){
  if(continuing&&!(endless?saves.profile.survival:saves.profile.active))return
  if(!continuing&&!saves.unlocked(selected)&&!sandbox)return
  menu.close()
  c.previewSkin=undefined
  game.campaign(continuing,selected==='Ironclad'?allowedKit(kit,c.run.masteryLevel):'balanced',!sandbox,selected,endless,excluded)
  resume()
 }
 const stat=(name:string,value:string|number)=>'<div class="menu-stat"><span>'+name+'</span><strong>'+value+'</strong></div>'
 const button=(label:string,action:string,classes='',disabled=false)=>'<button type="button" class="'+classes+'" data-action="'+action+'"'+(disabled?' disabled':'')+'>'+label+'</button>'
 function page(next=section){
  if(next==='Home')endless=false
  section=pages.includes(next)||next==='Shop'||next==='Records'?next:'Home'
  const level=c.run.masteryLevel,profile=saves.profile,save=endless?profile.survival:profile.active,progress=masteryProgress(c.run.mastery,level)
  kit=allowedKit(kit,level)
  const codex=runeCodex(()=>localStorage),abilityBook=abilityDiscovery(()=>localStorage)
  if(save)abilityBook.remember(save.owned)
  const spec=characters[selected],health=spec.hp+masteryHealth(level)
  const checkpoint=save?'Wave '+checkpointWave(save.ticks,save.phase,endless)+(endless?'':' / 40')+' · Run level '+save.run.level:'No saved run'
  const progressMarkup='<div class="mastery-line"><span>Character level '+level+'</span><strong>'+(level===50?'Mastered':progress.value+' / '+progress.max+' XP')+'</strong></div><progress class="mastery-progress" max="'+progress.max+'" value="'+progress.value+'" aria-label="Character mastery"></progress>'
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
   const xp=saves.masteryFor(name),mastery=levelAt(xp)
   const description=unlocked?'Lv. '+mastery+(mastery>=30?' · Evolved':''):progressFor(name)+(form.implemented?'':' · Planned')
   return '<button type="button" class="roster-card'+(active?' selected':'')+(!unlocked?' unavailable':'')+'" aria-pressed="'+active+'" data-form="'+name+'"'+(!unlocked?' disabled':'')+'><span class="portrait '+(i===0?'locked-portrait ironclad-portrait':'locked-portrait')+'">'+(i?icon(plannedSigils[i-1]!):icon('shield'))+(!unlocked?'<i class="roster-lock" aria-hidden="true"></i>':'')+'</span><span class="roster-name">'+name+'</span><small>'+description+'</small></button>'
  }).join('')
  const form=forms[selected],skin=choice(selected,'skin'),alt=level>=50&&choice(selected,'R')===1
  const controls=prefs.values.controls,bind=(a:'grapple'|'arsenal')=>keyLabel(keysFor(a,controls)[0]??'')+' / '+buttonLabel(padButton(a,controls))
  const hint=selected==='Scrapling'?bind('grapple')+' · Aim at enemies to damage and reel them in. Hold for terrain. Bosses resist pull.':selected==='Runesmith'?bind('arsenal')+(maxPlaytest?' · All weapons available.':' · Forge weapons as your run level rises.'):''
  const passives=milestones.map((unlock,i)=>'<div class="kit-option '+(equippedAt(level,i,excluded)?'active':'')+'"><strong>'+unlock+' · '+arts[selected][i]+'</strong><small>'+descriptions[selected][i]+'</small></div>').join('')+
   [arts[selected][5]+' · '+descriptions[selected][5],...form.upgrades].map((v,i)=>'<div class="kit-option '+(level>=30+i*5?'active':'')+'"><strong>'+(30+i*5)+' · '+v+'</strong></div>').join('')
  const signature=level<15?'Unlock at level 15':alt?form.alt:arts[selected][2]
  const loadout='<div class="loadout"><h3>Special ability · R</h3><p>Choose one for your next run.</p>'+
   [arts[selected][2],form.alt].map((v,i)=>{
    const gate=i?50:15,locked=level<gate,on=!locked&&Number(alt)===i
    return '<button data-r="'+i+'" class="pick" aria-pressed="'+on+'" '+(locked?'disabled':'')+'><span>'+v+'<small>Level '+gate+' · '+Math.round((i?form.cd:arts[selected][6])*(level>=27?.85:1)*10)/10+'s cooldown</small></span><b>'+(locked?'Locked':on?'✓ Equipped':'Equip')+'</b></button>'
   }).join('')+'<h3>Skins</h3><p data-skin-note>Choose a skin or preview a locked colour.</p>'+
   form.skins.map(([v,palette],i)=>{
    const locked=level<gates[i]!,on=skin===i&&!locked
    return '<button class="pick" aria-pressed="'+on+'" data-skin="'+i+'"><span class="dyes">'+palette!.split(' ').map(hex=>'<i style="background:#'+(hex||spec.colour.slice(1))+'"></i>').join('')+'</span><span>'+v+'<small>'+(i?'Level '+gates[i]:'Starting skin')+'</small></span><b>'+(locked?'Locked · Preview':on?'✓ Equipped':'Equip')+'</b></button>'
   }).join('')+'</div>'
  const obtained=characterRoster.filter(id=>saves.unlocked(id))
  const skinCount=(id:CharacterId)=>gates.slice(1).filter(g=>levelAt(saves.masteryFor(id))>=g).length
  const goals:[string,number,number,string][]=[
    ['Open chests',profile.completedChests,15,'Thornwalker'],['Defeat enemies',profile.enemyDefeats,1000,'Gravecaller'],['Jump',profile.jumps,250,'Scrapling'],['Use shrines',profile.shrines,20,'Rootkeeper'],['Travel metres',Math.floor(profile.travelMetres),10000,'Rift Rider'],['Forge distinct runes',profile.forgedRecipes.length,5,'Runesmith'],['Find frost abilities',profile.frostAbilities.length,5,'Frostweaver'],['Defeat the Sentinel',Number(profile.minibossWon),1,'Runegolem'],['Clear Eldergrove',Number(profile.cleared),1,'Bloodforged'],['Clear within 10 minutes',Number(profile.fastClear),1,'Windstrider']]
  const tracks=goals.sort((a,b)=>Number(a[1]>=a[2])-Number(b[1]>=b[2])).map(([label,value,target,name])=>{
   const i=characterRoster.indexOf(name as CharacterId)
   return '<div class="questline">'+icon(plannedSigils[i-1]!)+'<div><strong>'+name+'</strong><span>'+label+'</span><progress max="'+target+'" value="'+Math.min(value,target)+'"></progress></div><b>'+(value>=target?'✓':value+' / '+target)+'</b></div>'
  })
  const home='<main class="haven"><h1>ASHWROUGHT</h1><div class="realm">◆　 ELDERGROVE　 ◆'+(maxPlaytest?'　·　MAX PLAYTEST':'')+'</div><div class="mode-stack">'+(save?button('Continue campaign','continue','brass'):'')+button('Play','play','brass')+button(profile.survival?'Endless · Wave '+(1+profile.survival.ticks/900):'Endless Survival','survival')+button('Unlocks','Unlocks')+button('Quests','Quests')+button('Shop','Shop')+'</div><aside class="objectives">'+tracks.slice(0,4).join('')+'</aside><div class="utilities">'+button('Settings','Settings')+button('Codex','Codex')+button('Records','Records')+'<a href="?test=dev">Development Lab</a></div><button class="hero-link" data-action="Characters"><small>CHARACTER SELECT　›</small><strong>'+selected+'</strong><span>Level '+level+'　·　'+obtained.length+' / 12 unlocked</span></button><div class="best-time">'+('Endless best　'+formatTime(profile.bestSurvival??0)+(save?'<small>'+checkpoint+'</small>':''))+'</div></main>'
  const unlocks='<div class="menu-panel"><h2>Unlocks</h2><p>'+obtained.length+' / 12 characters　·　'+obtained.reduce((n,id)=>n+skinCount(id),0)+' / 48 skins</p><p>'+abilityBook.entries.size+' / '+ids.length+' abilities　·　'+codex.entries.size+' / '+Object.keys(recipes).length+' runes</p>'+characterRoster.map(id=>{
   const lvl=levelAt(saves.masteryFor(id))
   return '<div class="progress-line"><strong>'+id+'</strong><span>'+(saves.unlocked(id)?'Lv. '+lvl+' / 50 · '+skinCount(id)+' skins · '+(Number(lvl>=15)+Number(lvl>=50))+' specials':progressFor(id))+'</span></div>'
  }).join('')+button('All records','Records','menu-secondary')+'</div>'
  const kitCards=selected!=='Ironclad'?'<div class="kit-option active"><strong>'+spec.weapon+'</strong><small>'+spec.guard+' · '+spec.ability+'</small></div>':startingKits.map(k=>'<button type="button" class="kit-option'+(kit===k.id?' active':'')+'" data-kit="'+k.id+'" aria-pressed="'+(kit===k.id)+'"'+(level<k.mastery?' disabled':'')+'><strong>'+k.name+'</strong><small>'+(level<k.mastery?'Character Lv. '+k.mastery:k.description)+'</small></button>').join('')
  const actions='<div class="preview-actions">'+button(endless?'Begin Endless':'Begin run','begin','menu-primary')+(save?button(endless?'Resume Endless · Wave '+(1+save.ticks/900):'Continue campaign','continue','menu-secondary'):'')+'</div>'
  const confirm=confirmReplace?'<div class="replace-confirm" role="alert"><h3>Replace saved run?</h3><p>Your current run will be lost. Character progress is kept.</p><div>'+button('Replace run','replace','menu-primary')+button('Cancel','cancel','menu-secondary')+'</div></div>':''
  const content:Record<string,string>={
   Home:home,Unlocks:unlocks,
   Quests:'<div class="menu-panel"><h2>Quests</h2><p>Complete these goals to unlock characters.</p>'+tracks.join('')+'</div>',
   Shop:'<div class="menu-panel"><h2>Shop</h2><p>To be continued…</p><p>New skins will arrive here in a future update.</p>'+button('Back to menu','Home','menu-secondary')+'</div>',
   Characters:'<div class="menu-panel roster-panel"><div class="panel-heading"><h2>'+selected+' · Lv. '+level+'</h2><button type="button" data-demo>Preview combo</button></div>'+progressMarkup+'<div class="gear-tabs">'+['Roster','Equipment','Mastery'].map(name=>'<button data-tab="'+name+'" aria-pressed="'+(tab===name)+'">'+name+'</button>').join('')+'</div>'+(tab==='Roster'?'<div class="roster-grid">'+roster+'</div>':tab==='Equipment'?loadout+'<h3>Starting kit</h3><div class="kit-grid">'+kitCards+'</div>':'<p>Earned upgrades apply automatically.</p><div class="kit-grid">'+passives+'</div>')+'</div>',
   Codex:'<div class="menu-panel data-panel"><div class="panel-heading"><h2>Codex</h2><div class="subtabs">'+button('Abilities','abilities',codexTab==='Abilities'?'active':'')+button('Runes','runes',codexTab==='Runes'?'active':'')+'</div></div><label class="codex-search">Search '+codexTab.toLowerCase()+' <input type="search" data-codex-search placeholder="Name or effect"></label><p data-codex-count aria-live="polite"></p><div class="codex-grid">'+(codexTab==='Abilities'?Object.entries(catalogue).map(([id,[name,tier,,desc]])=>'<article class="codex-card" style="--rarity:'+colours[tier]+'">'+icon(id as keyof typeof catalogue)+'<div><h3>'+name+'</h3><small>'+tiers[tier]+' · '+(abilityBook.entries.has(id as keyof typeof catalogue)?'Discovered':'Undiscovered')+'</small><p>'+desc+'</p></div></article>').join(''):Object.entries(recipes).map(([id,r])=>'<article class="codex-card">'+icon(r.requires[0]!)+'<div><h3>'+r.name+'</h3><p>'+(codex.entries.has(id as RuneId)?r.description:'Undiscovered · Forge at an anvil')+'</p></div></article>').join(''))+'</div></div>',
   Records:'<div class="menu-panel data-panel"><div class="panel-heading"><h2>Records</h2></div><div class="record-sheet"><h3>Character</h3>'+stat('Player level',1+Math.floor((profile.mastery+Object.values(profile.formMastery).reduce<number>((sum,x)=>sum+(x??0),0))/500))+stat('Endless best',formatTime(saves.profile.bestSurvival??0))+stat(selected+' level',level)+stat('Lifetime XP',c.run.mastery)+stat('Mastery health',masteryHealth(level))+stat('Fragments',Number(profile.cleared))+'<h3>Achievements</h3>'+stat('First fragment',profile.cleared?'Earned':'Clear Eldergrove')+stat('Runesmith',codex.entries.size+' / '+Object.keys(recipes).length)+stat('Fortress',level>=10?'Unlocked':'Lv. 10')+stat('Warlord',level>=20?'Unlocked':'Lv. 20')+'<h3>Saved runs</h3>'+([['Campaign',profile.active],['Endless',profile.survival]] as const).map(([mode,run])=>'<h4>'+mode+'</h4>'+(run?stat('Wave',checkpointWave(run.ticks,run.phase,mode==='Endless'))+stat('Run level',run.run.level)+stat('Enemies defeated',run.combat.kills)+stat('Coins',run.run.coins)+stat('Time',formatTime(Math.floor(run.combat.elapsed))):'<p>No saved run</p>')).join('')+(profile.lastResult?'<h3>Last run</h3>'+stat('Outcome',profile.lastResult.outcome==='clear'?'Realm cleared':'Defeat')+stat('Waves cleared',profile.lastResult.waves+(profile.lastResult.endless?'':' / 40'))+stat('Time',formatTime(profile.lastResult.elapsed))+stat('Run level',profile.lastResult.level)+stat('Run XP',profile.lastResult.xp):'')+'</div></div>',
   Settings:'<div class="menu-panel data-panel"><div class="panel-heading"><h2>Settings</h2></div>'+settingsMarkup(graphics,window.matchMedia('(prefers-reduced-motion: reduce)').matches)+'</div>'
  }
  const preview=section==='Characters'?'<div class="character-preview-controls"><div class="rotate-controls">'+button('◀','rotate-left','turn-button')+''+button('▶','rotate-right','turn-button')+'</div><div class="character-info"><div class="equipment-line"><span>'+icon('power')+' '+spec.weapon+'</span><span>'+icon('shield')+' '+spec.ability+'</span><span>'+icon('life')+' '+health+' HP</span><span>'+spec.range+' m range</span></div>'+'<button class="equipped-line" data-tab="Equipment"><span>R · '+signature+(level>=15?' (Lv. '+(alt?50:15)+')':'')+'</span><span>Skin · '+form.skins[skin]![0]+'</span><b>Change ›</b></button><small data-preview-status>'+hint+'</small>'+actions+confirm+'</div></div>':
   section==='Home'?'<div class="home-preview"><span>'+selected+'</span><b>Character Lv. '+level+'</b></div>':''
  menu.dataset.page=section.toLowerCase()
  menu.innerHTML=section==='Home'?home:'<div class="menu-shell"><header class="menu-header"><div class="menu-wordmark">ASHWROUGHT</div><nav aria-label="Main menu">'+pages.map(p=>'<button type="button" data-action="'+p+'"'+(section===p?' aria-current="page"':'')+'>'+p+'</button>').join('')+'</nav></header><div class="menu-layout"><section class="menu-left">'+content[section]+'</section><section class="menu-right" aria-label="Live selected character model"><div class="preview-drag" aria-label="Drag to rotate selected character"></div>'+preview+'</section></div><footer class="menu-footer"><a href="?test=dev">Development Lab</a><span>'+(saves.failed?'Storage unavailable':'ELDERGROVE')+'</span></footer></div>'
  menu.querySelector('[data-demo]')?.addEventListener('click',()=>game.demoCombo(excluded))
  c.previewSkin=undefined
  menu.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b=>b.onclick=()=>{
   tab=b.dataset.tab!;page();menu.querySelector<HTMLButtonElement>('.gear-tabs [aria-pressed=true]')?.focus()
  })
  const keep=(selector:string)=>{
   const scroll=menu.querySelector('.menu-left')?.scrollTop??0
   page()
   const panel=menu.querySelector('.menu-left')
   if(panel)panel.scrollTop=scroll
   menu.querySelector<HTMLButtonElement>(selector)?.focus({preventScroll:true})
  }
  menu.querySelectorAll<HTMLButtonElement>('[data-r]').forEach(b=>b.onclick=()=>{
   saveChoice(selected,'R',Number(b.dataset.r));keep('[data-r="'+b.dataset.r+'"]')
  })
  menu.querySelectorAll<HTMLButtonElement>('[data-skin]').forEach(b=>b.onclick=()=>{
   const i=Number(b.dataset.skin)
   if(level>=gates[i]!)saveChoice(selected,'skin',i)
   keep('[data-skin="'+i+'"]');c.previewSkin=i
   if(level<gates[i]!){
    const msg='Previewing '+form.skins[i]![0]+' · unlock at level '+gates[i]
    for(const node of menu.querySelectorAll('[data-preview-status],[data-skin-note]'))node.textContent=msg
   }
  })
  if(section==='Codex'){
   const search=menu.querySelector<HTMLInputElement>('[data-codex-search]')!
   const entries=[...menu.querySelectorAll<HTMLElement>('.codex-card')]
   const count=menu.querySelector<HTMLElement>('[data-codex-count]')!
   const filter=()=>{
    const words=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
    let shown=0
    for(const item of entries){
     const value=item.textContent!.toLowerCase()
     const visible=words.every(word=>value.includes(word))
     item.hidden=!visible;item.style.display=visible?'':'none'
     if(visible)shown++
    }
    count.textContent=shown===0?'No matching entries':shown+' of '+entries.length+' entries'
   }
   search.oninput=filter;filter()
  }
  if(section==='Settings')wireSettings(menu,game,graphics,prefs,refresh)
  menu.querySelectorAll<HTMLButtonElement>('[data-form]').forEach(b=>b.onclick=()=>{
   const id=b.dataset.form
   if(playable(id)&&game.selectCharacter(id)){selected=id;excluded=equipped(selected);kit='balanced';confirmReplace=false;page('Characters');menu.querySelector<HTMLButtonElement>('[data-form="'+id+'"]')?.focus()}
  })
  menu.querySelectorAll<HTMLButtonElement>('[data-kit]').forEach(b=>b.onclick=()=>{kit=allowedKit(b.dataset.kit!,level);page();menu.querySelector<HTMLButtonElement>('[data-kit="'+kit+'"]')?.focus()})
  menu.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(b=>b.onclick=()=>{
   const action=b.dataset.action!
   if(action==='Characters'||action==='survival'||action==='play')tab='Roster'
   if(action==='survival'||action==='play'){confirmReplace=false;endless=action==='survival';page('Characters');return}
   if(action==='continue'){play(true);return}
   if(action==='rotate-left'||action==='rotate-right'){turn+=(action==='rotate-left'?-1:1)*Math.PI/4;return}
   if(action==='ironclad')return
   if(action==='begin'){if(save){confirmReplace=true;page();menu.querySelector<HTMLButtonElement>('[data-action="cancel"]')?.focus()}else play(false);return}
   if(action==='replace'){confirmReplace=false;play(false);return}
   if(action==='cancel'){confirmReplace=false;page();return}
   if(action==='abilities'||action==='runes'){codexTab=action==='abilities'?'Abilities':'Runes';page('Codex');return}
   confirmReplace=false;page(action==='play'?'Characters':action)
  })
  menu.querySelector('[data-action=rotate-left]')?.setAttribute('aria-label','Rotate '+selected+' left')
  menu.querySelector('[data-action=rotate-right]')?.setAttribute('aria-label','Rotate '+selected+' right')
  const drag=menu.querySelector<HTMLElement>('.preview-drag')!
  let pointer:number|undefined,lastX=0
  if(drag){
  drag.onpointerdown=e=>{if(section!=='Characters'||e.button!==0)return;pointer=e.pointerId;lastX=e.clientX;drag.setPointerCapture(e.pointerId)}
  drag.onpointermove=e=>{if(pointer!==e.pointerId)return;turn+=(e.clientX-lastX)*.012;lastX=e.clientX}
  drag.onpointerup=drag.onpointercancel=()=>{pointer=undefined}
  }
  if(!menu.open)menu.showModal()
  menu.scrollTop=0
  menu.querySelector<HTMLButtonElement>('nav button[aria-current],.mode-stack button')?.focus({preventScroll:true})
 }
 menu.oncancel=e=>{e.preventDefault();if(confirmReplace){confirmReplace=false;page()}else page('Home')}
 function open(){
  if(sandbox){location.href='?test=dev';return}
  if(game.round||c.defeated||game.gates.stage==='complete')game.suspend()
  selected=c.character;excluded=equipped(selected);turn=0;confirmReplace=false;page(initialMenu);initialMenu='Home'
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
 const sprint=document.createElement('span')
 sprint.innerHTML='<kbd data-input-action="sprint">Shift</kbd> <b>Sprint</b>'
 shortcuts.prepend(sprint)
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
  '<label>Inventory · '+c.magic.owned.size+' <input type="search" placeholder="Search spells and pairs" data-search style="width:100%;padding:6px;color:#eee;background:#171918"></label><select data-family style="background:#171918;color:white"><option value="">All families</option></select>'+
  [...c.magic.owned].map(id=>{
   const info=inscriptions[id as keyof typeof inscriptions],family=info?'Family '+(1+info[2]):'Core',pair=info?.[4] as keyof typeof catalogue
   return '<div class="pause-ability" data-group="'+family+'">'+icon(id)+'<div><strong>'+catalogue[id][0]+'</strong><small>'+catalogue[id][3]+(pair&&catalogue[pair]?' · '+catalogue[pair][0]+(c.magic.owned.has(pair)?' ✓':''):'')+'</small></div></div>'
  }).join('')+
  [...c.magic.forged].map(id=>'<div class="pause-ability">'+icon(recipes[id].requires[0]!)+'<div><strong>'+recipes[id].name+'</strong><small>'+recipes[id].description+'</small></div></div>').join('')
  pause.innerHTML='<header><small>'+(sandbox?'PRACTICE · NOT SAVED':game.round?.endless?'ENDLESS SURVIVAL':'ELDERGROVE')+'</small><h2>Run paused</h2><button data-action="resume">Resume <kbd data-input-action="pause">Esc</kbd></button></header><div class="pause-grid"><section><h3>This run</h3>'+stat('Run level',r.level)+stat('Run XP collected',r.earned)+stat('Waves cleared',game.round?.completed??(game.gates.stage==='complete'?40:0))+stat('Enemies defeated',c.kills)+stat('Time survived',time)+stat('Coins',r.coins)+stat('Health',c.hp+' / '+c.maxHP)+stat(c.spec.weapon+' damage',c.swordDamage)+stat(c.spec.ability+' damage',c.shieldDamage)+'<h3>Permanent character</h3>'+stat(c.character+' level',r.masteryLevel)+stat('Lifetime XP',r.mastery)+stat('Attack rate',c.attackRate.toFixed(2)+'×')+stat('Range',c.attackRange.toFixed(1)+' m')+stat('Defence',c.spec.defence)+stat('Movement',c.spec.move+'%')+stat('Critical chance',c.spec.crit+'%')+'</section><section><h3>Current build</h3><div class="pause-build">'+cards+'</div><h3>Run ranks</h3>'+Object.entries(r.ranks).map(([id,value])=>stat(upgrades[id as keyof typeof upgrades][0],value)).join('')+'</section></div><details class="pause-settings"><summary>Settings &amp; controls</summary>'+settingsMarkup(graphics,window.matchMedia('(prefers-reduced-motion: reduce)').matches)+'</details><footer><button data-action="leave">Save &amp; leave</button><button data-action="resume">Resume run</button></footer>'
  if(game.round?.endless)pause.querySelector<HTMLButtonElement>('[data-action=leave]')!.textContent='Save Endless & leave'
  if(sandbox){pause.querySelector<HTMLButtonElement>('[data-action=leave]')!.textContent='Return to Dev Lab';pause.querySelector('.pause-grid section h3:nth-of-type(2)')!.textContent='Practice character (not saved)'}
  const search=pause.querySelector<HTMLInputElement>('[data-search]')!,group=pause.querySelector<HTMLSelectElement>('[data-family]')!
  const entries=[...pause.querySelectorAll<HTMLElement>('[data-group]')]
  for(const name of new Set(entries.map(x=>x.dataset.group!)))group.add(new Option(name,name))
  search.oninput=group.onchange=()=>entries.forEach(x=>x.style.display=(!group.value||x.dataset.group===group.value)&&x.textContent!.toLowerCase().includes(search.value.toLowerCase())?'':'none')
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
  dev.insertAdjacentHTML('beforeend','<select data-load aria-label="Test ability load"><option value="">Ability load</option>'+[5,25,50,100,180,ids.length].map(n=>'<option>'+n+'</option>').join('')+'</select><button data-test="master">Mastery 50</button><output data-performance></output>')
  const load=dev.querySelector<HTMLSelectElement>('[data-load]')!
  load.onchange=()=>{lastFrame=0;frames.length=0;game.devLoad(Number(load.value));inv.checked=c.invincible;resume()}
  app.append(dev)
  const inv=dev.querySelector('input')!
  inv.onchange=()=>{c.invincible=inv.checked;resume()}
  for(const button of dev.querySelectorAll('button'))button.onclick=()=>{
   if(pause.open||map.open||panel.open||c.paused)return
   const action=button.dataset.test
   if(action==="master"){c.run.mastery=xpAt(50);c.hp=c.maxHP;resume();return}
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
   game.suspend();selected=c.character;excluded=equipped(selected);turn=0;confirmReplace=false;page(again?'Characters':'Home')
  }
  results.querySelector<HTMLButtonElement>('[data-result=menu]')!.onclick=()=>finish(false)
  results.querySelector<HTMLButtonElement>('[data-result=again]')!.onclick=()=>finish(true)
  results.oncancel=e=>{e.preventDefault();finish(false)}
  results.showModal();results.querySelector<HTMLButtonElement>('[data-result=again]')?.focus()
 }
 const mastery=document.createElement('div')
 mastery.id='mastery-ability';mastery.hidden=true
 mastery.innerHTML='<kbd data-input-action="special">R</kbd> <span></span><small></small>'
 app.append(mastery)
 const message=document.createElement('output');message.id='mastery-unlock';message.hidden=true;app.append(message)
 let known=0,until=0,previous=''

 const frames:number[]=[];let lastFrame=0
 function update(){
  const level=c.run.masteryLevel,sig=c.signature
  const running=game.movement.sprinting
  if(sprint.dataset.running!==String(running)){
   sprint.dataset.running=String(running);sprint.lastElementChild!.textContent=running?'Sprinting':'Sprint'
   sprint.style.color=running?'#aff789':''
  }
  const readout=sandbox&&dev.querySelector('output[data-performance]')
  if(readout&&game.round){
   const now=performance.now()
   if(lastFrame&&now-lastFrame<30000)frames.push(now-lastFrame)
   lastFrame=now
   if(frames.length>=60){
    frames.sort((a,b)=>a-b)
    readout.textContent=game.graphicsMode+' · '+game.swarmCount+' foes · '+(1000/frames[30]!).toFixed(1)+' FPS median · '+(1000/frames[59]!).toFixed(1)+' low'
    frames.length=0
   }
  }
  mastery.hidden=!game.round||game.cinematic.active||(c.character!=='Scrapling'&&!c.smith&&!c.has(2)&&!(c.character==="Gravecaller"&&c.has(4)))
  if(!mastery.hidden){
   mastery.querySelector('kbd')!.hidden=!c.has(2)
   const name=!c.has(2)?c.character:' '+(c.alternate?forms[c.character].alt:arts[c.character][2])+' · '+(sig.cooldown>0?Math.ceil(sig.cooldown)+'s':'Ready')
   const status=[c.smith?c.weapon.name:c.character==='Scrapling'?'Hook · '+(c.reel.cooldown?Math.ceil(c.reel.cooldown)+'s':'Ready'):'',sig.units.length?sig.units.length+' summons · '+Math.ceil(sig.units[0]!.life)+'s':'',sig.converts.length?sig.converts.length+' allies · '+Math.ceil(sig.converts[0]!.friendly??0)+'s':'',c.character==='Gravecaller'&&c.has(4)?'Soul '+sig.shots%5+'/5':'',sig.time>1?Math.ceil(sig.time)+'s active':''].filter(Boolean).join('   /   ')
   if(mastery.children[1]!.textContent!==name)mastery.children[1]!.textContent=name
   if(mastery.children[2]!.textContent!==status)mastery.children[2]!.textContent=status
  }
  if(game.round&&known&&level>known&&Math.floor(level/5)>Math.floor(known/5)){
   message.textContent=c.character+' · '+arts[c.character][Math.floor(level/5)-1]+' unlocked'
   until=performance.now()+3500
  }
  message.hidden=!game.round||performance.now()>until
  known=game.round?level:0
  game.checkpoint()
  if(game.result&&!game.cinematic.active){cinema.hidden=true;app.classList.remove('cinematic-active');showResults();return}
  const r=game.round,b=game.boss
  const objective=waveHud(r,game.gates.stage==='complete')
  if(r?.endless){
   objective.title='Endless · '+formatTime(Math.floor(c.elapsed))
   objective.detail='Wave '+r.wave+' · '+r.remaining+' remaining'
   objective.extra='Best '+formatTime(saves.profile.bestSurvival??0)+(game.roamingPartner?' · Two roaming bosses':b&&!b.finished?' · Roaming boss nearby':' · Eldergrove')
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
