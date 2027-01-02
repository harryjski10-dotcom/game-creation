import {Reel} from './reel'
import {weapons,choice,masteryHealth} from './expansion'
import {characters,playable,type CharacterId} from './characters'
import type {Relic} from './relics'
import {Magic} from './magic'
import {Progression} from './progression'
import type {Intent,Movement} from './movement'
import type {Actor,Swarm} from './swarm'
import {ENEMY_STATS,MAX_HP,MAX_PROJECTILES,MAX_HAZARDS,MAX_EFFECTS,SHIELD_COOLDOWN} from './combat-data'
type Point={x:number,y:number,z:number}
export type EffectKind='gust'|'tempest'|'thrust'|'release'|'slash'|'shield'|'hit'|'defeat'|'hurt'|'block'|'slam'|'rally'|'ram'
export type Effect={kind:EffectKind,x:number,y:number,z:number,yaw:number,radius:number,life:number,total:number,amount:number}
export type Projectile=Point&{vx:number,vy?:number,vz:number,life:number,damage:number,previous:Point}
export type PlayerProjectile=Projectile&{giant?:boolean,fragment?:boolean,green?:boolean,spent?:Actor,split?:boolean,critical?:boolean,age:number,beat:number,colour:string,kind:'magic'|'ranged',vy:number}
export type Hazard=Point&{radius:number,life:number,tick:number,damage:number}
const dot=(dx:number,dz:number,yaw:number)=>dx*Math.sin(yaw)+dz*Math.cos(yaw)
const near=(a:Point,b:Point,r:number,h=1.25)=>Math.abs(a.y-b.y)<=h&&Math.hypot(a.x-b.x,a.z-b.z)<=r
const actorPoint=(a:Actor,y=.7)=>({x:a.motion.x,y:a.y+y,z:a.motion.z})
function swept(a:Point,b:Point,p:Point,r:number){
 const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz,t=len?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/len)):0
 return near({x:a.x+dx*t,y:a.y+(b.y-a.y)*t,z:a.z+dz*t},p,r,.85)
}
/** Fixed-tick combat. No render objects, DOM or timers are used by simulation. */
import {Signature} from './signature'
import {equippedAt} from './mastery-arts'
import {Attunement} from './talents'
const forgedSpecs=weapons.map((weapon,index)=>({...characters.Runesmith,weapon:weapon.name,range:weapon.reach,
 attackHit:[.15,.12,.19,.13,.105,.21,.26,.22][index]!,attackMove:[.75,.9,.65,.87,.94,.62,.38,.5][index]!}))
