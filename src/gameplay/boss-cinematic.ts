// Fixed-step authored shots, isolated from encounter rules and ordinary gameplay.
export type ShotKind='sentinel'|'threshold'|'beast'|'victory'
type Point={x:number,y:number,z:number}
// Camera rails in metres relative to each encounter. Each cut has its own
// lens and aim so the camera never interpolates through foreground geometry.
type Key=[x:number,y:number,z:number,aimX:number,aimY:number,aimZ:number,fov:number]
type Rail=[until:number,from:Key,to:Key]
type Shot={title:string,subtitle:string,rails:Rail[]}
const shots:Record<ShotKind,Shot>={
 sentinel:{title:'Rootbound Sentinel',subtitle:'The earth awakens',rails:[
  [.95,[-5,7,-9,0,0,0,.93],[-3,4,-8,0,.3,0,.8]],
  [2.18,[3,1,-5,0,0,-1,.79],[1.45,3.2,-4.8,0,3,-1,.68]],
  [3.5,[-4,1,-10,0,3,0,.95],[-2,2,-12,0,3.7,0,.87]]]},
 threshold:{title:'The sanctuary opens',subtitle:'North Gate',rails:[
  [.82,[3,4,-7,0,.1,0,.89],[2,3,-6,0,1,0,.8]],
  [1.49,[5,1,-4,2,2,0,.82],[4,2,-5,1,5,0,.81]],
  [2.25,[-2,2,-11,0,3,0,.88],[0,3,-12,0,3.6,0,.86]]]},
 beast:{title:'Ancient Forest Beast',subtitle:'The Dusk Sanctuary',rails:[
  [1,[-16,10,-19,0,3,0,.91],[-11,7,-16,0,4,0,.82]],
  [2.14,[6,3.2,-8,0,3.36,-4,.67],[4.4,6.2,-8.6,0,6.65,-4,.55]],
  [3.5,[-12,2,-18,0,6,0,.96],[-6,4,-22,0,6.4,0,.87]]]},
 victory:{title:'Eldergrove cleared',subtitle:'A way forward',rails:[
  [.94,[-5,1,-6,0,.4,0,.73],[-4,2,-7,0,2,0,.8]],
  [2.25,[4,4,-13,0,2,0,.81],[0,6,-16,0,3.7,0,.9]]]}
}
const duration=(s:Shot)=>s.rails[s.rails.length-1]![0]
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const lerp=(a:Point,b:Point,t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t})
export class BossCinematic{
 kind?:ShotKind
 elapsed=0
 origin:Point={x:0,y:0,z:0}
 start(kind:ShotKind,origin:Point,reduced=false){this.kind=reduced?undefined:kind;this.elapsed=0;this.origin={...origin}}
 stop(){this.kind=undefined;this.elapsed=0}
 step(dt:number){if(!this.kind)return;this.elapsed+=dt;if(this.elapsed>=duration(shots[this.kind])-1e-8)this.stop()}
 get active(){return this.kind!==undefined}
 get sample(){
  if(!this.kind)return undefined
  const s=shots[this.kind],end=duration(s)
  const cut=s.rails.findIndex(([until])=>this.elapsed<until)
  const [until,a,b]=s.rails[cut]!
  const start=cut?s.rails[cut-1]![0]:0
  const t=smooth((this.elapsed-start)/(until-start))
  const blend=smooth(Math.min(this.elapsed/.32,(end-this.elapsed)/.46))
  const point=(k:Key,i:0|3)=>({x:k[i],y:k[i+1]!,z:k[i+2]!})
  const local=lerp(point(a,0),point(b,0),t),target=lerp(point(a,3),point(b,3),t)
  const reveal=cut===s.rails.length-1
  const world=(p:Point)=>({x:p.x+this.origin.x,y:p.y+this.origin.y,z:p.z+this.origin.z})
  return {position:world(local),target:world(target),blend,cut,fov:a[6]+(b[6]-a[6])*t,title:reveal?s.title:"",subtitle:reveal?s.subtitle:""}
 }
}
