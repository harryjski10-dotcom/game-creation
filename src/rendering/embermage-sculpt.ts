// Reference-projected, purpose-shaped Blender asset. Each surface is exported
// in its local anatomical joint space, preserving the combat rig and sockets.
import type {Scene} from '@babylonjs/core/scene'
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {emberSculpt} from './embermage-sculpt-data'
function decode(s:string){
 const raw=atob(s),a=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i)
 return a.buffer
}
export function addEmberSculpt(scene:Scene,joints:Record<string,TransformNode>){
 const atlas=scene.getEngine().getClassName()==='NullEngine'?null:new Texture('/models/embermage-atlas.webp',scene,false,true,Texture.TRILINEAR_SAMPLINGMODE)
 if(atlas){atlas.anisotropicFilteringLevel=8;atlas.gammaSpace=true;atlas.wrapU=atlas.wrapV=Texture.CLAMP_ADDRESSMODE}
 function finish(name:string,dyable=false){
  const mat=new PBRMaterial('Embermage sculpt '+name,scene)
  mat.albedoColor=Color3.White();mat.albedoTexture=atlas
  mat.metallic=0;mat.roughness=.85;mat.environmentIntensity=.9;mat.directIntensity=.95
  mat.specularIntensity=.28;mat.emissiveTexture=atlas;mat.emissiveColor=new Color3(.12,.12,.12)
  mat.backFaceCulling=false;mat.twoSidedLighting=true
  if(dyable)mat.metadata={sculptDye:true}
  return mat
 }
 const fabric=finish('cloth',true),detail=finish('painted gear and anatomy')
 const meshes:Mesh[]=[]
 for(const part of emberSculpt){
  const node=joints[part.bone]
  if(!node)throw new Error('Missing Embermage sculpt joint '+part.bone)
  const positions=Float32Array.from(new Int16Array(decode(part.p)),x=>x/20000)
  const uvs=Float32Array.from(new Uint16Array(decode(part.uv)),x=>x/65535)
  const indices=new Uint16Array(decode(part.ix)),normals=new Float32Array(positions.length)
  VertexData.ComputeNormals(positions,indices,normals)
  // Avg seam normals for duplicated UV boundary verts to avoid visible seams.
  const groups=new Map<string,number[]>()
  for(let i=0;i<positions.length;i+=3){
   const k=positions[i]+','+positions[i+1]+','+positions[i+2],g=groups.get(k)
   if(g)g.push(i);else groups.set(k,[i])
  }
  for(const g of groups.values())if(g.length>1){
   let x=0,y=0,z=0;for(const i of g){x+=normals[i]!;y+=normals[i+1]!;z+=normals[i+2]!}
   const d=Math.hypot(x,y,z)||1;for(const i of g){normals[i]=x/d;normals[i+1]=y/d;normals[i+2]=z/d}
  }
  const mesh=new Mesh('Embermage '+part.name,scene),data=new VertexData()
  data.positions=positions;data.indices=indices;data.normals=normals;data.uvs=uvs;data.applyToMesh(mesh)
  mesh.parent=node;mesh.isPickable=false
  mesh.material=/torso|mantle|coat|sleeve|trousers/.test(part.name)?fabric:detail
  mesh.metadata={sculptOutline:true,heroDetail:/finger|thumb|palm|phial|tome|crystal|inner bronze|outer bronze|chain link/.test(part.name)}
  meshes.push(mesh)
 }
 return meshes
}
