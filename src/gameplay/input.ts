import type { Intent } from './movement.ts';
const usable = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyE','KeyR']);
export class KeyboardInput {
  private held=new Set<string>();
  private pressed=new Set<string>();
  private readonly target: Window;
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
  clear=()=>{this.held.clear();this.pressed.clear();};
  sample():Intent {
    const has=(...keys:string[])=>keys.some(key=>this.held.has(key));
    const intent={
      x:Number(has('KeyD','ArrowRight'))-Number(has('KeyA','ArrowLeft')),
      z:Number(has('KeyW','ArrowUp'))-Number(has('KeyS','ArrowDown')),
      sprint:has('ShiftLeft','ShiftRight'),jump:this.pressed.has('Space'),dash:this.pressed.has('KeyE'),reset:this.pressed.has('KeyR'),
    };
    this.pressed.clear();return intent;
  }
  dispose(){this.target.removeEventListener('keydown',this.down);this.target.removeEventListener('keyup',this.up);this.target.removeEventListener('blur',this.clear);this.clear();}
}
