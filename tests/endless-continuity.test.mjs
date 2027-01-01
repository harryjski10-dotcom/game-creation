import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const {Round}=await host.ssrLoadModule('/src/gameplay/round.ts')
const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')

test('Endless carries multikills across quotas while campaign retains its breaks',()=>{
 const r=new Round()
 r.endless=true
 r.ticks=39*900
 r.defeated=19
 r.step(22)
 assert.equal(r.wave,42)
 assert.equal(r.defeated,1)
 assert.equal(r.phase,'first')
 const campaign=new Round()
 campaign.step(6)
 assert.equal(campaign.wave,2)
 assert.equal(campaign.defeated,0)
 assert.ok(campaign.breakTicks>0)
})

test('Endless keeps pressure, live opponents, rewards and hazards across wave changes',()=>{
 const engine=new NullEngine()
 try{
  const g=createMovementScene(engine),c=g.combat
  g.campaign(false,'balanced',false,'Ironclad',true)
  c.invincible=true;c.autoAttack=false
  const tick=()=>g.update(1/60,{x:0,z:0,jump:false,dash:false,sprint:false})
  let crowd,burst=0
  // Script burst timing only. Use the real damage, drop and removal callbacks.
  c.magic.step=(_dt,_time,p,s,hit)=>{
   crowd=s
   for(const a of s.actors.slice(0,burst))hit(a,10000)
   burst=0
  }
  burst=3
  tick()
  assert.equal(g.round.remaining,1)
  for(let i=0;i<36;i++)tick()
  assert.equal(g.swarmCount,4)
  const survivor=crowd.actors.at(-1)
  c.hazards.push({...g.movement.position,life:2,tick:1,damage:1,radius:2})
  burst=2
  tick()
  tick()
  assert.equal(g.round.wave,2)
  assert.equal(g.round.defeated,1)
  assert.ok(crowd.actors.includes(survivor))
  assert.equal(c.hazards.length,1)
  for(let i=0;i<36;i++)tick()
  assert.ok(crowd.actors.some(a=>a.motion.kind==='Duskfang'))
  // A full late-wave burst can cross two quotas at once, including a draft.
  g.round.ticks=39*900
  g.round.defeated=19
  for(let i=0;i<300&&g.swarmCount<22;i++)tick()
  assert.equal(g.swarmCount,22)
  burst=22
  tick()
  assert.equal(g.round.wave,42)
  assert.equal(g.round.defeated,1)
  assert.equal(c.magic.offers.length,3)
  assert.equal(g.gates.stage,'sealed')
  assert.equal(g.cinematic.active,false)
 }finally{engine.dispose()}
})

test('wide wave leaders do not stall the director on narrow connected paths',async()=>{
 const {Swarm,waveRoster}=await host.ssrLoadModule('/src/gameplay/swarm.ts')
 const walls=[-5.47,5.47].map(dx=>({x:1+dx,z:0,width:10,depth:60,height:2,bottom:0}))
 for(const wave of [3,6,7,80]){
  let seed=41
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
  for(const boxes of [walls,[]]){
   const s=new Swarm(()=>0,boxes,()=>true,random)
   s.wave=wave;s.endless=true
   for(let i=0;i<30&&!s.actors.length;i++)s.seedNear({x:1,z:0},3,7,13)
   assert.ok(s.actors.length,'blocked on wave '+wave)
   const first=s.actors[0]
   assert.equal(first.motion.kind,boxes.length?'Hollowling':waveRoster[Math.min(wave,waveRoster.length)-1])
   assert.ok(s.actors.every(a=>s.free(a.motion.x,a.motion.z,a.radius)))
  }
 }
})

test('simultaneous roaming boss and fourth-wave rewards give two distinct picks',async()=>{
 const {Combat}=await host.ssrLoadModule('/src/gameplay/combat.ts')
 const c=new Combat()
 c.magic.endlessReward()
 const first=c.magic.offers[0]
 c.magic.endlessReward()
 assert.equal(c.magic.offers[0],first)
 c.choose(0)
 assert.ok(c.paused)
 assert.equal(c.magic.offers.length,3)
 assert.ok(!c.magic.offers.includes(first))
 c.choose(0)
 assert.equal(c.magic.owned.size,2)
 assert.ok(!c.paused)
 c.magic.endlessReward();c.magic.endlessReward()
 c.reset()
 c.magic.draft();c.choose(0)
 assert.ok(!c.paused)
})
