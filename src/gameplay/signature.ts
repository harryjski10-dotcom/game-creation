import {Formation} from './summons'
import {forms} from './expansion'
import type {Combat} from './combat'
import type {Movement,Position} from './movement'
import type {Actor,Swarm} from './swarm'
import {ENEMY_STATS} from './combat-data'
import {profiles} from './enemy-behavior'
import {arts} from './mastery-arts'
type Hit=(enemy:Actor,damage:number,force:number,from:Position,interrupt?:boolean)=>void
type Mark=(p:Position,r:number)=>void
type Unit=Position&{walk?:number,stride?:number,lastX?:number,lastZ?:number,life:number,attack:number,yaw:number,age:number,armour?:number,kind:'grave'|'turret'|'weapon'|'wolf'|'guardian'|'knight'|'archer'|'armoured'|'copy'|'drone',home:Position}
const dist=(p:Position,a:Actor)=>Math.hypot(a.motion.x-p.x,a.motion.z-p.z)
const point=(a:Actor)=>({x:a.motion.x,y:a.y,z:a.motion.z})
export class Signature{
 alternate=false;trail=0;drone=10;rotation=0
 pulses=0
 zones:{at:Position,life:number,tick:number,kind:'fire'|'rift'|'crack'}[]=[]
 zone(at:Position,kind:'fire'|'rift'|'crack',life:number){
  if(this.zones.length<18)this.zones.push({at:{...at},kind,life,tick:0})
 }
 cooldown=0;time=0;age=0;wait=0;shots=0;heading=0
 units:Unit[]=[]
 converts:Actor[]=[]
 private recruitTarget=new WeakMap<Actor,Actor>()
 field?:Position
 impacts:{at:Position,delay:number,arrow:boolean,radius?:number,power?:number}[]=[]
 reset(){Object.assign(this,new Signature());this.field=undefined}
 convert(a:Actor,s:Swarm,c:Combat){
  if(a.bossDamage||a.elite||a.hp<=0||this.converts.length>=(c.evolved?3:2))return false
  const index=s.actors.indexOf(a)
  if(index<0)return false
  s.actors.splice(index,1)
  a.motion.interrupt();a.friendly=15;this.converts.push(a)
  // One wave credit on recruitment. No death drop or second credit on expiry.
  c.kills++;return true
 }
 step(dt:number,c:Combat,m:Movement,s:Swarm,pressed:boolean,hit:Hit,mark:Mark){
  const id=c.character,p=m.position
  this.cooldown=Math.max(0,this.cooldown-dt)
  const nearest=(q:Position,r:number)=>{
   let best:Actor|undefined
   for(const a of s.actors){
    if(a.hp<=0)continue
    const d=dist(q,a)
    if(d<r&&s.lineClear({...q,y:q.y+.85},{...point(a),y:a.y+.85})){best=a;r=d}
   }
   return best
  }
  const area=(q:Position,r:number,power:number)=>{
   mark(q,r)
   for(const a of s.actors){
    if(a.hp<=0||dist(q,a)>r+a.radius||Math.abs(q.y-a.y)>3||!s.lineClear({...q,y:q.y+.7},{...point(a),y:a.y+.7}))continue
    if(!a.bossDamage){
     if(id==='Rootkeeper')a.root=1.6
     if(id==='Frostweaver')a.freeze=c.evolved?5:3.5
    }
    hit(a,power,5,q,true)
   }
  }
  if(pressed&&c.has(2)&&!this.cooldown&&!m.traversal?.plunge){
   this.alternate=c.alternate;this.cooldown=(this.alternate?forms[id].cd:arts[id][6])*(c.run.masteryLevel>=27?.85:1)
   this.age=this.wait=this.pulses=0;this.field={...p};this.units=[]
   const target=nearest(p,13)
   this.heading=target?Math.atan2(target.motion.x-p.x,target.motion.z-p.z):m.facing
   c.shieldPose=.38
   const summon=(kind:Unit['kind'],count:number,life:number)=>{
    for(let i=0;i<count;i++){
     const angle=i*2*Math.PI/count+this.heading
     let x=p.x+Math.sin(angle)*1.8,z=p.z+Math.cos(angle)*1.8
     if(id==='Gravecaller'){
      // Search alternate ring points before allowing a summon into a blocked slot.
      for(let k=0;k<36;k++){
       const trial=angle+(k%12)*Math.PI/6,r=1.8+Math.floor(k/12)*.86
       x=p.x+Math.sin(trial)*r;z=p.z+Math.cos(trial)*r
       if(s.free(x,z,.36)&&s.chargeReachable(p,{x,z})&&this.units.every(v=>Math.hypot(x-v.x,z-v.z)>.86))break
       x=p.x;z=p.z
      }
     }else if(!s.free(x,z,.32,p.y)){x=p.x;z=p.z}
     const home={x,z,y:s.groundY(x,z)}
     const armoured=kind==='grave'&&id==='Gravecaller'&&c.run.masteryLevel>=35
     const role=armoured?c.run.masteryLevel>=40&&i%3===2?'archer':'armoured':kind
     this.units.push({...home,home,life,age:0,kind:role,armour:armoured?3:0,attack:.65+i*.12,yaw:this.heading})
    }
   }
   this.time=1
   if(this.alternate){
    switch(id){
     case 'Ironclad':summon('knight',6,1.35);this.time=1.35;break
     case 'Embermage':this.time=8;break
     case 'Thornwalker':summon('wolf',2,22);this.time=22;break
     case 'Rift Rider':summon('copy',3,10);this.time=10;break
     case 'Runegolem':this.time=12;break
     case 'Gravecaller':summon('grave',8,25);this.time=25;break
     case 'Bloodforged':this.time=2.4;break
     case 'Rootkeeper':summon('guardian',3,20);this.time=20;break
     case 'Scrapling':this.time=12;break
     case 'Runesmith':this.time=3;break
     case 'Windstrider':this.time=5;break
     case 'Frostweaver':this.time=15;break
    }
   }else switch(id){
    case 'Ironclad':this.time=.55;break
    case 'Rift Rider':this.time=c.evolved?1:.75;break
    case 'Runegolem':m.launch(9);this.time=4;break
    case 'Gravecaller':summon('grave',c.evolved?5:3,20);break
    case 'Scrapling':summon('turret',1,18);break
    case 'Runesmith':summon('weapon',c.evolved?5:3,12);break
    case 'Bloodforged':this.time=c.evolved?11:8;break
    case 'Rootkeeper':this.time=9;break
    case 'Windstrider':this.time=2.2;break
    case 'Frostweaver':area(p,c.evolved?10:8,85);break
    case 'Thornwalker':case 'Embermage':this.time=3;break
   }
  }
  for(let i=this.impacts.length-1;i>=0;i--){
   const drop=this.impacts[i]!
   if((drop.delay-=dt)<=0){area(drop.at,drop.radius??(drop.arrow?2:3.6),drop.power??(drop.arrow?23:72));this.impacts.splice(i,1)}
  }
  for(let i=this.zones.length-1;i>=0;i--){
   const zone=this.zones[i]!
   if((zone.life-=dt)<=0){this.zones.splice(i,1);continue}
   if((zone.tick-=dt)<=0){
    zone.tick=.44
    const radius=zone.kind==='crack'?1.4:1.95
    for(const a of s.actors)if(a.hp>0&&dist(zone.at,a)<radius+a.radius&&s.lineClear({...zone.at,y:zone.at.y+.8},{...point(a),y:a.y+.8}))hit(a,zone.kind==='crack'?22:10,1,zone.at)
   }
  }
  if(this.time>0){
   this.age+=dt;this.time=Math.max(0,this.time-dt);this.wait-=dt
   if(this.alternate){
    if(this.wait<=0){
     const a=nearest(p,22),q=a?point(a):p
     switch(id){
      case 'Ironclad':
       this.wait=.16
       for(const u of this.units){
        u.x+=Math.sin(this.heading)*1.6;u.z+=Math.cos(this.heading)*1.6;u.y=s.groundY(u.x,u.z)
        area(u,1.45,24)
       }break
      case 'Embermage':this.wait=.55;this.zone(p,'fire',2);area(q,4,62);break
      case 'Bloodforged':
       this.wait=.29
       if(a&&this.pulses++<8){c.swingTime=0;c.swingDirection*=-1;c.swingYaw=Math.atan2(q.x-p.x,q.z-p.z);area(q,2.4,65)}
       break
      case 'Runesmith':this.wait=.96;if(this.pulses++<3){area(q,6,165);this.zone(q,'crack',2)}break
      case 'Windstrider':this.wait=.05;area(p,4.5,8);break
      case 'Frostweaver':this.wait=1;area(p,26,28);break
      case 'Scrapling':this.wait=.42;area(q,3,50);break
      case 'Runegolem':this.wait=1.6;area(p,5,55);break
      default:this.wait=1
     }
    }
   }else if(id==='Ironclad'||id==='Rift Rider'){
    const speed=id==='Ironclad'?16:21
    m.velocity.x=Math.sin(this.heading)*speed;m.velocity.z=Math.cos(this.heading)*speed
    c.hurt=Math.max(.12,c.hurt)
    if(!this.time||this.wait<=0){this.wait=.17;if(id==="Rift Rider")this.zone(p,"rift",2.25);area(p,this.time?1.85:3.8,this.time?26:78)}
    if(!this.time&&id==='Ironclad'){c.swingTime=0;c.swingYaw=this.heading;c.combo=0;c.swingCharged=true}
   }else if(id==='Runegolem'){
    if(!m.grounded)this.wait=0
    else if(this.wait<=0&&this.age>.12){area(p,4.5+this.pulses*1.2,58);this.wait=.28;if(++this.pulses===3)this.time=0}
   }else if(this.wait<=0){
    if(id==='Embermage'||id==='Thornwalker'){
     const arrow=id==='Thornwalker',a=nearest(p,16)
     this.wait=arrow?.135:.56
     if(a)this.impacts.push({at:point(a),delay:arrow?.27:.45,arrow})
    }
    if(id==='Rootkeeper'&&this.field){this.wait=1.2;area(this.field,6,30)}
    if(id==='Windstrider'){this.wait=.27;area(p,3.6,29)}
   }
  }
  const level=c.run.masteryLevel
  if(level>=35&&(id==='Rift Rider'||id==='Frostweaver')&&(this.trail-=dt)<=0){
   this.trail=.28;this.zone(p,'rift',2.3)
  }
  if(level>=40&&id==='Rift Rider'&&(this.rotation-=dt)<=0){
   this.rotation=.3
   for(const side of [-1,1])area({x:p.x+side*3*Math.sin(c.elapsed*4),z:p.z+side*3*Math.cos(c.elapsed*4),y:p.y},1.35,18)
  }
  if(level>=45&&id==='Scrapling'&&(this.drone-=dt)<=0){
   this.drone=16;this.units.push({...p,home:{...p},kind:'drone',age:0,life:6,attack:.2,yaw:0})
  }
  const party=id==='Gravecaller'&&(this.units.length||this.converts.length)?new Formation(s,p,this.heading):undefined
  for(let i=this.units.length-1;i>=0;i--){
   const u=this.units[i]!
   if((u.life-=dt)<=0){this.units.splice(i,1);continue}
   u.age+=dt;u.attack-=dt
   const sword=['weapon','copy','drone'].includes(u.kind),grave=!sword&&u.kind!=='turret'
   if(this.alternate&&id==='Ironclad')continue
   const archer=u.kind==='archer'
   if(u.armour&&u.armour>0&&Math.hypot(p.x-u.x,p.z-u.z)<3){
    const arrow=c.projectiles.findIndex(v=>Math.hypot(v.x-u.x,v.z-u.z)<1.12)
    if(arrow>=0){c.projectiles.splice(arrow,1);u.armour--;mark(u,1.1)}
   }
   if(sword){
    const q=c.elapsed*3+i*Math.PI*2/this.units.length
    u.x=p.x+Math.sin(q)*2;u.y=u.kind==="copy"?p.y:p.y+1+.22*Math.sin(q*2);u.z=p.z+Math.cos(q)*2
   }
   party?.add(u,.36)
   const a=party?party.target(u,10):nearest(u,grave?10:14)
   if(u.age<.6)continue
   const goal=a?point(a):p,d=Math.hypot(goal.x-u.x,goal.z-u.z)
   u.yaw=Math.atan2(goal.x-u.x,goal.z-u.z)
   if(party&&(!a||archer)){
    const x=u.x,z=u.z
    const step=party.follow(u,.36,i,this.units.length,dt)
    if(!a)u.yaw=step?Math.atan2(u.x-x,u.z-z):m.facing
    u.y=s.groundY(u.x,u.z)
   }else if(grave&&!archer&&d>(a?1.25:2)){
    const x=u.x+Math.sin(u.yaw)*dt*5,z=u.z+Math.cos(u.yaw)*dt*5
    if(party)party.move(u,.36,x-u.x,z-u.z)
    else if(s.free(x,z,.23,u.y)){u.x=x;u.z=z;u.y=s.groundY(x,z)}
   }
   if(a&&(!grave||archer||d<=1.55)&&u.attack<=0){
    u.attack=grave?.82:sword?1.1:c.evolved?.28:.45
    hit(a,id==='Rift Rider'?32*c.spec.damage/115*.3:id==='Rootkeeper'?49:id==='Thornwalker'?34:grave?32*c.spec.damage/115*.35:sword?22:18,1,u)
    if(!grave||archer)c.magic.sparks.length<48&&c.magic.sparks.push({x:u.x,y:u.y+(sword?0:1),z:u.z,shape:'ray',r:.1,colour:'#ffda86',life:.1,end:{...point(a),y:a.y+.8}})
   }
  }
  for(let i=this.converts.length-1;i>=0;i--){
   const a=this.converts[i]!,v=a.motion
   if((a.friendly=(a.friendly??0)-dt)<=0||a.hp<=0){if(level>=45)area(point(a),3.5,48);this.converts.splice(i,1);continue}
   party?.add(v,a.radius)
   const locked=this.recruitTarget.get(a)
   const target=v.phase==='approach'?(party?party.target(point(a),16):nearest(point(a),16)):locked&&locked.hp>0&&!locked.friendly?locked:undefined
   a.previous.x=v.x;a.previous.z=v.z;a.previousYaw=v.yaw
   if(!target&&party&&v.phase==='approach'){
    this.recruitTarget.delete(a)
    const step=party.follow(v,a.radius,i,this.converts.length,dt,true)
    v.walk=Math.min(1,step/(dt*4||1))
    v.yaw=step?Math.atan2(v.x-a.previous.x,v.z-a.previous.z):m.facing
    continue
   }
   const wasApproach=v.phase==='approach'
   const goal=target?point(target):p
   const action=v.tick(dt,goal.x,goal.z,false,undefined,!!target)
   if(wasApproach&&v.phase==='prepare'&&target)this.recruitTarget.set(a,target)
   if(v.phase==='approach')this.recruitTarget.delete(a)
   if(!s.free(v.x,v.z,a.radius,a.y)){
    const dx=v.x-a.previous.x,dz=v.z-a.previous.z
    v.x=a.previous.x;v.z=a.previous.z
    party?.move(v,a.radius,dx,dz)
   }
   a.y=s.groundY(v.x,v.z)
   if(action&&target&&dist(point(a),target)<=profiles[v.kind].range+.2&&Math.abs(a.y-target.y)<2.5&&s.lineClear({...point(a),y:a.y+.85},{...point(target),y:target.y+.85})){
    hit(target,ENEMY_STATS[v.kind].damage*.6/c.strength/(1+.15*c.run.ranks.power),2,point(a))
    if(dist(point(a),target)<2.4)a.hp-=ENEMY_STATS[target.motion.kind].damage
   }
  }
  if(party){
   party.separate()
   for(const u of this.units){
    const travel=Math.hypot(u.x-(u.lastX??u.x),u.z-(u.lastZ??u.z))
    u.walk=(u.walk??0)+(Math.min(1,travel/(dt*3||1))-(u.walk??0))*(1-Math.exp(-16*dt))
    u.stride=(u.stride??0)+Math.min(travel*4,dt*20)
    u.lastX=u.x;u.lastZ=u.z;u.y=s.groundY(u.x,u.z)
   }
   for(const a of this.converts)a.y=s.groundY(a.motion.x,a.motion.z)
  }
 }
}
