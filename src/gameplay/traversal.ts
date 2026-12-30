import type { Movement, Intent, MovementProfile } from './movement.ts'
export const flags={
 sprint:'Sprint',jump:'Jump',dash:'Dash',roll:'Roll on dodge',slide:'Slide',slope:'Slope boost',
 double:'Double jump',kick:'Wall jump',cling:'Wall glide',board:'Hoverboard',drift:'Drift',
 impact:'Heavy landing',bounce:'Rebound',float:'Slow fall',lift:'Levitate',ice:'Ice glide'
}
export type Mechanics=Record<keyof typeof flags,boolean>
export type Kit={profile:MovementProfile,features:Mechanics}
export function makeKit(base:MovementProfile,on:(keyof Mechanics)[]=[],overrides:Partial<MovementProfile>={}):Kit{
 const features=Object.fromEntries(Object.keys(flags).map(k=>[k,false])) as Mechanics
 features.sprint=features.jump=features.dash=true
 for(const k of on)features[k]=true
 return {profile:{...base,...overrides},features}
}
export class Traversal {
 extra=true; wallLock=0; lifting=0; slide=false; drifting=false; glide=false; floating=false; landing=0; bank=0
 readonly kit:Kit; constructor(kit:Kit){this.kit=kit}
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
 prepare(m:Movement,i:Intent,dt:number){
  const f=this.kit.features,v=m.velocity
  this.wallLock=Math.max(0,this.wallLock-dt);this.landing=Math.max(0,this.landing-dt*4)
  if(m.grounded){this.extra=true;this.lifting=0}
  const wall=!m.grounded&&!this.wallLock&&(f.kick||f.cling)?this.wall(m):undefined
  if(i.jump&&wall&&f.kick){
   v.x=wall.x*8;v.z=wall.z*8;v.y=m.profile.jumpSpeed;this.wallLock=.24;m.dashRemaining=0
  }else if(i.jump&&!m.grounded&&f.double&&this.extra){v.y=m.profile.jumpSpeed;this.extra=false}
  this.glide=!!wall&&f.cling&&v.y<0&&i.x*wall.x+i.z*wall.z<0
  this.floating=!!i.heldJump&&!m.grounded&&(f.float||f.lift)
  this.slide=!!i.slide&&f.slide&&m.grounded
  this.drifting=!!i.slide&&f.drift&&m.grounded
  const turn=(i.x*v.z-i.z*v.x)/Math.max(1,Math.hypot(v.x,v.z))
  this.bank+=(Math.max(-1,Math.min(1,turn))-this.bank)*(1-Math.exp(-10*dt))
 }
 steer(m:Movement,dt:number,moving:boolean){
  const f=this.kit.features,p=m.position,v=m.velocity
  if(f.slope&&m.grounded&&(this.slide||this.drifting||f.ice||f.board)){
   const grade=(x:number,z:number)=>Math.max(-.7,Math.min(.7,(m.floor(p.x-x,p.z-z)-m.floor(p.x+x,p.z+z))/.6))
   v.x+=grade(.3,0)*24*dt;v.z+=grade(0,.3)*24*dt
   const scale=Math.min(1,22/Math.max(1,Math.hypot(v.x,v.z)));v.x*=scale;v.z*=scale
  }
  if(this.slide||this.drifting)return moving?(this.drifting?.27:.10):.025
  if(f.ice)return moving?.21:.02
  return 1
 }
 vertical(m:Movement,dt:number){
  const f=this.kit.features,v=m.velocity
  if(this.glide)v.y=Math.max(-2,v.y)
  if(this.floating&&f.lift&&this.lifting<1.2){this.lifting+=dt;v.y=Math.min(3.4,v.y+dt*34)}
  else if(this.floating&&f.float)v.y=Math.max(-1.5,v.y)
 }
 land(m:Movement,impact:number,i:Intent){
  if(this.kit.features.impact&&impact>4)this.landing=Math.min(1,impact/9)
  if(this.kit.features.bounce&&impact>3&&!i.slide){
   m.velocity.y=Math.min(13,impact*.84+2);m.grounded=false;this.extra=true;this.lifting=0
  }
 }
}
