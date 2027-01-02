import type {Scene} from '@babylonjs/core/scene'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreatePolyhedron} from '@babylonjs/core/Meshes/Builders/polyhedronBuilder'
import {registerSilhouette} from './outlines'
import type {Mesh} from '@babylonjs/core/Meshes/mesh'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {sentinel} from './sentinel'
import {beast} from './beast'
import type {Boss} from '../gameplay/boss'
import type {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator'
export function bossView(scene:Scene,shadow?:ShadowGenerator){
 const models={sentinel:sentinel(scene),beast:beast(scene)}
 const m=new StandardMaterial('ancient danger',scene);m.diffuseColor=Color3.FromHexString('#e7a54a');m.emissiveColor=m.diffuseColor.scale(.6);m.alpha=.24;m.disableLighting=true
 const bright=new StandardMaterial('ancient warning edge',scene);bright.emissiveColor=Color3.FromHexString('#ffb24b');bright.disableLighting=true
 const disk=CreateCylinder('attack area',{height:.035,diameter:2,tessellation:48},scene);disk.material=m
 const ring=CreateTorus('warning perimeter',{diameter:2,thickness:.033,tessellation:32},scene);ring.material=bright
 const chargeStart=CreateCylinder('charge contact warning',{height:.035,diameter:2,tessellation:32},scene);chargeStart.material=m
 const lane=CreateBox('charge warning',{width:1,height:.035,depth:1},scene);lane.material=m
 const vineMat=new StandardMaterial('elder knot root',scene);vineMat.diffuseColor=Color3.FromHexString('#758943');vineMat.emissiveColor=new Color3(.075,.09,.035)
 const vines=Array.from({length:24},(_,i)=>{const mesh=CreateCylinder('vine knot '+i,{height:.72,diameterTop:.08,diameterBottom:.24,tessellation:5},scene);mesh.material=vineMat;return mesh})
 const roots=Array.from({length:16},(_,i)=>{const mesh=CreateCylinder('emerging thorn '+i,{height:1.8,diameterTop:.015,diameterBottom:.36,tessellation:5},scene);mesh.material=vineMat;return mesh})
 const magicMat=new StandardMaterial('elder soul light',scene);magicMat.disableLighting=true;magicMat.emissiveColor=new Color3(.75,1,.45)
 const wisps=Array.from({length:12},(_,i)=>{const mesh=CreatePolyhedron('forest wisp '+i,{type:1,size:.32},scene);mesh.material=magicMat;return mesh})
 // Low-cost ground contact and layered impact geometry. One fixed pool, no per-frame allocations.
 const shade=new StandardMaterial('ancient contact shadow',scene);shade.disableLighting=true;shade.emissiveColor=new Color3(.025,.035,.027);shade.alpha=.35
 const contact=CreateCylinder('boss contact',{height:.012,diameter:2,tessellation:40},scene);contact.material=shade
 const ripple=new StandardMaterial('shockwave copper',scene);ripple.disableLighting=true;ripple.emissiveColor=new Color3(.98,.6,.22);ripple.alpha=.72
 const waves=Array.from({length:3},(_,i)=>{const q=CreateTorus('impact wave '+i,{diameter:2,thickness:.045,tessellation:32},scene);q.material=ripple;return q})
 const dustMat=new StandardMaterial('woodland impact fragments',scene);dustMat.diffuseColor=Color3.FromHexString('#a68755');dustMat.emissiveColor=new Color3(.12,.08,.045)
 const debris=Array.from({length:24},(_,i)=>{const q=CreatePolyhedron('impact fragment '+i,{type:1,size:.22+(i%4)*.07},scene);q.material=dustMat;return q})
 // Blend the first fraction of ordinary move transitions, keeping authored
 // impact poses, root motion, cinematic transformations and telegraphs exact.
 const transitions=Object.fromEntries(Object.entries(models).map(([kind,model])=>[kind,{
  joints:model.root.getChildTransformNodes().map(node=>({node,position:Vector3.Zero(),rotation:Vector3.Zero()})),
  owner:undefined as Boss|undefined,move:'',time:0,blendStart:-1
 }])) as Record<keyof typeof models,{joints:{node:ReturnType<typeof models.sentinel.root.getChildTransformNodes>[number],position:Vector3,rotation:Vector3}[],owner:Boss|undefined,move:string,time:number,blendStart:number}>
 const exact=new Set(['emerge','transform','defeat'])
 function poseBoss(boss:Boss,reduced:boolean){
  const model=models[boss.kind],state=transitions[boss.kind]
  if(state.owner!==boss||boss.time<state.time||reduced){state.blendStart=-1;state.owner=boss;state.move=boss.move}
  else if(state.move!==boss.move){
   state.blendStart=exact.has(boss.move)||exact.has(state.move)?-1:boss.time
   if(state.blendStart>=0)for(const j of state.joints){j.position.copyFrom(j.node.position);j.rotation.copyFrom(j.node.rotation)}
   state.move=boss.move
  }
  state.time=boss.time;model.pose(boss.move,boss.progress,boss.phase,boss.time,boss.walking)
  if(state.blendStart<0)return
  const t=Math.min(1,(boss.time-state.blendStart)/.095),w=t*t*(3-2*t)
  if(t>=1||boss.progress>=.35&&boss.move!=='idle'){state.blendStart=-1;return}
  for(const j of state.joints){
   Vector3.LerpToRef(j.position,j.node.position,w,j.node.position)
   for(const axis of ['x','y','z'] as const){const d=j.node.rotation[axis]-j.rotation[axis];j.node.rotation[axis]=j.rotation[axis]+Math.atan2(Math.sin(d),Math.cos(d))*w}
  }
 }
 const all=[disk,ring,lane,chargeStart,...vines,contact,...waves,...debris,...roots,...wisps];for(const mesh of all){mesh.setEnabled(false);mesh.isPickable=false}
 for(const model of Object.values(models)){for(const mesh of model.root.getChildMeshes()){shadow?.addShadowCaster(mesh);if(!mesh.name.includes('ember')&&!mesh.material?.name?.includes('light'))registerSilhouette(scene,mesh as Mesh,'boss')}model.root.setEnabled(false)}
 return (boss:Boss|undefined,offset:number,player:{x:number,y:number,z:number},reduced=false)=>{
  for(const [kind,model] of Object.entries(models))model.root.setEnabled(boss?.kind===kind)
  for(const mesh of all)mesh.setEnabled(false)
  if(!boss)return
  const model=models[boss.kind],p=boss.p;model.root.position.set(p.x+offset,p.y,p.z);model.root.rotation.y=boss.yaw;poseBoss(boss,reduced)
  contact.setEnabled(true);contact.position.set(p.x+offset,p.y+.028,p.z);contact.scaling.set(boss.kind==='beast'?3.6:2.15,1,boss.kind==='beast'?3.0:1.8)
  if(!reduced&&boss.kind==='sentinel'&&boss.move==='emerge'){
   debris.forEach((q,i)=>{
    const t=(boss.progress-.08-(i%6)*.062)/.32
    if(t<0||t>1)return
    const a=i*2.4,r=1.12+t*(1.4+i%3*.42)
    q.setEnabled(true);q.position.set(p.x+offset+Math.cos(a)*r,p.y+4*t*(1-t)*(.48+i%5*.22),p.z+Math.sin(a)*r)
    q.rotation.set(a+t*3,t*4,a);q.scaling.set(.29,.15+.047*(i%4),.51).scaleInPlace(1-t*t)
   })
  }
  // Damage occurs at 55% of each authored strike. The expanding ring and fragments
  // are timed to that same beat, including animation preview, without affecting simulation.
  if(boss.data?.damage&&boss.progress>=.55&&boss.progress<.86){
   const t=(boss.progress-.55)/.31,at=boss.preview?p:boss.target,r=boss.data.radius
   const tangled=['vine','roots','forest'].includes(boss.move),spirit=['resonance','wisps','tempest','ascend','wrath','fury'].includes(boss.move)
   ripple.emissiveColor.set(tangled?.56:spirit?.51:.98,tangled?.88:spirit?.84:.6,tangled?.32:spirit?1:.22)
   ripple.alpha=.75*(1-t)
   if(tangled){roots.forEach((q,i)=>{const a=i*2.39996323,spread=r*(.22+.65*(i%7)/7),rise=Math.sin(Math.PI*Math.min(1,t*1.15));if(!reduced||i%2===0){q.setEnabled(true);q.position.set(at.x+offset+Math.cos(a)*spread,at.y+rise*.78,at.z+Math.sin(a)*spread);q.rotation.set(Math.sin(a)*.42,0,-Math.cos(a)*.42);q.scaling.y=Math.max(.06,rise*(.7+(i%4)*.2));}})}
   if(spirit){wisps.forEach((q,i)=>{if(reduced&&i%2)return;const a=i*Math.PI/6+t*4,spread=r*(.24+t*.77);q.setEnabled(true);q.position.set(at.x+offset+Math.cos(a)*spread,at.y+1.1+Math.sin(a+t*5)*.54,at.z+Math.sin(a)*spread);q.rotation.set(t*5,a,t*3);q.scaling.setAll(1-t*.7)})}
   waves.forEach((q,i)=>{const f=Math.max(0,t-i*.1),scale=Math.max(.1,r*f*(1+.13*i));q.setEnabled(f>0&&(!reduced||i===0));q.position.set(at.x+offset,at.y+.105+i*.025,at.z);q.scaling.set(scale,1,scale)})
   if(!reduced&&!tangled&&!spirit)debris.forEach((q,i)=>{const a=i*2.39996323,travel=(.27+.7*(i%7)/7)*r*t;q.setEnabled(true);q.position.set(at.x+offset+Math.cos(a)*travel,at.y+.08+Math.sin(Math.PI*t)*(1.1+(i%5)*.18),at.z+Math.sin(a)*travel);q.rotation.set(i+t*4,i*.73,t*8);q.scaling.setAll(1-t*.8)})
  }
  const w=boss.warning
  if(w){disk.setEnabled(true);ring.setEnabled(true);disk.position.set(w.x+offset,w.y+.06,w.z);ring.position.set(w.x+offset,w.y+.09,w.z);disk.scaling.set(w.radius,1,w.radius);ring.scaling.set(w.radius,1,w.radius);m.alpha=.07+.12*Math.min(1,w.progress)
   if(w.shape==='charge'){const dx=w.x-p.x,dz=w.z-p.z;chargeStart.setEnabled(true);chargeStart.position.set(p.x+offset,p.y+.06,p.z);chargeStart.scaling.set(w.radius,1,w.radius);lane.setEnabled(true);lane.position.set((w.x+p.x)/2+offset,p.y+.06,(w.z+p.z)/2);lane.rotation.y=Math.atan2(dx,dz);lane.scaling.set(w.radius*2,1,Math.hypot(dx,dz))}
  }
  if(boss.stun>0)vines.forEach((v,i)=>{const tier=Math.floor(i/8),a=i%8*Math.PI/4+tier*.52+boss.time*.18;v.setEnabled(true);v.position.set(player.x+offset+Math.sin(a)*(.65-tier*.10),player.y+.34+tier*.51,player.z+Math.cos(a)*(.65-tier*.1));v.rotation.set(Math.cos(a)*.41,.15,-Math.sin(a)*.41)})
 }
}
