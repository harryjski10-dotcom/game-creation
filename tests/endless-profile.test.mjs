import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
const {frostIds}=await host.ssrLoadModule('/src/gameplay/relics.ts')

test('Endless abandons pending counters and banks only earned progress on defeat',()=>{
 const engine=new NullEngine()
 let raw=null
 globalThis.localStorage={getItem:()=>raw,setItem:(_,value)=>raw=value}
 try{
  const g=createMovementScene(engine),c=g.combat
  g.campaign(false);c.run.mastery=115;g.suspend()
  const baseline=JSON.parse(raw)
  for(const abandon of [true,false]){
   g.campaign(false,'balanced',false,'Ironclad',true)
   g.update(1/60,{x:0,z:0,jump:true,dash:false,sprint:false})
   assert.ok(g.movement.didJump)
   c.run.mastery+=500
   c.magic.owned.add(frostIds[0]);c.magic.preview([frostIds[1]])
   if(abandon){
    g.suspend()
    assert.equal(c.run.mastery,115)
    assert.equal(g.saves.profile.jumps,0)
    g.campaign(true);g.suspend()
    assert.equal(JSON.parse(raw).jumps,0)
   }else{
    c.hp=0;g.checkpoint();g.checkpoint()
    const profile=JSON.parse(raw)
    assert.equal(profile.jumps,1)
    assert.equal(profile.mastery,615)
    assert.deepEqual(profile.frostAbilities,[frostIds[0]])
    assert.deepEqual(profile.active,baseline.active)
   }
  }
 }finally{engine.dispose();delete globalThis.localStorage}
})
