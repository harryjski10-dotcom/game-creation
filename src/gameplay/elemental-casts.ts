// Original bespoke cast timelines. Damage and render describe the same expanding
// front / delayed crystal, never a decorative effect with instant hidden damage.
import type {Actor,Swarm} from './swarm'
import type {Spark} from './magic'
import type {Benefits,TargetBatch} from './resonance'
import {inscriptions} from './inscriptions'
type Point={x:number,y:number,z:number}
type Id='universal.U003'|'universal.U018'
type Emit=(v:Spark)=>void
type Strike=(a:Actor,n:number)=>void
const duration={ 'universal.U003':.58,'universal.U018':.78 } as const
const radius={ 'universal.U003':4.2,'universal.U018':2.9 } as const
const cooldown={ 'universal.U003':3.6,'universal.U018':4.5 } as const
const position=(a:Actor)=>({x:a.motion.x,y:a.y+.75,z:a.motion.z})
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
type Cast={id:Id,at:Point,age:number,base:number,seen:Set<number>}
export function elementalId(id:string):id is Id{return id==='universal.U003'||id==='universal.U018'}
export class ElementalCasts{
 private active:Cast[]=[]
 clear(){this.active=[]}
 start(id:Id,p:Point,s:Swarm,b:Benefits,owned:ReadonlySet<string>,emit:Emit,batch:TargetBatch){
  const reach=id==='universal.U003'?radius[id]:10
  const targets=batch.query(reach).filter(a=>a.hp>0&&!a.friendly).sort((a,b)=>distance(p,position(a))-distance(p,position(b)))
  const target=targets[0];if(!target)return .2
  // Grounded origin, rather than an airborne ring at torso height.
  const x=id==='universal.U003'?p.x:target.motion.x,z=id==='universal.U003'?p.z:target.motion.z
  const at={x,z,y:s.groundY(x,z)+.08}
  const [,tier,,,pair]=inscriptions[id]
  const base=(id==='universal.U003'?16:26)*(1+tier*.12)*(owned.has(pair)?1.35:1)*(1+Math.min(40,b.level)*.018)
  this.active.push({id,at,age:0,base,seen:new Set()})
  emit({...at,shape:id==='universal.U003'?'emberWave':'crystalSeed',colour:id==='universal.U003'?'#ff703e':'#86eaff',r:radius[id],life:duration[id],total:duration[id]})
  return cooldown[id]
 }
 step(dt:number,s:Swarm,hit:Strike,emit:Emit){
  for(let i=this.active.length-1;i>=0;i--){
   const c=this.active[i]!,end=duration[c.id],r=radius[c.id],before=c.age
   c.age=Math.min(end,c.age+dt)
   const wave=c.id==='universal.U003'
   // The seed visibly grows first. Only the actual fracture damages foes.
   if(wave||c.age>=end){
    const front=wave?r*c.age/end:r
    for(const a of s.actors){
     if(a.hp<=0||a.friendly||c.seen.has(a.id))continue
     const ap=position(a),d=distance(c.at,ap)
     if(d-a.radius>front||wave&&d+a.radius<r*before/end-.24||Math.abs(ap.y-c.at.y)>2.6||
       !s.lineClear({...c.at,y:c.at.y+.67},ap))continue
     c.seen.add(a.id)
     if(!wave&&!a.bossDamage)a.freeze=Math.max(a.freeze,1.05)
     hit(a,Math.round(c.base*(wave&&a.hp/a.maxHp>.7?2:1)))
    }
   }
   if(c.age>=end){
    if(!wave)emit({...c.at,shape:'crystalBurst',colour:'#86eaff',r,life:.43,total:.43})
    this.active.splice(i,1)
   }
  }
 }
}
