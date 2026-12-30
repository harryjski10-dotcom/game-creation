import {bossSound} from './boss-sound'
import '../styles/boss.css'
import {bossNames,moveList} from '../gameplay/boss'
import {catalogue,ids,type Relic} from '../gameplay/relics'
import {recipes,type RuneId} from '../gameplay/runes'
import type {createMovementScene} from '../rendering/movement-scene'
export function bossMenu(game:ReturnType<typeof createMovementScene>,resume:()=>void){
 const sound=bossSound()
 const app=document.querySelector('#app')!,panel=document.createElement('aside');panel.id='boss-workshop'
 panel.innerHTML='<h2>Boss workshop</h2><small>Practice only · no progress saved</small><div class="boss-row"><label>Mini-boss HP<input id="mini-hp" type="number" min="50" max="100000" value="500"></label><label>Beast HP<input id="beast-hp" type="number" min="50" max="100000" value="1000"></label><label>Player HP<input id="boss-player-hp" type="number" min="50" max="2000" value="300"></label></div><div class="boss-row"><button id="spawn-mini">Spawn Sentinel</button><button id="spawn-beast">Spawn Beast</button><button id="visit-gate">Visit gate</button><button id="unlock-gate">Start boss encounter</button></div><div class="boss-row"><label>Damage ×<input id="damage-scale" type="number" min=".1" max="10" step=".1" value="1"></label><label><input id="boss-ai" type="checkbox" checked> Boss AI</label><label><input id="boss-invincible" type="checkbox"> Invincible</label></div><div class="boss-row"><select id="boss-motion" aria-label="Animation"></select><button id="preview-boss">Preview</button><select id="boss-phase" aria-label="Phase"><option value="1">Phase 1</option><option value="2">Phase 2</option><option value="3">Phase 3</option></select><button id="force-phase">Transform</button></div><details id="boss-loadout"><summary>Ability loadout</summary><div id="boss-gifts"></div><div class="boss-row"><button id="equip-all">Select all</button><button id="clear-loadout">Clear</button><button id="apply-loadout">Equip</button></div></details><button id="reset-boss">Reset workshop</button>'
 const hud=document.createElement('section');hud.id='boss-health';hud.hidden=true;hud.innerHTML='<div><strong></strong><span></span></div><progress aria-label="Boss health"></progress><small></small>'
 const cinema=document.createElement('section');cinema.id='boss-cinema';cinema.hidden=true;cinema.innerHTML='<div class="cinema-top"></div><div class="cinema-bottom"><small></small><h2></h2><button type="button">Skip cinematic</button></div>'
 cinema.querySelector('button')!.onclick=()=>{game.skipCinematic();resume()}
 const complete=document.createElement('section');complete.id='demo-complete';complete.hidden=true;complete.innerHTML='<h2>Demo complete</h2><p>Eldergrove cleared</p><button>Return to workshop</button>'
 app.append(panel,hud,complete,cinema)
 const $=<T extends HTMLElement>(id:string)=>panel.querySelector<T>('#'+id)!
 const num=(id:string,l:number,h:number,d:number)=>{const n=Number($<HTMLInputElement>(id).value);return Number.isFinite(n)?Math.max(l,Math.min(h,n)):d}
 const getHP=()=>num('boss-player-hp',50,2000,300)
 const motion=$<HTMLSelectElement>('boss-motion'),phase=$<HTMLSelectElement>('boss-phase')
 const gifts=$('boss-gifts')
 for(const id of ids){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.value=id;label.append(input,catalogue[id][0]);gifts.append(label)}
 function settings(){game.combat.invincible=$<HTMLInputElement>('boss-invincible').checked;game.combat.damageMultiplier=num('damage-scale',.1,10,1);if(game.boss)game.boss.ai=$<HTMLInputElement>('boss-ai').checked}
 const action=(id:string,fn:()=>void)=>{$(id).onclick=()=>{sound.unlock();fn();settings();resume()}}
 action('spawn-mini',()=>{game.setBossPlayerHP(getHP());game.startMini(num('mini-hp',50,100000,500))})
 action('spawn-beast',()=>game.startBeast(num('beast-hp',50,100000,1000),getHP()))
 action('visit-gate',()=>game.visitBossGate(num('beast-hp',50,100000,1000),getHP()))
 action('unlock-gate',()=>game.unlockBossGate())
 action('preview-boss',()=>game.boss?.demonstrate(motion.value))
 action('force-phase',()=>game.boss?.forcePhase(Number(phase.value)))
 const checks=()=>Array.from(gifts.querySelectorAll<HTMLInputElement>('input'))
 action('equip-all',()=>checks().forEach(i=>i.checked=true))
 action('clear-loadout',()=>checks().forEach(i=>i.checked=false))
 action('apply-loadout',()=>{
  const c=game.combat;c.magic.owned.clear();c.magic.borrowed.clear();c.magic.forged.clear();c.magic.clearTransient()
  for(const i of checks())if(i.checked)c.magic.owned.add(i.value as Relic)
  for(const id of Object.keys(recipes) as RuneId[])c.magic.forge(id)
  c.hp=Math.min(c.hp,c.maxHP);$<HTMLDetailsElement>('boss-loadout').open=false
 })
 const reset=()=>{game.startRun();complete.hidden=true;resume()}
 action('reset-boss',reset);complete.querySelector('button')!.onclick=reset
 panel.addEventListener('change',settings)
 let kind=''
 return {update(){
  sound.update(game.cinematic)
  const b=game.boss;settings();const shot=game.cinematic.sample
  cinema.hidden=!shot;app.classList.toggle('boss-cinematic',!!shot)
  if(shot){cinema.querySelector('small')!.textContent=shot.subtitle;cinema.querySelector('h2')!.textContent=shot.title}
  hud.hidden=!b||b.finished
  if(b){
   if(kind!==b.kind){kind=b.kind;motion.replaceChildren(...['idle','emerge',...moveList(b.kind),'stuck','transform','defeat'].map(v=>new Option(v,v)));phase.options[2]!.disabled=b.kind==='sentinel'}
   hud.querySelector('strong')!.textContent=bossNames[b.kind];hud.querySelector('span')!.textContent=b.hp+' / '+b.maxHp
   const bar=hud.querySelector('progress')!;bar.max=b.maxHp;bar.value=b.hp;hud.querySelector('small')!.textContent='Phase '+b.phase+' · '+(b.vulnerable?'Vulnerable':b.stun>0?'Vine grasp':b.move.replaceAll('-',' '))
  }
  const near=Math.hypot(game.movement.position.x,game.movement.position.z-123)<14
  $<HTMLButtonElement>('unlock-gate').disabled=!near||game.gates.stage!=='sealed'
  $<HTMLButtonElement>('preview-boss').disabled=!b||b.finished
  $<HTMLButtonElement>('force-phase').disabled=!b||b.finished
  complete.hidden=game.gates.stage!=='complete'
 },dispose(){sound.dispose();panel.remove();hud.remove();complete.remove();cinema.remove();app.classList.remove('boss-cinematic')}}
}
