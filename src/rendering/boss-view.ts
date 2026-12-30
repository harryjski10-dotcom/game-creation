import type {Scene} from '@babylonjs/core/scene'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {sentinel} from './sentinel'
import {beast} from './beast'
import type {Boss} from '../gameplay/boss'
import type {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator'
export function bossView(scene:Scene,shadow?:ShadowGenerator){
 const models={sentinel:sentinel(scene),beast:beast(scene)}
 const m=new StandardMaterial('ancient danger',scene);m.diffuseColor=Color3.FromHexString('#e7a54a');m.emissiveColor=m.diffuseColor.scale(.6);m.alpha=.24;m.disableLighting=true
 const bright=new StandardMaterial('ancient warning edge',scene);bright.emissiveColor=Color3.FromHexString('#ffb24b');bright.disableLighting=true
 const disk=CreateCylinder('attack area',{height:.035,diameter:2,tessellation:48},scene);disk.material=m
 const ring=CreateTorus('warning perimeter',{diameter:2,thickness:.033,tessellation:48},scene);ring.material=bright
 const lane=CreateBox('charge warning',{width:1,height:.035,depth:1},scene);lane.material=m
 const vines=Array.from({length:8},(_,i)=>{const mesh=CreateCylinder('vine grasp',{height:1.8,diameterTop:.05,diameterBottom:.22,tessellation:6},scene);const mat=new StandardMaterial('root '+i,scene);mat.diffuseColor=Color3.FromHexString('#769344');mesh.material=mat;return mesh})
 // Low-cost ground contact and layered impact geometry. One fixed pool, no per-frame allocations.
 const shade=new StandardMaterial('ancient contact shadow',scene);shade.disableLighting=true;shade.emissiveColor=new Color3(.025,.035,.027);shade.alpha=.35
 const contact=CreateCylinder('boss contact',{height:.012,diameter:2,tessellation:40},scene);contact.material=shade
 const ripple=new StandardMaterial('shockwave copper',scene);ripple.disableLighting=true;ripple.emissiveColor=new Color3(.98,.6,.22);ripple.alpha=.72
 const waves=Array.from({length:3},(_,i)=>{const q=CreateTorus('impact wave '+i,{diameter:2,thickness:.045,tessellation:48},scene);q.material=ripple;return q})
 const dustMat=new StandardMaterial('woodland impact fragments',scene);dustMat.diffuseColor=Color3.FromHexString('#a68755');dustMat.emissiveColor=new Color3(.12,.08,.045)
 const debris=Array.from({length:24},(_,i)=>{const q=CreateBox('impact fragment '+i,{size:.22+(i%4)*.07},scene);q.material=dustMat;return q})
 const all=[disk,ring,lane,...vines,contact,...waves,...debris];for(const mesh of all){mesh.setEnabled(false);mesh.isPickable=false}
 for(const model of Object.values(models)){for(const mesh of model.root.getChildMeshes())shadow?.addShadowCaster(mesh);model.root.setEnabled(false)}
 return (boss:Boss|undefined,offset:number,player:{x:number,y:number,z:number},reduced=false)=>{
  for(const [kind,model] of Object.entries(models))model.root.setEnabled(boss?.kind===kind)
  for(const mesh of all)mesh.setEnabled(false)
  if(!boss)return
  const model=models[boss.kind],p=boss.p;model.root.position.set(p.x+offset,p.y,p.z);model.root.rotation.y=boss.yaw;model.pose(boss.move,boss.progress,boss.phase,boss.time,boss.walking)
  contact.setEnabled(true);contact.position.set(p.x+offset,p.y+.028,p.z);contact.scaling.set(boss.kind==='beast'?3.6:2.15,1,boss.kind==='beast'?3.0:1.8)
  // Damage occurs at 55% of each authored strike. The expanding ring and fragments
  // are timed to that same beat, including animation preview, without affecting simulation.
  if(boss.data?.damage&&boss.progress>=.55&&boss.progress<.86){
   const t=(boss.progress-.55)/.31,at=boss.preview?p:boss.target,r=boss.data.radius
   ripple.alpha=.75*(1-t)
   waves.forEach((q,i)=>{const f=Math.max(0,t-i*.1),scale=Math.max(.1,r*f*(1+.13*i));q.setEnabled(f>0&&(!reduced||i===0));q.position.set(at.x+offset,at.y+.105+i*.025,at.z);q.scaling.set(scale,1,scale)})
   if(!reduced)debris.forEach((q,i)=>{const a=i*2.39996323,travel=(.27+.7*(i%7)/7)*r*t;q.setEnabled(true);q.position.set(at.x+offset+Math.cos(a)*travel,at.y+.08+Math.sin(Math.PI*t)*(1.1+(i%5)*.18),at.z+Math.sin(a)*travel);q.rotation.set(i+t*4,i*.73,t*8);q.scaling.setAll(1-t*.8)})
  }
  const w=boss.warning
  if(w){disk.setEnabled(true);ring.setEnabled(true);disk.position.set(w.x+offset,w.y+.06,w.z);ring.position.set(w.x+offset,w.y+.09,w.z);disk.scaling.set(w.radius,1,w.radius);ring.scaling.set(w.radius,1,w.radius);m.alpha=.13+.18*Math.min(1,w.progress)
   if(w.shape==='charge'){const dx=w.x-p.x,dz=w.z-p.z;lane.setEnabled(true);lane.position.set((w.x+p.x)/2+offset,p.y+.06,(w.z+p.z)/2);lane.rotation.y=Math.atan2(dx,dz);lane.scaling.set(w.radius*2,1,Math.hypot(dx,dz))}
  }
  if(boss.stun>0)vines.forEach((v,i)=>{const a=i*Math.PI/4;v.setEnabled(true);v.position.set(player.x+offset+Math.sin(a)*.6,player.y+.75,player.z+Math.cos(a)*.6);v.rotation.set(Math.cos(a)*.35,0,-Math.sin(a)*.35)})
 }
}
