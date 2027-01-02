import {EnemyMotion} from './enemy-behavior'
import type {Actor} from './swarm'
export const crystalSites=Array.from({length:6},(_,i)=>({x:24*Math.sin((i+.5)*Math.PI/3),z:24*Math.cos((i+.5)*Math.PI/3)}))
export type BossKind='sentinel'|'beast'
export const campaignBossHP={sentinel:950,beast:1800} as const
// Permanent mastery raises the challenge gently without cancelling temporary build rewards.
export function campaignHealth(kind:BossKind,mastery:number){
 return Math.round(campaignBossHP[kind]*(1+1.8*Math.max(0,Math.min(1,(mastery-1)/49))))
}
export const phaseCount={sentinel:2,beast:3} as const
export const moveTitles:Record<string,string>={emerge:'Awakening',idle:'Approaching',transform:'Phase transition',defeat:'Defeated',stuck:'Recovery opening',slam:'Heavy slam',vine:'Grasping vines',roots:'Root eruption',leap:'Leaping strike',sweep:'Branch sweep',forest:'Forest eruption',armour:'Bark armour',fury:'Sentinel fury',charge:'Antler charge',antlers:'Antler sweep',tremor:'Ground tremor',resonance:'Resonance',wisps:'Forest wisps',tempest:'Tempest',ascend:'Ancient ascension',wrath:'Final wrath'}
const rotations={
 sentinel:[['slam','vine','sweep','roots'],['leap','forest','fury','armour','sweep','roots','slam','vine']],
 beast:[['charge','antlers','tremor','roots'],['resonance','leap','wisps','tempest','charge','antlers','roots','tremor'],['ascend','wrath','charge','tempest','leap','resonance','antlers','wisps','tremor','roots']]
} as const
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
 roamingClear?:(x:number,z:number,y:number)=>boolean
 chargeReachable?:(from:Point,to:Point)=>boolean
 readonly actor:Actor
 readonly maxHp:number
 readonly origin:Point
 phase=1;move='emerge';elapsed=0;time=0;duration=3.5;walking=false;stun=0;ai=true;preview=false;finished=false
 target:Point; yaw=0
 private hitApplied=false;private cursor=0;private rangedCursor=0;private rotationPhase=1;private connected=false;private phasePending=false;private armour=0;private start:Point
 constructor(readonly kind:BossKind,position:Point,hp=kind==='sentinel'?500:1000,readonly campaign=false){
  this.maxHp=Math.max(1,Math.round(hp));this.origin={...position};this.target={...position};this.start={...position}
  const motion=new EnemyMotion('Barkbound',position.x,position.z)
  this.actor={id:-99,hp:this.maxHp,maxHp:this.maxHp,motion,y:position.y,radius:kind==='sentinel'?2.3:3.8,previous:{x:position.x,z:position.z},previousYaw:0,freeze:0,slow:0,root:0,fall:0,flash:0,buff:0,knockX:0,knockZ:0,ramHit:false,blocked:false,bossDamage:(n)=>this.damage(n)}
 }
 get hp(){return this.actor.hp}
 get title(){return moveTitles[this.move]??this.move}
 get phases(){return phaseCount[this.kind]}
 get armoured(){return this.armour>0}
 restorePhase(phase:number,hp:number){
  this.phase=Math.max(1,Math.min(this.phases,phase))
  this.actor.hp=Math.max(1,Math.min(this.maxHp,Math.round(hp)))
  this.rotationPhase=this.phase;this.rangedCursor=this.cursor=0
 }
 get p(){return {x:this.actor.motion.x,y:this.actor.y,z:this.actor.motion.z}}
 get progress(){return Math.min(1,this.elapsed/this.duration)}
 get data():Skill|undefined{return (moves[this.kind] as Record<string,Skill>)[this.move]}
 get vulnerable(){return this.move==='stuck'}
 get warning(){const d=this.data;if(!d||!d.damage||(d.shape==='charge'?this.progress>=.55:this.hitApplied)||this.preview)return undefined;return {x:this.target.x,y:this.target.y,z:this.target.z,radius:d.radius,progress:this.progress/.55,shape:d.shape,yaw:this.yaw}}
 damage(n:number){
  if(this.preview||this.hp<=0||this.move==='emerge'||this.move==='transform')return 0
  const before=this.hp,threshold=this.kind==='sentinel'?(this.phase===1?.5:0):this.phase===1?.65:this.phase===2?.3:0
  const floor=Math.ceil(this.maxHp*threshold)
  this.actor.hp=Math.max(floor,before-Math.max(1,Math.round(n*(this.vulnerable?1.4:this.armour>0?.6:1))))
  if(this.hp<=0)this.begin('defeat',3.2)
  else if(threshold&&this.hp===floor&&!this.phasePending){this.phase++;this.rotationPhase=this.phase;this.rangedCursor=this.cursor=0;this.armour=0;this.phasePending=true;this.begin('transform',2.8)}
  return before-this.hp
 }
 private begin(move:string,duration:number){this.move=move;this.duration=duration;this.elapsed=0;this.walking=false;this.hitApplied=false;this.connected=false;this.start=this.p}
 forcePhase(phase:number){this.phase=Math.max(1,Math.min(this.kind==='sentinel'?2:3,phase));this.actor.hp=Math.ceil(this.maxHp*(this.phase===1?1:this.phase===2?(this.kind==='sentinel'?.5:.65):.3));this.phasePending=true;this.preview=true;this.begin('transform',2.8)}
 demonstrate(move:string){if(!moveList(this.kind).includes(move)&&!['emerge','idle','stuck','transform','defeat'].includes(move))return;this.preview=true;this.begin(move,(moves[this.kind] as Record<string,Skill>)[move]?.duration??3)}
 private setPosition(x:number,z:number,ground:(x:number,z:number)=>number){
  const r=this.roamingClear?Infinity:this.kind==='sentinel'?12:28,dx=x-this.origin.x,dz=z-this.origin.z,d=Math.hypot(dx,dz),k=d>r?r/d:1
  if(this.roamingClear&&!this.roamingClear(x,z,this.actor.y))return
  this.actor.motion.x=this.origin.x+dx*k;this.actor.motion.z=this.origin.z+dz*k;this.actor.y=ground(this.actor.motion.x,this.actor.motion.z)
 }
 step(dt:number,player:Point,ground:(x:number,z:number)=>number,damage:(n:number,src:Point,root:number)=>boolean|void){
  this.time+=dt;this.elapsed+=dt;this.stun=Math.max(0,this.stun-dt);this.armour=Math.max(0,this.armour-dt)
  if(this.finished)return
  const p=this.p,d=Math.hypot(player.x-p.x,player.z-p.z)
  if(this.move==='defeat'){if(this.progress===1){if(this.preview){this.preview=false;this.begin('idle',1)}else this.finished=true}return}
  if(this.move==='idle'&&this.ai&&!this.preview){
   const angle=Math.atan2(player.x-p.x,player.z-p.z)
   this.yaw+=Math.atan2(Math.sin(angle-this.yaw),Math.cos(angle-this.yaw))*Math.min(1,dt*4)
   if(d>this.actor.radius+3.1){this.walking=true;const speed=(this.kind==='sentinel'?2.1:3.3)+(this.phase-1)*1.1+(this.campaign?.7:0)
    this.setPosition(p.x+Math.sin(angle)*speed*dt,p.z+Math.cos(angle)*speed*dt,ground)}
   if(this.elapsed>=this.duration){
    if(this.rotationPhase!==this.phase){this.rotationPhase=this.phase;this.rangedCursor=this.cursor=0}
    const keys=rotations[this.kind][this.phase-1]!
    const map=moves[this.kind] as Record<string,Skill>
    let move=keys[this.cursor%keys.length]!,a=map[move]!
    // Do not spend close-range swings into empty space. Preserve the sequence,
    // pursuing until the current attack can actually threaten the player.
    const limit=a.shape==='front'?this.actor.radius+1.5+a.radius-.8:a.shape==='self'&&a.damage?a.radius+.5:a.shape==='charge'?22:a.shape==='target'?18:Infinity
    const unreachableLeap=move==='leap'&&Math.hypot(player.x-this.origin.x,player.z-this.origin.z)>(this.kind==='sentinel'?12:28)+a.radius
    if(this.campaign&&(d>limit||unreachableLeap)){
     if(this.elapsed<this.duration+.65||d>24)return
     // Keep the pending melee move for the player's return, but vary ranged pressure
     // without targeting a leap beyond the boss's movement boundary.
     const spells=keys.filter(k=>k!=='leap'&&map[k]!.shape==='target')
     if(!spells.length)return
     move=spells[this.rangedCursor++%spells.length]!;a=map[move]!
    }else this.cursor++
    this.yaw=angle;this.begin(move,a.duration)
    const reach=this.actor.radius+1.5
    this.target=a.shape==='self'?p:a.shape==='front'?{x:p.x+Math.sin(angle)*reach,y:p.y,z:p.z+Math.cos(angle)*reach}:a.shape==='charge'?{x:p.x+Math.sin(angle)*Math.min(d+4,19),y:p.y,z:p.z+Math.cos(angle)*Math.min(d+4,19)}:{...player}
    if(a.shape==='charge'||move==='leap'){
     const max=this.roamingClear?Infinity:this.kind==='sentinel'?12:28,dx=this.target.x-this.origin.x,dz=this.target.z-this.origin.z,length=Math.hypot(dx,dz)
     if(length>max){this.target.x=this.origin.x+dx*max/length;this.target.z=this.origin.z+dz*max/length}
    }
    // Clip the warning and the damage segment together. Checking only the
    // animated position lets a charge resume on the far side of a building.
    if(a.shape==='charge'&&this.roamingClear){
     const dx=this.target.x-p.x,dz=this.target.z-p.z
     const samples=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.25))
     let y=p.y
     for(let i=1;i<=samples;i++){
      const x=p.x+dx*i/samples,z=p.z+dz*i/samples
      if(!this.roamingClear(x,z,y)){
       this.target.x=p.x+dx*(i-1)/samples
       this.target.z=p.z+dz*(i-1)/samples
       break
      }
      y=ground(x,z)
     }
    }
    this.target.y=ground(this.target.x,this.target.z)
   }return
  }
  const a=this.data
  if(a&&!this.preview){
   if(this.campaign&&this.progress<.22&&['vine','roots','forest','wisps','tempest'].includes(this.move)){
    const follow=1-Math.exp(-dt*9)
    this.target.x+=(player.x-this.target.x)*follow;this.target.z+=(player.z-this.target.z)*follow
    this.target.y=ground(this.target.x,this.target.z)
   }
   const moving=a.shape==='charge'||this.move==='leap'
   const before=this.p
   if(moving&&this.progress>=.28&&this.elapsed-dt<=this.duration*.55){
    const f=Math.max(0,Math.min(1,(this.progress-.28)/.27))
    this.setPosition(this.start.x+(this.target.x-this.start.x)*f,this.start.z+(this.target.z-this.start.z)*f,ground)
   }
   const phaseDamage=Math.round(a.damage*(this.campaign?1+.10*(this.phase-1):1))
   const grounded=Math.abs(player.y-ground(player.x,player.z))<1.3
   if(a.shape==='charge'&&!this.hitApplied&&this.progress>=.28&&this.elapsed-dt<=this.duration*.55){
    // Contact belongs to the current swept segment, never the lane behind the boss.
    const now=this.p,x=now.x-before.x,z=now.z-before.z
    const f=Math.max(0,Math.min(1,((player.x-before.x)*x+(player.z-before.z)*z)/(x*x+z*z||1)))
    const cx=before.x+x*f,cz=before.z+z*f
    if(grounded&&Math.hypot(player.x-cx,player.z-cz)<=a.radius&&(!this.chargeReachable||this.chargeReachable({x:cx,y:ground(cx,cz),z:cz},player))){
     this.hitApplied=true;this.connected=damage(phaseDamage,{x:cx,y:ground(cx,cz),z:cz},a.root??0)!==false
    }
   }else if(a.shape!=='charge'&&!this.hitApplied&&this.progress>=.55){
    this.hitApplied=true;if(this.move==='armour')this.armour=5
    const distance=Math.hypot(player.x-this.target.x,player.z-this.target.z)
    if(a.damage&&distance<=a.radius&&grounded){this.connected=damage(phaseDamage,this.p,a.root??0)!==false}
   }
  }
  if(this.progress>=1){
   if(this.move==='transform')this.phasePending=false
   if(this.preview){this.preview=false;this.begin('idle',1.4)}
   else if(a?.stuck)this.begin('stuck',this.campaign?(this.connected?1.35:2.05):2.3)
   else this.begin('idle',this.campaign?(this.phase===1?1.05:.72):this.kind==='sentinel'?1.5:1.35)
  }
 }
}
