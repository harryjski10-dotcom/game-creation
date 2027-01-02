import {vertices,facets,steel} from './crescent'
import type {Scene} from '@babylonjs/core/scene'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import '@babylonjs/core/Meshes/instancedMesh'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import type {Magic,Spark} from '../gameplay/magic'

type Point=[number,number,number]
const tau=2*Math.PI
const polar=(a:number,r:number,y=0):Point=>[Math.sin(a)*r,y,Math.cos(a)*r]
const mint=0x6effcb,white=0xfffadd,gold=0xffbf43,bronze=0xb8662d,teal=0x187e86

// Each design is baked into one vertex-coloured mesh, including its trim.
// Flat facet colours retain contrast when projected onto the low-res game buffer.
class Carving{
 private positions:number[]=[]
 private colours:number[]=[]
 private indices:number[]=[]
 face(a:Point,b:Point,c:Point,colour:number,shade=1){
  const i=this.positions.length/3
  this.positions.push(...a,...b,...c)
  this.indices.push(i,i+1,i+2)
  for(let k=0;k<3;k++)this.colours.push((colour>>16)*shade/255,((colour>>8)&255)*shade/255,(colour&255)*shade/255,1)
 }
 // A tapered prism between arbitrary endpoints; the local radii define the silhouette.
 rod(a:Point,b:Point,r:number,s:number,colour:number,n=5){
  const start=Vector3.FromArray(a),end=Vector3.FromArray(b),axis=end.subtract(start).normalize()
  const u=Vector3.Cross(axis,Math.abs(axis.y)>.9?Vector3.Right():Vector3.Up()).normalize()
  const v=Vector3.Cross(axis,u)
  const edge=(p:Vector3,t:number,size:number):Point=>{
   const point=p.add(u.scale(size*Math.cos(t))).add(v.scale(size*Math.sin(t)))
   return [point.x,point.y,point.z]
  }
  for(let i=0;i<n;i++){
   const t=i*tau/n,q=(i+1)*tau/n,shade=.79+.21*Math.cos(t)
   const left=edge(start,t,r),right=edge(start,q,r),top=edge(end,t,s),next=edge(end,q,s)
   if(r)this.face(left,right,top,colour,shade)
   if(s)this.face(top,right,next,colour,shade)
  }
 }
 jewel(x:number,y:number,z:number,w:number,h:number,colour:number){
  this.rod([x,y-h,z],[x,y,z],0,w,colour,6)
  this.rod([x,y,z],[x,y+h,z],w,0,colour,6)
 }
 arc(r:number,width:number,y:number,colour:number,start=0,length=tau,n=32){
  for(let i=0;i<n;i++){
   const a=start+length*i/n,b=start+length*(i+1)/n
   const p=polar(a,r,y),q=polar(b,r,y)
   this.face(p,q,polar(a,r-width,y),colour)
   this.face(polar(a,r-width,y),q,polar(b,r-width,y),colour)
  }
 }
 finish(scene:Scene,name:string,mat:StandardMaterial){
  const mesh=new Mesh(name,scene),data=new VertexData()
  data.positions=this.positions;data.indices=this.indices;data.colors=this.colours
  data.normals=[];VertexData.ComputeNormals(this.positions,this.indices,data.normals)
  data.applyToMesh(mesh);mesh.material=mat;mesh.isVisible=false;mesh.isPickable=false
  return mesh
 }
}

function guardian(m:Carving){
 // Hood, inset faceplate, plume, floating pauldrons and a split spectral mantle.
 m.rod([0,-.27,0],[0,.12,0],.12,.26,teal,8)
 m.rod([0,.08,0],[0,.19,0],.29,.14,bronze,8)
 m.rod([0,.19,0],[0,.44,0],.2,.17,0x254661,8)
 m.rod([0,.44,0],[0,.59,.04],.17,0,0x6cb7b2,8)
 m.rod([0,.49,0],[0,.64,.25],.085,0,mint)
 m.jewel(0,.03,-.22,.094,.13,white)
 m.arc(.28,.035,.64,gold)
 for(const side of [-1,1]){
  m.rod([0,.3,-.196],[.16*side,.354,-.13],.035,.016,mint)
  m.rod([.12*side,.14,0],[.41*side,.055,0],.12,.09,0x72c6be,6)
  m.rod([.4*side,.055,0],[.5*side,.02,0],.1,0,gold)
  m.jewel(.32*side,-.12,-.04,.095,.145,teal)
  for(let j=0;j<3;j++){
   const y=.13-j*.12
   m.rod([.25*side,y,.08],[(.68-j*.09)*side,y+.31-j*.08,.25],.077,0,j===0?white:mint)
   m.rod([side*.11,-.13,0],[side*(.16+j*.09),-.76+j*.1,.28],.09,0,j===0?mint:teal)
  }
 }
}