export class Combat {
 character:CharacterId='Ironclad'
 get spec(){return this.smith?forgedSpecs[this.weaponIndex]!:characters[this.character]}
 get monk(){return this.character==='Windstrider'}
 previewSkin?:number
 reel=new Reel()
 nextWake=0
 weaponIndex=0;forgeTime=0;previousWeapon=0;echoTime=0;guardAge=0;strikes=0;casts=0
 get weapon(){return weapons[this.weaponIndex]!}
 get smith(){return this.character==="Runesmith"}
 get alternate(){return this.run.masteryLevel>=50&&choice(this.character,"R")===1}
 forge(index:number){if(!this.smith||this.forgeTime||index===this.weaponIndex||!weapons[index]||this.run.level<weapons[index]!.level)return false;this.previousWeapon=this.weaponIndex;this.weaponIndex=index;this.forgeTime=.75;this.echoTime=this.run.masteryLevel>=45?6:0;this.swingTime=-1;this.combo=0;return true}
 get attackRange(){return this.smith?this.weapon.reach:this.spec.range}
 get tempestDamage(){return Math.round(61*this.strength*(1+.15*this.run.ranks.power))}
 vaulting=false
 tempest=false
 tempestCooldown=0
 private guardAttack=false
 private clearWind(){
  this.vaulting=this.tempest=this.guardAttack=false;this.tempestCooldown=0
 }
 readonly signature=new Signature()
 get raging(){return this.character==="Bloodforged"&&!this.signature.alternate&&this.signature.time>0}
 get spinning(){
  if(!this.swinging)return false
  if(this.monk&&this.combo===2&&this.has(1))return true
  if(this.smith&&this.combo===0&&[1,2,5,7].includes(this.weaponIndex))return true
  if(!this.has(3))return false
  return this.combo===(['Rootkeeper','Runegolem','Runesmith'].includes(this.character)?2:0)&&['Ironclad','Bloodforged','Runegolem','Rootkeeper','Runesmith','Frostweaver','Rift Rider','Windstrider'].includes(this.character)
 }
 get evolved(){return this.run.masteryLevel>=30}
 has(i:number){return equippedAt(this.run.masteryLevel,i,this.attunement.excluded)}
 get attackRate(){return (this.smith?this.weapon.speed:1)*(this.raging?1.45:1)*(this.character==='Ironclad'?1:this.spec.rate/100)*(1+.035*Math.floor(this.run.masteryLevel/5))*(this.character==="Thornwalker"&&this.has(0)?1.22:this.run.masteryLevel>=17?1.09:1)}
 get heavy(){return this.combo===0&&(this.has(1)&&(this.character==='Runegolem'||this.smith&&[0,6,7].includes(this.weaponIndex))||this.has(4)&&['Bloodforged','Rootkeeper'].includes(this.character))}
 socket?:(beat:number)=>Point|undefined
 contact?:()=>Point|undefined
 impactTime=0
 private chainUntil=0
 private freezeFrames=0
 private echo?:{delay:number,at:Point,damage:number}
 private shots:PlayerProjectile[]=[]
 private launch(data:PlayerProjectile){
  const shot=this.shots.pop()
  this.playerProjectiles.push(shot?Object.assign(shot,{spent:undefined,split:false,giant:false,fragment:false,green:false,critical:false},data):data)
 }
 private expire(index:number){
  const shot=this.playerProjectiles.splice(index,1)[0]!
  shot.spent=undefined
  this.shots.push(shot)
 }
 private burst(p:Point,s:Swarm|undefined,r:number,power:number){
  const id=this.character
  this.effect('slam',p,r,.54,0,2)
  this.impactTime=.16
  if(this.spec.kind==='melee')this.freezeFrames=.038
  if(!s)return
  for(const a of s.actors){
   if(a.hp<=0||!near(p,actorPoint(a,.45),r+a.radius,2)||!s.lineClear({...p,y:p.y+.65},actorPoint(a,.8)))continue
   if(!a.bossDamage){
    if(id==='Rootkeeper'||id==='Thornwalker')a.root=1.7
    if(id==='Frostweaver')a.freeze=1.45
   }
   if(this.evolved&&id==='Gravecaller')this.hp=Math.min(this.maxHP,this.hp+2)
   this.hit(a,power,this.character==='Gravecaller'?-7:10,p,true)
  }
 }
 selectCharacter(id:CharacterId){if(!playable(id))return false;this.character=id;this.clearWind();this.baseHP=this.spec.hp;this.hp=this.maxHP;this.swingTime=-1;this.combo=0;this.cooldown=0;this.guard=0;this.blocking=false;this.blockBlend=this.blockImpact=this.hurtPose=this.shieldPose=0;this.attackBuffer=0;this.clearThreats();return true}
 private get innateDamage(){return this.character==='Ironclad'?32:32*this.spec.damage/115*(this.smith?this.weapon.power*(this.run.masteryLevel>=35?1.18:1):1)}
 private get abilityDamage(){return this.spec.innate.damage}
 style:'balanced'|'blade'|'ward'='balanced'
 path:'none'|'fortress'|'warlord'='none'
 get swordDamage(){return Math.round(this.innateDamage*this.strength*(1+.15*this.run.ranks.power))}
 get shieldDamage(){return Math.round(this.abilityDamage*this.strength*(1+.15*this.run.ranks.power))}
 get strength(){return (this.raging?1.35:1)*(this.run.masteryLevel>=3?1.05:1)*(this.run.masteryLevel>=23?1.09:1)*(1+.009*(this.run.masteryLevel-1))*(this.style==='blade'?1.1:1)}
 attunement=new Attunement()
 readonly magic=new Magic()
 get paused(){return this.run.paused||this.magic.offers.length>0}
 readonly run=new Progression()
 private healing=0
 baseHP=MAX_HP
 invincible=false
 damageMultiplier=1
 get maxHP(){return this.baseHP+masteryHealth(this.run.masteryLevel)+30*this.run.ranks.life+(this.magic.owned.has("universal.vitality")?40:0)}
 preview(selected:readonly Relic[]){
  const before=this.maxHP
  this.magic.preview(selected)
  this.hp=Math.min(this.maxHP,this.hp+Math.max(0,this.maxHP-before))
 }
 choose(index:number){
  if(this.magic.offers.length){
   const before=this.maxHP;this.magic.choose(index);this.hp+=this.maxHP-before
   return
  }
  const reward=this.run.choose(index)
  if(reward==='life')this.hp+=30
  if(reward&&this.run.interval===3)this.magic.draft()
 }
 hp=MAX_HP; kills=0; dealt=0; elapsed=0
 cooldown=0; guard=0; hurt=0; shieldPose=0
 autoAttack=true;blocking=false;blockBlend=0;blockImpact=0;hurtPose=0;combo=0;private attackBuffer=0
 swingTime=-1; swingYaw=0; swingDirection=1; swingCharged=false
 readonly projectiles:Projectile[]=[]
 readonly playerProjectiles:PlayerProjectile[]=[]
 readonly hazards:Hazard[]=[]
 readonly effects:Effect[]=[]
 get defeated(){return this.hp<=0}
 get swinging(){return this.swingTime>=0}
 get comboCount(){return this.monk&&this.has(3)||this.character==='Ironclad'&&this.has(3)?5:this.run.masteryLevel>=10?4:this.has(0)?3:2}
 get swingProgress(){return this.swinging?Math.min(1,this.swingTime/this.spec.attackEnd):0}
 reset(){this.reel=new Reel();this.nextWake=this.weaponIndex=this.forgeTime=this.echoTime=this.casts=this.strikes=this.guardAge=0;this.signature.reset();this.echo=undefined;this.freezeFrames=this.chainUntil=this.impactTime=0;this.attunement=new Attunement();this.clearWind();this.path='none';this.style='balanced';this.baseHP=this.spec.hp;this.invincible=false;this.damageMultiplier=1;this.magic.reset();this.run.reset();this.healing=0;this.hp=this.baseHP;this.kills=this.dealt=this.elapsed=this.cooldown=this.guard=this.hurt=this.shieldPose=0;this.swingTime=-1;this.swingYaw=0;this.swingDirection=1;this.swingCharged=false;this.blocking=false;this.blockBlend=this.blockImpact=this.hurtPose=this.combo=this.attackBuffer=0;this.clearThreats()}
 clearThreats(){this.reel.clear();this.signature.zones=[];this.signature.units=[];this.signature.converts=[];this.signature.impacts=[];this.signature.time=0;this.echo=undefined;while(this.playerProjectiles.length)this.expire(this.playerProjectiles.length-1);this.projectiles.length=this.hazards.length=this.effects.length=0}
 private effect(kind:EffectKind,p:Point,radius:number,total:number,yaw=0,amount=0){
  if(this.effects.length>=MAX_EFFECTS){
   const expendable=this.effects.findIndex(e=>e.kind==='hit'||e.kind==='defeat')
   if(expendable>=0)this.effects.splice(expendable,1)
   else if(kind==='hit'||kind==='defeat')return
   else this.effects.shift()
  }
  this.effects.push({kind,...p,radius,life:total,total,yaw,amount})
 }
 private hit(a:Actor,amount:number,knock:number,from:Point,interrupt=false,critical=false){
  if(a.hp<=0||a.friendly)return
  if(this.raging)this.hp=Math.min(this.maxHP,this.hp+2)
  const previous=this.attunement.ready
  amount+=this.attunement.trigger(this,a)
  if(previous!==this.attunement.ready){
   if(this.character==='Rift Rider'||this.character==='Runegolem')knock+=6
   this.effect('shield',from,.8,.2)
  }
  if(a.bossDamage){const damage=a.bossDamage(Math.round(amount*this.strength*(1+.15*this.run.ranks.power)*this.damageMultiplier));this.dealt+=damage;if(damage)this.effect("hit",actorPoint(a,1.6),a.radius,.46,critical?1:0,damage);return}
  const damage=Math.min(a.hp,Math.round(amount*this.strength*(1+.15*this.run.ranks.power)));a.hp-=damage;this.dealt+=damage;a.flash=.16
  const x=a.motion.x-from.x,z=a.motion.z-from.z,d=Math.hypot(x,z)||1
  a.knockX+=x/d*knock;a.knockZ+=z/d*knock
  if(interrupt&&a.hp>0)a.motion.interrupt()
  this.effect(a.hp<=0?'defeat':'hit',actorPoint(a,1.2),a.radius,.46,critical?1:0,damage)
  if(a.hp<=0){if(this.raging&&this.run.masteryLevel>=45)this.signature.time=Math.min(15,this.signature.time+.65);if(this.character==="Gravecaller"&&this.has(1))this.hp=Math.min(this.maxHP,this.hp+4);this.kills++;this.run.drop(a.motion.kind,a.motion.x,a.y,a.motion.z);a.motion.interrupt();this.effect('defeat',actorPoint(a,.12),a.radius*1.6,.38)}
  // Visibility and collision were already checked by the attack. Removal is
  // deferred until all targets have been evaluated.
 }
 // Accept guard during the recovery tail, never before the attack releases.
 // Shared pre-impact check also lets a newly pressed guard catch a boss strike this tick.
 prepareGuard(m:Movement,input:{block?:boolean}){
  const eligible=!!input.block&&!this.vaulting&&!m.traversal?.plunge&&!m.traversal?.blast&&m.dashRemaining<=0&&this.shieldPose<=0
  if(eligible&&this.swinging&&!this.tempest&&this.swingTime>=this.spec.attackHit+.08){
   this.swingTime=-1;this.freezeFrames=0;this.attackBuffer=0
  }
  this.blocking=eligible&&!this.swinging
  if(!this.blocking)this.guardAge=0
 }
 bossStrike(m:Movement,amount:number,source:Point,direct=false){
  // Boss weapon blows require an active guard. Ground effects still demand movement.
  const hp=this.hp
  this.damage(m,amount,source,4,direct&&this.blocking)
  return this.hp<hp
 }
 private damage(m:Movement,amount:number,source:Point,push=0,frontal=true,window=.36){
  if(this.invincible||this.defeated||this.hurt>0||m.dashRemaining>0)return
  const p=m.position,dx=source.x-p.x,dz=source.z-p.z,d=Math.hypot(dx,dz)||1
  const facing=this.swinging?this.swingYaw:m.facing
  if(this.character!=='Ironclad')amount=Math.max(1,Math.round(amount*100/this.spec.defence))
  const blocked=frontal&&(this.character==='Ironclad'||this.blocking)&&dot(dx,dz,facing)/d>.45
  if(this.signature.alternate&&this.signature.time>0&&this.character==='Runegolem')amount=Math.ceil(amount*.6)
  if(blocked&&this.character==='Ironclad'&&this.blocking&&this.guardAge<.22&&this.run.masteryLevel>=45)this.signature.impacts.push({at:{...source},delay:.08,arrow:false})
  if(blocked){
   const braced=this.character==='Ironclad'&&this.blocking
   const fraction=braced?(this.path==='fortress'?.16:.25):this.monk?.32:this.path==='fortress'?.3:.55
   this.blockImpact=.23
   amount=Math.max(1,Math.ceil(amount*fraction))
   if(this.blocking)push*=braced?.25:.5
   this.guard=Math.min(3,this.guard+1)
  }
  if(this.magic.absorb()){this.effect('shield',p,1.5,.36);this.hurt=.3;return}
  if(this.magic.owned.has('universal.iron'))amount=Math.max(1,Math.round(amount*.8))
  this.hp=Math.max(0,this.hp-amount);this.hurt=window;if(!blocked)this.hurtPose=.28
  if(push)m.applyKnockback(-dx/d*push,-dz/d*push)
  this.effect(blocked?'block':'hurt',{x:p.x,y:p.y+1.5,z:p.z},.8,.55,0,amount)
 }
 private canTouch(s:Swarm,a:Actor,p:Point,range:number,arc=-1){
  const origin=actorPoint(a,.7),dx=p.x-origin.x,dz=p.z-origin.z,d=Math.hypot(dx,dz)
  return near(origin,p,range+.44,1.05)&&(d<.01||dot(dx,dz,a.motion.yaw)/d>=arc)&&s.lineClear(origin,p)
 }
 private closest(s:Swarm,m:Movement):Actor|undefined{
  const p=m.position,range=this.monk&&this.has(0)&&this.combo===2?3.45:this.attackRange;let best:Actor|undefined,distance=Infinity
  for(const a of s.actors){
   if(a.hp<=0)continue
   const d=Math.hypot(a.motion.x-p.x,a.motion.z-p.z)
   if(d<=range+a.radius&&d<distance&&near(actorPoint(a,.65),{...p,y:p.y+.8},range+a.radius,1.05)&&s.lineClear({...p,y:p.y+.85},actorPoint(a,.75))){best=a;distance=d}
  }
  return best
 }
 private fire(m:Movement,s?:Swarm){
  if(this.playerProjectiles.length>=MAX_PROJECTILES)return
  const p=m.position,yaw=this.swingYaw,v=this.spec.projectileSpeed
  const bow=this.character==="Thornwalker",reach=bow?.78:.45
  const {x,y,z}=this.socket?.(this.combo)??{x:p.x+Math.sin(yaw)*reach,z:p.z+Math.cos(yaw)*reach,y:p.y+(bow?1.43:1.05)}
  const target=s?this.closest(s,m):undefined
  const aim=target?actorPoint(target,.85):undefined,d=aim?Math.hypot(aim.x-x,aim.z-z):0
  const aligned=aim&&d>.1&&dot(aim.x-p.x,aim.z-p.z,yaw)>0
  const vy=aligned?Math.max(-v*.25,Math.min(v*.25,(aim.y-y)*v/d)):0
  const critical=Math.random()<this.spec.crit/100
  const id=this.character,fin=this.combo===0
  const green=id==='Gravecaller'&&this.has(4)&&++this.signature.shots%5===0
  const ring=id==='Frostweaver'&&this.spinning
  const level=this.run.masteryLevel
  const giant=id==='Embermage'&&level>=45&&++this.casts%5===0
  const count=level>=40&&fin&&id==='Thornwalker'?7:level>=40&&fin&&id==='Scrapling'?12:level>=40&&!ring&&id==='Frostweaver'?5:green?1:ring?12:fin&&this.has(4)&&id!=='Gravecaller'?(id==='Thornwalker'||id==='Scrapling'?5:3):
    id==='Thornwalker'&&this.has(1)&&this.combo===2?2:
    id==='Embermage'&&this.has(0)&&++this.signature.shots%3===0?2:
    this.has(0)&&id==='Scrapling'?3:
    this.has(4)&&id==='Frostweaver'&&this.combo===2?3:this.has(0)&&['Gravecaller','Frostweaver'].includes(id)&&this.combo===1?2:1
  if(id==='Rift Rider'&&this.spinning)this.burst(m.position,s,3.4,37)
  const momentum=this.character==='Rift Rider'&&this.has(0)?1+Math.min(.6,Math.hypot(m.velocity.x,m.velocity.z)*.05):1
  const damage=(giant?3:1)*momentum*this.innateDamage*(this.swingCharged?1.4:1)*(critical?1.5:1)*(count>1?.74:1)*(this.combo===0?1.35:1)
  const heading=aligned?Math.atan2(aim.x-x,aim.z-z):yaw
  for(let i=0;i<count&&this.playerProjectiles.length<MAX_PROJECTILES;i++){
  const yaw=heading+(i-(count-1)/2)*(ring?Math.PI*2/count:id==='Scrapling'&&fin?.055:.115)
  this.launch({giant,green,critical,age:0,beat:this.combo,x,y,z,vx:Math.sin(yaw)*v,vz:Math.cos(yaw)*v,life:this.attackRange/v,damage,previous:{x,y,z},vy:ring?0:vy,colour:green?"#58ff96":this.spec.colour,kind:this.spec.kind==='ranged'?'ranged':'magic'})}
  if(giant)this.effect('release',{x,y,z},1.5,.45,yaw)
  if(id==='Rift Rider'&&level>=45&&momentum>1.4){
   for(const side of [-1,1])this.launch({age:0,beat:this.combo,x:x+side*Math.cos(heading),y,z:z-side*Math.sin(heading),vx:Math.sin(heading)*v,vz:Math.cos(heading)*v,life:this.attackRange/v,damage:damage*.5,previous:{x,y,z},vy,colour:this.spec.colour,kind:'magic'})
  }
  if(this.character==='Scrapling'||this.character==='Gravecaller'||this.character==='Frostweaver')this.effect('release',{x,y,z},.32,.16,yaw)
  if(this.swingCharged)this.guard=0
 }
 private advancePlayerProjectiles(dt:number,s?:Swarm){
  for(let i=this.playerProjectiles.length-1;i>=0;i--){
   const p=this.playerProjectiles[i]!,previous={x:p.x,y:p.y,z:p.z}
   p.age+=dt;p.previous=previous;p.life-=dt
   const id=this.character
   if(!p.green&&!p.split&&p.age>=.14&&this.has(3)&&p.beat===3&&['Embermage','Gravecaller'].includes(id)){
    p.split=true
    for(const side of [-1,1])if(this.playerProjectiles.length<MAX_PROJECTILES)
     this.launch({...p,vx:p.vx+side*.22*p.vz,vz:p.vz-side*.22*p.vx,damage:p.damage*.62})
   }
   if(id==='Gravecaller'&&p.beat===2&&this.has(0)&&s){
    const prey=s.actors.find(a=>a.hp>0&&near(p,actorPoint(a),6,3))
    if(prey){const angle=Math.atan2(prey.motion.x-p.x,prey.motion.z-p.z)
     p.vx=Math.sin(angle)*this.spec.projectileSpeed;p.vz=Math.cos(angle)*this.spec.projectileSpeed}
   }
   const level=this.run.masteryLevel
   if(id==='Embermage'&&level>=35&&!p.fragment&&Math.floor(p.age*8)!==Math.floor((p.age-dt)*8))this.signature.zone({x:p.x,y:s?.groundY(p.x,p.z)??p.y,z:p.z},'fire',1.6)
   const travel=Math.min(dt,Math.max(0,p.life+dt))
   p.x+=p.vx*travel;p.z+=p.vz*travel;p.y+=p.vy*travel
   let target:Actor|undefined,distance=Infinity
   if(s)for(const a of s.actors){
    if(a.hp<=0)continue
    const point=actorPoint(a,.85)
    if(a===p.spent||!swept(previous,p,point,a.radius+(p.giant?.6:.18))||!s.lineClear(previous,point))continue
    const d=Math.hypot(point.x-previous.x,point.z-previous.z)
    if(d<distance){target=a;distance=d}
   }
   if(target){
    if(p.green&&s){
     if(this.signature.convert(target,s,this)){this.effect('release',actorPoint(target),.9,.4);this.expire(i);continue}
     p.damage*=1.75
    }
    const pull=id==='Scrapling'&&p.beat===3&&this.has(3)
    this.hit(target,p.damage,pull?-14:p.kind==='magic'?2:1,previous,pull,!!p.critical)
    if(!p.fragment&&(id==='Scrapling'&&level>=35||id==='Embermage'&&level>=40)){
     for(const side of [-1,1])if(this.playerProjectiles.length<MAX_PROJECTILES){
      const q=Math.atan2(p.vx,p.vz)+side*.52
      this.launch({...p,giant:false,fragment:true,spent:target,split:true,life:.36,vx:Math.sin(q)*17,vz:Math.cos(q)*17,damage:p.damage*.46})
     }
    }
    if(id==='Thornwalker'&&level>=45&&p.beat===0)this.burst(p,s,5,p.damage*.7)
    if(id==='Frostweaver'&&this.has(1)&&!p.split&&p.beat===3){
     const heading=Math.atan2(p.vx,p.vz)
     for(const sign of [-1,1])if(this.playerProjectiles.length<MAX_PROJECTILES)
      this.launch({...p,spent:target,split:true,life:.25,vx:Math.sin(heading+sign*.55)*16,vz:Math.cos(heading+sign*.55)*16,damage:p.damage*.45})
    }
    if(this.evolved&&id==='Frostweaver'&&!target.bossDamage){
     if(target.freeze>0){
      this.burst(p,s,2.75,19)
      if(level>=45&&s)for(const next of s.actors)if(next!==target&&next.freeze>0&&near(p,actorPoint(next),4,2)){next.freeze=0;this.burst(actorPoint(next),s,3,28)}
     }
     target.freeze=Math.max(target.freeze,.65)
    }
    if(this.evolved&&id==='Embermage'&&p.beat===0)this.signature.zone({...p,y:s?.groundY(p.x,p.z)??p.y},'fire',2.5)
    if(this.evolved&&id==='Gravecaller')this.hp=Math.min(this.maxHP,this.hp+1)
    if(this.has(1)&&['Scrapling','Frostweaver','Embermage'].includes(id)||this.evolved&&p.beat===0)this.burst(p,s,this.evolved?3.6:2.15,p.damage*.48)
    if(!p.spent&&(this.has(id==='Thornwalker'?3:1)||this.evolved)&&p.life>0){
     if(id==='Thornwalker'&&level<35){p.spent=target;continue}
     if(id==='Rift Rider'||id==='Thornwalker'){
      const next=s?.actors.find(a=>a!==target&&a.hp>0&&near(p,actorPoint(a),8,2))
      if(next){const angle=Math.atan2(next.motion.x-p.x,next.motion.z-p.z)
       p.spent=target;p.life=this.evolved?.78:.5;p.vx=Math.sin(angle)*this.spec.projectileSpeed;p.vz=Math.cos(angle)*this.spec.projectileSpeed;continue}
     }
    }
    this.expire(i)
   }
   else if(p.life<=0||s&&!s.lineClear(previous,p))this.expire(i)
  }
 }
 private slash(m:Movement,s?:Swarm){
  const critical=Math.random()<this.spec.crit/100
  const p={...m.position,y:m.position.y+.8},base=this.character==='Ironclad'?(this.swingCharged?(this.path==='warlord'?63:45):32):this.innateDamage*(this.swingCharged?1.4:1)
  const second=this.combo===2&&this.has(1)
  const amount=base*(critical?1.5:1)*(second?1.28:this.combo===0?1.45:1)
  const lv=this.run.masteryLevel,id=this.character
  if(lv>=35&&['Ironclad','Bloodforged','Windstrider'].includes(id)){
   const x=p.x,y=p.y,z=p.z
   this.launch({age:0,beat:1,x,y,z,vx:Math.sin(this.swingYaw)*15,vz:Math.cos(this.swingYaw)*15,vy:0,life:.59,damage:amount*.6,previous:{x,y,z},colour:this.spec.colour,kind:'magic'})
  }
  if(this.smith&&this.echoTime>0){
   const old=weapons[this.previousWeapon]!
   this.burst(p,s,old.reach,amount*.32*old.power/this.weapon.power)
  }
  if(this.smith&&this.combo===0){
   if(this.weaponIndex===3){m.velocity.x+=Math.sin(this.swingYaw)*8;m.velocity.z+=Math.cos(this.swingYaw)*8}
   if(this.weaponIndex===6||this.weaponIndex===7){
    for(let j=1;j<=3;j++)this.signature.impacts.push({at:{...p},delay:.18*j,arrow:false,radius:3+j,power:amount*.32})
   }
  }
  if(this.smith&&this.weaponIndex===4&&this.combo===0)this.burst(p,s,2.6,amount)
  if(lv>=40&&this.combo===0){
   const repeats=id==='Bloodforged'?2:id==='Ironclad'||id==='Rootkeeper'||id==='Runegolem'||this.monk?1:this.smith?[1,2,2,1,3,1,3,4][this.weaponIndex]!:0
   for(let j=0;j<repeats;j++)this.signature.impacts.push({at:{...p},delay:.18*(j+1),arrow:false,radius:this.attackRange,power:amount*.65})
   if(this.monk&&m.grounded)m.launch(5)
  }
  if(this.heavy&&(!this.smith||[0,6,7].includes(this.weaponIndex))){
   const at=this.contact?.()??m.position
   this.burst(at,s,this.has(3)?4.4:3,amount*(this.evolved?1.65:1))
   if(id==='Runegolem'&&lv>=35){
    for(const side of [-1,1])this.signature.zone({x:at.x+side*1.6,y:at.y,z:at.z},'crack',2)
    if(lv>=45)for(let j=0;j<8;j++)this.launch({age:0,beat:1,...p,vx:Math.sin(j*Math.PI/4)*13,vz:Math.cos(j*Math.PI/4)*13,vy:0,life:.55,damage:amount*.4,previous:{...p},colour:'#8adfff',kind:'ranged'})
   }
   if(this.character==='Runegolem'&&this.has(4)){
    for(let i=1;i<=5;i++){
     const x=at.x+Math.sin(this.swingYaw)*i*1.45,z=at.z+Math.cos(this.swingYaw)*i*1.45
     const y=m.floor(x,z)
     if(!s?.lineClear({...at,y:at.y+.8},{x,y:y+.8,z}))break
     this.signature.zone({x,y,z},'crack',.36)
     this.signature.zones.at(-1)!.tick=i*.054
    }
   }
   if(this.character==='Runesmith'&&this.has(4)||this.evolved)this.echo={delay:.32,at:{...at},damage:amount*.55}
   return
  }
  // The thrust has a narrow forward lane. Both turning finishes hit behind
  // the player, once per target, at the staff's contact frame.
  const spin=this.spinning||this.tempest
  const thrust=this.smith&&this.weaponIndex===3&&this.combo!==2||this.monk&&!this.tempest&&this.combo===3
  const range=this.tempest?4.35:thrust?this.smith?4.8:3.45:this.attackRange+(this.has(0)&&this.combo===1?.65:0)
  const reach=spin?-1:thrust?.925:this.smith?[.28,.43,-.18,.05,.42,-.33,.08,-.25][this.weaponIndex]!:second&&this.character==="Ironclad"?-.35:.28
  this.effect(spin?'tempest':thrust?'thrust':'slash',p,range,this.tempest?.44:.25,this.swingYaw,this.swingDirection*(this.swingCharged?2:1))
  if(!s)return
  let hits=0
  const candidates=s.actors.filter(a=>a.hp>0&&near(p,actorPoint(a,.7),range+a.radius,1.05))
    .sort((a,b)=>Math.hypot(a.motion.x-p.x,a.motion.z-p.z)-Math.hypot(b.motion.x-p.x,b.motion.z-p.z))
  for(const a of candidates){
   const dx=a.motion.x-p.x,dz=a.motion.z-p.z,d=Math.hypot(dx,dz)
   if(d>.01&&dot(dx,dz,this.swingYaw)/d<reach)continue
   if(!s.lineClear(p,actorPoint(a,.7)))continue
   const bash=this.has(0)&&this.combo===1&&this.character==='Ironclad'
   this.hit(a,this.tempest?61:amount,this.tempest||bash?11:second&&this.character==='Rootkeeper'?-10:this.swingCharged?6:3,p,this.tempest||bash,critical)
   if(this.character==="Rootkeeper"&&this.evolved)this.hp=Math.min(this.maxHP,this.hp+2)
   if(this.monk&&lv>=45&&++this.strikes%5===0)this.burst(actorPoint(a),s,2.3,amount*.85)
   if(id==='Rootkeeper'&&lv>=35&&(second||a.root>0)){
    for(const b of s.actors)if(!b.bossDamage&&near(actorPoint(a),actorPoint(b),3.5,2))b.root=1.5
    if(lv>=45)this.signature.zone(actorPoint(a),'crack',1.7)
   }
   if(this.character==='Rootkeeper'&&second&&!a.bossDamage)a.root=1.5
   if(this.character==='Runesmith'&&this.has(0))this.effect('rally',actorPoint(a,.1),1.3,.24)
   if(this.character==='Bloodforged'&&this.has(0)&&this.combo===1)this.hit(a,amount*.42,3,p)
   if(bash)this.effect('shield',p,range,.22,this.swingYaw,1)
   if(++hits>=(this.tempest?18:6))break
  }
  if(hits&&this.swingCharged)this.guard=0
  if(hits&&this.combo===0){
   this.freezeFrames=.036
   if(this.evolved){
    if(this.monk)this.tempestCooldown=0
    else if(this.character==='Ironclad')this.guard=3
    else if(this.character==='Bloodforged')this.hp=Math.min(this.maxHP,this.hp+hits*3)
   }
  }
 }
 private get abilityCooldown(){return SHIELD_COOLDOWN*(this.style==='ward'?.8:1)/(1+.15*this.run.ranks.shield)}
 private shield(m:Movement,s?:Swarm){
  if(!this.monk)this.cooldown=this.abilityCooldown
  this.shieldPose=.4;this.hurt=Math.max(this.hurt,.2)
  const spec=this.spec.innate,range=spec.radius,yaw=m.facing
  const origin={...m.position,y:m.position.y+.12},target=spec.shape==='target'&&s?this.closest(s,m):undefined
  const p=target?actorPoint(target,.12):origin
  const cone=spec.shape==='cone'
  this.effect('shield',p,range,.65,yaw,cone?1:spec.knock<0?-1:0)
  if(s){
   for(const a of s.actors){
    const dx=a.motion.x-p.x,dz=a.motion.z-p.z,d=Math.hypot(dx,dz)
    if(cone&&d>.01&&dot(dx,dz,yaw)/d<.35)continue
    if(near(p,actorPoint(a,.12),range+a.radius,1.2)&&s.lineClear({...p,y:p.y+.7},actorPoint(a,.8)))this.hit(a,this.abilityDamage,spec.knock,p,true)
   }
   if(spec.absorb)for(let i=this.projectiles.length-1;i>=0;i--)if(near(p,this.projectiles[i]!,range+.2,2))this.projectiles.splice(i,1)
  }
 }
 step(dt:number,m:Movement,input:Intent,s?:Swarm){
  for(let i=this.effects.length-1;i>=0;i--){const e=this.effects[i]!;e.life-=dt;if(e.life<=0)this.effects.splice(i,1)}
  if(this.defeated)return
  if(m.dashRemaining>0&&['Embermage','Gravecaller','Rootkeeper','Frostweaver','Scrapling'].includes(this.character)&&this.elapsed>=this.nextWake){
   this.nextWake=this.elapsed+.06
   const colour=this.spec.colour
   this.magic.sparks.push({...m.position,y:m.position.y+.25,shape:'ring',r:.75,life:.32,colour})
   if(this.character==='Embermage')this.signature.zone(m.position,'fire',1.35)
   if(this.character==='Rootkeeper')this.signature.zone(m.position,'crack',.5)
  }
  if(s){
   this.elapsed+=dt
   this.forgeTime=Math.max(0,this.forgeTime-dt);this.echoTime=Math.max(0,this.echoTime-dt)
   if(this.character==="Scrapling"){this.reel.step(dt,m,s,!!input.grapple,a=>this.hit(a,this.innateDamage*1.2,0,m.position,!a.bossDamage));const hook=m.traversal?.grapple;if(hook)hook.enemyTip=this.reel.tip}
   this.signature.step(dt,this,m,s,!!input.special,(a,n,k,p,b)=>this.hit(a,n,k,p,b),(p,r)=>this.effect('slam',p,r,.48,0,2))
   this.healing+=dt*(this.run.ranks.renewal+(this.magic.owned.has('universal.regrowth')?3:0))
   const heal=Math.floor(this.healing)
   this.healing-=heal;this.hp=Math.min(this.maxHP,this.hp+heal)
  }
  this.hurt=Math.max(0,this.hurt-dt);this.cooldown=Math.max(0,this.cooldown-dt);this.shieldPose=Math.max(0,this.shieldPose-dt)
  this.impactTime=Math.max(0,this.impactTime-dt)
  if(this.echo&&(this.echo.delay-=dt)<=0){
   const {at,damage}=this.echo;this.echo=undefined;this.burst(at,s,3.15,damage)
  }
  const tr=m.traversal
  const smashing=tr?.plunge||tr?.blast
  if(this.monk){
   this.tempestCooldown=Math.max(0,this.tempestCooldown-dt)
   if(this.vaulting&&m.grounded){
    this.vaulting=false;this.shield(m,s)
   }
   if(input.dash&&!m.rolling&&m.dashRemaining>0&&m.dashRemaining+dt>=m.dodgeDuration-1e-5){
    this.effect('gust',{...m.position,y:m.position.y+.6},1.5,.3,Math.atan2(m.velocity.x,m.velocity.z))
   }
  }
  this.prepareGuard(m,input)
  this.guardAge=this.blocking?this.guardAge+dt:0
  this.blockBlend+=(Number(this.blocking)-this.blockBlend)*(1-Math.exp(-(this.blocking?24:16)*dt));this.blockImpact=Math.max(0,this.blockImpact-dt);this.hurtPose=Math.max(0,this.hurtPose-dt)
  const chord=this.monk&&!!input.attack&&!!input.block
  if(chord&&!this.guardAttack&&this.blocking&&!this.tempestCooldown&&!input.ability){
   this.tempest=true;this.tempestCooldown=5;this.swingTime=0;this.swingYaw=m.facing
   this.swingCharged=false;this.blocking=false
  }
  this.guardAttack=chord
  this.attackBuffer=chord?0:input.attack?.16:Math.max(0,this.attackBuffer-dt)
  if(smashing){this.freezeFrames=0;this.swingTime=-1;this.attackBuffer=0;this.tempest=false}
  if(tr?.blast){
   this.burst(this.contact?.()??m.position,s,(this.has(4)?4.3:3)+(this.evolved?1:0),this.innateDamage*(this.has(4)?2.3:1.6))
  }
  if(input.ability&&!smashing&&!(tr?.kit.features.smash&&!m.grounded)&&this.cooldown<=0&&this.shieldPose<=0){
   if(!this.monk){this.swingTime=-1;this.shield(m,s)}
   else if(m.grounded&&!m.dashRemaining&&!this.tempest){
    this.vaulting=true;this.swingTime=-1;this.blocking=false;this.cooldown=this.abilityCooldown
    m.launch(11.6);tr?.wind?.start('vault',.88)
    this.effect('gust',{...m.position,y:m.position.y+.3},2,.43,m.facing)
   }
  }
  if(this.swinging){
   const was=this.swingTime
   const advance=Math.max(0,dt-this.freezeFrames)
   this.freezeFrames=Math.max(0,this.freezeFrames-dt)
   this.swingTime+=advance*this.attackRate*(1+.12*this.run.ranks.haste+(this.magic.owned.has('universal.fury')?.25:0))
   if(was<this.spec.attackHit&&this.swingTime>=this.spec.attackHit){if(this.spec.kind==='melee')this.slash(m,s);else this.fire(m,s)}
   if(this.swingTime>=this.spec.attackEnd){this.swingTime=-1;this.tempest=false}
  }else if(!this.forgeTime&&!smashing&&!this.vaulting&&!this.blocking&&this.shieldPose<=0&&m.dashRemaining<=0){
   const target=s&&this.closest(s,m)
   if(target&&this.autoAttack||this.attackBuffer>0){
    this.attackBuffer=0
    if(this.elapsed>this.chainUntil)this.combo=0
    this.chainUntil=this.elapsed+this.spec.attackEnd/this.attackRate+.72
    this.combo=(this.combo+1)%this.comboCount;this.swingTime=0;this.swingDirection*=-1
    this.swingYaw=target?Math.atan2(target.motion.x-m.position.x,target.motion.z-m.position.z):m.facing
    this.swingCharged=this.guard>=3
    if(this.character==='Bloodforged'&&this.combo===2&&this.has(1)&&m.grounded){
     m.velocity.x+=Math.sin(this.swingYaw)*6;m.velocity.z+=Math.cos(this.swingYaw)*6
    }
    // Small physical hop on the fifth beat, synchronised to attack haste.
    if(this.monk&&this.has(3)&&this.combo===0&&m.grounded)m.launch(4.45/(1+.12*this.run.ranks.haste+(this.magic.owned.has('universal.fury')?.25:0)))
   }
  }
  this.advancePlayerProjectiles(dt,s)
  if(!s)return
  const hpBefore=this.hp,cooldownBefore=this.cooldown
  const bonus={hp:this.hp,maxHP:this.maxHP,cooldown:this.cooldown,coins:0,moving:Math.hypot(m.position.x-m.previous.x,m.position.z-m.previous.z)>.005,level:this.run.level}
  this.magic.step(dt,this.elapsed,m.position,s,(a,amount)=>this.hit(a,amount,0,m.position),bonus)
  this.hp=Math.min(this.maxHP,this.hp+bonus.hp-hpBefore);this.cooldown=Math.max(0,this.cooldown+bonus.cooldown-cooldownBefore)
  if(bonus.coins)this.run.earnCoins(bonus.coins)
  const player={...m.position,y:m.position.y+.72}
  for(const {actor:a,action} of s.attacks){
   if(a.friendly||a.hp<=0||a.freeze>0||a.motion.phase==='recover'&&action!=='twin')continue
   const kind=a.motion.kind,amount=Math.ceil(ENEMY_STATS[kind].damage*(a.buff>0?1.25:1)*(s.wave>0&&s.wave<=3?.65:1)),pos=actorPoint(a,.7)
   switch(action){
    case 'cut':if(this.canTouch(s,a,player,1.35,.18))this.damage(m,amount,pos,2);break
    case 'slam':
     this.effect('slam',actorPoint(a,.12),2.2,.42)
     if(this.canTouch(s,a,player,2.2))this.damage(m,amount,pos,7,false)
     break
    case 'arrow':
     if(this.projectiles.length<MAX_PROJECTILES){
      const yaw=a.motion.yaw,x=pos.x+Math.sin(yaw)*.48,z=pos.z+Math.cos(yaw)*.48,y=a.y+1.12
      // Keep the telegraphed heading. Aim at ground-relative chest height only at release.
      const distance=Math.max(1,Math.hypot(player.x-x,player.z-z))
      const vy=Math.max(-6,Math.min(6,(s.groundY(player.x,player.z)+.88-y)*16/distance))
      this.projectiles.push({x,y,z,vx:Math.sin(yaw)*16,vy,vz:Math.cos(yaw)*16,life:.95,damage:amount,previous:{x,y,z}})
     }
     break
    case 'ram':this.effect('ram',actorPoint(a,.18),1.1,.34,a.motion.yaw);break
    case 'rally':
     this.effect('rally',actorPoint(a,.13),5.3,.55)
     for(const b of s.actors)if(b!==a&&b.hp>0&&near(pos,actorPoint(b),5.3,1.6)&&s.lineClear(pos,actorPoint(b)))b.buff=4
     break
    case 'cloud':
     if(this.hazards.length<MAX_HAZARDS)this.hazards.push({...actorPoint(a,.13),radius:2.6,life:3.4,tick:.24,damage:amount})
     break
    case 'twin':if(this.canTouch(s,a,player,1.75,.12))this.damage(m,amount,pos,3,true,.14);break
   }
  }
  for(const a of s.actors){
   if(a.motion.kind!=='Ruinboar'||a.freeze>0||a.root>0||a.hp<=0||a.ramHit||a.motion.phase!=='attack')continue
   if(swept({...a.previous,y:a.y+.7},actorPoint(a,.7),player,a.radius+.75)&&s.lineClear(actorPoint(a,.7),player)){
    a.ramHit=true;this.damage(m,Math.ceil(ENEMY_STATS.Ruinboar.damage*(a.buff>0?1.25:1)),actorPoint(a,.7),9)
   }
  }
  for(let i=this.projectiles.length-1;i>=0;i--){
   const arrow=this.projectiles[i]!;arrow.previous={x:arrow.x,y:arrow.y,z:arrow.z}
   arrow.life-=dt;arrow.x+=arrow.vx*dt;arrow.y+=(arrow.vy??0)*dt;arrow.z+=arrow.vz*dt
   if(arrow.life<=0||!s.lineClear(arrow.previous,arrow)){this.projectiles.splice(i,1);continue}
   if(this.monk&&this.blocking&&swept(arrow.previous,arrow,player,.94)&&
      dot(arrow.previous.x-player.x,arrow.previous.z-player.z,m.facing)>.12&&s.lineClear(arrow.previous,player)){
    this.blockImpact=.23;this.guard=Math.min(3,this.guard+1)
    this.effect('block',arrow.previous,.7,.26);this.projectiles.splice(i,1);continue
   }
   if(swept(arrow.previous,arrow,player,.48)){this.damage(m,arrow.damage,arrow.previous,1.5);this.projectiles.splice(i,1)}
  }
  for(let i=this.hazards.length-1;i>=0;i--){
   const h=this.hazards[i]!;h.life-=dt;h.tick-=dt
   if(h.life<=0){this.hazards.splice(i,1);continue}
   if(h.tick<=0){h.tick+=.7;if(near(h,{...m.position,y:m.position.y+.1},h.radius+.3,.65)&&s.lineClear({...h,y:h.y+.4},player))this.damage(m,h.damage,h,0,false)}
  }
  s.removeDefeated()
 }
}
