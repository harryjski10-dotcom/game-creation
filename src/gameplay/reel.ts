import type {Movement,Position} from './movement'
import type {Actor,Swarm} from './swarm'
const chest=(a:Actor)=>({x:a.motion.x,y:a.y+.85,z:a.motion.z})
export class Reel{
 cooldown=0
 held=false
 aimed?:Actor
 target?:Actor
 tip?:Position
 remaining=0
 distance=0
 clear(){this.aimed=undefined;this.target=this.tip=undefined;this.remaining=0}
 step(dt:number,m:Movement,s:Swarm,active:boolean,hit:(a:Actor)=>void){
  this.cooldown=Math.max(0,this.cooldown-dt)
  const p={...m.position,y:m.position.y+.92}
  this.aimed=undefined
  if(!this.cooldown&&!this.target){
   let score=Infinity
   for(const a of s.actors){
    const dx=a.motion.x-p.x,dz=a.motion.z-p.z,d=Math.hypot(dx,dz)
    const angle=Math.abs(Math.atan2(dx*Math.cos(m.facing)-dz*Math.sin(m.facing),dx*Math.sin(m.facing)+dz*Math.cos(m.facing)))
    if(a.hp<=0||a.friendly||Math.hypot(d,a.y+.85-p.y)>18||angle>Math.PI/36||angle+d*.00001>=score||!s.lineClear(p,chest(a)))continue
    this.aimed=a;score=angle+d*.00001
   }
  }
  if(active&&!this.held&&this.aimed){this.target=this.aimed;this.tip={...p}}
  this.held=active
  const a=this.target,t=this.tip
  if(!a||!t)return
  m.traversal?.grapple?.release()
  if(!s.actors.includes(a)||a.hp<=0||a.friendly||!s.lineClear(p,chest(a)))return this.clear()
  const v=a.motion,dx=p.x-v.x,dz=p.z-v.z,d=Math.hypot(dx,dz),gap=Math.max(0,d-Math.max(1.8,a.radius+.6))
  if(!this.remaining){
   const f=Math.min(1,55*dt/Math.max(.001,Math.hypot(v.x-t.x,a.y+.85-t.y,v.z-t.z)))
   t.x+=(v.x-t.x)*f;t.z+=(v.z-t.z)*f;t.y+=(a.y+.85-t.y)*f
   if(f<1)return
   hit(a);this.cooldown=5
   if(a.bossDamage||a.hp<=0||!gap)return this.clear()
   this.distance=gap*(a.elite?.5:1);this.remaining=.4
  }
  let step=Math.min(gap,this.distance,dt*this.distance/this.remaining)
  this.remaining-=dt
  a.root=Math.max(a.root,.06);a.knockX=a.knockZ=0
  while(step>0){
   const length=Math.min(.15,step),x=v.x+dx/d*length,z=v.z+dz/d*length,y=s.groundY(x,z)
   if(!s.free(x,z,a.radius,a.y)||Math.abs(y-a.y)>.42)return this.clear()
   v.x=x;v.z=z;a.y=y;step-=length;this.distance-=length
  }
  Object.assign(t,chest(a))
  if(this.remaining<=0||gap<.02)this.clear()
 }
}
