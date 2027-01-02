import type {Actor,Swarm} from './swarm'
import {Treasure,type Relic} from './relics'
import {recipes,type RuneId} from './runes'
type Point={x:number,y:number,z:number}
type Strike=(a:Actor,amount:number)=>void
type Shape='ring'|'bolt'|'ray'|'blade'|'spirit'|'emberWave'|'crystalSeed'|'crystalBurst'
export type Spark=Point&{colour:string,shape:Shape,r:number,life:number,total?:number,end?:Point}
type Missile=Point&{enemy:Actor,id:Relic,life:number}
type Field=Point&{id:Relic,r:number,life:number,tick:number,trailDamage?:number,collapseHits?:Set<number>}
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
const point=(a:Actor)=>({x:a.motion.x,y:a.y+.75,z:a.motion.z})
const colours={fire:'#ff702b',ice:'#78eaff',sun:'#ffca46',spirit:'#78ffc4',arc:'#adbbff',well:'#c47aff'}
import {cast,TargetBatch,details,type Benefits} from './resonance'
import {ElementalCasts,elementalId} from './elemental-casts'
export class Magic extends Treasure{
 sparks:Spark[]=[]
 shots:Missile[]=[]
 fields:Field[]=[]
 private clock=0
 private elemental=new ElementalCasts()
 private due=new Map<Relic,number>()
 private timers=new Map<Relic,number>()
 remaining(id:Relic){if(this.due.has(id))return Math.max(0,this.due.get(id)!-this.clock);return id==='universal.oath'?this.barrier:Math.max(0,this.timers.get(id)??0)}
 private casts=0
 private last?:Point
 private lastTrailTime=0
 private lastRime?:Point
 private toxins=new Map<Actor,number>()
 private poisonClock=0
 private wardDelay=0
 private thermalDelay=0
 private chillNext=false
 readonly forged=new Set<RuneId>()
 barrier=0
 override reset(){this.toxins.clear();super.reset();this.forged.clear();this.clearCasts()}
 canForge(id:RuneId){
  return Object.prototype.hasOwnProperty.call(recipes,id)&&!this.forged.has(id)&&
   recipes[id].requires.every(source=>this.owned.has(source)&&!this.borrowed.has(source))
 }
 forge(id:RuneId){
  if(!this.canForge(id))return false
  this.forged.add(id);return true
 }
 preview(selected:readonly Relic[]){
  for(const id of this.borrowed)this.owned.delete(id)
  this.borrowed.clear()
  for(const id of selected)if(!this.owned.has(id)){
   this.owned.add(id);this.borrowed.add(id)
  }
  for(const id of this.forged)if(!recipes[id].requires.every(source=>this.owned.has(source)&&!this.borrowed.has(source)))this.forged.delete(id)
  this.clearCasts()
 }
 clearTransient(){this.clearCasts()}
 private clearCasts(){
  this.elemental.clear();this.toxins.clear();this.poisonClock=0;this.lastRime=undefined;this.wardDelay=this.thermalDelay=0;this.chillNext=false
  this.sparks=[];this.shots=[];this.fields=[];this.timers.clear();this.clock=0;this.due.clear()
  this.casts=this.barrier=this.lastTrailTime=0;this.last=undefined
 }
 absorb(){
  if(!this.owned.has('universal.oath')||this.barrier>0)return false
  this.barrier=8;return true
 }
 private mark(p:Point,shape:Shape,colour:string,r:number,life=.2,end?:Point){
  if(this.sparks.length<64)this.sparks.push({...p,shape,colour,r,life,end})
 }
 step(dt:number,time:number,feet:Point,s:Swarm,hit:Strike,benefits:Benefits={hp:1,maxHP:1,coins:0,moving:false,cooldown:0,level:1}){
  this.barrier=Math.max(0,this.barrier-dt)
  for(let i=this.sparks.length-1;i>=0;i--)if((this.sparks[i]!.life-=dt)<=0)this.sparks.splice(i,1)
  if(!this.owned.size)return
  const p={...feet,y:feet.y+.75}
  const near=(from:Point,r:number,skip?:Set<Actor>)=>{
   let best:Actor|undefined
   for(const a of s.actors){
    if(a.hp<=0||a.friendly||skip?.has(a))continue
    const d=Math.hypot(a.motion.x-from.x,a.motion.z-from.z)
    if(d<=r+a.radius&&Math.abs(a.y+.75-from.y)<4&&s.lineClear(from,point(a))){r=Math.max(0,d-a.radius);best=a}
   }
   return best
  }
  const area=(centre:Point,r:number,apply:(a:Actor)=>void)=>{
   for(const a of s.actors)if(a.hp>0&&!a.friendly&&Math.hypot(a.motion.x-centre.x,a.motion.z-centre.z)<=r+a.radius&&
     Math.abs(a.y+.75-centre.y)<2.6&&s.lineClear(centre,point(a)))apply(a)
  }
  this.wardDelay=Math.max(0,this.wardDelay-dt)
  if(this.forged.has('thermal-cycle')&&(this.thermalDelay-=dt)<=0){
   this.thermalDelay=3
   area(p,3.75,a=>{if(this.chillNext)a.slow=Math.max(a.slow,1.2);else hit(a,18)})
   this.mark({...feet,y:feet.y+.13},'ring',this.chillNext?colours.ice:colours.fire,3.75,.37)
   this.chillNext=!this.chillNext
  }
  if((this.poisonClock-=dt)<=0){
   this.poisonClock=.55
   for(const [a,n] of this.toxins){
    if(a.hp<=0||a.friendly||!s.actors.includes(a)){this.toxins.delete(a);continue}
    hit(a,6);this.mark(point(a),'ring','#87dc78',.5,.19)
    if(n<=1)this.toxins.delete(a);else this.toxins.set(a,n-1)
   }
  }
  const orbit=(angle:number,r:number)=>({...p,x:p.x+Math.sin(angle)*r,z:p.z+Math.cos(angle)*r})
  if(this.owned.has('universal.oath')&&!this.barrier)this.mark(p,'ring',colours.arc,.91,dt)
  this.clock+=dt
  let batch:TargetBatch|undefined,added=0
  const limit=this.owned.size>100?24:48
  const emit=(spark:Spark)=>{if(this.sparks.length<limit)this.sparks.push(spark)}
  this.elemental.step(dt,s,hit,emit)
  for(const id of this.owned){
   if(Object.hasOwn(details,id)){
    const due=this.due.get(id)
    if(due!==undefined&&due>this.clock)continue
    if(due===undefined&&this.owned.size>50&&++added>12){
     this.due.set(id,this.clock+Math.floor((added-1)/12)/60);continue
    }
    batch??=new TargetBatch(s,p)
    const delay=elementalId(id)?this.elemental.start(id,p,s,benefits,this.owned,emit,batch):cast(id as keyof typeof details,time,p,s,hit,benefits,this.owned,this.forged,emit,batch)
    this.due.set(id,this.clock+delay)
    continue
   }
   const wait=(this.timers.get(id)??0)-dt
   const blade=id==='universal.blade',orb=id==='universal.orb',spirit=id==='universal.guardian'
   const wind=blade&&this.forged.has('wind-edge'),cyclone=blade&&this.forged.has('cyclone-edge')
   const angle=(wind?4.8:3.3)*time
   const origin=blade?orbit(angle,(wind?2.65:1.95)+(cyclone?1.25*(1-Math.cos(time*2)):0)):orb?orbit(-2*time,3.15):spirit?{...p,x:p.x-1.2,y:p.y+.6}:p
   if(blade||orb||spirit)this.mark(origin,blade?'blade':orb?'bolt':'spirit',blade?(this.forged.has('fire-edge')?colours.fire:this.forged.has('venom-edge')?'#87dc78':this.forged.has('storm-edge')?colours.arc:'#eeeeff'):orb?colours.sun:colours.spirit,orb?.34:.24,dt)
   const frosted=blade&&this.forged.has('glacial-orbit')
   const frostOrigin=frosted?orbit(3.3*time+Math.PI,2.35):undefined
   if(frostOrigin){
    this.mark(frostOrigin,'blade',colours.ice,.24,dt)
    this.mark({...frostOrigin,y:frostOrigin.y-.25},'ring',colours.ice,.66,dt)
   }
   if(wait>0){this.timers.set(id,wait);continue}
   if(blade||orb){
    if(s.lineClear(p,origin))area(origin,orb?1.2:.78,a=>{
     if(frosted)a.slow=Math.max(a.slow,1.35)
     if(orb&&this.forged.has('solar-ward')&&!this.wardDelay&&this.barrier>0){
      this.barrier=Math.max(0,this.barrier-1);this.wardDelay=3;this.mark(p,'ring',colours.sun,1.1,.35)
     }
     if(blade){
      if(this.forged.has('fire-edge')){this.mark(origin,'ring',colours.fire,1.35,.2);area(origin,1.35,b=>hit(b,7))}
      if(this.forged.has('storm-edge')){
       const b=near(point(a),5,new Set([a]))
       if(b){hit(b,16);this.mark(point(a),'ray',colours.arc,.06,.2,point(b))}
      }
      if(this.forged.has('venom-edge'))this.toxins.set(a,3)
      if(cyclone){a.knockX+=(p.x-a.motion.x)*2;a.knockZ+=(p.z-a.motion.z)*2}
      if(frosted&&a.freeze>0)hit(a,22)
     }
     hit(a,orb?26:19)
    })
    if(frostOrigin&&s.lineClear(p,frostOrigin))area(frostOrigin,.85,a=>{
     a.slow=Math.max(a.slow,1.35);hit(a,12)
    })
    this.timers.set(id,.16);continue
   }
   if(id==='universal.halo'){
    this.mark(orbit(time*2.8,2.7),'bolt',colours.ice,.18,.13)
    area(p,2.7,a=>{a.slow=Math.max(a.slow,.38)})
    this.timers.set(id,.1);continue
   }
   if(id==='universal.bell'){
    area(p,4.6,a=>{if(!a.bossDamage)a.freeze=Math.max(a.freeze,.78)})
    this.mark({...feet,y:feet.y+.17},'ring',colours.ice,4.6,.4)
    this.timers.set(id,6);continue
   }
   if(id==='universal.rime'){
    if(!this.lastRime||distance(this.lastRime,p)>.9){
     this.fields.push({...p,id,r:1.3,life:1.36,tick:0})
     this.lastRime=p
    }
    this.timers.set(id,.34);continue
   }
   if(id==='universal.trail'){
    if(!this.last||distance(this.last,p)>.85){
     // Sample actual horizontal movement, not input; sprint/dash power is capped.
     const speed=this.last?distance(this.last,p)/Math.max(dt,time-this.lastTrailTime):0
     const power=this.forged.has('blazing-velocity')?Math.min(1,Math.max(0,(speed-5)/6)):0
     this.fields.push({...p,id,r:1.25+.65*power,life:2,tick:0,trailDamage:10+Math.round(8*power)})
     this.last=p;this.lastTrailTime=time
    }
    this.timers.set(id,.22);continue
   }
   if(!['universal.fireball','universal.bolt','universal.guardian','universal.storm','universal.chain','universal.thunder','universal.root','universal.well'].includes(id))continue
   const enemy=near(origin,id==='universal.storm'?5:13)
   if(!enemy||!s.lineClear(p,origin)){this.timers.set(id,.14);continue}
   const at=point(enemy)
   // Echo only duplicates a direct cast. Impacts, fields and copies never trigger casts.
   const echo=!spirit&&this.owned.has('universal.echo')&&++this.casts%4===0
   for(let copy=0;copy<=(echo?1:0);copy++){
    switch(id){
     case 'universal.fireball':case 'universal.bolt':case 'universal.guardian':
      this.shots.push({...origin,y:origin.y+copy*.36,id,enemy,life:1.45})
      this.timers.set(id,spirit?1.1:id==='universal.fireball'?1.65:1.35);break
     case 'universal.storm':
      area(p,5,a=>{a.freeze=1.15;hit(a,32)})
      this.mark({...feet,y:feet.y+.17},'ring',colours.ice,5,.55)
      this.timers.set(id,5);break
     case 'universal.root':case 'universal.well':
      // Only the originating well can ignite; Echo's copied field never forges a new burst.
      this.fields.push({...at,id,r:id==='universal.root'?3:5,life:2.5,tick:0,
       collapseHits:id==='universal.well'&&copy===0&&this.forged.has('solar-collapse')?new Set():undefined})
      this.timers.set(id,6);break
     case 'universal.chain':case 'universal.thunder':{
      const thunder=id==='universal.thunder',seen=new Set<Actor>()
      let source=p
      for(let i=0;i<(thunder?8:4);i++){
       const a=near(source,thunder?13:i?5:13,seen)
       if(!a)break
       const dest=point(a);seen.add(a)
       this.mark(thunder?{...dest,y:dest.y+5}:source,'ray',colours.arc,.055,.19,dest)
       hit(a,thunder?55:24)
       if(!thunder)source=dest
      }
      this.timers.set(id,thunder?7:3);break
     }
    }
   }
  }
  for(let i=this.shots.length-1;i>=0;i--){
   const b=this.shots[i]!,a=b.enemy
   if((b.life-=dt)<=0||!s.actors.includes(a)||a.hp<=0||a.friendly){this.shots.splice(i,1);continue}
   const target=point(a),len=Math.hypot(target.x-b.x,target.y-b.y,target.z-b.z)
   const f=Math.min(1,dt*17/Math.max(.001,len))
   const next={x:b.x+(target.x-b.x)*f,y:b.y+(target.y-b.y)*f,z:b.z+(target.z-b.z)*f}
   if(!s.lineClear(b,next)){this.shots.splice(i,1);continue}
   Object.assign(b,next)
   const fire=b.id==='universal.fireball',ice=b.id==='universal.bolt'
   const colour=fire?colours.fire:ice?colours.ice:colours.spirit
   this.mark(next,'bolt',colour,.19,dt)
   if(f===1){
    if(fire){area(target,2,v=>hit(v,31));this.mark(target,'ring',colour,2,.28)}
    else{if(ice)a.slow=2;hit(a,ice?23:27)}
    this.shots.splice(i,1)
   }
  }
  for(let i=this.fields.length-1;i>=0;i--){
   const f=this.fields[i]!
   if((f.life-=dt)<=0){this.fields.splice(i,1);continue}
   if((f.tick-=dt)>0)continue
   const root=f.id==='universal.root',well=f.id==='universal.well'
   f.tick=.25
   const ground={x:f.x,y:s.groundY(f.x,f.z)+.15,z:f.z}
   if(f.id==='universal.rime'){
    this.mark(ground,'ring',colours.ice,f.r,.27)
    area(f,f.r,a=>{a.slow=Math.max(a.slow,1.1)})
    continue
   }
   this.mark(ground,'ring',root?colours.spirit:well?colours.well:colours.fire,f.r,.27)
   if((f.trailDamage??10)>10)this.mark({...ground,y:ground.y+.18},'ring',colours.fire,f.r*.67,.27)
   // The primary well pulls for a second before its fireburst expands.
   // Its bounded hit set prevents multiple ticks from damaging the same foe.
   if(f.collapseHits&&f.life<=1.5&&f.life>.65){
    const radius=1.5+Math.min(3.75,(1.5-f.life)*5)
    this.mark({...ground,y:ground.y+.11},'ring',colours.fire,radius,.27)
    area(f,radius,a=>{
     if(!f.collapseHits!.has(a.id)){
      f.collapseHits!.add(a.id);hit(a,38)
     }
    })
   }
   area(f,f.r,a=>{
    if(root)a.root=.35
    else if(well){
     if(this.forged.has('blizzard')){a.slow=1.4;hit(a,5);this.mark(point(a),'ring',colours.ice,.75,.2)}
     if(this.forged.has('tempest-core')){hit(a,6);this.mark(ground,'ray',colours.arc,.05,.2,point(a))}
     a.knockX+=(f.x-a.motion.x)*3;a.knockZ+=(f.z-a.motion.z)*3}
    else hit(a,f.trailDamage??10)
   })
  }
 }
}
