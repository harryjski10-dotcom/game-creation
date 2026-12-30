// Reproducible navigation-only A/B. No GPU or FPS claims.
// Run in a quiet host: node tools/ash/phase14-nav-bench.mjs
import {createServer} from 'vite'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
const {Swarm}=await host.ssrLoadModule('/src/gameplay/swarm.ts')
const {grove,inland,randomStream}=await host.ssrLoadModule('/src/gameplay/eldergrove.ts')
const world=grove(),target={x:48,z:-62}
const stats=a=>{
 const s=a.slice().sort((a,b)=>a-b)
 return {median:+s[Math.floor(s.length*.5)].toFixed(2),p95:+s[Math.floor(s.length*.95)].toFixed(2),max:+s.at(-1).toFixed(2)}
}
try{
 let expected
 // ABBA balances JIT/warm-up and order effects; same seed, terrain, timestep and target path.
 for(const cached of [false,true,true,false]){
  let floorCalls=0
  const s=new Swarm((x,z)=>{floorCalls++;return world.floor(x,z)},world.colliders,inland,randomStream(314159),200,cached)
  const start=performance.now()
  assert.equal(s.seedNear(target,200,5,17),200)
  const seedMs=performance.now()-start
  for(let n=0;n<20;n++)s.step(1/60,target,false)
  floorCalls=0
  const samples=[]
  for(let n=0;n<120;n++){
   const p=n<70?target:{x:target.x+Math.sin((n-70)/15)*3,z:target.z+Math.cos((n-70)/15)*3}
   const t=performance.now();s.step(1/60,p,false);samples.push(performance.now()-t)
  }
  const state=s.actors.map(a=>[a.id,a.motion.kind,a.motion.x,a.motion.z,a.motion.phase,a.hp])
  if(expected)assert.deepEqual(state,expected);else expected=state
  console.log(JSON.stringify({cached,actors:s.actors.length,measuredSteps:samples.length,floorCalls,seedMs:+seedMs.toFixed(2),...stats(samples)}))
 }
 console.log('All four actor snapshots match exactly.')
}finally{await host.close()}
