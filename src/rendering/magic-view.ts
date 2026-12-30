import type {Scene} from '@babylonjs/core/scene'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {CreatePolyhedron} from '@babylonjs/core/Meshes/Builders/polyhedronBuilder'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import type {Magic,Spark} from '../gameplay/magic'

export function magicView(scene:Scene,chests:{x:number,y:number,z:number}[]){
 function source(kind:Spark['shape'],colour:string){
  const mesh=kind==='ring'?CreateTorus(kind,{diameter:2,thickness:.048,tessellation:32},scene):
   kind==='ray'||kind==='blade'?CreateBox(kind,{},scene):CreatePolyhedron(kind,{type:1,size:1},scene)
  const mat=new StandardMaterial(kind,scene)
  mat.disableLighting=true;mat.emissiveColor=Color3.FromHexString(colour)
  mesh.material=mat;mesh.isVisible=false;mesh.isPickable=false
  return mesh
 }
 const pools=new Map<string,{base:ReturnType<typeof source>,items:ReturnType<ReturnType<typeof source>['createInstance']>[],count:number}>()
 function take(shape:Spark['shape'],colour:string){
  const key=shape+colour
  let pool=pools.get(key)
  if(!pool){pool={base:source(shape,colour),items:[],count:0};pools.set(key,pool)}
  const i=pool.count++,m=pool.items[i]??=pool.base.createInstance(key)
  m.setEnabled(true);return m
 }
 return (magic:Magic,t:number,active:boolean,p:{x:number,z:number},reduced:boolean)=>{
  for(const pool of pools.values())pool.count=0
  if(active){
   const time=reduced?0:t
   chests.forEach(({x,y,z},i)=>{
    if(Math.hypot(p.x-x,p.z-z)>28||magic.opened.has(i))return
    const mark=take('bolt','#ffcb54')
    mark.position.set(x,y+1.32+.085*Math.sin(time*3),z)
    mark.scaling.set(.14,.25,.14);mark.rotation.y=time
   })
   for(const v of magic.sparks){
    const m=take(v.shape,v.colour),r=v.r
    m.position.set(v.x,v.y,v.z);m.scaling.setAll(r);m.rotation.set(0,time*2,0)
    if(v.end){
     const x=v.end.x-v.x,y=v.end.y-v.y,z=v.end.z-v.z
     m.position.set(v.x+x/2,v.y+y/2,v.z+z/2)
     m.scaling.set(r,r,Math.hypot(x,y,z))
     m.rotation.set(-Math.atan2(y,Math.hypot(x,z)),Math.atan2(x,z),0)
    }else if(v.shape==='blade'){m.scaling.set(.13,.13,1.18);m.rotation.y=time*3.3+Math.PI/2}
    else if(v.shape==='spirit')m.scaling.set(r,r*2,r)
   }
  }
  for(const pool of pools.values())for(let i=pool.count;i<pool.items.length;i++)pool.items[i]!.setEnabled(false)
 }
}
