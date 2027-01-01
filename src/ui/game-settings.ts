import {bindings,buttonBindings,keysFor,padButton,keyLabel,buttonLabel,defaultControls,type Action,type PadAction,type ControlSettings} from '../gameplay/input'
import type {createMovementScene} from '../rendering/movement-scene'
import type {Preferences,Camera} from './ui-preferences'
type Game=ReturnType<typeof createMovementScene>
const actionNames:Record<Action,string>={up:'Move forward',down:'Move back',left:'Move left',right:'Move right',arsenal:'Runesmith arsenal',sprint:'Sprint (hold key / toggle stick)',jump:'Jump',dodge:'Dodge',grapple:'Scrapling grapple (hold)',roll:'Roll',slide:'Slide',attack:'Attack / left click',block:'Block / right click',ability:'Character ability',special:'Mastery ability (Lv. 15)',reset:'Reset',interact:'Interact',camera:'Switch camera',map:'Map',pause:'Pause',orbitLeft:'Orbit left',orbitRight:'Orbit right',orbitUp:'Look up',orbitDown:'Look down',zoomIn:'Zoom in',zoomOut:'Zoom out'}
const actions=Object.keys(actionNames) as Action[]
const candidates=[...Array.from({length:26},(_,i)=>'Key'+String.fromCharCode(65+i)),...Array.from({length:10},(_,i)=>'Digit'+i),'Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','ControlLeft','ControlRight','Tab','Escape','Equal','Minus','BracketLeft','BracketRight']
const options=(values:string[])=>values.map(code=>'<option value="'+code+'">'+keyLabel(code)+'</option>').join('')
function controlsMarkup(){
 return '<h3>Controls</h3><p>Mouse or trackpad: left click attacks, right click blocks. Keyboard alternatives below; Alt + drag or middle drag orbits. Controller: left stick moves, right stick looks; A/B and D-pad navigate menus.</p><p>Scrapling reels in highlighted enemies for 120% weapon damage. Elites travel half as far. Bosses take damage and resist displacement. Face or move towards an anchor, hold grapple, steer in the air and release to coast.</p><label>Automatic weapon attacks<input data-control-toggle="autoAttack" type="checkbox"></label><label>Mouse free-look<input data-control-toggle="freeLook" type="checkbox"></label><label>Camera sensitivity<input data-control-range="sensitivity" type="range" min=".25" max="3" step=".05"><output data-control-value="sensitivity"></output></label><label>Controller dead zone<input data-control-range="deadzone" type="range" min=".05" max=".4" step=".01"><output data-control-value="deadzone"></output></label><details><summary>Keyboard &amp; trackpad bindings</summary>'+actions.map(a=>'<label>'+actionNames[a]+'<select data-keybind="'+a+'" aria-label="'+actionNames[a]+'"><option value="">Default</option>'+options(candidates)+'</select></label>').join('')+'</details><details><summary>Controller bindings</summary>'+Object.keys(buttonBindings).map(a=>'<label>'+actionNames[a as Action]+'<select data-padbind="'+a+'" aria-label="Controller '+actionNames[a as Action]+'"><option value="">Default</option>'+Array.from({length:16},(_,i)=>'<option value="'+i+'">'+buttonLabel(i)+'</option>').join('')+'</select></label>').join('')+'</details><button type="button" data-controls-reset>Restore default controls</button><output data-control-notice aria-live="polite"></output>'
}
const toggles=[
 ['damageNumbers','Damage numbers'],['enemyBars','Enemy health labels'],['abilityPanel','Ability panel'],
 ['largeText','Larger interface text'],['reducedMotion','Reduce motion']
] as const
export function settingsMarkup(graphics:HTMLSelectElement,systemReduced:boolean){
 const toggle=(key:string,label:string)=>'<label class="setting-toggle"><span>'+label+'</span><input type="checkbox" data-pref="'+key+'"></label>'
 return '<div class="settings-sheet"><h3>Display</h3><label>Graphics quality<select data-setting="graphics" aria-label="Graphics quality">'+graphics.innerHTML+'</select></label><label>Camera<select data-setting="camera" aria-label="Camera"><option value="Normal">Tactical — near</option><option value="Close">Third-person</option><option value="Tactical">Tactical — wide</option></select></label><h3>HUD</h3>'+toggles.slice(0,3).map(([key,label])=>toggle(key,label)).join('')+'<h3>Accessibility</h3>'+toggles.slice(3).map(([key,label])=>toggle(key,label)).join('')+(systemReduced?'<p>System reduced motion is enabled.</p>':'')+'<h3>Audio</h3>'+[['masterVolume','Master'],['musicVolume','Music'],['ambienceVolume','Ambience'],['effectsVolume','Effects']].map(([key,label])=>'<label class="setting-volume"><span>'+label+'</span><input type="range" min="0" max="100" step="1" data-volume="'+key+'"><output data-value="'+key+'"></output></label>').join('')+controlsMarkup()+'<output data-setting="warning" hidden>Preferences could not be saved in this browser.</output></div>'
}
export function wireSettings(root:HTMLElement,game:Game,graphics:HTMLSelectElement,prefs:Preferences,refresh:()=>void){
 const g=root.querySelector<HTMLSelectElement>('[data-setting=graphics]')
 const camera=root.querySelector<HTMLSelectElement>('[data-setting=camera]')
 const warning=root.querySelector<HTMLOutputElement>('[data-setting=warning]')
 const report=()=>{if(warning)warning.hidden=!prefs.failed}
 if(g){g.value=graphics.value;g.onchange=()=>{graphics.value=g.value;graphics.dispatchEvent(new Event('change'));g.focus()}}
 if(camera){camera.value=game.cameraMode;camera.onchange=()=>{const value=camera.value as Camera;game.setCameraMode(value);prefs.set('camera',value);refresh();report()}}
 for(const input of root.querySelectorAll<HTMLInputElement>('[data-pref]')){
  const key=input.dataset.pref as 'damageNumbers'|'enemyBars'|'abilityPanel'|'largeText'|'reducedMotion'
  input.checked=prefs.values[key];input.onchange=()=>{prefs.set(key,input.checked);refresh();report()}
 }
 for(const input of root.querySelectorAll<HTMLInputElement>('[data-volume]')){
  const key=input.dataset.volume as 'masterVolume'|'musicVolume'|'ambienceVolume'|'effectsVolume';input.value=String(Math.round(prefs.values[key]*100));const out=root.querySelector('[data-value='+key+']')!;out.textContent=input.value+'%';input.oninput=()=>{prefs.set(key,Number(input.value)/100);out.textContent=input.value+'%';report()}
 }

 const notice=root.querySelector<HTMLOutputElement>('[data-control-notice]')
 const updateControls=(patch:Partial<ControlSettings>)=>{prefs.set('controls',{...prefs.values.controls,...patch});sync();report()}
 function sync(){
  const controls=prefs.values.controls
  for(const input of root.querySelectorAll<HTMLInputElement>('[data-control-toggle]'))input.checked=controls[input.dataset.controlToggle as 'autoAttack'|'freeLook']
  for(const input of root.querySelectorAll<HTMLInputElement>('[data-control-range]')){
   const key=input.dataset.controlRange as 'sensitivity'|'deadzone';input.value=String(controls[key]);root.querySelector('[data-control-value='+key+']')!.textContent=key==='deadzone'?Math.round(controls[key]*100)+'%':controls[key].toFixed(2)
  }
  for(const select of root.querySelectorAll<HTMLSelectElement>('[data-keybind]')){
   const a=select.dataset.keybind as Action;select.value=controls.keys[a]??'';select.options[0]!.textContent='Default ('+(bindings[a] as readonly string[]).map(keyLabel).join(' / ')+')'
  }
  for(const select of root.querySelectorAll<HTMLSelectElement>('[data-padbind]')){
   const a=select.dataset.padbind as PadAction;select.value=controls.buttons[a]===undefined?'':String(controls.buttons[a]);select.options[0]!.textContent='Default ('+buttonLabel(buttonBindings[a])+')'
  }
 }
 for(const input of root.querySelectorAll<HTMLInputElement>('[data-control-toggle]'))input.onchange=()=>updateControls({[input.dataset.controlToggle!]:input.checked})
 for(const input of root.querySelectorAll<HTMLInputElement>('[data-control-range]'))input.oninput=()=>updateControls({[input.dataset.controlRange!]:Number(input.value)})
 for(const select of root.querySelectorAll<HTMLSelectElement>('[data-keybind]'))select.onchange=()=>{
  const a=select.dataset.keybind as Action,keys={...prefs.values.controls.keys},value=select.value
  const conflict=actions.find(other=>other!==a&&keysFor(other,prefs.values.controls).includes(value))
  if(value&&conflict){if(notice)notice.value=keyLabel(value)+' is already assigned to '+actionNames[conflict]+'. Pick an unused key.';sync();return}
  if(value)keys[a]=value;else delete keys[a]
  if(notice)notice.value='';updateControls({keys})
 }
 for(const select of root.querySelectorAll<HTMLSelectElement>('[data-padbind]'))select.onchange=()=>{
  const a=select.dataset.padbind as PadAction,buttons={...prefs.values.controls.buttons},value=select.value
  const conflict=(Object.keys(buttonBindings) as PadAction[]).find(other=>other!==a&&padButton(other,prefs.values.controls)===Number(value))
  if(value&&conflict){if(notice)notice.value=buttonLabel(Number(value))+' is assigned to '+actionNames[conflict]+'. Pick an unused button.';sync();return}
  if(value)buttons[a]=Number(value);else delete buttons[a]
  if(notice)notice.value='';updateControls({buttons})
 }
 const reset=root.querySelector<HTMLButtonElement>('[data-controls-reset]');if(reset)reset.onclick=()=>{if(notice)notice.value='Defaults restored.';updateControls(defaultControls)}
 sync()
 report()
}
