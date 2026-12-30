import type {Scene} from '@babylonjs/core/scene'
import {CreateSphere} from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import type {Position} from '../gameplay/movement'
import {waterLevel} from '../gameplay/eldergrove'
export function livingEnvironment(scene:Scene){
 const mat=new StandardMaterial('Water wake',scene);mat.diffuseColor=new Color3(.55,.76,.74);mat.emissiveColor=new Color3(.28,.43,.41);mat.specularColor=Color3.Black();mat.alpha=.65;mat.disableDepthWrite=true
 const wakes=Array.from({length:10},(_,i)=>{const m=CreateTorus('River foot ripple '+i,{diameter:1,thickness:.024,tessellation:22},scene);m.material=mat;m.alphaIndex=1;m.isPickable=false;m.setEnabled(false);return {m,life:0}})
 const droplets=Array.from({length:18},(_,i)=>{const m=CreateSphere('Water splash '+i,{diameter:.055,segments:5},scene);m.material=mat;m.alphaIndex=1;m.isPickable=false;m.setEnabled(false);return {m,life:0,x:0,z:0,dx:0,dz:0}})
 const birdMat=new StandardMaterial('Distant woodland birds',scene);birdMat.diffuseColor=new Color3(.12,.16,.17);birdMat.specularColor=Color3.Black();birdMat.backFaceCulling=false
 const birds=Array.from({length:5},(_,i)=>{
  const m=new Mesh('Ambient bird '+i,scene),v=new VertexData()
  v.positions=[0,0,-.17,-.54,0,.13,-.13,0,.075,0,0,.2,.13,0,.075,.54,0,.13,0,0,-.38]
  v.indices=[0,1,2,0,2,3,0,3,4,0,4,5,1,6,2,4,6,5];const n:number[]=[];VertexData.ComputeNormals(v.positions,v.indices,n);v.normals=n;v.applyToMesh(m,true);m.material=birdMat;m.isPickable=false
  return m
 })
 let time=0,wait=0,serial=0;let birdX=0,birdZ=12,birdY=0
 return {render(p:Position,depth:number,speed:number,dt:number,reduced:boolean,arena:boolean,gpu=false){
  const tick=Math.min(.1,Math.max(0,dt));if(!reduced)time=(time+tick)%3600
  wait-=tick
  if(!reduced&&!arena&&depth>.055&&speed>.65&&wait<=0){
   wait=.27;const w=wakes[serial++%wakes.length]!;w.life=.75;w.m.position.set(p.x,waterLevel+.022,p.z);w.m.scaling.set(.45,.45,.45);for(let j=0;j<3;j++){const a=2.399*(serial*3+j),d=droplets[(serial*3+j)%droplets.length]!;d.life=.42;d.x=p.x;d.z=p.z;d.dx=Math.cos(a);d.dz=Math.sin(a)}
  }
  for(const w of wakes){
   w.life=Math.max(0,w.life-tick);w.m.setEnabled(w.life>0&&!reduced&&!arena)
   if(w.m.isEnabled()){const size=.38+1.1*(1-w.life/.75);w.m.scaling.set(size,.4,size);w.m.visibility=Math.min(1,w.life*2)}
  }
  for(const d of droplets){d.life=Math.max(0,d.life-tick);d.m.setEnabled(d.life>0&&!reduced&&!arena&&!gpu);if(d.m.isEnabled()){const age=1-d.life/.42;d.m.position.set(d.x+age*.65*d.dx,waterLevel+.04+Math.sin(age*Math.PI)*.27,d.z+age*.65*d.dz);d.m.visibility=d.life/.42}}
  if(Math.hypot(p.x-birdX,p.z-birdZ)>48){birdX=Math.round(p.x/35)*35;birdZ=Math.round(p.z/35)*35;birdY=p.y}
  birds.forEach((m,i)=>{
   m.setEnabled(!arena&&!reduced);if(!m.isEnabled())return
   const phase=time*.11+i*.24,flap=Math.sin(time*7+i*.8)
   m.position.set(birdX+Math.cos(phase)*24+i*1.9,birdY+18+Math.sin(phase+i)*3,birdZ+Math.sin(phase)*28+i*1.3)
   m.rotation.y=-phase;m.rotation.z=flap*.22;m.rotation.x=.08*flap
  })
 }}
}
