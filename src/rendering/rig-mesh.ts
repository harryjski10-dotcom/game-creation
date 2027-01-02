// Shared native character authoring primitives. Positive Z faces forward.
import type {Scene} from '@babylonjs/core/scene'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial'
import {craftedSurface,atlasUV,surfaceLightBias,type Surface} from './surfaces'
import {taperedTube} from './procedural-mesh'
type Pt=readonly [number,number,number]
type Ring=readonly [number,number,number,number?]
export function rigMesh(scene:Scene,id:string,batch=true){
 function joint(name:string,parent:TransformNode,x=0,y=0,z=0){const n=new TransformNode(id+' '+name,scene);n.parent=parent;n.position.set(x,y,z);return n}
 function material(name:string,hex:string,tile:Surface,glow=false,detail=glow,flat=false){
  const mat=flat?new PBRMaterial(id+' '+name,scene):craftedSurface(scene,id+' '+name,!glow,false)
  mat.albedoColor=Color3.FromHexString(hex).toLinearSpace()
  if(flat){
   // Intentional painted colour blocks, no atlas grain on hair or broad cloth.
   mat.metallic=0;mat.roughness=.91;mat.directIntensity=1.25;mat.environmentIntensity=1.12
   mat.specularIntensity=.28;mat.backFaceCulling=false;mat.twoSidedLighting=true
  }else surfaceLightBias(scene,mat,1.12,1.26,.9)
  if(glow)mat.emissiveColor=Color3.FromHexString(hex).scale(.55)
  return {mat,tile,detail}
 }
 type Finish=ReturnType<typeof material>
 // A set of details with one finish on the same rigid bone needs only one draw.
 const parts=new Map<TransformNode,Map<Finish,{name:string,p:number[],ix:number[],uv:number[]}>>()
 function geom(name:string,parent:TransformNode,finish:Finish,positions:number[],indices:number[],uv:number[]){
  if(!batch){
   const m=build(name,parent,finish,positions,indices,uv)
   if(finish.detail)m.metadata={heroDetail:true}
   return m
  }
  let group=parts.get(parent)
  if(!group){group=new Map();parts.set(parent,group)}
  let part=group.get(finish)
  if(!part){part={name,p:[],ix:[],uv:[]};group.set(finish,part)}
  const offset=part.p.length/3
  part.p.push(...positions);part.uv.push(...uv)
  for(const index of indices)part.ix.push(index+offset)
 }
 function flush(){
  for(const [parent,group] of parts)for(const [f,g] of group){
   const m=build(g.name,parent,f,g.p,g.ix,g.uv)
   if(f.detail)m.metadata={heroDetail:true}
  }
  parts.clear()
 }
 function build(name:string,parent:TransformNode,finish:Finish,positions:number[],indices:number[],uv:number[]){
  const m=new Mesh(id+' '+name,scene),v=new VertexData(),normals:number[]=[]
  VertexData.ComputeNormals(positions,indices,normals);v.positions=positions;v.indices=indices;v.normals=normals
  v.uvs=uv.flatMap((u,i)=>i%2===0?atlasUV(finish.tile,u,uv[i+1]!):[]);v.applyToMesh(m)
  m.parent=parent;m.material=finish.mat;m.isPickable=false;return m
 }
 // Sculpted elliptical profiles and true fabric folds, with sealed ends.
 function shell(name:string,parent:TransformNode,f:Finish,rows:readonly Ring[],n=24,fold=0,start=0,end=Math.PI*2,hem=0){
  const p:number[]=[],ix:number[]=[],uv:number[]=[]
  rows.forEach(([y,rx,rz,off=0],j)=>{for(let k=0;k<=n;k++){
   const a=start+(end-start)*k/n,b=1+fold*Math.cos(a*8+j*.35)
   p.push(Math.sin(a)*rx*b,y-(j===0?hem*Math.pow(Math.cos(5*a),4):0),Math.cos(a)*rz*b+off);uv.push(k/n,j/(rows.length-1))
   const i=j*(n+1)+k;if(j&&k)ix.push(i-n-2,i-1,i,i-n-2,i,i-n-1)
  }})
  return geom(name,parent,f,p,ix,uv)
 }
 function tube(name:string,parent:TransformNode,f:Finish,points:Pt[],radii:number[],sides=10){
  const d=taperedTube(points.map((point,i)=>({point,radius:radii[i]!})),sides,4)
  return geom(name,parent,f,d.positions,d.indices,d.uv)
 }
 return {joint,material,geom,shell,tube,flush}
}
export type RigMesh=ReturnType<typeof rigMesh>
