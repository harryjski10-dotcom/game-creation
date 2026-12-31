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
export type Projectile=Point&{vx:number,vz:number,life:number,damage:number,previous:Point}
export type PlayerProjectile=Projectile&{age:number,beat:number,colour:string,kind:'magic'|'ranged',vy:number}
export type Hazard=Point&{radius:number,life:number,tick:number,damage:number}
const dot=(dx:number,dz:number,yaw:number)=>dx*Math.sin(yaw)+dz*Math.cos(yaw)
const near=(a:Point,b:Point,r:number,h=1.25)=>Math.abs(a.y-b.y)<=h&&Math.hypot(a.x-b.x,a.z-b.z)<=r
const actorPoint=(a:Actor,y=.7)=>({x:a.motion.x,y:a.y+y,z:a.motion.z})
function swept(a:Point,b:Point,p:Point,r:number){
 const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz,t=len?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/len)):0
 return near({x:a.x+dx*t,y:a.y+(b.y-a.y)*t,z:a.z+dz*t},p,r,.85)
}
/** Fixed-tick combat. No render objects, DOM or timers are used by simulation. */
import {Attunement} from './talents'
export class Combat {
 character:CharacterId='Ironclad'
 get spec(){return characters[this.character]}
 get monk(){return this.character==='Windstrider'}
 get attackRange(){return this.spec.range}
 get tempestDamage(){return Math.round(61*this.strength*(1+.15*this.run.ranks.power))}
 vaulting=false
 tempest=false
 tempestCooldown=0
 private guardAttack=false
 private clearWind(){
  this.vaulting=this.tempest=this.guardAttack=false;this.tempestCooldown=0
 }
 get attackRate(){return this.character==='Ironclad'?1:this.spec.rate/100}
 selectCharacter(id:CharacterId){if(!playable(id))return false;this.character=id;this.clearWind();this.baseHP=this.spec.hp;this.hp=this.maxHP;this.swingTime=-1;this.combo=0;this.cooldown=0;this.guard=0;this.blocking=false;this.blockBlend=this.blockImpact=this.hurtPose=this.shieldPose=0;this.attackBuffer=0;this.clearThreats();return true}
 private get innateDamage(){return this.character==='Ironclad'?32:32*this.spec.damage/115}
 private get abilityDamage(){return this.spec.innate.damage}
 style:'balanced'|'blade'|'ward'='balanced'
 path:'none'|'fortress'|'warlord'='none'
 get swordDamage(){return Math.round(this.innateDamage*this.strength*(1+.15*this.run.ranks.power))}
 get shieldDamage(){return Math.round(this.abilityDamage*this.strength*(1+.15*this.run.ranks.power))}
 get strength(){return (this.style==='blade'?1.1:1)}
 attunement=new Attunement()
 readonly magic=new Magic()
 get paused(){return this.run.paused||this.magic.offers.length>0}
 readonly run=new Progression()
 private healing=0
 baseHP=MAX_HP
 invincible=false
 damageMultiplier=1
 get maxHP(){return this.baseHP+4*Math.floor(this.run.masteryLevel/5)+30*this.run.ranks.life+(this.magic.owned.has("universal.vitality")?40:0)}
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
 get comboCount(){return this.character==='Ironclad'?3:5}
 get swingProgress(){return this.swinging?Math.min(1,this.swingTime/this.spec.attackEnd):0}
 reset(){this.attunement=new Attunement();this.clearWind();this.path='none';this.style='balanced';this.baseHP=this.spec.hp;this.invincible=false;this.damageMultiplier=1;this.magic.reset();this.run.reset();this.healing=0;this.hp=this.baseHP;this.kills=this.dealt=this.elapsed=this.cooldown=this.guard=this.hurt=this.shieldPose=0;this.swingTime=-1;this.swingYaw=0;this.swingDirection=1;this.swingCharged=false;this.blocking=false;this.blockBlend=this.blockImpact=this.hurtPose=this.combo=this.attackBuffer=0;this.clearThreats()}
 clearThreats(){this.projectiles.length=this.playerProjectiles.length=this.hazards.length=this.effects.length=0}
 private effect(kind:EffectKind,p:Point,radius:number,total:number,yaw=0,amount=0){
  if(this.effects.length>=MAX_EFFECTS){
   const expendable=this.effects.findIndex(e=>e.kind==='hit'||e.kind==='defeat')
   if(expendable>=0)this.effects.splice(expendable,1)
   else if(kind==='hit'||kind==='defeat')return
   else this.effects.shift()
  }
  this.effects.push({kind,...p,radius,life:total,total,yaw,amount})
 }
 private hit(a:Actor,amount:number,knock:number,from:Point,interrupt=false){
  if(a.hp<=0)return
  const previous=this.attunement.ready
  amount+=this.attunement.trigger(this,a)
  if(previous!==this.attunement.ready){
   if(this.character==='Rift Rider'||this.character==='Runegolem')knock+=6
   this.effect('shield',from,.8,.2)
  }
  if(a.bossDamage){const damage=a.bossDamage(Math.round(amount*this.strength*(1+.15*this.run.ranks.power)*this.damageMultiplier));this.dealt+=damage;if(damage)this.effect("hit",actorPoint(a,1.6),a.radius,.46,0,damage);return}
  const damage=Math.min(a.hp,Math.round(amount*this.strength*(1+.15*this.run.ranks.power)));a.hp-=damage;this.dealt+=damage;a.flash=.16
  const x=a.motion.x-from.x,z=a.motion.z-from.z,d=Math.hypot(x,z)||1
  a.knockX+=x/d*knock;a.knockZ+=z/d*knock
  if(interrupt&&a.hp>0)a.motion.interrupt()
  this.effect(a.hp<=0?'defeat':'hit',actorPoint(a,1.2),a.radius,.46,0,damage)
  if(a.hp<=0){this.kills++;this.run.drop(a.motion.kind,a.motion.x,a.y,a.motion.z);a.motion.interrupt();this.effect('defeat',actorPoint(a,.12),a.radius*1.6,.38)}
  // Visibility and collision were already checked by the attack. Removal is
  // deferred until all targets have been evaluated.
 }
 bossStrike(m:Movement,amount:number,source:Point){const hp=this.hp;this.damage(m,amount,source,4,false);return this.hp<hp}
 private damage(m:Movement,amount:number,source:Point,push=0,frontal=true,window=.36){
  if(this.invincible||this.defeated||this.hurt>0||m.dashRemaining>0)return
  const p=m.position,dx=source.x-p.x,dz=source.z-p.z,d=Math.hypot(dx,dz)||1
  const facing=this.swinging?this.swingYaw:m.facing
  if(this.character!=='Ironclad')amount=Math.max(1,Math.round(amount*100/this.spec.defence))
  const blocked=frontal&&(this.character==='Ironclad'||this.blocking)&&dot(dx,dz,facing)/d>.45
  if(blocked){this.blockImpact=.23;amount=Math.max(1,Math.ceil(amount*(this.monk?.32:this.path==='fortress'?.3:.55)));this.guard=Math.min(3,this.guard+1)}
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
  const p=m.position,range=this.monk&&this.combo===2?3.45:this.attackRange;let best:Actor|undefined,distance=Infinity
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
  const x=p.x+Math.sin(yaw)*reach,z=p.z+Math.cos(yaw)*reach,y=p.y+(bow?1.43:1.05)
  const target=s?this.closest(s,m):undefined
  const aim=target?actorPoint(target,.85):undefined,d=aim?Math.hypot(aim.x-x,aim.z-z):0
  const aligned=aim&&d>.2&&dot(aim.x-x,aim.z-z,yaw)/d>.97
  const vy=aligned?Math.max(-v*.25,Math.min(v*.25,(aim.y-y)*v/d)):0
  const damage=this.innateDamage*(this.swingCharged?1.4:1)*(Math.random()<this.spec.crit/100?1.5:1)
  this.playerProjectiles.push({age:0,beat:this.combo,x,y,z,vx:Math.sin(yaw)*v,vz:Math.cos(yaw)*v,life:this.attackRange/v,damage,previous:{x,y,z},vy,colour:this.spec.colour,kind:this.spec.kind==='ranged'?'ranged':'magic'})
  if(this.character==='Scrapling'||this.character==='Gravecaller'||this.character==='Frostweaver')this.effect('release',{x,y,z},.32,.16,yaw)
  if(this.swingCharged)this.guard=0
 }
 private advancePlayerProjectiles(dt:number,s?:Swarm){
  for(let i=this.playerProjectiles.length-1;i>=0;i--){
   const p=this.playerProjectiles[i]!,previous={x:p.x,y:p.y,z:p.z}
   p.age+=dt;p.previous=previous;p.life-=dt
   const travel=Math.min(dt,Math.max(0,p.life+dt))
   p.x+=p.vx*travel;p.z+=p.vz*travel;p.y+=p.vy*travel
   let target:Actor|undefined,distance=Infinity
   if(s)for(const a of s.actors){
    if(a.hp<=0)continue
    const point=actorPoint(a,.85)
    if(!swept(previous,p,point,a.radius+.18)||!s.lineClear(previous,point))continue
    const d=Math.hypot(point.x-previous.x,point.z-previous.z)
    if(d<distance){target=a;distance=d}
   }
   if(target){this.hit(target,p.damage,p.kind==='magic'?2:1,previous);this.playerProjectiles.splice(i,1)}
   else if(p.life<=0||s&&!s.lineClear(previous,p))this.playerProjectiles.splice(i,1)
  }
 }
 private slash(m:Movement,s?:Swarm){
  const p={...m.position,y:m.position.y+.8},amount=this.character==='Ironclad'?(this.swingCharged?(this.path==='warlord'?63:45):32):this.innateDamage*(this.swingCharged?1.4:1)*(Math.random()<this.spec.crit/100?1.5:1)
  // The thrust has a narrow forward lane. Both turning finishes hit behind
  // the player, once per target, at the staff's contact frame.
  const spin=this.monk&&(this.tempest||this.combo===4||this.combo===0)
  const thrust=this.monk&&!this.tempest&&this.combo===3
  const range=this.tempest?4.35:thrust?3.45:this.attackRange
  const reach=spin?-1:thrust?.925:.28
  this.effect(spin?'tempest':thrust?'thrust':'slash',p,range,this.tempest?.44:.25,this.swingYaw,this.swingDirection*(this.swingCharged?2:1))
  if(!s)return
  let hits=0
  const candidates=s.actors.filter(a=>a.hp>0&&near(p,actorPoint(a,.7),range+a.radius,1.05))
    .sort((a,b)=>Math.hypot(a.motion.x-p.x,a.motion.z-p.z)-Math.hypot(b.motion.x-p.x,b.motion.z-p.z))
  for(const a of candidates){
   const dx=a.motion.x-p.x,dz=a.motion.z-p.z,d=Math.hypot(dx,dz)
   if(d>.01&&dot(dx,dz,this.swingYaw)/d<reach)continue
   if(!s.lineClear(p,actorPoint(a,.7)))continue
   this.hit(a,this.tempest?61:amount,this.tempest?11:this.swingCharged?6:3,p,this.tempest)
   if(++hits>=(this.tempest?18:6))break
  }
  if(hits&&this.swingCharged)this.guard=0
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
  if(s){
   this.elapsed+=dt
   this.healing+=dt*(this.run.ranks.renewal+(this.magic.owned.has('universal.regrowth')?3:0))
   const heal=Math.floor(this.healing)
   this.healing-=heal;this.hp=Math.min(this.maxHP,this.hp+heal)
  }
  this.hurt=Math.max(0,this.hurt-dt);this.cooldown=Math.max(0,this.cooldown-dt);this.shieldPose=Math.max(0,this.shieldPose-dt)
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
  this.blocking=!!input.block&&!this.vaulting&&!this.swinging&&!smashing&&m.dashRemaining<=0&&this.shieldPose<=0
  this.blockBlend+=(Number(this.blocking)-this.blockBlend)*(1-Math.exp(-(this.blocking?24:16)*dt));this.blockImpact=Math.max(0,this.blockImpact-dt);this.hurtPose=Math.max(0,this.hurtPose-dt)
  const chord=this.monk&&!!input.attack&&!!input.block
  if(chord&&!this.guardAttack&&this.blocking&&!this.tempestCooldown&&!input.ability){
   this.tempest=true;this.tempestCooldown=5;this.swingTime=0;this.swingYaw=m.facing
   this.swingCharged=false;this.blocking=false
  }
  this.guardAttack=chord
  this.attackBuffer=chord?0:input.attack?.16:Math.max(0,this.attackBuffer-dt)
  if(smashing)this.swingTime=-1
  if(tr?.blast){
   const p={...m.position,y:m.position.y+.12}
   this.effect('slam',p,4,.55);this.effect('shield',p,3.4,.36)
   if(s)for(const a of s.actors){
    if(near(p,actorPoint(a,.12),4+a.radius,1.2)&&s.lineClear({...p,y:p.y+.7},actorPoint(a,.8)))this.hit(a,65,12,p,true)
   }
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
   const was=this.swingTime;this.swingTime+=dt*this.attackRate*(1+.12*this.run.ranks.haste+(this.magic.owned.has('universal.fury')?.25:0))
   if(was<this.spec.attackHit&&this.swingTime>=this.spec.attackHit){if(this.spec.kind==='melee')this.slash(m,s);else this.fire(m,s)}
   if(this.swingTime>=this.spec.attackEnd){this.swingTime=-1;this.tempest=false}
  }else if(!smashing&&!this.vaulting&&!this.blocking&&this.shieldPose<=0&&m.dashRemaining<=0){
   const target=s&&this.closest(s,m)
   if(target&&this.autoAttack||this.attackBuffer>0){
    this.attackBuffer=0;this.combo=(this.combo+1)%this.comboCount;this.swingTime=0;this.swingDirection*=-1
    this.swingYaw=target?Math.atan2(target.motion.x-m.position.x,target.motion.z-m.position.z):m.facing
    this.swingCharged=this.guard>=3
    // Small physical hop on the fifth beat, synchronised to attack haste.
    if(this.monk&&this.combo===0&&m.grounded)m.launch(4.45/(1+.12*this.run.ranks.haste+(this.magic.owned.has('universal.fury')?.25:0)))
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
   if(a.hp<=0||a.freeze>0||a.motion.phase==='recover'&&action!=='twin')continue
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
      this.projectiles.push({x,y,z,vx:Math.sin(yaw)*16,vz:Math.cos(yaw)*16,life:.95,damage:amount,previous:{x,y,z}})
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
   arrow.life-=dt;arrow.x+=arrow.vx*dt;arrow.z+=arrow.vz*dt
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
