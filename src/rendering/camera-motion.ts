import type {Box} from '../gameplay/course'
import type {Position} from '../gameplay/movement'
export const cameraZoom=(value:number)=>Math.max(.70,Math.min(1.65,value))
export const cameraPitch=(value:number)=>Math.max(-.16,Math.min(.83,value))
export function cameraRelative(x:number,z:number,heading:number){return {x:x*Math.cos(heading)+z*Math.sin(heading),z:z*Math.cos(heading)-x*Math.sin(heading)}}
export function thirdPersonOffset(heading:number,pitch:number,distance:number){
 const flat=Math.cos(pitch)*distance
 return {x:-Math.sin(heading)*flat,y:Math.sin(pitch)*distance,z:-Math.cos(heading)*flat}
}
/** The camera is a sphere traced from shoulder to desired location. Inspect floor
 * and authoritative obstacle bounds; the player and simulation are never moved. */
export function safeCamera(anchor:Position,wanted:Position,boxes:readonly Box[],ground:(x:number,z:number)=>number){
 const dx=wanted.x-anchor.x,dy=wanted.y-anchor.y,dz=wanted.z-anchor.z
 const len=Math.hypot(dx,dy,dz),steps=Math.max(1,Math.ceil(len/.22))
 let fraction=1
 for(let i=1;i<=steps;i++){
  const t=i/steps,x=anchor.x+dx*t,y=anchor.y+dy*t,z=anchor.z+dz*t
  if(y<ground(x,z)+.38||boxes.some(o=>x>o.x-o.width/2-.25&&x<o.x+o.width/2+.25&&z>o.z-o.depth/2-.25&&z<o.z+o.depth/2+.25&&y>o.bottom-.25&&y<o.bottom+o.height+.25)){
   fraction=Math.max(.10,(i-1)/steps);break
  }
 }
 return {x:anchor.x+dx*fraction,y:Math.max(anchor.y+dy*fraction,ground(anchor.x+dx*fraction,anchor.z+dz*fraction)+.35),z:anchor.z+dz*fraction}
}
