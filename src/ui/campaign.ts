import type {createMovementScene} from '../rendering/movement-scene'
type Game=ReturnType<typeof createMovementScene>

export function campaignMenu(game:Game,resume:()=>void){
 const {combat:c,saves}=game
 c.run.mastery=Math.max(c.run.mastery,saves.profile.mastery)
 const panel=document.createElement('dialog'),banner=document.createElement('output')
 panel.id='campaign';banner.id='objective'
 document.body.append(panel,banner)
 function open(){
  if(game.round){game.suspend();resume();return}
  const level=c.run.masteryLevel
  panel.oncancel=null
  panel.innerHTML=`<small>ELDERGROVE · IRONCLAD</small><h2>Mastery ${level}</h2>
   <p>${c.run.mastery} XP · ${saves.profile.cleared?'Seal fragment recovered':'The first fragment'}</p>
   <button id="continue" ${saves.profile.active?'':'disabled'}>Continue checkpoint</button>
   <p>Choose a loadout for a new run</p>
   <select aria-label="Ironclad loadout">
    <option value="balanced">Bastion Blade + Shieldquake</option>
    <option value="blade" ${level<3?'disabled':''}>M3 · Blade (+10% damage)</option>
    <option value="ward" ${level<5?'disabled':''}>M5 · Ward (20% shorter cooldown)</option>
   </select>
   <p>Ascension after the Sentinel · Fortress at 10, Warlord at 20</p>
   <button id="new-run">${saves.profile.active?'Replace checkpoint and start':'Begin run'}</button>
   <button id="cancel">Back</button>`
  panel.querySelector('#continue')!.addEventListener('click',()=>{panel.close();game.campaign(true);resume()})
  panel.querySelector('#new-run')!.addEventListener('click',()=>{
   const style=panel.querySelector('select')!.value
   panel.close();game.campaign(false,style==='blade'||style==='ward'?style:'balanced');resume()
  })
  panel.querySelector('#cancel')!.addEventListener('click',()=>panel.close())
  panel.showModal()
 }
 function update(){
  game.checkpoint()
  const r=game.round,b=game.boss
  let label=game.gates.stage==='complete'?'Eldergrove cleared · Seal fragment recovered':''
  if(r){
   label={first:'Survive the forest',sentinel:'Rootbound Sentinel',rest:'Sanctuary · +25 coins',second:'Hold the clearing',gate:'North Gate · travel north to the amber light',beast:'Ancient Forest Beast',exit:'Return through the turquoise gate · +50 coins'}[r.phase]
   if(game.cinematic.active)label+=' · Esc to skip'
   else if(b&&!b.finished)label+=' · '+b.hp+' / '+b.maxHp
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
 return {open,update,get paused(){return panel.open},dispose(){panel.remove();banner.remove()}}
}
