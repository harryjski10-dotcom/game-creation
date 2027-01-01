import type {Movement,Position,Intent} from './movement.ts'
import type {Box} from './course.ts'

// A moving claw, then a unilateral rope constraint. Only velocity is changed:
// the standard capsule sweeps still resolve terrain, roofs and world bounds.
export class Grapple {
 target?:Position
 enemyTip?:Position
 tip?:Position
 attached=false
 length=0
 private held=false
 private socket?:Box
 private coast=0
 private nearby:Box[]=[]
 get missed(){return this.held&&!this.target}
 get freeMotion(){return this.attached||this.coast>0}
 release(){
  if(this.attached)this.coast=.42
  if(!this.target&&!this.nearby.length)return
  this.attached=false;this.target=this.tip=undefined;this.socket=undefined;this.nearby=[]
 }
 private visible(m:Movement,a:Position,b:Position){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,n=Math.ceil(Math.hypot(dx,dy,dz)/.3)
  // Clip the segment against each box, including thin walls between terrain samples.
  for(const o of this.nearby){
   if(this.attached&&o===this.socket&&Math.max(o.width,o.depth)<1.5)continue
   let enter=0,exit=1
   const crosses=(origin:number,delta:number,min:number,max:number)=>{
    if(!delta)return origin>min&&origin<max
    const f=(min-origin)/delta,g=(max-origin)/delta
    enter=Math.max(enter,Math.min(f,g));exit=Math.min(exit,Math.max(f,g))
    return enter<exit
   }
   if(crosses(a.x,dx,o.x-o.width/2,o.x+o.width/2)&&crosses(a.z,dz,o.z-o.depth/2,o.z+o.depth/2)&&crosses(a.y,dy,o.bottom,o.bottom+o.height))return false
  }
  for(let i=1;i<n;i++){
   const f=i/n,x=a.x+dx*f,y=a.y+dy*f,z=a.z+dz*f
   if(m.floor(x,z)>y)return false
  }
  return true
 }
 private fire(m:Movement,p:Position,i:Intent){
  const yaw=i.x||i.z?Math.atan2(i.x,i.z):m.facing
  const solids=m.grappleSurfaces??m.obstacles
  this.nearby=solids.filter(o=>Math.abs(o.x-p.x)<28+o.width/2&&Math.abs(o.z-p.z)<28+o.depth/2)
  let best=Infinity
  for(const o of this.nearby){
   const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz)
   if(d<3||d>25||o.height<3.2)continue
   const alignment=(dx*Math.sin(yaw)+dz*Math.cos(yaw))/d
   if(alignment<.61)continue
   const f=1-Math.min(o.width/(2*Math.abs(dx)),o.depth/(2*Math.abs(dz)))-.06/d
   const anchor={x:p.x+dx*f,z:p.z+dz*f,y:o.bottom+o.height-.28}
   const score=(1-alignment)*21+Math.abs(d-13)*.23-.11*(anchor.y-p.y)
   if(f*d<2||anchor.y<p.y+.8||score>=best||!this.visible(m,p,anchor))continue
   best=score;this.target=anchor;this.tip={...p};this.socket=o
  }
 }
 step(m:Movement,i:Intent,dt:number){
  const active=!!i.grapple,pressed=active&&!this.held
  this.held=active;this.coast=m.grounded?0:Math.max(0,this.coast-dt)
  if(!active||i.dash||i.roll||i.slide||m.dashRemaining>0){this.release();return}
  const p={...m.position,y:m.position.y+.92}
  if(pressed)this.fire(m,p,i)
  const a=this.target,t=this.tip
  if(!a||!t)return
  if(!this.visible(m,p,a)){this.release();return}
  const v=m.velocity,x=a.x-p.x,y=a.y-p.y,z=a.z-p.z,d=Math.hypot(x,y,z)
  if(d<1.2){this.release();return}
  if(!this.attached){
   const f=Math.min(1,55*dt/Math.hypot(a.x-t.x,a.y-t.y,a.z-t.z))
   t.x+=(a.x-t.x)*f;t.y+=(a.y-t.y)*f;t.z+=(a.z-t.z)*f
   if(f<1)return
   this.attached=true;this.length=d
   // A small off-axis kick clears the trunk even from a standing start.
   if(Math.abs(v.x*z-v.z*x)<2*d){v.x+=3*z/d;v.z-=3*x/d}
   v.y=Math.max(v.y,11);v.x+=x/d*5;v.z+=z/d*5
   m.grounded=false
  }
  if(d>this.length+2){this.release();return}
  // Steer tangentially. Reeling sets the maximum distance, not a forced
  // position, so crossing the bottom of the arc preserves lateral momentum.
  this.length=Math.max(3.6,Math.min(this.length-8.8*dt,d+.05))
  const push=dt*13/Math.max(1,Math.hypot(i.x,i.z))
  v.x+=push*i.x;v.z+=push*i.z
  const radial=(v.x*x+(v.y-23*dt)*y+v.z*z)/d
  const tension=Math.max(0,Math.min(135*dt,(d-this.length)*17-radial))
  v.x+=x/d*tension;v.y+=y/d*tension;v.z+=z/d*tension
  const cap=Math.min(1,24/Math.hypot(v.x,v.y,v.z))
  v.x*=cap;v.y*=cap;v.z*=cap
 }
}
