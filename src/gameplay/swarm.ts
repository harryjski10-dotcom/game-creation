import {EnemyMotion,profiles} from './enemy-behavior'
import type {Box} from './course'
export type Kind=keyof typeof profiles
export const roster=Object.keys(profiles) as Kind[]
const radii:Record<Kind,number>={Hollowling:.31,Barkbound:.78,Thornstalker:.35,Ruinboar:.58,Blightwisp:.29,Sporekeeper:.48,Duskfang:.36}
export const SWARM_LIMIT=200
type Point={x:number,z:number}
type Actor={id:number,motion:EnemyMotion,previous:Point,y:number,radius:number,blocked:boolean}
const size=2
const key=(x:number,z:number)=>Math.floor(x/size)+','+Math.floor(z/size)
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
/** One shared grid and local steering for the entire crowd. */
export class Swarm {
 readonly actors:Actor[]=[]
 private readonly solids=new Map<string,Box[]>()
 private cells=new Map<string,Actor[]>()
 private serial=0
 private spawnWait=0
 private flowWait=0
 private distances=new Map<string,number>()
 constructor(private readonly floor:(x:number,z:number)=>number,boxes:readonly Box[],private readonly land:(x:number,z:number)=>boolean,private readonly rng= Math.random,readonly max=SWARM_LIMIT){
  for(const b of boxes)for(let i=Math.floor((b.x-b.width/2-1)/size);i<=Math.floor((b.x+b.width/2+1)/size);i++)for(let j=Math.floor((b.z-b.depth/2-1)/size);j<=Math.floor((b.z+b.depth/2+1)/size);j++){
    const k=i+','+j,a=this.solids.get(k)??[];a.push(b);this.solids.set(k,a)
  }
 }
 clear(){this.actors.length=0;this.cells.clear();this.distances.clear();this.serial=0;this.spawnWait=0;this.flowWait=0}
 free(x:number,z:number,r:number,fromY?:number){
  if(!this.land(x,z))return false
  const y=this.floor(x,z)
  if(!Number.isFinite(y)||y<-.35||(fromY!==undefined&&Math.abs(y-fromY)>.75))return false
  for(const b of this.solids.get(key(x,z))??[]){
   if(y>=b.bottom+b.height-.025||y+1.4<=b.bottom)continue
   const dx=x-clamp(x,b.x-b.width/2,b.x+b.width/2),dz=z-clamp(z,b.z-b.depth/2,b.z+b.depth/2)
   if(dx*dx+dz*dz<r*r)return false
  }
  return true
 }
 private rebuild(target:Point){
  // Bounded shared flow field near the player. Wide obstacles are routed around
  // once per group, instead of each enemy calculating a path every frame.
  this.distances.clear()
  const sx=Math.floor(target.x/size),sz=Math.floor(target.z/size),q=[[sx,sz]]
  this.distances.set(sx+','+sz,0)
  for(let n=0;n<q.length;n++){
   const [i,j]=q[n]!,d=this.distances.get(i+','+j)!
   if(d>=24)continue
   const y=this.floor((i!+.5)*size,(j!+.5)*size)
   for(const [u,v] of [[i!+1,j!],[i!-1,j!],[i!,j!+1],[i!,j!-1]]){
    const k=u+','+v,x=(u!+.5)*size,z=(v!+.5)*size
    if(this.distances.has(k)||!this.free(x,z,.48,y))continue
    this.distances.set(k,d+1);q.push([u!,v!])
   }
  }
 }
 private waypoint(a:Actor,target:Point):Point{
  const {x,z}=a.motion,d=Math.hypot(target.x-x,target.z-z)
  // Test line of movement for the next few metres before using the flow field.
  if(d<.001)return target
  let direct=true
  for(let t=.6;t<Math.min(d,6);t+=.7)if(!this.free(x+(target.x-x)*t/d,z+(target.z-z)*t/d,a.radius,a.y)){direct=false;break}
  if(direct&&!a.blocked)return target
  const i=Math.floor(x/size),j=Math.floor(z/size)
  let best:Point|undefined,score=Infinity
  for(const [u,v] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
    const p={x:(u!+.5)*size,z:(v!+.5)*size},dist=this.distances.get(u+','+v)
    if(dist===undefined||!this.free(p.x,p.z,a.radius,a.y))continue
    if(dist<score){score=dist;best=p}
  }
  return best??target
 }
 spawn(kind:Kind,x:number,z:number){
  const radius=radii[kind]
  if(this.actors.length>=Math.min(SWARM_LIMIT,this.max)||!this.free(x,z,radius))return false
  if(this.actors.some(a=>Math.hypot(a.motion.x-x,a.motion.z-z)<a.radius+radius+.2))return false
  const id=this.serial++;this.actors.push({id,motion:new EnemyMotion(kind,x,z,id%2?1:-1),previous:{x,z},radius,y:this.floor(x,z),blocked:false})
  return true
 }
 step(dt:number,target:Point,fill=true){
  this.flowWait-=dt
  if(this.flowWait<=0){this.rebuild(target);this.flowWait=.6}
  this.spawnWait-=dt
  if(fill&&this.spawnWait<=0&&this.actors.length<this.max){
   const count=this.actors.length===0?7:Math.min(5,1+Math.floor(this.actors.length/25))
   for(let i=0;i<count;i++)for(let attempt=0;attempt<16;attempt++){
    const angle=this.rng()*Math.PI*2,r=10+11*this.rng()
    if(this.spawn(roster[(this.serial)%roster.length]!,target.x+r*Math.sin(angle),target.z+r*Math.cos(angle)))break
   }
   this.spawnWait=.65
  }
  this.cells.clear()
  for(const a of this.actors){a.previous={x:a.motion.x,z:a.motion.z};const k=key(a.motion.x,a.motion.z),list=this.cells.get(k)??[];list.push(a);this.cells.set(k,list)}
  for(const a of this.actors){
   const m=a.motion,x=m.x,z=m.z
   const route=this.waypoint(a,target)
   let clear=true
   const dist=Math.hypot(target.x-x,target.z-z)
   if(m.phase==='approach'&&dist<=profiles[m.kind].range){
     for(let t=.45;t<dist;t+=.6)if(!this.free(x+(target.x-x)*t/dist,z+(target.z-z)*t/dist,.16,a.y)){clear=false;break}
   }
   m.tick(dt,target.x,target.z,a.blocked&&m.phase==='attack',route,clear)
   let dx=m.x-x,dz=m.z-z
   const ix=Math.floor(x/size),iz=Math.floor(z/size)
   for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++)for(const b of this.cells.get(i+','+j)??[]){
    if(b===a)continue
    const vx=x-b.previous.x,vz=z-b.previous.z,d=Math.hypot(vx,vz),want=a.radius+b.radius+.12
    if(d<want){const t=(want-d)/want*dt*2.9,ang=(a.id-b.id)*1.618;dx+=(d>.001?vx/d:Math.sin(ang))*t;dz+=(d>.001?vz/d:Math.cos(ang))*t}
   }
   const px=x-target.x,pz=z-target.z,pd=Math.hypot(px,pz),minimum=a.radius+.45
   if(pd<minimum&&pd>.001){dx+=px/pd*dt*3;dz+=pz/pd*dt*3}
   const maxStep=(m.phase==='attack'?12:profiles[m.kind].speed+2)*dt,len=Math.hypot(dx,dz)
   if(len>maxStep){dx*=maxStep/len;dz*=maxStep/len}
   m.x=x;m.z=z
   if(this.free(x+dx,z,a.radius,a.y))m.x+=dx
   if(this.free(m.x,z+dz,a.radius,a.y))m.z+=dz
   a.blocked=Math.hypot(m.x-x,m.z-z)<.005&&len>.025
   a.y=this.floor(m.x,m.z)
  }
 }
}
