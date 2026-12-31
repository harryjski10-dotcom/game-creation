// Controller menus deliberately use the standard A/B and left stick/D-pad even
// when gameplay buttons are remapped. Native DOM focus and onclick remain shared.
export class ControllerNavigation {
 private previous=new Set<number>();private repeat=0;private direction=0;private scope:HTMLElement|null=null
 reset(){this.previous.clear();this.repeat=0;this.direction=0;this.scope=null}
 update(pad:Gamepad|null,dt:number,root:HTMLElement|null){
  const pressed=new Set<number>();if(pad?.mapping==='standard')pad.buttons.forEach((b,i)=>{if(b.pressed||b.value>.5)pressed.add(i)})
  const edge=(i:number)=>pressed.has(i)&&!this.previous.has(i)
  const stickX=pad?.axes[0]??0,stickY=pad?.axes[1]??0
  const dir=pressed.has(12)||stickY<-.55?-1:pressed.has(13)||stickY>.55?1:pressed.has(14)||stickX<-.55?-2:pressed.has(15)||stickX>.55?2:0
  const changed=root!==this.scope;this.scope=root
  if(root&&pad){
   const elements=[...root.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],select:not(:disabled),input:not(:disabled),summary,[tabindex="0"]')].filter(el=>!el.closest('[hidden]')&&el.getClientRects().length>0)
   const now=document.activeElement as HTMLElement|null
   let index=now?elements.indexOf(now):-1
   this.repeat-=dt
   if(dir&&(dir!==this.direction||this.repeat<=0)&&elements.length){
    this.repeat=dir!==this.direction?.30:.13
    if(Math.abs(dir)===2&&(now instanceof HTMLSelectElement||now instanceof HTMLInputElement&&now.type==='range')&&index>=0){
     const delta=dir>0?1:-1
     if(now instanceof HTMLSelectElement)now.selectedIndex=Math.max(0,Math.min(now.options.length-1,now.selectedIndex+delta))
     else {if(delta>0)now.stepUp();else now.stepDown()}
     now.dispatchEvent(new Event('input',{bubbles:true}));now.dispatchEvent(new Event('change',{bubbles:true}))
    }else {index=index<0?0:(index+(dir>0?1:-1)+elements.length)%elements.length;elements[index]?.focus()}
   }
   if(index<0&&changed&&elements.length)elements[0]!.focus()
   if(edge(0)&&!changed){
    const active=document.activeElement as HTMLElement|null
    if(active&&root.contains(active)){if(active instanceof HTMLSelectElement)active.focus();else active.click()}
   }
   if((edge(1)||edge(9)||edge(8))&&!changed&&root instanceof HTMLDialogElement){
    // Let the same cancel handler used by Escape decide whether closing is legal.
    if(root.dispatchEvent(new Event('cancel',{cancelable:true})))root.close()
   }
  }
  this.direction=dir;this.previous=pressed
 }
}
