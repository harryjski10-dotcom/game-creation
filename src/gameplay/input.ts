import type { Intent } from './movement.ts';
const usable = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyE','KeyR','KeyQ','KeyF','KeyX','KeyV']);
export class KeyboardInput {
  private held=new Set<string>();
  private pressed=new Set<string>();
  private readonly target: Window;
  private pointer=false;
  setAttack(held:boolean){if(held&&!this.pointer)this.pressed.add('MouseAttack');this.pointer=held;}
  triggerAbility(){this.pressed.add('KeyQ');}
  constructor(target: Window=window) {
    this.target=target;
    target.addEventListener('keydown',this.down);
    target.addEventListener('keyup',this.up);
    target.addEventListener('blur',this.clear);
  }
  private down=(event:KeyboardEvent)=>{
    if(!usable.has(event.code) || event.ctrlKey || event.metaKey || event.altKey) return;
    const target=event.target as HTMLElement|null;
    if(target?.isContentEditable || ['INPUT','TEXTAREA','SELECT','BUTTON'].includes(target?.tagName??'')) return;
    event.preventDefault();
    if(!this.held.has(event.code) && !event.repeat) this.pressed.add(event.code);
    this.held.add(event.code);
  };
  private up=(event:KeyboardEvent)=>{this.held.delete(event.code);};
  clear=()=>{this.held.clear();this.pressed.clear();this.pointer=false;};
  sample():Intent {
    const has=(...keys:string[])=>keys.some(key=>this.held.has(key));
    const intent={
      x:Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft')),
      z:Number(has('KeyW','ArrowUp'))-Number(has('KeyS','ArrowDown')),
      ...(this.pressed.has('KeyV')?{roll:true}:{}),...(has('KeyX')||this.pressed.has('KeyX')?{slide:true}:{}),...(has('Space')?{heldJump:true}:{}),
      sprint:has('ShiftLeft','ShiftRight'),jump:this.pressed.has('Space'),dash:this.pressed.has('KeyE'),reset:this.pressed.has('KeyR'),ability:this.pressed.has('KeyQ'),attack:this.pointer||has('KeyF')||this.pressed.has('KeyF')||this.pressed.has('MouseAttack'),
    };
    this.pressed.clear();return intent;
  }
  dispose(){this.target.removeEventListener('keydown',this.down);this.target.removeEventListener('keyup',this.up);this.target.removeEventListener('blur',this.clear);this.clear();}
}
