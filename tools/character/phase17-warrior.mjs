// Offline technical fixture. See AI_MEMORY/Phase-17.md for exact source and licence.
// node tools/character/phase17-warrior.mjs /path/to/pack /tmp/warrior.glb
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {NullEngine,Scene,ImportMeshAsync,Vector3} from '@babylonjs/core'
import '@babylonjs/loaders/glTF/index.js'

const [, ,folder,output]=process.argv
assert(folder&&output,'Supply a pinned KayKit Skeletons checkout and a new output path')
function read(path,digest){
 const bytes=readFileSync(join(folder,'addons/kaykit_character_pack_skeletons',path))
 assert.equal(createHash('sha256').update(bytes).digest('hex'),digest,path)
 return bytes
}
const source=read('Characters/gltf/Skeleton_Warrior.glb','178b6fda810b814c250d8a2010c24dfd9b458b9006dd323353e620b7ff118bbe')
const gear=JSON.parse(read('Assets/gltf/Skeleton_Blade.gltf','682a1df2eecb93dea35de628d6b93ca40d1b83586422356f3c1956741f2abf76'))
const blade=read('Assets/gltf/Skeleton_Blade.bin','ccf4f6642130d11650400fa649669ccdb784280eef235fac3a12a197cbc7debe')
const offset=20+source.readUInt32LE(12)
const doc=JSON.parse(source.subarray(20,offset))
const bin=Buffer.concat([source.subarray(offset+8),blade])
assert.equal(doc.buffers[0].byteLength,source.length-offset-8)
assert.deepEqual(gear.materials[0],doc.materials[0])
// One rigid accessory sharing the pack's embedded atlas. Preserve skinned channels and bind data.
const baseView=doc.bufferViews.length,baseAccessor=doc.accessors.length
for(const view of gear.bufferViews)doc.bufferViews.push({...view,byteOffset:doc.buffers[0].byteLength+(view.byteOffset??0)})
for(const a of gear.accessors)doc.accessors.push({...a,bufferView:baseView+a.bufferView})
doc.buffers[0].byteLength=bin.length
const mesh=gear.meshes[0]
for(const part of mesh.primitives){
 part.indices+=baseAccessor
 for(const key of Object.keys(part.attributes))part.attributes[key]+=baseAccessor
}
const socket=doc.nodes.find(n=>n.name==='handslot.r')
assert(socket)
;(socket.children??=[]).push(doc.nodes.length)
doc.nodes.push({name:'Trial blade',mesh:doc.meshes.push(mesh)-1})
function uint(n){const b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
function chunk(name,bytes){
 const pad=Buffer.alloc((4-bytes.length%4)%4,name==='JSON'?32:0)
 return Buffer.concat([uint(bytes.length+pad.length),Buffer.from(name),bytes,pad])
}
const body=Buffer.concat([chunk('JSON',Buffer.from(JSON.stringify(doc))),chunk('BIN\0',bin)])
const glb=Buffer.concat([Buffer.from('glTF'),uint(2),uint(12+body.length),body])
const engine=new NullEngine()
try{
 const scene=new Scene(engine)
 const model=await ImportMeshAsync(new Uint8Array(glb),scene,{pluginExtension:'.glb'})
 const weapon=scene.getMeshByName('Trial blade')
 assert.equal(weapon.parent.name,'handslot.r')
 assert.equal(weapon.getTotalVertices(),541)
 assert.equal(model.skeletons[0].bones.length,doc.skins[0].joints.length)
 const parts=model.meshes.filter(m=>m.skeleton)
 console.log({bytes:glb.length,parts:parts.length,joints:model.skeletons[0].bones.length,clips:model.animationGroups.length,triangles:model.meshes.reduce((n,m)=>n+m.getTotalIndices()/3,0)})
 scene.stopAllAnimations()
 for(const name of ['Idle','Walking_A','Running_A','Block','1H_Melee_Attack_Chop']){
  const clip=scene.getAnimationGroupByName(name)
  clip.start(false);clip.pause()
  let start,maxTravel=0
  for(let i=0;i<=12;i++){
   clip.goToFrame(clip.from+i*(clip.to-clip.from)/12)
   scene.incrementRenderId()
   model.skeletons[0].prepare(true)
   const grip=weapon.computeWorldMatrix(true).getTranslation()
   assert(Vector3.Distance(grip,weapon.parent.computeWorldMatrix(true).getTranslation())<1e-5)
   start??=grip
   maxTravel=Math.max(maxTravel,Vector3.Distance(start,grip))
   for(const part of parts)assert(part.getPositionData(true).every(Number.isFinite))
  }
  assert(maxTravel>1e-4,name)
  console.log(name,maxTravel)
  clip.stop()
 }
 writeFileSync(output,glb,{flag:'wx'})
}finally{engine.dispose()}
