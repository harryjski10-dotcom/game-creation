import {EnemyMotion,profiles} from './enemy-behavior'
import type {Box} from './course'
import {ENEMY_STATS,ATTACK_SLOTS} from './combat-data'
export type Kind=keyof typeof profiles
export const roster=Object.keys(profiles) as Kind[]
const radii:Record<Kind,number>={Hollowling:.31,Barkbound:.82,Thornstalker:.35,Ruinboar:.70,Blightwisp:.29,Sporekeeper:.53,Duskfang:.36}
export const SWARM_LIMIT=200
type Point={x:number,z:number}
export type Actor={friendly?:number,elite?:boolean,bossDamage?:(n:number)=>number,freeze:number,slow:number,root:number,fall:number,hp:number,maxHp:number,flash:number,buff:number,knockX:number,knockZ:number,ramHit:boolean,id:number,motion:EnemyMotion,previous:Point,previousYaw:number,y:number,radius:number,blocked:boolean}
export type AttackEvent={actor:Actor,action:string}
const crowdMix:Kind[]=[...roster,'Hollowling','Hollowling','Hollowling','Hollowling','Hollowling','Hollowling','Duskfang','Hollowling','Thornstalker','Ruinboar','Hollowling','Duskfang','Sporekeeper','Hollowling']
export const waveRoster:Kind[]=['Hollowling','Duskfang','Barkbound','Thornstalker','Blightwisp','Ruinboar','Sporekeeper']
// After the seven introductions, alternate packs that ask for different responses.
// Keep front-line Hollowlings between specialists and reserve the final stretch
// of each pack for a second threat instead of always leading with a Sporekeeper.
const packs:readonly Kind[][]=[
 ['Barkbound','Duskfang','Blightwisp','Ruinboar'],
 ['Thornstalker','Hollowling','Barkbound','Thornstalker'],
 ['Ruinboar','Duskfang','Ruinboar','Blightwisp'],
 ['Sporekeeper','Barkbound','Thornstalker','Duskfang'],
 ['Duskfang','Blightwisp','Sporekeeper','Barkbound']
]
function campaignKind(wave:number,id:number):Kind{
 if(wave<=7){
  if(id===0)return waveRoster[wave-1]!
  if(id%3!==0)return 'Hollowling'
  return waveRoster[Math.floor(id/3)%wave]!
 }
 const pack=packs[(wave-8)%packs.length]!
 // Later waves introduce a specialist every two spawns instead of three.
 const spacing=wave>20?2:3
 return id%spacing===0?pack[Math.floor(id/spacing)%pack.length]!:'Hollowling'
}
const size=2
const FLOW_CACHE_LIMIT=16384
const neighbours=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]] as const
const key=(x:number,z:number)=>Math.floor(x/size)+','+Math.floor(z/size)
const noActors:Actor[]=[]
const noBoxes:Box[]=[]
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
/** One shared grid and local steering for the entire crowd. */
export const survivalBonus=(wave:number)=>Math.round(Math.max(0,wave-40)*10/3)
export class Swarm {
 endless=false
 wave=0
 readonly actors:Actor[]=[]
 readonly attacks:AttackEvent[]=[]
 readonly fallen:Actor[]=[]
 private readonly solids=new Map<string,Box[]>()
 private cells=new Map<string,Actor[]>()
 private serial=0
 private lastSpawnWave=0
 private spawnWait=0
 private flowWait=0
 private distances=new Map<string,number>()
 private wideDistances=new Map<string,number>()
 // Static terrain and baked colliders: directed neighbour tests depend on radius
 // and cell coordinates, not the player. Cache exact results (including blocked
 // edges), with a hard bound; dynamic terrain callers can disable this.
 private readonly flowEdges=[new Map<string,number>(),new Map<string,number>()]
 private readonly flowSeeds:(string|undefined)[]=[undefined,undefined]
 private stalled=new WeakMap<Actor,number>()
 private progress=new WeakMap<Actor,{distance:number,wait:number}>()
 constructor(private readonly floor:(x:number,z:number)=>number,boxes:readonly Box[],private readonly land:(x:number,z:number)=>boolean,private readonly rng= Math.random,readonly max=SWARM_LIMIT,private readonly staticNavigation=true){
  for(const b of boxes)for(let i=Math.floor((b.x-b.width/2-1)/size);i<=Math.floor((b.x+b.width/2+1)/size);i++)for(let j=Math.floor((b.z-b.depth/2-1)/size);j<=Math.floor((b.z+b.depth/2+1)/size);j++){
    const k=i+','+j,a=this.solids.get(k)??[];a.push(b);this.solids.set(k,a)
  }
 }
 clear(){this.actors.length=0;this.attacks.length=0;this.fallen.length=0;this.cells.clear();this.distances.clear();this.wideDistances.clear();this.flowSeeds.fill(undefined);for(const m of this.flowEdges)m.clear();this.serial=this.lastSpawnWave=0;this.spawnWait=0;this.flowWait=0}
 groundY(x:number,z:number){return this.floor(x,z)}
 /** Segment test against authoritative world boxes and terrain at attack height. */
 lineClear(a:{x:number,y:number,z:number},b:{x:number,y:number,z:number}){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,d=Math.hypot(dx,dy,dz),steps=Math.max(1,Math.ceil(d/.22))
  for(let i=1;i<=steps;i++){
   const t=i/steps,x=a.x+dx*t,y=a.y+dy*t,z=a.z+dz*t
   if(y<this.floor(x,z)+.025)return false
   for(const o of this.solids.get(key(x,z))??noBoxes)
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
  if(!Number.isFinite(y)||y<-1.25||(fromY!==undefined&&Math.abs(y-fromY)>.75))return false
  for(const b of this.solids.get(key(x,z))??noBoxes){
   if(y>=b.bottom+b.height-.025||y+1.4<=b.bottom)continue
   const dx=x-clamp(x,b.x-b.width/2,b.x+b.width/2),dz=z-clamp(z,b.z-b.depth/2,b.z+b.depth/2)
   if(dx*dx+dz*dz<r*r)return false
  }
  return true
 }
 // Use overlapping samples for the charge's damage radius, including thin walls.
 chargeReachable(a:Point,b:Point){return this.pathClear(a,b,.3)}
 private pathClear(a:Point,b:Point,r:number){
  const d=Math.hypot(b.x-a.x,b.z-a.z),steps=Math.max(1,Math.ceil(d/.55))
  let y=this.floor(a.x,a.z)
  for(let i=1;i<=steps;i++){
   const x=a.x+(b.x-a.x)*i/steps,z=a.z+(b.z-a.z)*i/steps
   if(!this.free(x,z,r,y))return false
   y=this.floor(x,z)
  }
  return true
 }
 private rebuild(target:Point){
  const sx=Math.floor(target.x/size),sz=Math.floor(target.z/size)
  const centre=(i:number,j:number)=>({x:(i+.5)*size,z:(j+.5)*size})
  const fields=[this.distances,this.wideDistances]
  for(let field=0;field<fields.length;field++){
   const map=fields[field]!,r=field===0?.36:.82,edges=this.flowEdges[field]!
   if(r>.5&&this.wave>0&&this.wave<3){map.clear();this.flowSeeds[field]=undefined;continue}
   // The seed is still evaluated against the current exact player position.
   const seeds=[]
   for(let i=sx-1;i<=sx+1;i++)for(let j=sz-1;j<=sz+1;j++){
    const p=centre(i,j)
    if(this.free(p.x,p.z,r))seeds.push({i,j,d:Math.hypot(p.x-target.x,p.z-target.z),p})
   }
   seeds.sort((a,b)=>a.d-b.d)
   const seed=seeds.find(s=>this.pathClear(s.p,target,.15))??seeds[0]
   if(!seed){map.clear();this.flowSeeds[field]=undefined;continue}
   const seedKey=seed.i+','+seed.j
   // BFS is identical for the same seed on the same static collision world.
   if(this.staticNavigation&&this.flowSeeds[field]===seedKey&&map.size)continue
   this.flowSeeds[field]=seedKey
   map.clear()
   const q:number[][]=[[seed.i,seed.j]]
   map.set(seedKey,0)
   for(let n=0;n<q.length;n++){
    const [i,j]=q[n]!,cell=i+','+j,d=map.get(cell)!
    if(d>=18)continue
    const a=centre(i!,j!)
    let mask=this.staticNavigation?(edges.get(cell)??0):0
    const initial=mask
    for(let edge=0;edge<neighbours.length;edge++){
     const [dx,dz]=neighbours[edge]!,u=i!+dx,v=j!+dz,k=u+','+v
     if(map.has(k))continue
     const bit=1<<edge,known=(mask&(bit<<8))!==0
     if(!known){
      const clear=this.pathClear(a,centre(u,v),r)
      mask|=bit<<8
      if(clear)mask|=bit
     }
     if(!(mask&bit))continue
     map.set(k,d+1);q.push([u,v])
    }
    if(this.staticNavigation&&mask!==initial){
     if(edges.size>=FLOW_CACHE_LIMIT&&!edges.has(cell))edges.delete(edges.keys().next().value!)
     edges.set(cell,mask)
    }
   }
  }
 }
 // Allies share the player-centred flow field when the formation slot is obstructed.
 allyRoute(from:Point,goal:Point,player:Point,radius:number,side:number):Point{
  if(this.pathClear(from,goal,radius))return goal
  return this.waypoint({motion:{...from,side},blocked:false,radius},player)
 }
 private waypoint(a:{motion:Point&{side:number},blocked:boolean,radius:number},target:Point):Point{
  const {x,z}=a.motion,d=Math.hypot(target.x-x,target.z-z)
  if(d<.001)return target
  const from={x,z},end=d>7?{x:x+(target.x-x)*7/d,z:z+(target.z-z)*7/d}:target
  if(!a.blocked&&this.pathClear(from,end,a.radius))return target
  const map=a.radius>.5?this.wideDistances:this.distances
  const i=Math.floor(x/size),j=Math.floor(z/size),current=map.get(key(x,z))??Infinity
  let best:Point|undefined,score=Infinity
  for(let u=i-2;u<=i+2;u++)for(let v=j-2;v<=j+2;v++){
   const p={x:(u+.5)*size,z:(v+.5)*size},dist=map.get(u+','+v)
   const length=Math.hypot(p.x-x,p.z-z)
   if(dist===undefined||dist>=current||length<.12||length>4.5||!this.pathClear(from,p,a.radius))continue
   const cost=dist+length*.23
   if(cost<score){score=cost;best=p}
  }
  if(best)return best
  // Local wall-following when the actor is between flow cells.
  const yaw=Math.atan2(target.x-x,target.z-z)
  for(const turn of [Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI*.75,-Math.PI*.75]){
   const angle=yaw+turn*a.motion.side,p={x:x+Math.sin(angle)*1.6,z:z+Math.cos(angle)*1.6}
   if(this.pathClear(from,p,a.radius))return p
  }
  return target
 }
 private recover(a:Actor,target:Point){
  const map=a.radius>.5?this.wideDistances:this.distances
  for(let n=0;n<48;n++){
   const angle=this.rng()*Math.PI*2,r=8+this.rng()*5
   const x=target.x+r*Math.sin(angle),z=target.z+r*Math.cos(angle)
   if(!map.has(key(x,z))||!this.free(x,z,a.radius)||this.actors.some(b=>b!==a&&Math.hypot(b.motion.x-x,b.motion.z-z)<a.radius+b.radius+.25))continue
   a.motion.x=a.previous.x=x;a.motion.z=a.previous.z=z;a.y=this.floor(x,z)
   a.motion.interrupt();a.knockX=a.knockZ=0;a.blocked=false;this.stalled.set(a,0);return
  }
 }
 spawn(kind:Kind,x:number,z:number){
  const radius=radii[kind]
  if(this.actors.length>=Math.min(SWARM_LIMIT,this.max)||!this.free(x,z,radius))return false
  if(this.actors.some(a=>Math.hypot(a.motion.x-x,a.motion.z-z)<a.radius+radius+.2))return false
  const id=this.serial++,base=this.wave&&kind==='Hollowling'?50:ENEMY_STATS[kind].hp
  this.lastSpawnWave=this.wave
  const elite=this.endless&&this.wave>=4&&id%Math.max(3,7-Math.floor(this.wave/10))===0
  const hp=this.endless?Math.ceil((base+survivalBonus(this.wave))*(elite?2:1)):base
  this.actors.push({elite,freeze:0,slow:0,root:0,fall:0,hp,maxHp:hp,flash:0,buff:elite?10:0,knockX:0,knockZ:0,ramHit:false,id,motion:new EnemyMotion(kind,x,z,id%2?1:-1),previous:{x,z},previousYaw:0,radius,y:this.floor(x,z),blocked:false})
  return true
 }
 /** Spawn into the connected land near the player; return actual accepted count. */
 seedNear(target:Point,count:number,minRadius=7,maxRadius=18){
  this.rebuild(target);this.flowWait=.6
  const added=this.fillNear(target,count,minRadius,maxRadius)
  // Retry on a wider ring if the normal spawn band has no accessible land.
  if(added||!this.wave)return added
  return this.fillNear(target,count,this.endless?5:minRadius,22)
 }
 private fillNear(target:Point,count:number,minRadius:number,maxRadius:number){
  const start=this.actors.length,limit=Math.min(this.max,SWARM_LIMIT)
  for(let i=0;i<count&&this.actors.length<limit;i++)for(let n=0;n<36;n++){
   const angle=this.rng()*Math.PI*2,r=Math.sqrt(minRadius**2+this.rng()*(maxRadius**2-minRadius**2))
   const x=target.x+r*Math.sin(angle),z=target.z+r*Math.cos(angle)
   if(!this.distances.has(key(x,z)))continue
   const available=Math.min(this.wave,waveRoster.length)
   const preferred=!this.wave?crowdMix[this.serial%crowdMix.length]!:
    !this.endless?campaignKind(this.wave,this.serial):
    this.lastSpawnWave!==this.wave?waveRoster[available-1]!:
    this.wave>8&&this.serial%2===0?waveRoster[2+Math.floor(this.serial/2)%5]!:
    this.serial%3===0?waveRoster[Math.floor(this.serial/3)%available]!:'Hollowling'
   // Preserve access to narrow spawn bands with a lightweight fallback.
   const wide=radii[preferred]>.5
   const fallback=this.wave>0&&wide&&(!this.wideDistances.size||n>=(this.endless?18:28))
   const kind=fallback?'Hollowling':preferred
   if(wide&&!fallback&&!this.wideDistances.has(key(x,z)))continue
   if(this.spawn(kind,x,z)){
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
   const cap=!this.wave?ATTACK_SLOTS:!this.endless&&this.wave<=3?1:Math.min(ATTACK_SLOTS,1+Math.floor(this.wave/3))
   const routed=route!==target
   const pace=this.endless?Math.min(1.45,.8+.023*this.wave):this.wave&&this.wave<=3?.78:1
   const action=a.freeze>0?undefined:m.tick(dt*pace*(a.slow>0?.45:1),target.x,target.z,a.blocked&&m.phase==='attack',route,clear&&(!routed)&&(!combat||slots<cap))
   if(combat){
    if(phase==='approach'&&m.phase==='prepare'){slots++;a.ramHit=false}
    if((phase==='prepare'||phase==='attack')&&m.phase==='recover')slots--
    if(action)this.attacks.push({actor:a,action})
   }
   if(a.root>0){m.x=x;m.z=z}
   let dx=m.x-x+a.knockX*dt,dz=m.z-z+a.knockZ*dt
   const drag=Math.exp(-9*dt);a.knockX*=drag;a.knockZ*=drag
   const ix=Math.floor(x/size),iz=Math.floor(z/size)
   for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++)for(const b of this.cells.get(i+','+j)??noActors){
    if(b===a)continue
    const vx=x-b.previous.x,vz=z-b.previous.z,want=a.radius+b.radius+.16
    if(vx*vx+vz*vz<want*want){const d=Math.hypot(vx,vz);const t=(want-d)/want*dt*5.2,ang=(a.id-b.id)*1.618;dx+=(d>.001?vx/d:Math.sin(ang))*t;dz+=(d>.001?vz/d:Math.cos(ang))*t}
   }
   const px=x-target.x,pz=z-target.z,pd=Math.hypot(px,pz),minimum=a.radius+.59
   if(pd<minimum&&pd>.001){dx+=px/pd*dt*6;dz+=pz/pd*dt*6}
   const maxStep=(m.phase==='attack'?12:profiles[m.kind].speed+2+Math.min(8,Math.hypot(a.knockX,a.knockZ)))*dt,len=Math.hypot(dx,dz)
   if(len>maxStep){dx*=maxStep/len;dz*=maxStep/len}
   // Remove motion that would push deeper into already occupied personal space.
   for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++)for(const b of this.cells.get(i+','+j)??noActors){
    if(a===b)continue
    const vx=x-b.previous.x,vz=z-b.previous.z,want=a.radius+b.radius+.05,d2=vx*vx+vz*vz
    if(d2<.0001**2||d2>want*want)continue
    const d=Math.hypot(vx,vz)
    const ux=vx/d,uz=vz/d,along=dx*ux+dz*uz
    if(along<0){dx-=along*ux;dz-=along*uz}
   }
   m.x=x;m.z=z
   if(this.free(x+dx,z,a.radius,a.y))m.x+=dx
   if(this.free(m.x,z+dz,a.radius,a.y))m.z+=dz
   a.blocked=Math.hypot(m.x-x,m.z-z)<.005&&len>.025
   a.y=this.floor(m.x,m.z)
   if(this.wave&&a.hp>0){
    const moved=Math.hypot(m.x-x,m.z-z),far=dist>32
    const trapped=(routed||dist>profiles[m.kind].range+.5)&&m.phase==='approach'&&moved<dt*.22&&a.root<=0&&a.freeze<=0
    const disconnected=dist>4&&!(a.radius>.5?this.wideDistances:this.distances).has(key(m.x,m.z))
    const wait=far||trapped||disconnected?(this.stalled.get(a)??0)+dt:Math.max(0,(this.stalled.get(a)??0)-dt*2)
    this.stalled.set(a,wait)
    const prior=this.progress.get(a)??{distance:dist,wait:0}
    if(!routed||m.phase!=='approach'||dist<prior.distance-1||a.root>0||a.freeze>0){prior.wait=0;prior.distance=dist}
    else prior.wait+=dt
    this.progress.set(a,prior)
    if(wait>(far?3:disconnected?8:10)||prior.wait>14){this.recover(a,target);prior.wait=0;prior.distance=dist}
   }
   // Match walk cycles to actual travel instead of walking through an obstruction.
   if(m.phase==='approach')m.walk=Math.min(m.walk,Math.hypot(m.x-x,m.z-z)/(dt*profiles[m.kind].speed||1))
  }
  for(let pass=0;pass<2;pass++){
   this.cells.clear()
   for(const a of this.actors){const k=key(a.motion.x,a.motion.z),list=this.cells.get(k)??[];list.push(a);this.cells.set(k,list)}
   for(const a of this.actors){
    const m=a.motion,ix=Math.floor(m.x/size),iz=Math.floor(m.z/size)
    for(let i=ix-1;i<=ix+1;i++)for(let j=iz-1;j<=iz+1;j++)for(const b of this.cells.get(i+','+j)??noActors){
     if(b.id<=a.id)continue
     const ox=m.x-b.motion.x,oz=m.z-b.motion.z,need=a.radius+b.radius+.025
     if(ox*ox+oz*oz>=need*need)continue
     const d=Math.hypot(ox,oz)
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
