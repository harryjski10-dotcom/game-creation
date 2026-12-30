import type {Scene} from '@babylonjs/core/scene'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {Constants} from '@babylonjs/core/Engines/constants'
import {channel} from '../gameplay/eldergrove'
import type {grove} from '../gameplay/eldergrove'
import type {Mode} from './graphics'

export function atmosphereBudget(mode:Mode,crowd:number,reduced:boolean){
 const dense=crowd>=80
 return {motes:reduced?0:dense?8:mode==='Retro'?12:mode==='Realistic'?30:22,glows:dense?4:7,shafts:reduced||dense?0:mode==='Realistic'?3:mode==='Smooth'?2:1}
}
const capacity=60
// Small, depth-tested world-space additive quads. No fullscreen volumetric or
// bloom pass; no extra render targets and never a light per enemy.
export function createAtmosphere(scene:Scene,world:ReturnType<typeof grove>){
 const mesh=new Mesh('Eldergrove atmospheric accents',scene)
 mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;mesh.doNotSyncBoundingInfo=true
 const positions=new Float32Array(capacity*12),uvs=new Float32Array(capacity*8),colors=new Float32Array(capacity*16),indices=new Uint16Array(capacity*6)
 for(let i=0;i<capacity;i++){const j=i*4;indices.set([j,j+1,j+2,j,j+2,j+3],i*6)}
 const v=new VertexData();v.positions=positions;v.uvs=uvs;v.colors=colors;v.indices=indices;v.applyToMesh(mesh,true)
 const vertexSource=`
 precision highp float;
 attribute vec3 position;attribute vec2 uv;attribute vec4 color;
 uniform mat4 worldViewProjection;
 varying vec2 fxUV;varying vec4 tint;
 void main(){fxUV=uv;tint=color;gl_Position=worldViewProjection*vec4(position,1.);}
 `
 const fragmentSource=`
 precision highp float;varying vec2 fxUV;varying vec4 tint;
 void main(){
  float alpha;
  if(fxUV.y>1.5){
   vec2 p=vec2(fxUV.x,fxUV.y-2.);
   alpha=pow(max(0.,1.-abs(p.x*2.-1.)),2.)*sin(clamp(p.y,0.,1.)*3.14159);
  }else{
   float r=length(fxUV*2.-1.);
   alpha=pow(max(0.,1.-r),2.);
  }
  gl_FragColor=vec4(tint.rgb,tint.a*alpha);
 }`
 const material=new ShaderMaterial('Subtle local atmosphere',scene,{vertexSource,fragmentSource},{
  attributes:['position','uv','color'],uniforms:['worldViewProjection'],needAlphaBlending:true
 })
 material.backFaceCulling=false;material.disableDepthWrite=true;material.alphaMode=Constants.ALPHA_ADD
 mesh.material=material
 let count=0,mode:Mode='Retro',reduced=false,time=0,lastX=Infinity,lastZ=Infinity
 let sources:typeof world.props=[],trees:typeof world.props=[]
 const pos=Vector3.Zero(),right=Vector3.Zero(),up=Vector3.Zero(),view=Vector3.Zero()
 const temp=Vector3.Zero(),top=Vector3.Zero(),bottom=Vector3.Zero(),half=Vector3.Zero()
 const warm=[1,.64,.24],magic=[.26,.91,.86],dust=[.91,.77,.46],beam=[1,.82,.49]
 const hash=(x:number,z:number,n:number)=>(((Math.imul(x+117,19349663)^Math.imul(z+253,73856093)^Math.imul(n+1,83492791))>>>0)%65521)/65521
 function quad(a:Vector3,b:Vector3,c:Vector3,d:Vector3,tint:number[],alpha:number,shaft=false){
  if(count>=capacity)return
  positions.set([a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z],count*12)
  const y=shaft?2:0;uvs.set([0,y,1,y,1,y+1,0,y+1],count*8)
  for(let j=0;j<4;j++)colors.set([tint[0]!,tint[1]!,tint[2]!,alpha],count*16+j*4)
  count++
 }
 function billboard(size:number,tint:number[],alpha:number){
  const a=right.scale(size),b=up.scale(size)
  quad(pos.subtract(a).subtractInPlace(b),pos.add(a).subtractInPlace(b),pos.add(a).addInPlace(b),pos.subtract(a).addInPlace(b),tint,alpha)
 }
 return {
  configure(next:Mode,reduce:boolean){mode=next;reduced=reduce},
  render(x:number,z:number,dt:number,crowd:number,arena:boolean,gpu=false,cinematic?:{x:number,y:number,z:number}){
   const budget=atmosphereBudget(mode,crowd,reduced),cam=scene.activeCamera
   if(!cam||arena&&(!cinematic||gpu||reduced)){mesh.setEnabled(false);return}
   mesh.setEnabled(true);count=0
   if(!reduced)time=(time+Math.min(.1,Math.max(0,dt)))%3600
   if(arena&&cinematic){
    view.copyFrom(cam.position);view.x-=cinematic.x;view.y-=cinematic.y;view.z-=cinematic.z;view.normalize()
    Vector3.CrossToRef(Vector3.UpReadOnly,view,right);right.normalize();Vector3.CrossToRef(view,right,up);up.normalize()
    for(let i=0;i<18;i++){const a=i*2.399+time*.12,r=.7+(i%5)*.62;pos.set(cinematic.x+Math.sin(a)*r,cinematic.y+.65+(i%6)*.66+Math.sin(time*1.3+i)*.25,cinematic.z+Math.cos(a)*r);billboard(.12+(i%3)*.06,magic,.40)}
    mesh.updateVerticesData('position',positions,false,false);mesh.updateVerticesData('uv',uvs,false,false);mesh.updateVerticesData('color',colors,false,false);
    if(mesh.subMeshes[0])mesh.subMeshes[0].indexCount=count*6;mesh.setEnabled(count>0);return
   }
   if(Math.hypot(x-lastX,z-lastZ)>3||!Number.isFinite(lastX)){
    lastX=x;lastZ=z
    const nearby=world.props.filter(o=>Math.hypot(o.x-x,o.z-z)<29)
    const dist=(o:typeof nearby[number])=>Math.hypot(o.x-x,o.z-z)
    nearby.sort((a,b)=>dist(a)-dist(b))
    sources=nearby.filter(o=>o.style==='pillar'||o.style==='forge'||o.style==='shrine')
    trees=nearby.filter(o=>(o.style==='oak'||o.style==='pine')&&dist(o)>5)
   }
   view.copyFrom(cam.position);view.x-=x;view.z-=z;view.y-=world.floor(x,z);view.normalize()
   Vector3.CrossToRef(Vector3.UpReadOnly,view,right);right.normalize()
   Vector3.CrossToRef(view,right,up);up.normalize()
   for(const o of sources.slice(0,budget.glows)){
    const d=Math.hypot(o.x-x,o.z-z),fade=Math.max(0,Math.min(1,(26-d)/7))
    const shrine=o.style==='shrine'
    pos.set(o.x,o.bottom+(shrine?2.08:o.style==='forge'?.92:o.height+.50),o.z)
    const flicker=reduced?1:.94+.06*Math.sin(time*4.7+o.x)
    billboard(shrine?1.25:.90,shrine?magic:warm,.47*fade*flicker)
    // Tight luminous core; far softer than a point light scattering across the crowd.
    billboard(shrine?.39:.19,shrine?magic:warm,.62*fade*flicker)
   }
   // Stable cells of floating pollen, limited during dense combat and disabled for reduced motion.
   const bx=Math.floor(x/4),bz=Math.floor(z/4)
   let made=0
   for(let i=-3;i<=3&&made<(gpu?0:budget.motes);i++)for(let j=-3;j<=3&&made<(gpu?0:budget.motes);j++){
    const cx=bx+i,cz=bz+j
    if(hash(cx,cz,0)>.70)continue
    const u=cx*4+hash(cx,cz,1)*4+.23*Math.sin(time*.42+cx)
    const w=cz*4+hash(cx,cz,2)*4+.23*Math.cos(time*.38+cz)
    const d=Math.hypot(x-u,z-w)
    if(d>14||d<1.6)continue
    pos.set(u,world.floor(u,w)+.48+hash(cx,cz,3)*2.9+.14*Math.sin(time*.8+cx+cz),w)
    billboard(.042+hash(cx,cz,4)*.040,dust,.40*(1-d/15));made++
   }
   if(!reduced&&crowd<80&&Math.abs(z-channel(x))<20){
    for(let i=0;i<(mode==='Realistic'?3:mode==='Smooth'?2:1);i++){
     const u=x+(i-1)*9+Math.sin(time*.19+i)*3,w=channel(u)+Math.sin(time*.15+i)*2
     pos.set(u,Math.max(-.05,world.floor(u,w)+.55),w)
     const a=right.scale(4.2),b=up.scale(.67)
     quad(pos.subtract(a).subtractInPlace(b),pos.add(a).subtractInPlace(b),pos.add(a).addInPlace(b),pos.subtract(a).addInPlace(b),[.50,.62,.58],.084)
    }
   }
   for(const o of trees.slice(0,budget.shafts)){
    // Canopy shaft approximation aligned with the world sun, blending into the fog.
    top.set(o.x+o.height*.22,o.bottom+o.height*.80,o.z-o.height*.22)
    bottom.set(o.x-o.height*.42,world.floor(o.x-o.height*.42,o.z+o.height*.35)+.14,o.z+o.height*.35)
    temp.copyFrom(top).subtractInPlace(bottom).normalize()
    Vector3.CrossToRef(temp,view,half);half.normalize()
    const a=half.scale(o.height*.14),b=half.scale(o.height*.28)
    quad(top.subtract(a),top.add(a),bottom.add(b),bottom.subtract(b),beam,.115,true)
   }
   mesh.updateVerticesData('position',positions,false,false)
   mesh.updateVerticesData('uv',uvs,false,false);mesh.updateVerticesData('color',colors,false,false)
   if(mesh.subMeshes[0])mesh.subMeshes[0].indexCount=count*6
   mesh.setEnabled(count>0)
  }
 }
}
