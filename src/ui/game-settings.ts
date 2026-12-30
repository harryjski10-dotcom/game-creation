import type {createMovementScene} from '../rendering/movement-scene'
import type {Preferences,UiPreferences,Camera} from './ui-preferences'
type Game=ReturnType<typeof createMovementScene>
const keys=[['Move','W A S D / Arrows'],['Sprint','Shift'],['Jump','Space'],['Dash','E'],['Roll','V'],['Slide','X'],['Attack','F / Left click'],['Shieldquake','Q'],['Interact','B'],['Map','Tab'],['Camera','C'],['Pause','Esc'],['Save & leave','H']] as const
const toggles=[
 ['damageNumbers','Damage numbers'],['enemyBars','Enemy health labels'],['abilityPanel','Ability panel'],
 ['largeText','Larger interface text'],['reducedMotion','Reduce motion']
] as const
export function settingsMarkup(graphics:HTMLSelectElement,systemReduced:boolean){
 const toggle=(key:string,label:string)=>'<label class="setting-toggle"><span>'+label+'</span><input type="checkbox" data-pref="'+key+'"></label>'
 return '<div class="settings-sheet"><h3>Display</h3><label>Graphics quality<select data-setting="graphics" aria-label="Graphics quality">'+graphics.innerHTML+'</select></label><label>Camera<select data-setting="camera" aria-label="Camera"><option>Normal</option><option>Close</option><option>Tactical</option></select></label><h3>HUD</h3>'+toggles.slice(0,3).map(([key,label])=>toggle(key,label)).join('')+'<h3>Accessibility</h3>'+toggles.slice(3).map(([key,label])=>toggle(key,label)).join('')+(systemReduced?'<p>System reduced motion is enabled.</p>':'')+'<h3>Audio</h3><p>Campaign music and audio controls are planned for Phase 13.</p><h3>Controls</h3><div class="controls-list">'+keys.map(([name,key])=>'<div class="menu-stat"><span>'+name+'</span><strong><kbd>'+key+'</kbd></strong></div>').join('')+'</div><output data-setting="warning" hidden>Preferences could not be saved in this browser.</output></div>'
}
export function wireSettings(root:HTMLElement,game:Game,graphics:HTMLSelectElement,prefs:Preferences,refresh:()=>void){
 const g=root.querySelector<HTMLSelectElement>('[data-setting=graphics]')
 const camera=root.querySelector<HTMLSelectElement>('[data-setting=camera]')
 const warning=root.querySelector<HTMLOutputElement>('[data-setting=warning]')
 const report=()=>{if(warning)warning.hidden=!prefs.failed}
 if(g){g.value=graphics.value;g.onchange=()=>{graphics.value=g.value;graphics.dispatchEvent(new Event('change'));g.focus()}}
 if(camera){camera.value=game.cameraMode;camera.onchange=()=>{const value=camera.value as Camera;game.setCameraMode(value);prefs.set('camera',value);refresh();report()}}
 for(const input of root.querySelectorAll<HTMLInputElement>('[data-pref]')){
  const key=input.dataset.pref as Exclude<keyof UiPreferences,'camera'>
  input.checked=prefs.values[key];input.onchange=()=>{prefs.set(key,input.checked);refresh();report()}
 }
 report()
}
