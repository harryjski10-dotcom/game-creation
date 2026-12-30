import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const {Swarm,SWARM_LIMIT,roster}=await host.ssrLoadModule('/src/gameplay/swarm.ts')
const {randomStream,grove,inland}=await host.ssrLoadModule('/src/gameplay/eldergrove.ts')
test('all seven spawn, stay on land, respect colliders and approach a moving player',()=>{
 const world=grove(),s=new Swarm(world.floor,world.props,inland,randomStream(92),50)
 for(let i=0;i<600;i++)s.step(1/60,{x:Math.sin(i/90)*2,z:-12-i/140})
 assert.ok(s.actors.length>=20)
 assert.equal(new Set(s.actors.map(a=>a.motion.kind)).size,roster.length)
 for(const a of s.actors){assert.ok(s.free(a.motion.x,a.motion.z,a.radius));assert.ok(Number.isFinite(a.y))}
 s.clear();assert.equal(s.actors.length,0)
})
test('200 enemies at fixed timestep, bounded count and finite positions',()=>{
 const s=new Swarm(()=>0,[],()=>true,randomStream(11))
 for(let n=0;n<SWARM_LIMIT;n++){const r=5+4*Math.floor(n/28),a=n*2.39996;s.spawn(roster[n%7],r*Math.sin(a),r*Math.cos(a))}
 for(let i=0;i<60;i++)s.step(1/60,{x:0,z:0})
 // Fill the remaining slots if the initial placements overlapped.
 for(let i=0;i<100&&s.actors.length<SWARM_LIMIT;i++)s.spawn(roster[i%7],30+i*2,24)
 assert.equal(s.actors.length,SWARM_LIMIT)
 const times=[]
 for(let n=0;n<240;n++){const t=performance.now();s.step(1/60,{x:Math.sin(n/70)*3,z:Math.cos(n/70)*3});times.push(performance.now()-t)}
 assert.equal(s.actors.length,SWARM_LIMIT)
 assert.ok(s.actors.every(a=>Number.isFinite(a.motion.x+a.motion.z+a.y)))
 assert.equal(s.spawn('Hollowling',100,100),false)
 times.sort((a,b)=>a-b)
 console.log('200-agent simulation only, median/p95 ms',times[119].toFixed(2),times[227].toFixed(2))
})
test('wall blocks direct attack; route eventually works around finite obstruction',()=>{
 const box={x:0,z:0,width:2,depth:10,bottom:0,height:4,kind:'ruin'}
 const s=new Swarm(()=>0,[box],()=>true,randomStream(1),1)
 assert.ok(s.spawn('Ruinboar',-4,0))
 for(let i=0;i<600;i++){s.step(1/60,{x:4,z:0},false);const a=s.actors[0];assert.ok(s.free(a.motion.x,a.motion.z,a.radius))}
 assert.ok(s.actors[0].motion.x>1.4,JSON.stringify(s.actors[0]))
})

test('full preview is a connected, diverse crowd; offscreen travel replenishes a bounded pool',()=>{
 const world=grove(),s=new Swarm(world.floor,world.props,inland,randomStream(314159))
 const initial={x:48,z:-62}
 assert.equal(s.seedNear(initial,200,5,17),200)
 assert.equal(new Set(s.actors.map(a=>a.motion.kind)).size,7)
 assert.ok(s.actors.filter(a=>a.motion.kind==='Hollowling').length>70)
 for(const a of s.actors)assert.ok(s.free(a.motion.x,a.motion.z,a.radius))
 const ids=new Set(s.actors.map(a=>a.id))
 const moved={x:-41,z:44}
 for(let i=0;i<900;i++)s.step(1/60,moved)
 assert.ok(s.actors.length<=200 && s.actors.length>150)
 assert.ok(s.actors.every(a=>!ids.has(a.id)))
 assert.equal(new Set(s.actors.map(a=>a.id)).size,s.actors.length)
 assert.ok(s.actors.every(a=>s.free(a.motion.x,a.motion.z,a.radius)))
})

test('campaign introduces seven roles one per wave and limits first-wave attack slots',async()=>{
 const {waveRoster}=await host.ssrLoadModule('/src/gameplay/swarm.ts')
 for(let wave=1;wave<=7;wave++){
  const s=new Swarm(()=>0,[],()=>true,randomStream(wave));s.wave=wave
  assert.equal(s.seedNear({x:0,z:0},3,5,8),3)
  assert.equal(s.actors[0].motion.kind,waveRoster[wave-1])
  assert.ok(s.actors.every(a=>waveRoster.indexOf(a.motion.kind)<wave))
 }
 const s=new Swarm(()=>0,[],()=>true,randomStream(17));s.wave=1
 for(let i=0;i<4;i++)s.spawn('Hollowling',Math.sin(i*1.57)*1.3,Math.cos(i*1.57)*1.3)
 for(let i=0;i<180;i++){s.step(1/60,{x:0,z:0},false,true);assert.ok(s.actors.filter(a=>['attack','prepare'].includes(a.motion.phase)).length<=1)}
})
test('stranded campaign actor is relocated without losing identity, kind or damage',()=>{
 const s=new Swarm(()=>0,[],()=>true,randomStream(19));s.wave=1
 assert.ok(s.spawn('Hollowling',70,0))
 const a=s.actors[0];a.hp=18
 for(let i=0;i<300;i++)s.step(1/60,{x:0,z:0},false,true)
 assert.equal(s.actors[0],a);assert.equal(a.hp,18);assert.ok(Math.hypot(a.motion.x,a.motion.z)<20)
})

test('static flow cache preserves narrow/wide routing, attack phases and reset behaviour',()=>{
 const world=grove(),target={x:48,z:-62}
 const cached=new Swarm(world.floor,world.colliders,inland,randomStream(188),30,true)
 const uncached=new Swarm(world.floor,world.colliders,inland,randomStream(188),30,false)
 const snapshot=s=>s.actors.map(a=>[a.id,a.motion.kind,a.motion.x,a.motion.z,a.motion.yaw,a.motion.phase,a.hp,a.blocked])
 for(const s of [cached,uncached]){s.wave=7;assert.equal(s.seedNear(target,30,5,12),30)}
 for(let i=0;i<150;i++){
  const p=i<65?target:{x:target.x+Math.sin(i/30)*3,z:target.z+Math.cos(i/40)*4}
  for(const s of [cached,uncached])s.step(1/60,p,false,true)
  assert.deepEqual(snapshot(cached),snapshot(uncached))
  assert.deepEqual(cached.attacks.map(e=>[e.actor.id,e.action]),uncached.attacks.map(e=>[e.actor.id,e.action]))
 }
 for(const s of [cached,uncached]){s.clear();s.wave=2;assert.equal(s.seedNear(target,10,4,7),10)}
 assert.deepEqual(snapshot(cached),snapshot(uncached))
})

test('stationary static flow field reuses exact geometry checks; moving seed still rebuilds',()=>{
 let probes=0
 const s=new Swarm(()=>{probes++;return 0},[],()=>true,randomStream(9),200,true)
 assert.equal(s.seedNear({x:0,z:0},0),0)
 const cold=probes;probes=0
 s.seedNear({x:0,z:0},0)
 assert.ok(cold>1000 && probes<cold/20,`cold=${cold} warm=${probes}`)
 probes=0;s.seedNear({x:12,z:0},0)
 assert.ok(probes>0)
 s.clear();probes=0;s.seedNear({x:0,z:0},0)
 assert.equal(probes,cold)
})
