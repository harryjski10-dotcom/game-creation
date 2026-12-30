// Full-game CPU profile. NullEngine is the fallback mesh path, not GPU FPS.
// Fixed fixture, same seed and settings. Separates simulation, rendering and
// cold terrain streaming from settled samples.
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {performance} from 'node:perf_hooks'
import assert from 'node:assert/strict'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
const engine=new NullEngine({renderWidth:960,renderHeight:540,deterministicLockstep:true})
const game=createMovementScene(engine,false,false,true)
const input={x:0,z:0,sprint:false,jump:false,dash:false}
const stats=values=>{
 const v=values.toSorted((a,b)=>a-b)
 return {median:+v[Math.floor(v.length*.5)].toFixed(2),p95:+v[Math.floor(v.length*.95)].toFixed(2),max:+v.at(-1).toFixed(2)}
}
try{
 game.visualFixture('meadow');game.setVisualMode('Retro',false);game.setCameraMode('Tactical')
 const start=performance.now();game.fullHorde();game.combat.invincible=true
 console.log(JSON.stringify({fixture:'full-horde',actors:game.swarmCount,setupMs:+(performance.now()-start).toFixed(2),instanced:!!engine.getCaps().instancedArrays}))
 assert.equal(game.swarmCount,200)
 const rows=[]
 for(let i=0;i<90;i++){
  const before=game.scene.meshes.length,t=performance.now()
  game.update(1/60,input);const u=performance.now()
  game.render(1,1/60);const end=performance.now()
  rows.push({frame:i+1,updateMs:u-t,renderMs:end-u,totalMs:end-t,addedMeshes:game.scene.meshes.length-before})
 }
 for(const [period,list] of [['streaming',rows.slice(0,30)],['settled',rows.slice(30)]]){
  console.log(JSON.stringify({period,samples:list.length,simulation:stats(list.map(r=>r.updateMs)),render:stats(list.map(r=>r.renderMs)),total:stats(list.map(r=>r.totalMs)),actors:game.swarmCount}))
 }
 console.log('Slowest frames',JSON.stringify(rows.toSorted((a,b)=>b.totalMs-a.totalMs).slice(0,5)))
 assert.equal(game.swarmCount,200)
}finally{game.scene.dispose();engine.dispose();await host.close()}
