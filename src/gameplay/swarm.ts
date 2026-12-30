import {EnemyMotion,profiles} from './enemy-behavior'
import type {Box} from './course'
import {ENEMY_STATS,ATTACK_SLOTS} from './combat-data'
export type Kind=keyof typeof profiles
export const roster=Object.keys(profiles) as Kind[]
const radii:Record<Kind,number>={Hollowling:.31,Barkbound:.82,Thornstalker:.35,Ruinboar:.70,Blightwisp:.29,Sporekeeper:.53,Duskfang:.36}
export const SWARM_LIMIT=200
type Point={x:number,z:number}
export type Actor={bossDamage?:(n:number)=>number,freeze:number,slow:number,root:number,fall:number,hp:number,maxHp:number,flash:number,buff:number,knockX:number,knockZ:number,ramHit:boolean,id:number,motion:EnemyMotion,previous:Point,previousYaw:number,y:number,radius:number,blocked:boolean}
export type AttackEvent={actor:Actor,action:string}
const crowdMix:Kind[]=[...roster,'Hollowling','Hollowling','Hollowling','Hollowling','Hollowling','Hollowling','Duskfang','Hollowling','Thornstalker','Ruinboar','Hollowling','Duskfang','Sporekeeper','Hollowling']
const size=2
const key=(x:number,z:number)=>Math.floor(x/size)+','+Math.floor(z/size)
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
/** One shared grid and local steering for the entire crowd. */
export class Swarm {
 wave=0
 readonly actors:Actor[]=[]
 readonly attacks:AttackEvent[]=[]
 readonly fallen:Actor[]=[]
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
 clear(){this.actors.length=0;this.attacks.length=0;this.fallen.length=0;this.cells.clear();this.distances.clear();this.serial=0;this.spawnWait=0;this.flowWait=0}
 groundY(x:number,z:number){return this.floor(x,z)}
 /** Segment test against authoritative world boxes and terrain at attack height. */
 lineClear(a:{x:number,y:number,z:number},b:{x:number,y:number,z:number}){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz),steps=Math.max(1,Math.ceil(d/.22))
  for(let i=1;i<=steps;i++){
   const t=i/steps,x=a.x+dx*t,y=a.y+dy*t,z=a.z+dz*t
   if(y<this.floor(x,z)+.025)return false
   for(const o of this.solids.get(key(x,z))??[])
    if(y>o.bottom&&y<o.bottom+o.height&&Math.abs(x-o.x)<o.width/2&&Math.abs(z-o.z)<o.depth/2)return false
  }
  return true
 }
 removeDefeated(){for(let i=this.actors.length-1;i>=0;i--)if(this.actors[i]!.hp<=0&&!this.actors[i]!.bossDamage){
  const a=this.actors.splice(i,1)[0]!;a.fall=.42;if(this.fallen.length<24)this.fallen.push(a)
 }}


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
  const id=this.serial++;this.actors.push({freeze:0,slow:0,root:0,fall:0,hp:ENEMY_STATS[kind].hp,maxHp:ENEMY_STATS[kind].hp,flash:0,buff:0,knockX:0,knockZ:0,ramHit:false,id,motion:new EnemyMotion(kind,x,z,id%2?1:-1),previous:{x,z},previousYaw:0,radius,y:this.floor(x,z),blocked:false})
  return true
 }
 /** Spawn into the connected land near the player; return actual accepted count. */
 seedNear(target:Point,count:number,minRadius=7,maxRadius=18){
  this.rebuild(target);this.flowWait=.6
  return this.fillNear(target,count,minRadius,maxRadius)
 }
 private fillNear(target:Point,count:number,minRadius:number,maxRadius:number){
  const start=this.actors.length,limit=Math.min(this.max,SWARM_LIMIT)
  for(let i=0;i<count&&this.actors.length<limit;i++)for(let n=0;n<36;n++){
   const angle=this.rng()*Math.PI*2,r=Math.sqrt(minRadius**2+this.rng()*(maxRadius**2-minRadius**2))
   const x=target.x+r*Math.sin(angle),z=target.z+r*Math.cos(angle)
   if(!this.distances.has(key(x,z)))continue
   if(this.spawn(this.wave ? (this.serial%3===0?roster[Math.floor(this.serial/3)%Math.min(roster.length,1+Math.floor(this.wave/5))]!: 'Hollowling') : crowdMix[this.serial%crowdMix.length]!,x,z)){
    const a=this.actors[this.actors.length-1]!
    a.motion.yaw=a.previousYaw=Math.atan2(target.x-x,target.z-z)
    break
   }
  }
  return this.actors.length-start
 }
 step(dt:number,target:Point,fill=true,combat=false,elapsed=0,stress=false){
  this.attacks.length=0;
  for(let i=this.fallen.length-1;i>=0;i--){const a=this.fallen[i]!;a.fall-=dt;if(a.fall<=0)this.fallen.splice(i,1)}
  this.flowWait-=dt
  if(this.flowWait<=0){this.rebuild(target);this.flowWait=.6}
  this.spawnWait-=dt
  if(fill&&this.spawnWait<=0){
   // Ordinary hordes stay with a travelling player. Only recycle far-offscreen
   // entities, never remove a visible foe because a nearer spawn is desired.
   let recycled=0
   for(let i=this.actors.length-1;i>=0&&recycled<12;i--){
    const a=this.actors[i]!
    if(Math.hypot(a.motion.x-target.x,a.motion.z-target.z)>43){this.actors.splice(i,1);recycled++}
   }
   if(this.actors.length<this.max){
    const cap=combat&&!stress?Math.min(this.max,this.wave?6+this.wave:18+Math.floor(elapsed*.9)):this.max
    const count=combat&&!stress?Math.min(Math.max(0,cap-this.actors.length),5):this.actors.length===0?7:Math.min(12,7+Math.floor(this.actors.length/24))
    if(count)this.fillNear(target,count,12,22)
   }
   this.spawnWait=combat&&!stress?1.2:.45
  }
  this.cells.clear()
  for(const a of this.actors){
   a.previous.x=a.motion.x;a.previous.z=a.motion.z;a.previousYaw=a.motion.yaw
   const k=key(a.motion.x,a.motion.z),list=this.cells.get(k)??[];list.push(a);this.cells.set(k,list)
  }
  let slots=combat?this.actors.filter(a=>a.motion.phase==='prepare'||a.motion.phase==='attack').length:0
  for(const a of this.actors){
   a.flash=Math.max(0,a.flash-dt);a.buff=Math.max(0,a.buff-dt)
   const m=a.motion,x=m.x,z=m.z,phase=m.phase
   const route=this.waypoint(a,target)
   let clear=true
   const dist=Math.hypot(target.x-x,target.z-z)
   if(m.phase==='approach'&&dist<=profiles[m.kind].range){
     for(let t=.45;t<dist;t+=.6)if(!this.free(x+(target.x-x)*t/dist,z+(target.z-z)*t/dist,.16,a.y)){clear=false;break}
   }
   a.freeze=Math.max(0,a.freeze-dt);a.root=Math.max(0,a.root-dt);a.slow=Math.max(0,a.slow-dt)
   const action=a.freeze>0?undefined:m.tick(a.slow>0?dt*.45:dt,target.x,target.z,a.blocked&&m.phase==='attack',route,clear&&(!combat||slots<ATTACK_SLOTS))
   if(combat){
    if(phase==='approach'&&m.phase==='prepare'){slots++;a.ramHit=false}
    if((phase==='prepare'||phase==='attack')&&m.phase==='recover')slots--
    if(action)this.attacks.push({actor:a,action})
   }
   if(a.root>0){m.x=x;m.z=z}
   let dx=m.x-x+a.knockX*dt,dz=m.z-z+a.knockZ*dt
   const drag=Math.exp(-9*dt);a.knockX*=drag;a.knockZ*=drag
   const ix=Math.floor(x/size),iz=Math.floor(z/size)
   for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++)for(const b of this.cells.get(i+','+j)??[]){
    if(b===a)continue
    const vx=x-b.previous.x,vz=z-b.previous.z,d=Math.hypot(vx,vz),want=a.radius+b.radius+.16
    if(d<want){const t=(want-d)/want*dt*5.2,ang=(a.id-b.id)*1.618;dx+=(d>.001?vx/d:Math.sin(ang))*t;dz+=(d>.001?vz/d:Math.cos(ang))*t}
   }
   const px=x-target.x,pz=z-target.z,pd=Math.hypot(px,pz),minimum=a.radius+.59
   if(pd<minimum&&pd>.001){dx+=px/pd*dt*6;dz+=pz/pd*dt*6}
   const maxStep=(m.phase==='attack'?12:profiles[m.kind].speed+2+Math.min(8,Math.hypot(a.knockX,a.knockZ)))*dt,len=Math.hypot(dx,dz)
   if(len>maxStep){dx*=maxStep/len;dz*=maxStep/len}
   // Remove motion that would push deeper into already occupied personal space.
   for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++)for(const b of this.cells.get(i+','+j)??[]){
    if(a===b)continue
    const vx=x-b.previous.x,vz=z-b.previous.z,d=Math.hypot(vx,vz)
    if(d<.0001||d>a.radius+b.radius+.05)continue
    const ux=vx/d,uz=vz/d,along=dx*ux+dz*uz
    if(along<0){dx-=along*ux;dz-=along*uz}
   }
   m.x=x;m.z=z
   if(this.free(x+dx,z,a.radius,a.y))m.x+=dx
   if(this.free(m.x,z+dz,a.radius,a.y))m.z+=dz
   a.blocked=Math.hypot(m.x-x,m.z-z)<.005&&len>.025
   a.y=this.floor(m.x,m.z)
   // Match walk cycles to actual travel instead of walking through an obstruction.
   if(m.phase==='approach')m.walk=Math.min(m.walk,Math.hypot(m.x-x,m.z-z)/(dt*profiles[m.kind].speed||1))
  }
  for(let pass=0;pass<2;pass++){
   this.cells.clear()
   for(const a of this.actors){const k=key(a.motion.x,a.motion.z),list=this.cells.get(k)??[];list.push(a);this.cells.set(k,list)}
   for(const a of this.actors){
    const m=a.motion,ix=Math.floor(m.x/size),iz=Math.floor(m.z/size)
    for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++)for(const b of this.cells.get(i+','+j)??[]){
     if(b.id<=a.id)continue
     const ox=m.x-b.motion.x,oz=m.z-b.motion.z,d=Math.hypot(ox,oz),need=a.radius+b.radius+.025
     if(d>=need)continue
     const angle=(a.id-b.id)*2.39996,ux=d>.0001?ox/d:Math.cos(angle),uz=d>.0001?oz/d:Math.sin(angle)
     const shift=Math.min(.075,(need-d)*.5)
     const ax=m.x+ux*shift,az=m.z+uz*shift,bx=b.motion.x-ux*shift,bz=b.motion.z-uz*shift
     if(this.free(ax,az,a.radius,a.y)){m.x=ax;m.z=az}
     if(this.free(bx,bz,b.radius,b.y)){b.motion.x=bx;b.motion.z=bz}
    }
    const dx=m.x-target.x,dz=m.z-target.z,d=Math.hypot(dx,dz),need=a.radius+.59
    if(d<need&&d>.0001){
     const shift=Math.min(.12,need-d),x=m.x+dx/d*shift,z=m.z+dz/d*shift
     if(this.free(x,z,a.radius,a.y)){m.x=x;m.z=z}
    }
   }
  }
  for(const a of this.actors)a.y=this.floor(a.motion.x,a.motion.z)
 }
}
