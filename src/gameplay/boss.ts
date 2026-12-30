import {EnemyMotion} from './enemy-behavior'
import type {Actor} from './swarm'
export const crystalSites=Array.from({length:6},(_,i)=>({x:24*Math.sin((i+.5)*Math.PI/3),z:24*Math.cos((i+.5)*Math.PI/3)}))
export type BossKind='sentinel'|'beast'
export const bossNames={sentinel:'Rootbound Sentinel',beast:'Ancient Forest Beast'}
type Point={x:number,y:number,z:number}
type Skill={duration:number,radius:number,damage:number,shape:'self'|'target'|'front'|'charge',phase:number,root?:number,stuck?:boolean}
const skill=(duration:number,radius:number,damage:number,shape:Skill['shape'],phase=1,root=0,stuck=false):Skill=>({duration,radius,damage,shape,phase,root,stuck})
export const moves={
 sentinel:{slam:skill(2.6,5.8,28,'front',1,0,true),vine:skill(2.5,3.2,10,'target',1,3.2),roots:skill(2.1,4.5,19,'target'),leap:skill(2.8,5,30,'target',2,0,true),sweep:skill(2,5.4,23,'front'),forest:skill(3,5,20,'target',2),armour:skill(2.2,0,0,'self',2),fury:skill(2.4,8,32,'self',2)},
 beast:{charge:skill(3,4,36,'charge',1,0,true),antlers:skill(2.3,6.8,26,'front'),tremor:skill(2.8,8,30,'self'),leap:skill(3.2,6,36,'target',2),roots:skill(2.4,4,25,'target'),resonance:skill(2.7,8,30,'front',2),wisps:skill(2.4,4.6,23,'target',2),tempest:skill(2.9,6.2,31,'target',2),ascend:skill(3.3,10,35,'self',3),wrath:skill(3.4,11,44,'self',3)}
} satisfies Record<BossKind,Record<string,Skill>>
export const moveList=(kind:BossKind)=>Object.keys(moves[kind])
export class Boss {
 readonly actor:Actor
 readonly maxHp:number
 readonly origin:Point
 phase=1;move='emerge';elapsed=0;time=0;duration=3.5;walking=false;stun=0;ai=true;preview=false;finished=false
 target:Point; yaw=0
 private hitApplied=false;private cursor=0;private phasePending=false;private armour=0;private start:Point
 constructor(readonly kind:BossKind,position:Point,hp=kind==='sentinel'?500:1000){
  this.maxHp=Math.max(1,Math.round(hp));this.origin={...position};this.target={...position};this.start={...position}
  const motion=new EnemyMotion('Barkbound',position.x,position.z)
  this.actor={id:-99,hp:this.maxHp,maxHp:this.maxHp,motion,y:position.y,radius:kind==='sentinel'?2.3:3.8,previous:{x:position.x,z:position.z},previousYaw:0,freeze:0,slow:0,root:0,fall:0,flash:0,buff:0,knockX:0,knockZ:0,ramHit:false,blocked:false,bossDamage:(n)=>this.damage(n)}
 }
 get hp(){return this.actor.hp}
 get p(){return {x:this.actor.motion.x,y:this.actor.y,z:this.actor.motion.z}}
 get progress(){return Math.min(1,this.elapsed/this.duration)}
 get data():Skill|undefined{return (moves[this.kind] as Record<string,Skill>)[this.move]}
 get vulnerable(){return this.move==='stuck'}
 get warning(){const d=this.data;if(!d||!d.damage||this.hitApplied||this.preview)return undefined;return {x:this.target.x,y:this.target.y,z:this.target.z,radius:d.radius,progress:this.progress/.55,shape:d.shape,yaw:this.yaw}}
 damage(n:number){
  if(this.preview||this.hp<=0||this.move==='emerge'||this.move==='transform')return 0
  const before=this.hp,threshold=this.kind==='sentinel'?(this.phase===1?.5:0):this.phase===1?.65:this.phase===2?.3:0
  const floor=Math.ceil(this.maxHp*threshold)
  this.actor.hp=Math.max(floor,before-Math.max(1,Math.round(n*(this.vulnerable?1.4:this.armour>0?.6:1))))
  if(this.hp<=0)this.begin('defeat',3.2)
  else if(threshold&&this.hp===floor&&!this.phasePending){this.phase++;this.phasePending=true;this.begin('transform',2.8)}
  return before-this.hp
 }
 private begin(move:string,duration:number){this.move=move;this.duration=duration;this.elapsed=0;this.walking=false;this.hitApplied=false;this.start=this.p}
 forcePhase(phase:number){this.phase=Math.max(1,Math.min(this.kind==='sentinel'?2:3,phase));this.actor.hp=Math.ceil(this.maxHp*(this.phase===1?1:this.phase===2?(this.kind==='sentinel'?.5:.65):.3));this.phasePending=true;this.preview=true;this.begin('transform',2.8)}
 demonstrate(move:string){if(!moveList(this.kind).includes(move)&&!['emerge','idle','stuck','transform','defeat'].includes(move))return;this.preview=true;this.begin(move,(moves[this.kind] as Record<string,Skill>)[move]?.duration??3)}
 private setPosition(x:number,z:number,ground:(x:number,z:number)=>number){
  const r=this.kind==='sentinel'?12:28,dx=x-this.origin.x,dz=z-this.origin.z,d=Math.hypot(dx,dz),k=d>r?r/d:1
  this.actor.motion.x=this.origin.x+dx*k;this.actor.motion.z=this.origin.z+dz*k;this.actor.y=ground(this.actor.motion.x,this.actor.motion.z)
 }
 step(dt:number,player:Point,ground:(x:number,z:number)=>number,damage:(n:number,src:Point,root:number)=>void){
  this.time+=dt;this.elapsed+=dt;this.stun=Math.max(0,this.stun-dt);this.armour=Math.max(0,this.armour-dt)
  if(this.finished)return
  const p=this.p,d=Math.hypot(player.x-p.x,player.z-p.z)
  if(this.move==='defeat'){if(this.progress===1){if(this.preview){this.preview=false;this.begin('idle',1)}else this.finished=true}return}
  if(this.move==='idle'&&this.ai&&!this.preview){
   const angle=Math.atan2(player.x-p.x,player.z-p.z)
   this.yaw+=Math.atan2(Math.sin(angle-this.yaw),Math.cos(angle-this.yaw))*Math.min(1,dt*4)
   if(d>this.actor.radius+4){this.walking=true;const speed=(this.kind==='sentinel'?2.1:3.3)+(this.phase-1)*1.1
    this.setPosition(p.x+Math.sin(angle)*speed*dt,p.z+Math.cos(angle)*speed*dt,ground)}
   if(this.elapsed>=this.duration){const keys=moveList(this.kind).filter(k=>(moves[this.kind] as Record<string,Skill>)[k]!.phase<=this.phase)
    const move=keys[this.cursor++%keys.length]!,a=(moves[this.kind] as Record<string,Skill>)[move]!
    this.yaw=angle;this.begin(move,a.duration)
    const reach=this.actor.radius+1.5
    this.target=a.shape==='self'?p:a.shape==='front'?{x:p.x+Math.sin(angle)*reach,y:p.y,z:p.z+Math.cos(angle)*reach}:a.shape==='charge'?{x:p.x+Math.sin(angle)*Math.min(d+4,19),y:p.y,z:p.z+Math.cos(angle)*Math.min(d+4,19)}:{...player}
    this.target.y=ground(this.target.x,this.target.z)
   }return
  }
  const a=this.data
  if(a&&!this.preview){
   if((a.shape==='charge'||this.move==='leap')&&this.progress>=.28&&this.progress<=.56){
    const f=Math.min(1,(this.progress-.28)/.27)
    this.setPosition(this.start.x+(this.target.x-this.start.x)*f,this.start.z+(this.target.z-this.start.z)*f,ground)
   }
   if(!this.hitApplied&&this.progress>=.55){
    this.hitApplied=true;if(this.move==='armour')this.armour=5
    let distance=Math.hypot(player.x-this.target.x,player.z-this.target.z)
    if(a.shape==='charge'){
     const x=this.target.x-this.start.x,z=this.target.z-this.start.z,f=Math.max(0,Math.min(1,((player.x-this.start.x)*x+(player.z-this.start.z)*z)/(x*x+z*z||1)))
     distance=Math.hypot(player.x-this.start.x-x*f,player.z-this.start.z-z*f)
    }
    if(a.damage&&distance<=a.radius&&Math.abs(player.y-ground(player.x,player.z))<1.3)damage(a.damage,this.p,a.root??0)
   }
  }
  if(this.progress>=1){
   if(this.move==='transform')this.phasePending=false
   if(this.preview){this.preview=false;this.begin('idle',1.4)}
   else if(a?.stuck)this.begin('stuck',2.3)
   else this.begin('idle',this.kind==='sentinel'?1.5:1.35)
  }
 }
}
