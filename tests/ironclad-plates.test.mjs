import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const {createIronclad}=await host.ssrLoadModule('/src/rendering/ironclad.ts')
test('Ironclad shield and cuirass panels use all vertices without row wraps',()=>{
 const engine=new NullEngine()
 try{
  const scene=new Scene(engine)
  const rig=createIronclad(scene)
  const names=['cuirass chevron','gilded chevron','heart of the seal','seal diamond','heater face','backing','dawn star']
  const plates=rig.root.getChildMeshes().filter(m=>names.includes(m.name))
  assert.equal(plates.length,13)
  for(const mesh of plates){
   const indices=mesh.getIndices(),vertices=mesh.getTotalVertices()
   const stride=13
   assert.equal(new Set(indices).size,vertices,mesh.name)
   assert.equal(indices.length,6*(stride-1)*(vertices/stride-1))
   for(let i=0;i<indices.length;i+=3){
    const tri=Array.from(indices.slice(i,i+3))
    for(const coords of [tri.map(v=>v%stride),tri.map(v=>Math.floor(v/stride))]){
     assert.equal(Math.max(...coords)-Math.min(...coords),1,mesh.name)
    }
   }
   assert.ok(mesh.getVerticesData('normal').every(Number.isFinite))
  }
 }finally{engine.dispose()}
})
