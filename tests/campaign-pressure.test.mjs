import {after,test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}})
after(()=>host.close())
const load=name=>host.ssrLoadModule('/src/gameplay/'+name+'.ts')
const {Boss}=await load('boss'),{Combat}=await load('combat'),{Movement}=await load('movement'),{Swarm}=await load('swarm')
const dt=1/60,origin={x:0,y:0,z:0}
function setup(slope=0){
 const c=new Combat(),m=new Movement(undefined,[],100),s=new Swarm((_x,z)=>2+slope*z,[],()=>true)
 c.autoAttack=false;m.position={...origin,y:2};m.facing=0
 const tick=(block=false)=>c.step(dt,m,{x:0,z:0,jump:false,sprint:false,dash:false,block},s)
 return {c,m,s,tick}
}
test('active shield reduces damage and displacement beyond passive armour, preserves rear and area risks',()=>{
 function take(block,front,z,path='none'){
  const {c,m,tick}=setup()
  c.path=path
  let push=0
  m.applyKnockback=(x,z)=>push=Math.hypot(x,z)
  for(let n=0;n<30;n++)tick(block)
  c.bossStrike(m,28,{...origin,z},front)
  return [c.maxHP-c.hp,push,c.guard]
 }
 assert.deepEqual(take(false,true,5),[28,4,0])
 assert.deepEqual(take(true,true,5),[7,1,1])
 assert.deepEqual(take(true,true,5,'fortress'),[5,1,1])
 assert.deepEqual(take(true,true,-5),[28,4,0])
 assert.deepEqual(take(true,false,5),[28,4,0])
 for(const block of [false,true]){
  const {c,s,tick}=setup()
  s.spawn('Hollowling',0,1.3)
  const actor=s.actors[0]
  actor.motion.yaw=Math.PI
  s.attacks.push({actor,action:'cut'})
  tick(block)
  assert.equal(c.maxHP-c.hp,block?2:3)
 }
})
test('campaign Sentinel alternates reachable attacks at its leash, returning to melee on approach',()=>{
 for(const phase of [1,2]){
  const b=new Boss('sentinel',origin,950,true),seen=new Set()
  b.restorePhase(phase,phase===2?400:950)
  let hits=0
  for(let i=0;i<3600;i++){
   b.step(dt,{...origin,z:22},()=>0,()=>hits++)
   if(b.data)seen.add(b.move)
   assert.ok(b.p.z<=12.001)
  }
  assert.ok(hits>=5&&seen.size>=2)
  assert.ok(!seen.has('leap'))
  for(let i=0;i<1800;i++){
   b.step(dt,{...origin,z:15},()=>0,()=>{})
   if(b.data)seen.add(b.move)
  }
  assert.ok(seen.has('slam')||seen.has('sweep'))
 }
})
test('Thornstalker pitches a straight shot across slopes, with room to sidestep',()=>{
 for(const slope of [.24,-.24])for(const dodge of [true,false]){
  const {c,m,s,tick}=setup(slope)
  assert.ok(s.spawn('Thornstalker',0,7))
  const actor=s.actors[0]
  actor.motion.yaw=Math.PI
  s.attacks.push({actor,action:'arrow'})
  tick();s.attacks.length=0
  if(dodge)m.position.x=2
  for(let i=0;i<42;i++)tick()
  assert.equal(c.hp<c.maxHP,!dodge)
 }
})
test('pooled shots discard green and critical effects on reuse',()=>{
 const {c}=setup()
 const shot={...origin,previous:origin,vx:1,vy:0,vz:0,age:0,life:1,beat:1,kind:'magic',damage:12,colour:'#fff'}
 c.launch({...shot,green:true,critical:true})
 c.expire(0);c.launch(shot)
 assert.ok(!c.playerProjectiles[0].green&&!c.playerProjectiles[0].critical)
})

test('a newly pressed guard protects on the current boss tick and cancels only after release',()=>{
 const {c,m}=setup()
 c.prepareGuard(m,{block:true})
 c.bossStrike(m,28,{...origin,z:5},true)
 assert.equal(c.maxHP-c.hp,7)
 c.prepareGuard(m,{block:false})
 assert.equal(c.blocking,false)
 c.swingTime=c.spec.attackHit-.01
 c.prepareGuard(m,{block:true})
 assert.ok(c.swinging&&!c.blocking)
 c.swingTime=c.spec.attackHit+.10
 c.prepareGuard(m,{block:true})
 assert.ok(c.blocking&&!c.swinging)
})
test('Beast charge contacts the current movement segment, never the lane left behind',()=>{
 const b=new Boss('beast',origin),player={...origin,z:11}
 for(let n=0;n<600&&b.move!=='charge';n++)b.step(dt,player,()=>0,()=>{})
 assert.equal(b.move,'charge')
 let hits=0
 for(let n=0;n<240&&b.move==='charge';n++){
  // The player steps behind the trailing edge only after the boss has passed.
  const p={...origin,x:b.p.z<10?20:0,z:5}
  b.step(dt,p,()=>0,()=>{hits++})
 }
 assert.equal(hits,0)
})
test('boss recovery rewards a real evade, and health scales only for campaign mastery',async()=>{
 const {campaignHealth,campaignBossHP}=await load('boss')
 assert.equal(campaignHealth('sentinel',1),campaignBossHP.sentinel)
 assert.ok(campaignHealth('beast',50)>campaignBossHP.beast*2)
 for(const connected of [true,false]){
  const b=new Boss('sentinel',origin,950,true)
  for(let i=0;i<650&&b.move!=='stuck';i++)b.step(dt,{...origin,z:3},()=>0,()=>connected)
  assert.equal(b.move,'stuck')
  assert.equal(b.duration,connected?1.35:2.05)
 }
})
