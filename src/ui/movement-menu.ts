import {presets,stations,type Preset} from '../gameplay/movement-lab'
import {flags,type Mechanics} from '../gameplay/traversal'
import type {createMovementScene} from '../rendering/movement-scene'
const fields=[
 ['speed','Run speed',3,15],['sprintSpeed','Sprint speed',5,22],['acceleration','Acceleration',5,80],
 ['braking','Braking',2,80],['airControl','Air control',.1,1],['jumpSpeed','Jump power',5,15],
 ['dashSpeed','Dash speed',6,25],['dashDuration','Dodge time',.1,.6],['dashCooldown','Cooldown',.2,3]
] as const
export function movementMenu(game:ReturnType<typeof createMovementScene>,canvas:HTMLCanvasElement){
 const panel=document.createElement('section')
 panel.className='lab-panel'
 panel.innerHTML=`<header><h2>Movement lab</h2><a href="./">Exit lab</a></header>
 <label>Preset<select id="preset"></select></label>
 <label>Practice area<select id="station"></select></label>
 <div class="lab-buttons"><button id="reposition">Return · R</button><button id="restore">Defaults</button></div>
 <details><summary>Mechanics</summary><div id="mechanics"></div></details>
 <details><summary>Fine tuning</summary><div id="sliders"></div></details>
 <a href="?test=abilities#abilities">Test all 20 abilities ↗</a><p id="move-hint"></p><a id="fight-preset">Test preset + mechanics in combat ↗</a>`
 document.querySelector('#app')!.append(panel)
 const select=panel.querySelector<HTMLSelectElement>('#preset')!,station=panel.querySelector<HTMLSelectElement>('#station')!
 for(const k of Object.keys(presets))select.add(new Option(k,k))
 for(const k of Object.keys(stations))station.add(new Option(k,k))
 const focus=()=>canvas.focus({preventScroll:true})
 const go=()=>{game.goTo(station.value as keyof typeof stations);focus()}
 station.onchange=go
 panel.querySelector<HTMLButtonElement>('#reposition')!.onclick=go
 const load=()=>{
  game.selectPreset(select.value as Preset)
  const kit=game.movement.traversal!.kit,f=kit.features
  const list=panel.querySelector('#mechanics')!,sliders=panel.querySelector('#sliders')!
  list.replaceChildren();sliders.replaceChildren()
  const hints=()=>{
   const moves=(Object.keys(flags) as (keyof Mechanics)[]).filter(key=>f[key])
   panel.querySelector<HTMLAnchorElement>('#fight-preset')!.href='?test=combat&kit='+encodeURIComponent(select.value)+'&moves='+moves.join(',')
   panel.querySelector('#move-hint')!.textContent=[
   f.slide?'Hold X to slide.':'',f.drift?'At speed, hold X and turn, then release for boost.':'',f.double?'Tap Space again in the air.':'',
   f.wallRun?'Jump alongside a wall with W + A or D.':'',f.kick?'Space at wall to kick off.':'',f.smash?'Jump then Q to smash.':'',
   f.bounce?'Hold X to stop bouncing.':'',f.float||f.lift?'Hold Space in the air.':'',
   f.ice?'Release movement to coast.':'',f.roll?'V rolls.':'',f.dash?'E dashes.':''
  ].filter(Boolean).join(' ')||'Try sprinting and jumping across the steps.'}
  for(const key of Object.keys(flags) as (keyof Mechanics)[]){
   const label=document.createElement('label'),box=document.createElement('input')
   box.type='checkbox';box.checked=f[key];box.onchange=()=>{f[key]=box.checked;hints();focus()}
   label.append(box,flags[key]);list.append(label)
  }
  for(const [key,title,min,max] of fields){
   const label=document.createElement('label'),range=document.createElement('input'),value=document.createElement('output')
   range.type='range';range.min=String(min);range.max=String(max);range.step=max<=3?'.01':'.1'
   range.value=value.textContent=String(kit.profile[key]);range.oninput=()=>{kit.profile[key]=Number(range.value);value.textContent=range.value}
   range.onpointerup=focus;label.append(title,range,value);sliders.append(label)
  }
  hints();focus()
 }
 select.onchange=load;panel.querySelector<HTMLButtonElement>('#restore')!.onclick=load;load()
 return ()=>panel.remove()
}
