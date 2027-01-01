import '@babylonjs/core/Meshes/thinInstanceMesh'
import type {Scene} from '@babylonjs/core/scene'
import type {Mesh} from '@babylonjs/core/Meshes/mesh'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreateGround} from '@babylonjs/core/Meshes/Builders/groundBuilder'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture'
import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {Matrix,Quaternion,Vector3} from '@babylonjs/core/Maths/math.vector'
import {Frustum} from '@babylonjs/core/Maths/math.frustum'
import {Plane} from '@babylonjs/core/Maths/math.plane'
import {enemyRig,kinds,crowdParts,limbPose,crowdDetail} from './enemies'
import {SWARM_LIMIT,type Kind,type Swarm} from '../gameplay/swarm'

const colors:Record<Kind,string>={Hollowling:'#f4c879',Barkbound:'#dba961',Thornstalker:'#a9e56b',Ruinboar:'#ec9766',Blightwisp:'#69deca',Sporekeeper:'#bf8bea',Duskfang:'#ef759e'}
const range:Record<Kind,number>={Hollowling:1.35,Barkbound:2.2,Thornstalker:10,Ruinboar:8.1,Blightwisp:5.3,Sporekeeper:2.6,Duskfang:3.8}
const line=(k:Kind)=>k==='Ruinboar'||k==='Thornstalker'||k==='Duskfang'
const CUE_LIMIT=12

