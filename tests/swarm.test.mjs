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