function crescent(m:Carving){
 // Import the bevelled, triangulated moonsteel blade authored in Blender.
 for(const [a,b,c,tone] of facets)m.face(vertices[a]!,vertices[b]!,vertices[c]!,steel[tone]!)
 m.rod([-.16,0,-.27],[-.16,0,.27],.042,.042,bronze)
 for(const side of [-1,1])m.rod([-.16,0,side*.27],[.1,0,side*.27],.061,.041,gold)
 m.jewel(.035,.095,0,.085,.085,gold)
}

function lightning(m:Carving){
 // Fixed kinks prevent screen-space flicker. The local Z axis spans the hit segment.
 const path:Point[]=[[0,0,0],[.09,.04,.18],[-.08,.03,.32],[.15,-.02,.57],[-.03,.09,.53],[.07,0,.78],[0,0,1]]
 for(let i=1;i<path.length;i++){
  const a=path[i-1]!,b=path[i]!
  m.rod(a,b,.058,.043,0x7274ef,4)
  m.rod([a[0],a[1]+.045,a[2]],[b[0],b[1]+.045,b[2]],.033,.021,0xe3fbff,4)
 }
 m.rod(path[3]!,[.38,.12,.68],.033,.014,0xacaeff)
 m.rod([.38,.12,.68],[.3,.1,.83],.014,0,white)
}

function model(kind:string){
 const m=new Carving()
 if(kind==='banana'){
  for(let i=0;i<9;i++){
   const edge=(j:number):Point=>[.52*Math.sin((j-4)*.32),.52*Math.cos((j-4)*.32)-.27,0]
   const radius=(j:number)=>.018+.105*Math.sin(j*Math.PI/9)
   m.rod(edge(i),edge(i+1),radius(i),radius(i+1),i===8||!i?0x875021:0xffdb34,6)
  }
  return m
 }
 switch(kind){
  case 'sentinel': guardian(m);break
  case 'crescent': crescent(m);break
  case 'fork': lightning(m);break
  case 'crest':
   for(const s of [-1,1]){
    m.rod([0,-.45,0],[s*.32,0,0],.032,.042,gold)
    m.rod([s*.32,0,0],[0,.45,0],.042,.032,gold)
    m.rod([s*.26,0,0],[s*.56,.18,0],.065,0,bronze)
    m.rod([s*.24,-.09,0],[s*.46,-.025,0],.044,0,gold)
   }
   m.jewel(0,0,0,.15,.255,white);break
  case 'sun':
   m.jewel(0,0,0,.34,.35,0xff9539)
   m.jewel(0,.115,-.08,.28,.28,white)
   m.arc(.48,.054,0,gold)
   for(let i=0;i<12;i++)m.rod(polar(i*tau/12,.4),polar(i*tau/12,i%2?.55:.72),.075,0,gold)
   break
  case 'firefront':{
   // A ribbon of rising, torn flame tongues. Dark ember feet, warm core and
   // thin hot tips are built into the model rather than painted as a ring.
   for(let i=0;i<26;i++){
    const a=i*tau/26,b=a+tau/26*.9,h=.18+.17*(.5+.5*Math.sin(i*2.17))
    const l=polar(a,.96),r=polar(b,.96),tip=polar((a+b)/2+.018,.90,h)
    m.face(l,r,tip,0xd84b24)
    m.face(l,tip,polar(a+.04,1,.07),0xf89536)
    m.face(polar(a+.045,.962,.04),polar(b-.035,.962,.04),polar((a+b)/2,.92,h*.78),0xffd174)
    m.face(polar(a,1.015,.008),polar(b,1.015,.008),polar((a+b)/2,.96,.016),0x8b301b)
   }
   break
  }
  case 'seedstone':{
   // Different-sized prismatic crystals with planar, contrasting ice faces.
   m.rod([0,0,0],[0,.34,0],.18,.135,0x3485aa,6)
   m.rod([0,.34,0],[.027,.61,.023],.135,0,0xc1f4ff,6)
   for(let i=0;i<5;i++){
    const a=i*tau/5,base=polar(a,.13),tip=polar(a,.32,.22+(i%3)*.08)
    m.rod(base,tip,.10,0,i%2?0x80d5ef:0x469ac7,5)
    m.rod(base,polar(a,.255,.13),.045,0,0xc9f6ff,4)
   }
   break
  }
  case 'icefragment':{
   // Asymmetric low-poly breakage; opaque blue facets and a pale fractured edge.
   m.rod([-.035,0,-.075],[0,.03,0],.06,.095,0x459dc8,5)
   m.rod([0,.03,0],[.025,.045,.28],.095,0,0xc5f4ff,5)
   break
  }
  case 'flame':case 'shard':case 'wisp':{
   const frost=kind==='shard',colour=frost?0x76deff:kind==='wisp'?mint:0xff6927
   m.rod([0,0,-.31],[0,0,0],0,.21,colour,7)
   m.rod([0,0,0],[0,0,frost?.54:.27],.21,0,white,7)
   for(let i=0;i<5;i++){
    const a=i*tau/5,x=Math.sin(a),y=Math.cos(a)
    m.rod([x*.16,y*.16,0],[x*.08,y*.08,-.45-(i%3)*.15],.085,0,i%2?colour:white)
   }
   break
  }
  default:{
   const ice=kind==='glacier',fire=kind==='embers',vine=kind==='thicket',well=kind==='vortex'
   const colour=ice?0x89eaff:fire?0xff702b:vine?mint:well?0xcd8fff:0xacc5ff
   const n=fire?6:10
   for(let j=0;j<n;j++){
    const a=j*tau/n
    m.arc(1,fire?.046:.019,0,colour,a,tau/n*.83,5)
    if(well){
     for(let k=0;k<5;k++)m.arc(.78-k*.11,.023,.02+k*.01,k===4?white:0x8a56cd,a+k*.23,.27,3)
    }else if(vine){
     m.rod(polar(a,.84),polar(a+.19,.89,.24),.038,0,teal)
     m.rod(polar(a,.86,.07),polar(a-.12,.8,.19),.037,0,mint)
    }else if(ice||fire){
     m.rod(polar(a,.93),polar(a+.035,.97,fire?.32:.21),fire?.085:.045,0,colour)
     m.rod(polar(a,.87),polar(a-.03,.89,.13),.031,0,white)
    }else{
     m.rod(polar(a,.96,.17),polar(a,.96,0),0,.095,white)
     m.rod(polar(a,.96,0),polar(a,.96,-.24),.095,0,0x7c97fa)
    }
   }
   if(ice||well)m.arc(.93,.008,.011,white)
  }
 }
 return m
}

