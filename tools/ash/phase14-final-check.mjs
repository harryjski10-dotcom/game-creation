// Fixed, headless fixture: verifies complete terrain residency, both modes,
// three cameras, actual 200 actors and isolated encounters. CPU timings only.
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
const {kinds}=await host.ssrLoadModule('/src/rendering/enemies.ts')
const engine=new NullEngine({renderWidth:960,renderHeight:540,deterministicLockstep:true})
const game=createMovementScene(engine,false,false,true)
const idle={x:0,z:0,sprint:false,jump:false,dash:false}
const stats=v=>{const s=v.toSorted((a,b)=>a-b);return {median:+s[Math.floor(s.length*.5)].toFixed(2),p95:+s[Math.floor(s.length*.95)].toFixed(2)}}
const before=game.saves.profile.active
try{
 game.setVisualMode('Retro',false);game.visualFixture('meadow');game.fullHorde();game.combat.invincible=true;game.combat.autoAttack=false
 assert.equal(game.swarmCount,200)
 let frames=0,t=performance.now()
 while(game.terrainStreaming.pending>0&&frames<1000){game.render(1,1/60);frames++}
 console.log(JSON.stringify({terrain:game.terrainStreaming,drainFrames:frames,drainMs:Math.round(performance.now()-t),heapMB:Math.round(process.memoryUsage().heapUsed/1048576)}))
 assert.equal(game.terrainStreaming.pending,0)
 assert.equal(game.terrainStreaming.loaded,25)
 for(const mode of ['Retro','Smooth']){
  game.setVisualMode(mode,false)
  for(const camera of ['Normal','Close','Tactical']){
   game.setCameraMode(camera)
   for(let i=0;i<4;i++)game.render(1,1/60)
   const values=[]
   for(let i=0;i<15;i++){const time=performance.now();game.update(1/60,idle);game.render(1,1/60);values.push(performance.now()-time)}
   assert.equal(game.swarmCount,200);assert.ok(game.scene.activeCamera.position.asArray().every(Number.isFinite))
   const count=game.scene.getActiveMeshes().length
   console.log(JSON.stringify({mode,camera,actors:game.swarmCount,drawn:game.swarmDrawn,activeMeshes:count,allMeshes:game.scene.meshes.length,...stats(values)}))
  }
 }
 for(const kind of kinds){
  assert.ok(game.devEncounter(kind,1))
  assert.equal(game.swarmCount,1)
  game.update(1/60,idle)
  game.render(1,1/60);assert.equal(game.saves.profile.active,before)
 }
 assert.ok(game.devEncounter('Hollowling',20));assert.ok(game.swarmCount>=15)
 game.devReaction('hit');assert.ok(game.combat.hurtPose>0)
 game.devReaction('block');assert.ok(game.combat.blockImpact>0)
 game.devReaction('defeat');assert.equal(game.combat.defeated,true)
 game.visualFixture('meadow');assert.ok(!game.combat.defeated);assert.equal(game.swarmCount,0);assert.equal(game.saves.profile.active,before)
 console.log('Single enemy, count selection, hit/block/defeat/reset and campaign isolation: PASS')
}finally{game.scene.dispose();engine.dispose();await host.close()}
