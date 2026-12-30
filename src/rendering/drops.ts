import type {Scene} from '@babylonjs/core/scene'
import {CreatePolyhedron} from '@babylonjs/core/Meshes/Builders/polyhedronBuilder'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import type {Progression} from '../gameplay/progression'

export function pickupView(scene:Scene){
 const gem=CreatePolyhedron('XP shard',{type:1,size:.14},scene)
 const coin=CreateCylinder('Gold mark',{diameter:.24,height:.055,tessellation:10},scene)
 for(const mesh of [gem,coin]){
  const mat=new StandardMaterial(mesh.name,scene)
  mat.emissiveColor=Color3.FromHexString(mesh===gem?'#45dabf':'#ffb432')
  mat.diffuseColor=mat.emissiveColor.scale(.32)
  mesh.material=mat;mesh.isVisible=false;mesh.isPickable=false
 }
 const pool:{a:ReturnType<typeof gem.createInstance>,b:ReturnType<typeof coin.createInstance>}[]=[]
 return (run:Progression,active:boolean,t:number)=>{
  const n=active?run.drops.length:0
  while(pool.length<n)pool.push({a:gem.createInstance('shard'),b:coin.createInstance('mark')})
  for(let i=0;i<pool.length;i++){
   const {a,b}=pool[i]!
   a.setEnabled(i<n);b.setEnabled(i<n)
   if(i>=n)continue
   const d=run.drops[i]!,y=d.y+.36+.06*Math.sin(3*t+d.x)
   a.position.set(d.x,y,d.z);a.scaling.y=1.55;a.rotation.y=t*2
   b.position.set(d.x+.21,y-.15,d.z);b.rotation.set(1,t*2,0)
  }
 }
}