export function magicView(scene:Scene,chests:{x:number,y:number,z:number}[]){
 const material=new StandardMaterial('Luminous enamel',scene)
 material.disableLighting=true;material.emissiveColor=Color3.White();material.backFaceCulling=false
 const pools=new Map<string,{base:Mesh,items:ReturnType<Mesh['createInstance']>[],count:number}>()
 let offsetX=0
 function take(kind:string,x:number,y:number,z:number){
  let pool=pools.get(kind)
  if(!pool){pool={base:model(kind).finish(scene,kind,material),items:[],count:0};pools.set(kind,pool)}
  const i=pool.count++,mesh=pool.items[i]??=pool.base.createInstance(kind+' effect')
  mesh.setEnabled(true);mesh.position.set(x+offsetX,y,z);mesh.rotation.setAll(0);mesh.scaling.setAll(1)
  return mesh
 }
 function ring(v:Spark){
  switch(v.colour){
   case '#86eaff':case '#55deff':case '#78eaff':return 'glacier'
   case '#ff703e':case '#ffad66':case '#ff702b':return 'embers'
   case '#87dc78':case '#98eb91':case '#78ffc4':return 'thicket'
   case '#bd8bff':case '#ceabff':case '#c47aff':return 'vortex'
   default:return 'ward'
  }
 }
 return (magic:Magic,t:number,active:boolean,p:{x:number,z:number},reduced:boolean,offset=0)=>{
  offsetX=offset
  for(const pool of pools.values())pool.count=0
  if(active){
   const time=reduced?0:t
   let motes=60
   if(!offset)chests.forEach(({x,y,z},i)=>{
    if(Math.hypot(p.x-x,p.z-z)>28||magic.opened.has(i))return
    const mark=take('crest',x,y+1.55+.085*Math.sin(time*3),z)
    mark.rotation.set(.39,.34*Math.sin(time*2),0)
   })
   for(const v of magic.sparks){
    if(v.shape==='emberWave'){
     const progress=Math.max(0,Math.min(1,1-v.life/(v.total??.58))),radius=v.r*progress
     const m=take('firefront',v.x,v.y,v.z)
     // The visible leading edge exactly follows the damage front.
     m.scaling.set(Math.max(.001,radius),.8*(1-.52*progress),Math.max(.001,radius))
     m.rotation.y=reduced?0:progress*.22
     if(!reduced)for(let j=0;j<7&&motes>0;j++,motes--){
      const a=j*tau/7+progress*.7,fade=1-progress
      const ember=take('flame',v.x+radius*Math.sin(a),v.y+.13+progress*.32,v.z+radius*Math.cos(a))
      ember.rotation.x=-Math.PI/2;ember.rotation.y=a;ember.scaling.setAll(.11*fade)
     }
    }else if(v.shape==='crystalSeed'){
     const u=Math.max(.03,1-v.life/(v.total??.78)),m=take('seedstone',v.x,v.y,v.z)
     m.scaling.set(.25+.88*u,.19+1.38*u,.25+.88*u)
    }else if(v.shape==='crystalBurst'){
     const u=1-v.life/(v.total??.43),n=reduced?6:11
     for(let j=0;j<n&&motes>0;j++,motes--){
      const a=j*tau/n+Math.sin(j*4)*.15,dist=v.r*(.18+.82*u)
      const shard=take('icefragment',v.x+dist*Math.sin(a),v.y+.12+Math.sin(u*Math.PI)*(.45+(j%3)*.13),v.z+dist*Math.cos(a))
      shard.rotation.set(-.4+u*.9,a,u*2.2+j);shard.scaling.setAll(Math.max(.025,.9*(1-u)))
     }
    }else if(v.end&&v.colour==='#ffdf49'){
     const t=reduced?1:Math.sin(Math.PI*(1-v.life/.68))
     const m=take('banana',v.x+(v.end.x-v.x)*t,v.y+(v.end.y-v.y)*t+.6*t,v.z+(v.end.z-v.z)*t)
     m.rotation.set(.6,time*6,time*15)
    }else if(v.end){
     const x=v.end.x-v.x,y=v.end.y-v.y,z=v.end.z-v.z,length=Math.hypot(x,y,z)
     if(length<.001)continue
     const m=take('fork',v.x,v.y,v.z)
     m.scaling.set(Math.min(1,length*.4),1,length)
     m.rotation.set(-Math.atan2(y,Math.hypot(x,z)),Math.atan2(x,z),.29*Math.sin(time*57))
    }else if(v.shape==='blade'){
     const m=take('crescent',v.x,v.y,v.z)
     m.rotation.set(.2*Math.sin(time*6),time*9,-.3)
     if(!reduced)for(let j=1;j<=6&&motes>0;j++,motes--){
      const a=time*3.3-j*.12
      const mote=take(v.colour==='#ff702b'?'flame':v.colour==='#78eaff'?'shard':'wisp',v.x+.53*Math.sin(a),v.y+.09,v.z+.53*Math.cos(a))
      mote.scaling.setAll(.19-j*.023);mote.rotation.y=a
     }
    }else if(v.shape==='spirit'){
     const m=take('sentinel',v.x,v.y+.09*Math.sin(time*3),v.z)
     m.rotation.y=.22*Math.sin(time*2)
    }else if(v.shape==='ring'){
     const m=take(ring(v),v.x,v.y,v.z)
     if(!reduced){
      const form=ring(v)
      if(form==='vortex'||form==='embers'||form==='glacier'||form==='thicket')for(let i=0;i<12&&motes>0;i++,motes--){
       const u=(time*1.65+i/12)%1,a=i*2.4+time*3+u*2,r=v.r*(form==='vortex'?1-u:.78+.14*Math.sin(i))
       const particle=take(form==='embers'?'flame':form==='glacier'?'shard':'wisp',v.x+r*Math.sin(a),v.y+u*(form==='vortex'?1.2:.74),v.z+r*Math.cos(a))
       particle.rotation.set(-1.4,a,time+i);particle.scaling.setAll(Math.sin(Math.PI*u)*.38)
      }
     }
     m.scaling.setAll(v.r);m.rotation.y=time*(v.colour==='#c47aff'?-1.6:.33)
    }else if(v.colour==='#ffca46'){
     take('sun',v.x,v.y,v.z).rotation.set(.47,time*1.6,.22)
    }
   }
   // Projectile headings come from their actual target, independent of camera yaw.
   for(const shot of magic.shots){
    const kind=shot.id==='universal.fireball'?'flame':shot.id==='universal.bolt'?'shard':'wisp'
    const dx=shot.enemy.motion.x-shot.x,dz=shot.enemy.motion.z-shot.z
    const m=take(kind,shot.x,shot.y,shot.z)
    if(!reduced&&kind==='flame')for(let j=1;j<=6&&motes>0;j++,motes--){
     const t=j/6,d=Math.max(.1,Math.hypot(dx,dz))
     const ember=take('flame',shot.x-t*dx/d+.076*Math.sin(time*23+j),shot.y+t*t*.24,shot.z-t*dz/d)
     ember.scaling.setAll(.76-.1*j);ember.rotation.set(-t,Math.atan2(dx,dz),time*7+j)
    }
    m.rotation.set(-Math.atan2(shot.enemy.y+.75-shot.y,Math.hypot(dx,dz)),Math.atan2(dx,dz),time*4)
   }
  }
  for(const pool of pools.values())for(let i=pool.count;i<pool.items.length;i++)pool.items[i]!.setEnabled(false)
 }
}
