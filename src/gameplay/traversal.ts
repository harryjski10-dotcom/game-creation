import {Grapple} from './grapple.ts'
import type { Movement, Intent, MovementProfile } from './movement.ts'
function approachFall(v:number,dt:number){
 if(v>=-1.5)return v
 return Math.min(-1.5,v+42*dt)
}
export const flags={
 sprint:'Sprint',jump:'Jump',dash:'Dash',roll:'Roll',slide:'Slide',slope:'Slope boost',
 double:'Double jump',kick:'Wall jump',cling:'Wall glide',wallRun:'Wall run',smash:'Fist smash',board:'Hoverboard',drift:'Drift',
 impact:'Heavy landing',bounce:'Rebound',float:'Slow fall',lift:'Levitate',ice:'Ice glide'
}
export type Mechanics=Record<keyof typeof flags,boolean>
export type Kit={profile:MovementProfile,features:Mechanics,grapple?:boolean,acrobatics?:boolean}
export function makeKit(base:MovementProfile,on:(keyof Mechanics)[]=[],overrides:Partial<MovementProfile>={}):Kit{
 const features=Object.fromEntries(Object.keys(flags).map(k=>[k,false])) as Mechanics
 features.roll=features.slide=features.slope=features.sprint=features.jump=features.dash=true
 for(const k of on)features[k]=true
 return {profile:{...base,...overrides},features}
}
// Pose transitions follow the same accepted actions as the movement controller.
export type Flip='front'|'back'|'left'|'right'|'tuck'|'dismount'|'vault'
export class Acrobatics {
 kind?:Flip
 time=0
 duration=1
 serial=0
 start(kind:Flip,seconds:number){
  this.kind=kind;this.time=0;this.duration=seconds;this.serial++
 }
 get phase(){return Math.min(1,this.time/this.duration)}
}
export class Traversal {
 running=false;wallTime=0;side=0;plunge=false;diveTime=0;blast=false;recharge=0
 private slideDelay=0; private boost=0; private charge=0; private held=false
 extra=true; wallLock=0; lifting=0; slide=false; drifting=false; glide=false; floating=false; landing=0; bank=0
 readonly kit:Kit; readonly grapple?:Grapple;readonly wind?:Acrobatics
 constructor(kit:Kit){this.kit=kit;if(kit.grapple)this.grapple=new Grapple();if(kit.acrobatics)this.wind=new Acrobatics()}
 reset(){Object.assign(this,new Traversal(this.kit))}
 private wall(m:Movement){
  const p=m.position
  for(const b of m.obstacles){
   if(p.y>=b.bottom+b.height-.08||p.y+1.65<=b.bottom)continue
   const x=p.x-b.x,z=p.z-b.z,dx=Math.abs(x)-b.width/2,dz=Math.abs(z)-b.depth/2
   if(dx>.38&&dx<.52&&dz<.43)return {x:Math.sign(x),z:0}
   if(dz>.38&&dz<.52&&dx<.43)return {x:0,z:Math.sign(z)}
  }
 }
 dive(m:Movement){
  if(this.wind)this.wind.kind=undefined
  this.plunge=true;this.diveTime=0;m.dashRemaining=0
  m.velocity.y=Math.max(1,m.velocity.y*.55);m.velocity.x*=.5;m.velocity.z*=.5
  this.grapple?.release()
 }
 prepare(m:Movement,i:Intent,dt:number){
  this.grapple?.step(m,i,dt)
  const f=this.kit.features,v=m.velocity,wasRunning=this.running
  if(this.wind){
   this.wind.time+=dt
   if(m.grounded||this.wind.phase===1)this.wind.kind=undefined
  }
  this.wallLock=Math.max(0,this.wallLock-dt);this.landing=Math.max(0,this.landing-dt*4)
  this.blast=false;this.recharge=Math.max(0,this.recharge-dt)
  this.slideDelay=Math.max(0,this.slideDelay-dt)
  if(m.grounded){this.wallTime=0;this.extra=true;this.lifting=0}
  const wall=!m.grounded&&!this.wallLock&&(f.kick||f.cling||f.wallRun)?this.wall(m):undefined
  if(i.jump&&(!this.wind||!this.plunge)&&wall&&f.kick){
   m.didJump=true;v.x=wall.x*8;v.z=wall.z*8;v.y=m.profile.jumpSpeed;this.wallLock=.24;m.dashRemaining=0
   this.wind?.start('dismount',.68)
  }else if(i.jump&&(!this.wind||!this.plunge)&&!m.grounded&&f.double&&this.extra){m.didJump=true;v.y=m.profile.jumpSpeed;this.extra=false;this.wind?.start('tuck',.63)}
  if(((i.attackPressed??i.attack)||f.smash&&i.ability)&&!m.grounded&&!this.recharge&&!this.plunge&&!i.block){
   this.dive(m)
  }
  const along=wall?i.x*wall.z-i.z*wall.x:0
  this.running=!!wall&&f.wallRun&&!this.wallLock&&!this.plunge&&!m.dashRemaining&&Math.abs(along)>.25&&this.wallTime<1.2&&i.x*wall.x+i.z*wall.z<=0
  if(this.wind&&!this.plunge&&wasRunning&&!this.running&&!i.jump&&!i.dash&&!i.roll&&!m.grounded){
   // Leaving the end of a wall gives the dismount room to clear the corner.
   v.y=Math.max(6.8,v.y);this.wallLock=.27;this.wind.start('dismount',.51)
  }
  if(this.running&&wall){
   if(this.wind)this.wind.kind=undefined
   this.side=Math.sign(along);this.wallTime+=dt
   v.x=wall.z*this.side*9;v.z=-wall.x*this.side*9
   v.y=1.5-this.wallTime*2.5
  }
  this.glide=!this.plunge&&!this.running&&!this.wallLock&&!!wall&&f.cling&&v.y<0&&i.x*wall.x+i.z*wall.z<0
  this.floating=!this.plunge&&!this.running&&!!i.heldJump&&!m.grounded&&(f.float||f.lift)
  this.drifting=!!i.slide&&f.drift&&m.grounded&&!m.dashRemaining&&Math.hypot(v.x,v.z)>4
  this.slide=!!i.slide&&f.slide&&m.grounded&&!this.drifting&&!m.dashRemaining
  if(this.slide&&!f.ice&&!this.held&&!this.slideDelay){
   const speed=Math.hypot(v.x,v.z),heading=speed>1?Math.atan2(v.x,v.z):i.x||i.z?Math.atan2(i.x,i.z):m.facing
   const start=Math.max(speed,Math.min(13,m.profile.sprintSpeed+2))
   v.x=Math.sin(heading)*start;v.z=Math.cos(heading)*start;this.slideDelay=.8
  }
  this.held=!!i.slide
  if(!this.drifting&&this.charge>.22&&m.grounded)this.boost=.32
  if(!this.drifting)this.charge=0
  this.boost=Math.max(0,this.boost-dt)
  const turn=(i.x*v.z-i.z*v.x)/Math.max(1,Math.hypot(v.x,v.z))
  if(this.drifting){
   const angle=turn*dt*2.35,x=v.x,z=v.z
   v.x=x*Math.cos(angle)+z*Math.sin(angle);v.z=z*Math.cos(angle)-x*Math.sin(angle)
   if(Math.abs(turn)>.22&&Math.hypot(x,z)>5)this.charge+=dt
  }else if(this.boost&&f.drift){
   const speed=Math.hypot(v.x,v.z),k=1+Math.min(45*dt,Math.max(0,21-speed))/Math.max(1,speed)
   v.x*=k;v.z*=k
  }
  this.bank+=(Math.max(-1,Math.min(1,turn))-this.bank)*(1-Math.exp(-10*dt))
 }
 steer(m:Movement,dt:number,moving:boolean){
  const f=this.kit.features,p=m.position,v=m.velocity
  if(this.running||this.grapple?.freeMotion)return 0
  if(f.slope&&m.grounded&&(this.slide||this.drifting||f.ice||f.board)){
   const grade=(x:number,z:number)=>Math.max(-.7,Math.min(.7,(m.floor(p.x-x,p.z-z)-m.floor(p.x+x,p.z+z))/.6))
   v.x+=grade(.3,0)*24*dt;v.z+=grade(0,.3)*24*dt
   const scale=Math.min(1,22/Math.max(1,Math.hypot(v.x,v.z)));v.x*=scale;v.z*=scale
  }
  if(f.ice)return m.stopping?(this.slide?.95:.13):.46
  if(this.slide||this.drifting)return moving?(this.drifting?.16:.10):.025

  return 1
 }
 vertical(m:Movement,dt:number){
  const f=this.kit.features,v=m.velocity
  if(this.plunge){this.diveTime+=dt;v.y=this.diveTime<.14?Math.max(.3,v.y):Math.max(-24,v.y-86*dt);return}
  if(this.running)return
  if(this.glide)v.y=Math.max(-2,v.y)
  if(this.floating&&f.lift&&this.lifting<1.2){this.lifting+=dt;v.y+=(3.4-v.y)*(1-Math.exp(-7*dt))+23*dt}
  else if(this.floating&&f.float&&v.y<0)v.y=approachFall(v.y,dt)
 }
 land(m:Movement,impact:number,i:Intent){
  if(this.wind)this.wind.kind=undefined
  if(this.plunge){this.plunge=false;this.blast=true;this.recharge=1.5;this.landing=1;return}
  if(this.kit.features.impact&&impact>4)this.landing=Math.min(1,impact/9)
  if(this.kit.features.bounce&&impact>3&&!i.slide){
   m.velocity.y=Math.min(13,impact*.84+2);m.grounded=false;this.extra=true;this.lifting=0
  }
 }
}
