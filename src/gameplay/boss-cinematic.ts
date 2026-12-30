// Fixed-step authored shots, isolated from encounter rules and ordinary gameplay.
export type ShotKind='intro'|'sentinel'|'threshold'|'beast'|'sentinel-transform'|'beast-transform'|'victory'|'completion'
type Point={x:number,y:number,z:number}
// Camera rails in metres relative to each encounter. Each cut has its own
// lens and aim so the camera never interpolates through foreground geometry.
type Key=[x:number,y:number,z:number,aimX:number,aimY:number,aimZ:number,fov:number]
type Rail=[until:number,from:Key,to:Key]
type Shot={title:string,subtitle:string,rails:Rail[],captions?:readonly [string,string][]}
const shots:Record<ShotKind,Shot>={
 intro:{title:'Eldergrove',subtitle:'Realm I · The Ashen Seal',rails:[
  // Relative to the established South Bank spawn: this is an actual realm
  // tour, not four alternate zooms on the spawn.
  [6,[-33,19,-23,-16,1.6,-3,.93],[-24,13,-17,-16,2,-3,.85]],
  [12,[10,8,25,0,2.5,40,.85],[7.5,4.8,30,0,3.6,40,.74]],
  [19,[-4.8,2.5,-6.1,-3.7,1.10,-1.8,.80],[-4.05,1.93,-5.0,-3.7,1.15,-1.8,.77]],
  [25,[4,2.6,-6,0,1.1,0,.72],[2.0,1.9,-5.25,0,1.22,0,.67]],
  [30,[-8,6,-12,0,1,0,.89],[0,10,-15,0,1.1,0,.88]]],
  captions:[
   ['Eldergrove','Six provinces once flourished beneath the Worldheart.'],
   ['The broken seal','An ancient god stirs. Corruption travels through the Primordial Runes.'],
   ['The Ashen Seal','An adventurer finds the broken relic. It remembers the forms of ancient champions.'],
   ['Ironclad','The first champion awakens. His power is now yours.'],
   ['Realm I · Eldergrove','Recover the Verdant fragment from the corrupted guardian.']]},
 'sentinel-transform':{title:'Rootbound Sentinel',subtitle:'Phase II · The forest awakens',rails:[
  [1.3,[-5,3,-9,0,2,0,.86],[-3,2.8,-8,0,2.8,0,.80]],
  [3.35,[4.5,2.4,-8,0,4.8,0,.89],[4,4.6,-9.5,0,5.3,0,.85]],
  [5,[-7,4,-11,0,3.7,0,.9],[-5,4.5,-12,0,3.5,0,.88]]],
  captions:[['',''],['',''],['Rootbound Sentinel','Phase II · Roots and fury']]},
 'beast-transform':{title:'Ancient Forest Beast',subtitle:'The guardian evolves',rails:[
  [1.25,[-13,3.5,-16,0,4,-1,.88],[-10,3,-14,0,4.6,-1,.82]],
  [3.25,[9,4.4,-15,0,6.7,0,.82],[7,6.5,-18,0,7.2,0,.79]],
  [5,[-12,4,-18,0,5.2,0,.93],[-7,6,-20,0,5,0,.89]]]},
 completion:{title:'Eldergrove cleared',subtitle:'The Verdant fragment · The passage restored',rails:[
  [1.5,[-4,2,-7,0,1.2,0,.78],[-3,2.8,-8,0,2.2,0,.82]],
  [3.2,[6,4,-10,0,3,0,.83],[4,6,-13,0,3,0,.87]],
  [5,[0,8,-17,0,4,0,.92],[0,10,-20,0,4,0,.90]]]},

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
 phase=1
 origin:Point={x:0,y:0,z:0}
 start(kind:ShotKind,origin:Point,reduced=false,phase=1){this.kind=reduced?undefined:kind;this.elapsed=0;this.origin={...origin};this.phase=phase}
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
  const caption=s.captions?.[cut]
  const phaseCaption=this.kind==='beast-transform'?'Phase '+(this.phase===3?'III · Ancient ascension':'II · The guardian evolves'):s.subtitle
  return {kind:this.kind,elapsed:this.elapsed,cutProgress:(this.elapsed-start)/(until-start),position:world(local),target:world(target),blend,cut,fov:a[6]+(b[6]-a[6])*t,title:caption?.[0]??(reveal?s.title:""),subtitle:caption?.[1]??(reveal?phaseCaption:"")}
 }
}
