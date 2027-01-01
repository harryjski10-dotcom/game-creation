import type {Actor,Swarm} from './swarm'
import type {Position} from './movement'

type Point={x:number,z:number}
type Member={at:Point,r:number}
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)

// Temporary state for one simulation step. Slots stay fixed relative to the cast,
// so changing aim doesn't make the entire group orbit the caster.
export class Formation {
 private claims=new Map<Actor,number>()
 private group:Member[]=[]
 constructor(private world:Swarm,private player:Position,private heading:number){}
 target(q:Position,range:number){
  if(distance(q,this.player)>12)return
  let best:Actor|undefined,score=Infinity
  for(const a of this.world.actors){
   if(a.hp<=0||a.friendly||distance(a.motion,this.player)>11)continue
   const d=distance(q,a.motion),cost=d+2*(this.claims.get(a)??0)
   if(d>=range||cost>=score||Math.abs(a.y-q.y)>2.5)continue
   if(!this.world.lineClear({...q,y:q.y+.85},{x:a.motion.x,y:a.y+.85,z:a.motion.z}))continue
   score=cost;best=a
  }
  if(best)this.claims.set(best,(this.claims.get(best)??0)+1)
  return best
 }
 follow(at:Point,r:number,index:number,count:number,dt:number,recruit=false){
  const angle=this.heading+index*Math.PI*2/count+(recruit?Math.PI:0)
  const radius=recruit?3.25:2
  const goal={x:this.player.x+radius*Math.sin(angle),z:this.player.z+radius*Math.cos(angle)}
  const next=this.world.allyRoute(at,goal,this.player,r,index%2?1:-1)
  const length=distance(at,next)
  if(length<.12)return 0
  const step=Math.min(length,dt*Math.min(12,4.5+Math.max(0,distance(at,this.player)-3)))
  return this.move(at,r,(next.x-at.x)*step/length,(next.z-at.z)*step/length)?step:0
 }
 move(at:Point,r:number,dx:number,dz:number){
  const x=at.x+dx,z=at.z+dz,y=this.world.groundY(at.x,at.z)
  if(this.world.free(x,z,r,y)){at.x=x;at.z=z;return true}
  if(dx&&this.world.free(x,at.z,r,y)){at.x=x;return true}
  if(dz&&this.world.free(at.x,z,r,y)){at.z=z;return true}
  return false
 }
 add(at:Point,r:number){this.group.push({at,r})}
 separate(){
  // Project overlapping ground footprints apart without moving the player.
  for(let pass=0;pass<3;pass++){
   for(let i=0;i<this.group.length;i++){
    const {at,r}=this.group[i]!
    for(let j=0;j<i;j++){
     const b=this.group[j]!,d=distance(at,b.at),gap=r+b.r+.15-d
     if(gap<=0)continue
     const dx=d?(at.x-b.at.x)/d:Math.sin(i),dz=d?(at.z-b.at.z)/d:Math.cos(i)
     const n=Math.min(.18,gap*.5)
     this.move(at,r,dx*n,dz*n)
     this.move(b.at,b.r,-dx*n,-dz*n)
    }
    const d=distance(at,this.player),gap=r+.74-d
    if(gap>0){
     const n=Math.min(.25,gap)
     this.move(at,r,(d?(at.x-this.player.x)/d:Math.sin(i))*n,(d?(at.z-this.player.z)/d:Math.cos(i))*n)
    }
   }
  }
 }
}
