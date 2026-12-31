import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
test('each ability model has finite indexed geometry and pooled instances recycle',async()=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
 const engine=new NullEngine()
 try{
  const scene=new Scene(engine)
  const {magicView}=await host.ssrLoadModule('/src/rendering/magic-view.ts')
  const {pickupView}=await host.ssrLoadModule('/src/rendering/drops.ts')
  const {Magic}=await host.ssrLoadModule('/src/gameplay/magic.ts')
  const {Progression}=await host.ssrLoadModule('/src/gameplay/progression.ts')
  const magic=new Magic(),p={x:0,y:0,z:0},draw=magicView(scene,[p])
  const spark=(shape,colour,r=1,end)=>({...p,shape,colour,r,life:1,end})
  magic.sparks.push(spark('blade','#ffdf49',.55,{x:3,y:0,z:4}),spark('blade','#eeeeff'),spark('spirit','#78ffc4'),spark('bolt','#ffca46'),spark('ray','#adbbff',.05,{x:4,y:1,z:3}))
  for(const colour of ['#78eaff','#ff702b','#78ffc4','#c47aff','#adbbff'])magic.sparks.push(spark('ring',colour,3))
  const enemy={motion:{x:4,z:8},y:0}
  for(const id of ['universal.fireball','universal.bolt','universal.guardian'])magic.shots.push({...p,id,enemy,life:1})
  const run=new Progression();run.drop('Barkbound',0,0,0)
  pickupView(scene)(run,true,0);draw(magic,1,true,p,false)
  const names=['banana','crescent','sentinel','sun','fork','crest','glacier','embers','thicket','vortex','ward','flame','shard','wisp','XP shard','Gold mark']
  for(const name of names){
   const mesh=scene.meshes.find(m=>m.name===name&&m.getClassName()==='Mesh')
   assert.ok(mesh,name)
   const v=mesh.getVerticesData('position'),idx=mesh.getIndices()
   assert.ok(v.length>9&&v.every(Number.isFinite),name)
   assert.ok(idx.length%3===0&&idx.every(i=>i>=0&&i<v.length/3),name)
  }
  const count=scene.meshes.length
  for(let i=0;i<60;i++)draw(magic,i/60,true,p,false)
  assert.equal(scene.meshes.length,count)
  draw(magic,1,false,p,true)
  assert.equal(scene.meshes.filter(m=>m.name.endsWith(' effect')&&m.isEnabled()).length,0)
  scene.dispose()
 }finally{engine.dispose();await host.close()}
})
