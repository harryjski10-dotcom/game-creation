// Fixed-step authored shots, isolated from encounter rules and ordinary gameplay.
export type ShotKind='sentinel'|'threshold'|'beast'|'victory'
type Point={x:number,y:number,z:number}
type Shot={duration:number,title:string,subtitle:string,from:Point,to:Point,lookFrom:Point,lookTo:Point}
const shots:Record<ShotKind,Shot>={
 sentinel:{duration:3.5,title:'Rootbound Sentinel',subtitle:'The earth awakens',from:{x:-11,y:3.8,z:-16},to:{x:7,y:7.8,z:-17},lookFrom:{x:0,y:1,z:0},lookTo:{x:0,y:3.8,z:0}},
 threshold:{duration:2.25,title:'The sanctuary opens',subtitle:'North Gate',from:{x:-8,y:2.7,z:-12},to:{x:7,y:6.6,z:-15},lookFrom:{x:0,y:1.1,z:0},lookTo:{x:0,y:4,z:0}},
 beast:{duration:3.5,title:'Ancient Forest Beast',subtitle:'The Dusk Sanctuary',from:{x:-17,y:5.5,z:-27},to:{x:15,y:12,z:-27},lookFrom:{x:0,y:5.1,z:0},lookTo:{x:0,y:6.5,z:0}},
 victory:{duration:2.25,title:'Eldergrove cleared',subtitle:'A way forward',from:{x:-10,y:4.2,z:-14},to:{x:8,y:7,z:-16},lookFrom:{x:0,y:2,z:0},lookTo:{x:0,y:3,z:0}}
}
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const lerp=(a:Point,b:Point,t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t})
export class BossCinematic{
 kind?:ShotKind
 elapsed=0
 origin:Point={x:0,y:0,z:0}
 start(kind:ShotKind,origin:Point,reduced=false){this.kind=reduced?undefined:kind;this.elapsed=0;this.origin={...origin}}
 stop(){this.kind=undefined;this.elapsed=0}
 step(dt:number){if(!this.kind)return;this.elapsed+=dt;if(this.elapsed>=shots[this.kind].duration-1e-8)this.stop()}
 get active(){return this.kind!==undefined}
 get sample(){
  if(!this.kind)return undefined
  const s=shots[this.kind],t=Math.min(1,this.elapsed/s.duration),blend=smooth(Math.min(this.elapsed/.38,(s.duration-this.elapsed)/.46))
  const local=lerp(s.from,s.to,smooth(t)),target=lerp(s.lookFrom,s.lookTo,smooth(t))
  const world=(p:Point)=>({x:p.x+this.origin.x,y:p.y+this.origin.y,z:p.z+this.origin.z})
  return {position:world(local),target:world(target),blend,title:s.title,subtitle:s.subtitle}
 }
}