// Fixed-capacity buffers keep each kind/limb to a single batch, even at 200 enemies.
function batch(mesh:Mesh,capacity=SWARM_LIMIT){
 const data=new Float32Array(capacity*16)
 mesh.doNotSyncBoundingInfo=true;mesh.alwaysSelectAsActiveMesh=true;mesh.isPickable=false
 mesh.thinInstanceSetBuffer('matrix',data,16,false);mesh.thinInstanceCount=0;mesh.setEnabled(false)
 let count=0
 return {mesh,reset(){count=0},put(m:Matrix){if(count<capacity)m.copyToArray(data,count++*16)},flush(){
   mesh.thinInstanceCount=count;mesh.setEnabled(count>0);if(count)mesh.thinInstanceBufferUpdated('matrix')
 }}
}
function contact(scene:Scene){
 const mesh=CreateGround('Horde contact shadows',{width:2,height:2},scene)
 const mat=new StandardMaterial('Soft pixel contact',scene)
 const pixels=new Uint8Array(32*32*4)
 for(let j=0;j<32;j++)for(let i=0;i<32;i++){
  const d=Math.hypot((i-15.5)/15.5,(j-15.5)/15.5)
  const a=Math.max(0,1-d)
  pixels.set([24,21,30,Math.round(a*a*205)],(j*32+i)*4)
 }
 const tex=RawTexture.CreateRGBATexture(pixels,32,32,scene,false,false,Texture.NEAREST_SAMPLINGMODE);tex.hasAlpha=true
 mat.diffuseTexture=tex;mat.useAlphaFromDiffuseTexture=true;mat.disableLighting=true
 mat.emissiveColor=new Color3(.10,.085,.13);mat.alpha=.80;mat.specularColor=Color3.Black()
 mat.backFaceCulling=false;mat.disableDepthWrite=true
 mesh.material=mat
 return batch(mesh)
}
function cueMesh(scene:Scene,k:Kind){
 const m=line(k)?CreateBox(k+' direction',{width:k==='Ruinboar'?.24:.073,height:.022,depth:1},scene):CreateTorus(k+' circle',{diameter:2,thickness:.032,tessellation:24},scene)
 const mat=new StandardMaterial(k+' attack cue',scene);mat.disableLighting=true;mat.emissiveColor=Color3.FromHexString(colors[k]);mat.alpha=.43
 m.material=mat;m.isPickable=false;return m
}
export function createSwarmView(scene:Scene){
 // Keep the native rig fallback for browsers without hardware instancing and NullEngine.
 const instanced=scene.getEngine().getCaps().instancedArrays
 const rigs=instanced?new Map(kinds.map(k=>[k,crowdParts(scene,k).map(p=>({...p,buffer:batch(p.mesh)}))])):undefined
 const cues=instanced?new Map(kinds.map(k=>[k,batch(cueMesh(scene,k),CUE_LIMIT)])):undefined
 const shadows=instanced?contact(scene):undefined
 type Rig=ReturnType<typeof enemyRig>
 const fallback=new Map<number,{kind:Kind,rig:Rig}>();const spare=new Map<Kind,Rig[]>();let pooled=0
 const acquire=(kind:Kind)=>{const list=spare.get(kind),rig=list?.pop();if(rig){pooled--;rig.root.setEnabled(true);return rig}return enemyRig(scene,kind)}
 const release=(kind:Kind,rig:Rig)=>{if(pooled>=32){rig.root.dispose();return}rig.root.setEnabled(false);const list=spare.get(kind)??[];list.push(rig);spare.set(kind,list);pooled++}
 const root=Matrix.Identity(),local=Matrix.Identity(),combined=Matrix.Identity()
 const q=Quaternion.Identity(),translation=Vector3.Zero(),scale=Vector3.One(),one=Vector3.One(),pose={x:0,y:0,z:0}
 const planes=Array.from({length:6},()=>new Plane(0,0,0,0))
 let time=0
 let drawn=0
 function finish(){for(const parts of rigs?.values()??[])for(const p of parts)p.buffer.flush();for(const b of cues?.values()??[])b.flush();shadows?.flush()}
 function start(){for(const parts of rigs?.values()??[])for(const p of parts)p.buffer.reset();for(const b of cues?.values()??[])b.reset();shadows?.reset()}
 function clear(){start();finish();for(const v of fallback.values())v.rig.root.dispose();fallback.clear();for(const list of spare.values())for(const rig of list)rig.root.dispose();spare.clear();pooled=0;time=0;drawn=0}
 return {clear,get drawn(){return drawn},render(swarm:Swarm,alpha:number,dt:number,x:number,z:number,allies:Swarm['actors']=[]){
   time+=Math.min(dt,.1);start();drawn=0;crowdDetail(scene,swarm.actors.length)
   const cam=scene.activeCamera
   if(instanced&&cam){
    cam.getViewMatrix();cam.getProjectionMatrix()
    Frustum.GetPlanesToRef(cam.getTransformationMatrix(),planes,scene.getEngine().isNDCHalfZRange)
   }
   const threatening=swarm.actors.filter(a=>a.motion.phase==='prepare'||a.motion.phase==='attack')
      .sort((a,b)=>((x-a.motion.x)**2+(z-a.motion.z)**2)-((x-b.motion.x)**2+(z-b.motion.z)**2)).slice(0,CUE_LIMIT)
   const activeCue=new Set(threatening.map(a=>a.id))
   const live=new Set<number>()
   for(const a of swarm.fallen.length||allies.length?[...swarm.actors,...swarm.fallen,...allies]:swarm.actors){
    const m=a.motion,distance=Math.hypot(x-m.x,z-m.z)
    if(distance>39)continue
    const px=a.previous.x+(m.x-a.previous.x)*alpha,pz=a.previous.z+(m.z-a.previous.z)*alpha
    const py=swarm.groundY(px,pz)
    // Conservative sphere includes weapons and tall silhouettes; reject only
    // actors completely outside the current camera volume.
    const h=m.kind==='Barkbound'?1.6:m.kind==='Thornstalker'?1.15:m.kind==='Ruinboar'?.8:1
    const bound=m.kind==='Barkbound'?2.1:m.kind==='Ruinboar'?1.65:1.4
    if(instanced&&cam&&planes.some(p=>p.normal.x*px+p.normal.y*(py+h)+p.normal.z*pz+p.d < -bound))continue
    if(!a.fall)drawn++
    const heading=a.previousYaw+Math.atan2(Math.sin(m.yaw-a.previousYaw),Math.cos(m.yaw-a.previousYaw))*alpha
    const yaw=heading-(m.kind==='Thornstalker'?Math.PI/2:0)
    const t=time+a.id*.49
    if(!rigs){
     let record=fallback.get(a.id);if(!record){record={kind:m.kind,rig:acquire(m.kind)};fallback.set(a.id,record)}
     const v=record.rig
     live.add(a.id);v.root.position.set(px,py,pz);v.root.rotation.y=yaw;v.root.rotation.x=a.fall?(.42-a.fall)*2:0;v.root.scaling.setAll(a.fall?Math.max(.03,a.fall/.42):1);v.pose(t,m.walk,m.wind,m.strike);continue
    }
    const life=a.fall?Math.max(.03,a.fall/.42):1
    Quaternion.RotationYawPitchRollToRef(yaw,a.fall?(1-life)*1.55:0,0,q);translation.set(px,py,pz);
    scale.setAll(life*(1+Math.min(.035,a.flash*.2)));Matrix.ComposeToRef(scale,q,translation,root)
    for(const p of rigs.get(m.kind)!){
     limbPose(m.kind,p.name,t,m.walk,m.wind,m.strike,pose)
     Quaternion.RotationYawPitchRollToRef(0,pose.x,pose.z,q)
     translation.copyFrom(p.pivot);translation.y+=pose.y
     Matrix.ComposeToRef(one,q,translation,local);local.multiplyToRef(root,combined);p.buffer.put(combined)
    }
    if(!a.fall&&shadows&&distance<15){
     // Small contact patch follows the local slope; no per-enemy shadow map.
     const sx=(swarm.groundY(px+.3,pz)-swarm.groundY(px-.3,pz))/.6
     const sz=(swarm.groundY(px,pz+.3)-swarm.groundY(px,pz-.3))/.6
     Quaternion.RotationYawPitchRollToRef(0,-Math.atan(sz),Math.atan(sx),q)
     const r=a.radius*1.4;scale.set(r,1,r*(m.kind==='Ruinboar'?1.45:1))
     translation.set(px,py+.055,pz);Matrix.ComposeToRef(scale,q,translation,combined);shadows.put(combined)
    }
    if(!a.fall&&activeCue.has(a.id)&&distance<18){
     const d=range[m.kind];Quaternion.RotationYawPitchRollToRef(heading,0,0,q);translation.set(px,py+.075,pz)
     if(line(m.kind)){scale.set(1,1,d);translation.x+=Math.sin(heading)*d*.5;translation.z+=Math.cos(heading)*d*.5}
     else scale.set(d,1,d)
     Matrix.ComposeToRef(scale,q,translation,combined);cues!.get(m.kind)!.put(combined)
    }
   }
   for(const [id,v] of fallback)if(!live.has(id)){release(v.kind,v.rig);fallback.delete(id)}
   finish()
 }}
}
