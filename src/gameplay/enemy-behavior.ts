// Ground plane, metres and seconds. Call once per fixed simulation tick.
type Profile={action:string,speed:number,range:number,wind:number,active:number,recovery:number,rush:number}
export const profiles={
  Hollowling:{action:'cut',speed:3.4,range:1.35,wind:.24,active:.18,recovery:.68,rush:3},
  Barkbound:{action:'slam',speed:1.8,range:2.2,wind:.92,active:.24,recovery:1.35,rush:0},
  Thornstalker:{action:'arrow',speed:2.6,range:10,wind:.62,active:.17,recovery:1.1,rush:0},
  Ruinboar:{action:'ram',speed:3.8,range:7,wind:.85,active:.68,recovery:1.38,rush:12},
  Blightwisp:{action:'rally',speed:3,range:6,wind:.72,active:.5,recovery:2.3,rush:0},
  Sporekeeper:{action:'cloud',speed:1.6,range:3,wind:.68,active:.3,recovery:1.9,rush:0},
  Duskfang:{action:'twin',speed:4.6,range:3.8,wind:.38,active:.3,recovery:1.12,rush:12}
} as const satisfies Record<string,Profile>
type Enemy=keyof typeof profiles
type Phase='approach'|'prepare'|'attack'|'recover'
export class EnemyMotion {
  phase:Phase='approach'
  elapsed=0
  yaw=0
  walk=0
  wind=0
  strike=0
  private stun=0
  constructor(readonly kind:Enemy,public x=0,public z=0,readonly side:1|-1=1){}
  interrupt(){this.start('recover');this.wind=this.strike=this.walk=0;this.stun=0}
  private start(phase:Phase){this.phase=phase;this.elapsed=0}
  tick(dt:number,targetX:number,targetZ:number,blocked=false,route?:{x:number,z:number},canAttack=true){
    const k=this.kind,p=profiles[k]
    const dx=targetX-this.x,dz=targetZ-this.z,d=Math.hypot(dx,dz)
    this.elapsed+=dt
    this.walk=this.wind=this.strike=0
    let forward=0,lateral=0
    let event:typeof p.action|undefined
    switch(this.phase){
      case 'approach':{
        if(d>0)this.yaw=Math.atan2(dx,dz)
        forward=1
        if(k==='Duskfang'){forward=d>8?.94:.68;lateral=d>8?.25:.73}
        if(k==='Hollowling')lateral=.25*Math.sin(6*this.elapsed)
        if(k==='Thornstalker'&&d<8){forward=d<5?-.8:0;lateral=.56}
        if(k==='Blightwisp'&&d<7){forward=d>5?.5:0;lateral=.85}
        const delay=k==='Duskfang'?.53:k==='Blightwisp'?.9:k==='Thornstalker'?.48:0
        const routed=!!route&&Math.hypot(route.x-targetX,route.z-targetZ)>.1
        if(routed){forward=1;lateral=0}
        if(canAttack&&d<=p.range&&this.elapsed>=delay){
          this.start('prepare');forward=lateral=0
        }
        if(route&&forward>0){
          const rx=route.x-this.x,rz=route.z-this.z
          if(Math.hypot(rx,rz)>.05)this.yaw=Math.atan2(rx,rz)
        }
        this.walk=blocked?0:Math.hypot(forward,lateral)
        forward=blocked?0:forward*p.speed
        lateral=blocked?0:lateral*p.speed*this.side
        break
      }
      case 'prepare':
        this.wind=Math.min(1,this.elapsed/p.wind)
        if(this.elapsed>=p.wind){this.start('attack');if(k!=='Duskfang')event=p.action}
        break
      case 'attack':{
        const t=Math.min(1,this.elapsed/p.active)
        this.wind=Math.max(0,1-4*t)
        this.strike=Math.sin(t*Math.PI)
        if(k==='Duskfang'&&[.10,.26].some(t=>this.elapsed-dt<t&&this.elapsed>=t))event=p.action
        if(blocked&&p.rush){
          this.stun=k==='Ruinboar'?1:0
          this.start('recover')
        }else{
          forward=p.rush*Math.min(1,Math.max(0,(p.active-this.elapsed+dt)/dt))
          if(k==='Ruinboar')this.walk=1
          if(t>=1)this.start('recover')
        }
        break
      }
      case 'recover':
        if(this.elapsed>=p.recovery+this.stun){this.stun=0;this.start('approach')}
    }
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw)
    this.x+=(forward*s+lateral*c)*dt
    this.z+=(forward*c-lateral*s)*dt
    return event
  }
}
