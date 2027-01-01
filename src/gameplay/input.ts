import type {Intent} from './movement.ts'
export const bindings={
 up:['KeyW','ArrowUp'],down:['KeyS','ArrowDown'],left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],
 sprint:['ShiftLeft','ShiftRight'],jump:['Space'],dodge:['ControlLeft','ControlRight'],arsenal:['KeyY'],grapple:['KeyG'],roll:['KeyV'],slide:['KeyX'],
 attack:['KeyF'],block:['KeyT'],ability:['KeyQ'],special:['KeyR'],reset:['KeyP'],interact:['KeyE','KeyB'],camera:['KeyC'],map:['Tab'],pause:['Escape'],
 orbitLeft:['KeyU'],orbitRight:['KeyO'],orbitUp:['KeyI'],orbitDown:['KeyK'],zoomIn:['Equal'],zoomOut:['Minus']
} as const
export type Action=keyof typeof bindings
export type KeyBindings=Partial<Record<Action,string>>
export const buttonBindings={attack:7,block:6,grapple:11,ability:5,special:4,jump:0,dodge:1,interact:2,camera:12,arsenal:13,sprint:10,slide:3,map:8,pause:9,zoomIn:15,zoomOut:14} as const
export type PadAction=keyof typeof buttonBindings
export type PadBindings=Partial<Record<PadAction,number>>
export type ControlSettings={keys:KeyBindings;buttons:PadBindings;sensitivity:number;deadzone:number;autoAttack:boolean;freeLook:boolean}
export const defaultControls:ControlSettings={keys:{},buttons:{},sensitivity:1,deadzone:.18,autoAttack:false,freeLook:true}
const validKey=/^(Key[A-Z]|Digit[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Control(Left|Right)|Alt(Left|Right)|Tab|Escape|Equal|Minus|Bracket(Left|Right))$/
export const keyLabel=(code:string)=>code.replace(/^Key/,'').replace(/^Digit/,'').replace('ControlLeft','L Ctrl').replace('ControlRight','R Ctrl').replace('ShiftLeft','L Shift').replace('ShiftRight','R Shift').replace('Arrow','').replace('Escape','Esc').replace('Equal','+').replace('Minus','−')
export const buttonLabel=(i:number)=>['A','B','X','Y','LB','RB','LT','RT','View','Menu','LS','RS','D↑','D↓','D←','D→'][i]??String(i)
export function normalizeControls(value:unknown):ControlSettings{
 const source=value&&typeof value==='object'?value as Partial<ControlSettings>:{},keys:KeyBindings={},buttons:PadBindings={}
 const assigned=new Set<string>(),buttonAssigned=new Set<number>()
 for(const action of Object.keys(bindings) as Action[]){
  const code=source.keys?.[action];if(action==='reset'&&code==='KeyR')continue;if(typeof code==='string'&&validKey.test(code)&&!assigned.has(code)){keys[action]=code;assigned.add(code)}
 }
 for(const action of Object.keys(buttonBindings) as PadAction[]){
  const button=source.buttons?.[action];if(action==='slide'&&button===4)continue;if(typeof button==='number'&&Number.isInteger(button)&&button>=0&&button<16&&!buttonAssigned.has(button)){buttons[action]=button;buttonAssigned.add(button)}
 }
 const clamp=(n:unknown,f:number,min:number,max:number)=>typeof n==='number'&&Number.isFinite(n)?Math.min(max,Math.max(min,n)):f
 return {keys,buttons,sensitivity:clamp(source.sensitivity,1,.25,3),deadzone:clamp(source.deadzone,.18,.05,.4),autoAttack:typeof source.autoAttack==='boolean'?source.autoAttack:false,freeLook:typeof source.freeLook==='boolean'?source.freeLook:true}
}
export function keysFor(action:Action,settings:ControlSettings){
 // A custom key takes precedence over default aliases of other actions.
 const custom=settings.keys[action]
 if(custom&&action==='sprint')return [custom,...bindings.sprint.filter(k=>k!==custom&&!Object.values(settings.keys).includes(k))]
 if(custom)return [custom]
 return bindings[action].filter(k=>!Object.entries(settings.keys).some(([a,v])=>a!==action&&v===k))
}
export function padButton(action:PadAction,settings:ControlSettings){
 const custom=settings.buttons[action]
 if(custom!==undefined)return custom
 const def=buttonBindings[action]
 return Object.entries(settings.buttons).some(([a,v])=>a!==action&&v===def)?-1:def
}
export function stick(x:number,y:number,deadzone:number){
 const magnitude=Math.hypot(x,y)
 if(!Number.isFinite(magnitude)||magnitude<=deadzone)return {x:0,y:0}
 const scale=Math.min(1,(magnitude-deadzone)/(1-deadzone))/magnitude
 return {x:x*scale,y:y*scale}
}
type Pad=Pick<Gamepad,'axes'|'buttons'|'connected'|'mapping'>
type Device='keyboard'|'controller'
export class KeyboardInput {
 private held=new Set<string>();private pressed=new Set<Action>();private target:Window
 private padSprint=false
 private pointer=false;private shield=false;private padHeld=new Set<Action>();private padEdges=new Set<Action>()
 private move={x:0,y:0};private look={x:0,y:0};private suppressed=false
 device:Device='keyboard'
 private readonly config:()=>ControlSettings
 constructor(target:Window=window,config:()=>ControlSettings=()=>defaultControls){
  this.config=config;this.target=target;target.addEventListener('keydown',this.down);target.addEventListener('keyup',this.up);target.addEventListener('blur',this.clear)
 }
 actionFor(code:string){return (Object.keys(bindings) as Action[]).find(a=>keysFor(a,this.config()).includes(code))}
 setAttack(held:boolean){if(held){this.device='keyboard';if(!this.pointer)this.pressed.add('attack')}this.pointer=held}
 setBlock(held:boolean){if(held)this.device='keyboard';this.shield=held}
 triggerAbility(){this.pressed.add('ability')}
 private down=(event:KeyboardEvent)=>{
  const action=this.actionFor(event.code)
  if(!action||event.metaKey||event.altKey||event.ctrlKey&&event.code!=='ControlLeft'&&event.code!=='ControlRight'&&action!=='sprint')return
  const target=event.target as HTMLElement|null
  if(target?.isContentEditable||['INPUT','TEXTAREA','SELECT','BUTTON'].includes(target?.tagName??''))return
  // Menu shortcuts are routed by runtime, not swallowed by gameplay input.
  if(action!=='pause'&&action!=='map'&&action!=='interact'&&action!=='camera')event.preventDefault()
  this.device='keyboard'
  if(!this.held.has(event.code)&&!event.repeat)this.pressed.add(action)
  this.held.add(event.code)
 }
 private up=(event:KeyboardEvent)=>{this.held.delete(event.code)}
 clear=()=>{this.padSprint=false;this.held.clear();this.pressed.clear();this.pointer=this.shield=false;this.padEdges.clear();this.move={x:0,y:0};this.look={x:0,y:0};this.suppressed=true}
 poll(pad:Pad|null|undefined){
  const prev=this.padHeld;this.padHeld=new Set()
  if(!pad?.connected||pad.mapping!=='standard'){this.move={x:0,y:0};this.look={x:0,y:0};this.padEdges.clear();this.padSprint=false;this.suppressed=false;return}
  const config=this.config()
  const active=(i:number)=>!!pad.buttons[i]&&(pad.buttons[i]!.pressed||pad.buttons[i]!.value>.35)
  for(const a of Object.keys(buttonBindings) as PadAction[])if(active(padButton(a,config)))this.padHeld.add(a)
  this.move=stick(pad.axes[0]??0,pad.axes[1]??0,config.deadzone);this.look=stick(pad.axes[2]??0,pad.axes[3]??0,config.deadzone)
  if(this.padHeld.size||Math.hypot(this.move.x,this.move.y,this.look.x,this.look.y)>0)this.device='controller'
  if(this.suppressed){if(!this.padHeld.size&&Math.hypot(this.move.x,this.move.y)<.01)this.suppressed=false;this.move={x:0,y:0};this.look={x:0,y:0};return}
  if(this.padHeld.has('sprint')&&!prev.has('sprint'))this.padSprint=!this.padSprint
  for(const a of this.padHeld)if(!prev.has(a))this.padEdges.add(a)
 }
 consume(action:Action){const set=this.pressed.delete(action),pad=this.padEdges.delete(action);return set||pad}
 heldAction(action:Action){return keysFor(action,this.config()).some(k=>this.held.has(k))||!this.suppressed&&this.padHeld.has(action)}
 get axes(){return this.move}
 cameraMotion(dt:number){
  const n=dt*420*this.config().sensitivity
  const x=this.look.x+Number(this.heldAction('orbitRight'))-Number(this.heldAction('orbitLeft'))
  const y=this.look.y+Number(this.heldAction('orbitDown'))-Number(this.heldAction('orbitUp'))
  const zoom=Number(this.heldAction('zoomOut'))-Number(this.heldAction('zoomIn'))
  return {x:x*n,y:y*n,zoom:zoom*dt*650}
 }
 sample():Intent{
  const has=(a:Action)=>this.heldAction(a),edge=(a:Action)=>this.consume(a)
  const attackPressed=edge('attack')
  const intent:Intent={x:Math.max(-1,Math.min(1,Number(has('right'))-Number(has('left'))+this.move.x)),z:Math.max(-1,Math.min(1,Number(has('up'))-Number(has('down'))-this.move.y)),sprint:this.padSprint||keysFor('sprint',this.config()).some(k=>this.held.has(k)),jump:edge('jump'),dash:edge('dodge'),reset:edge('reset'),ability:edge('ability'),special:edge('special'),attack:this.pointer||has('attack')||attackPressed,attackPressed}
  if(edge('grapple')||has('grapple'))intent.grapple=true
  if(edge('roll'))intent.roll=true
  if(has('slide')||edge('slide'))intent.slide=true
  if(has('jump'))intent.heldJump=true
  if(this.shield||has('block'))intent.block=true
  this.pressed.clear();this.padEdges.clear();return intent
 }
 dispose(){this.target.removeEventListener('keydown',this.down);this.target.removeEventListener('keyup',this.up);this.target.removeEventListener('blur',this.clear);this.clear()}
}
