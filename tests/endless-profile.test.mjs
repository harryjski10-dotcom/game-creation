import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
const {frostIds}=await host.ssrLoadModule('/src/gameplay/relics.ts')

test('Endless resumes its saved run and queued picks without replacing campaign progress',()=>{
 const engine=new NullEngine()
 let raw=null
 globalThis.localStorage={getItem:()=>raw,setItem:(_,value)=>raw=value}
 try{
  const g=createMovementScene(engine),c=g.combat
  g.campaign(false);c.run.mastery=115;g.suspend()
  const baseline=JSON.parse(raw)
  g.campaign(false,'balanced',false,'Ironclad',true)
  g.update(1/60,{x:0,z:0,jump:true,dash:false,sprint:false})
  assert.ok(g.movement.didJump)
  c.run.mastery+=500
  c.magic.owned.add(frostIds[0])
  c.magic.endlessReward();c.magic.endlessReward();c.magic.endlessReward()
  const offers=[...c.magic.offers]
  g.suspend()
  assert.equal(c.run.mastery,615)
  let profile=JSON.parse(raw)
  assert.equal(profile.jumps,1)
  assert.equal(profile.mastery,615)
  assert.deepEqual(profile.active,baseline.active)
  assert.equal(profile.survival.extraEndlessPicks,2)
  // Campaign and survival retain independent checkpoints.
  g.campaign(true);g.suspend()
  g.campaign(true,'balanced',false,'Ironclad',true)
  assert.equal(g.round.endless,true)
  assert.deepEqual(c.magic.offers,offers)
  assert.equal(c.magic.extraEndlessPicks,2)
  for(let i=0;i<3;i++)c.choose(0)
  assert.equal(c.magic.offers.length,0)
  assert.equal(c.magic.owned.size,4)
  c.hp=0;g.checkpoint();g.checkpoint()
  profile=JSON.parse(raw)
  assert.equal(profile.jumps,1)
  assert.equal(profile.mastery,615)
  assert.equal(profile.survival,null)
  assert.ok(profile.frostAbilities.includes(frostIds[0]))
  assert.deepEqual(profile.active,baseline.active)
 }finally{engine.dispose();delete globalThis.localStorage}
})
