import type {Scene} from '@babylonjs/core/scene'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {sentinel} from './sentinel'
import {beast} from './beast'
import type {Boss} from '../gameplay/boss'
export function bossView(scene:Scene){
 const models={sentinel:sentinel(scene),beast:beast(scene)}
 const m=new StandardMaterial('ancient danger',scene);m.diffuseColor=Color3.FromHexString('#e7a54a');m.emissiveColor=m.diffuseColor.scale(.6);m.alpha=.24;m.disableLighting=true
 const bright=new StandardMaterial('ancient warning edge',scene);bright.emissiveColor=Color3.FromHexString('#ffb24b');bright.disableLighting=true
 const disk=CreateCylinder('attack area',{height:.035,diameter:2,tessellation:48},scene);disk.material=m
 const ring=CreateTorus('warning perimeter',{diameter:2,thickness:.033,tessellation:48},scene);ring.material=bright
 const lane=CreateBox('charge warning',{width:1,height:.035,depth:1},scene);lane.material=m
 const vines=Array.from({length:8},(_,i)=>{const mesh=CreateCylinder('vine grasp',{height:1.8,diameterTop:.05,diameterBottom:.22,tessellation:6},scene);const mat=new StandardMaterial('root '+i,scene);mat.diffuseColor=Color3.FromHexString('#769344');mesh.material=mat;return mesh})
 const all=[disk,ring,lane,...vines];for(const mesh of all){mesh.setEnabled(false);mesh.isPickable=false}
 for(const model of Object.values(models))model.root.setEnabled(false)
 return (boss:Boss|undefined,offset:number,player:{x:number,y:number,z:number})=>{
  for(const [kind,model] of Object.entries(models))model.root.setEnabled(boss?.kind===kind)
  for(const mesh of all)mesh.setEnabled(false)
  if(!boss)return
  const model=models[boss.kind],p=boss.p;model.root.position.set(p.x+offset,p.y,p.z);model.root.rotation.y=boss.yaw;model.pose(boss.move,boss.progress,boss.phase,boss.time,boss.walking)
  const w=boss.warning
  if(w){disk.setEnabled(true);ring.setEnabled(true);disk.position.set(w.x+offset,w.y+.06,w.z);ring.position.set(w.x+offset,w.y+.09,w.z);disk.scaling.set(w.radius,1,w.radius);ring.scaling.set(w.radius,1,w.radius);m.alpha=.13+.18*Math.min(1,w.progress)
   if(w.shape==='charge'){const dx=w.x-p.x,dz=w.z-p.z;lane.setEnabled(true);lane.position.set((w.x+p.x)/2+offset,p.y+.06,(w.z+p.z)/2);lane.rotation.y=Math.atan2(dx,dz);lane.scaling.set(w.radius*2,1,Math.hypot(dx,dz))}
  }
  if(boss.stun>0)vines.forEach((v,i)=>{const a=i*Math.PI/4;v.setEnabled(true);v.position.set(player.x+offset+Math.sin(a)*.6,player.y+.75,player.z+Math.cos(a)*.6);v.rotation.set(Math.cos(a)*.35,0,-Math.sin(a)*.35)})
 }
}
