import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const {enemyRig,kinds,crowdParts}=await host.ssrLoadModule('/src/rendering/enemies.ts')
const {EnemyMotion,profiles}=await host.ssrLoadModule('/src/gameplay/enemy-behavior.ts')
test('seven different silhouettes use shared geometry and independent joints',()=>{
 const engine=new NullEngine(),scene=new Scene(engine),sizes=new Set()
 try{
  for(const k of kinds){
   const a=enemyRig(scene,k),b=enemyRig(scene,k)
   const bounds=a.root.getHierarchyBoundingVectors(true)
   const size=bounds.max.subtract(bounds.min)
   assert.ok(size.asArray().every(v=>Number.isFinite(v)&&v>0))
   sizes.add(size.asArray().map(v=>v.toFixed(2)).join(','))
   const m=a.root.getChildMeshes(),n=b.root.getChildMeshes()
   assert.ok(m.length>=3)
   a.pose(1,1,1,0)
   assert.ok(m.some((mesh,i)=>!mesh.rotation.equals(n[i].rotation)))
   m.forEach((mesh,i)=>assert.equal(mesh.sourceMesh,n[i].sourceMesh))
   a.root.dispose();assert.ok(!n[0].isDisposed());b.root.dispose()
  }
  assert.equal(sizes.size,7)
 }finally{scene.dispose();engine.dispose()}
})
test('all seven approach, telegraph, trigger distinct actions and recover',()=>{
 const actions=new Set()
 for(const k of kinds){
  const a=new EnemyMotion(k,0,-12),events=[],phases=new Set()
  for(let i=0;i<720;i++){
   phases.add(a.phase)
   const event=a.tick(1/60,0,0)
   if(event)events.push(event)
   if(a.phase==='recover')break
  }
  assert.deepEqual([...phases],['approach','prepare','attack'],k)
  assert.equal(a.phase,'recover',k)
  assert.deepEqual(events,Array(k==='Duskfang'?2:1).fill(profiles[k].action))
  actions.add(events[0])
 }
 assert.equal(actions.size,7)
})
test('boar locks direction and stops on obstruction with extended recovery',()=>{
 const a=new EnemyMotion('Ruinboar',0,-5)
 a.tick(1/60,0,0)
 for(let i=0;i<56;i++)a.tick(1/60,10,0)
 assert.equal(a.x,0);assert.ok(a.z>-5)
 const z=a.z
 for(let i=0;i<110;i++)a.tick(1/60,10,0,true)
 assert.equal(a.z,z);assert.equal(a.phase,'recover')
 for(let i=0;i<40;i++)a.tick(1/60,10,0)
 assert.equal(a.phase,'approach')
})

test('all crowd meshes keep valid indexed geometry, bounded atlas UVs and share the crafted material',()=>{
 const engine=new NullEngine(),scene=new Scene(engine)
 try{
  const materials=new Set()
  for(const k of kinds)for(const {mesh,pivot} of crowdParts(scene,k)){
   materials.add(mesh.material)
   const positions=mesh.getVerticesData('position'),indices=mesh.getIndices(),uv=mesh.getVerticesData('uv'),normals=mesh.getVerticesData('normal')
   assert.ok(positions.length>0&&indices.length>0&&indices.length%3===0)
   assert.ok(positions.every(Number.isFinite)&&normals.every(Number.isFinite)&&pivot.asArray().every(Number.isFinite))
   assert.ok(uv.every(v=>v>=0&&v<=1))
   assert.ok(indices.every(i=>i>=0&&i<positions.length/3))
   for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
    const u=[0,1,2].map(k=>positions[b+k]-positions[a+k]),v=[0,1,2].map(k=>positions[c+k]-positions[a+k])
    assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-8)
   }
  }
  assert.equal(materials.size,1);assert.ok([...materials][0].backFaceCulling)
 }finally{scene.dispose();engine.dispose()}
})
