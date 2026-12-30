// CPU-only scene timings, not GPU/frame-rate evidence. Run from repository root.
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {performance} from 'node:perf_hooks'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
const {modeFrom}=await host.ssrLoadModule('/src/rendering/graphics.ts')
const engine=new NullEngine({renderWidth:960,renderHeight:540,deterministicLockstep:true})
const game=createMovementScene(engine,false,false,true)
const input={x:0,z:0,sprint:false,jump:false,dash:false}
function quantile(values,p){return +values.slice().sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(p*values.length))].toFixed(2)}
function inspect(){
 const active=new Set(game.scene.getActiveMeshes().data.slice(0,game.scene.getActiveMeshes().length))
 return {meshes:game.scene.meshes.length,active:active.size,triangles:Math.round([...active].reduce((sum,m)=>sum+(m?.getTotalIndices?.()??0)/3,0))}
}
try{
 game.devWave(1)
 const modes=process.argv.includes('--baseline')?['Classic','Retro','Smooth']:['Retro','Smooth','Realistic']
 for(const value of modes){
  game.setVisualMode(modeFrom(value),false)
  for(const camera of ['Normal','Close','Tactical']){
   game.setCameraMode(camera)
   for(let i=0;i<20;i++)game.render(1,1/60)
   const samples=[]
   for(let i=0;i<25;i++){const start=performance.now();game.render(1,1/60);samples.push(performance.now()-start)}
   console.log(JSON.stringify({mode:value,camera,medianRenderMs:quantile(samples,.5),p95RenderMs:quantile(samples,.95),...inspect()}))
  }
 }
 game.devWave(40);game.combat.invincible=true
 for(let i=0;i<600;i++)game.update(1/60,input)
 const sample=[]
 for(let i=0;i<40;i++){const start=performance.now();game.update(1/60,input);game.render(1,1/60);sample.push(performance.now()-start)}
 console.log(JSON.stringify({wave:40,actors:game.swarmCount,medianMs:quantile(sample,.5),p95Ms:quantile(sample,.95),...inspect()}))
 // Reset to a sealed, open fixture before the actual maximum-horde stress test.
 game.visualFixture('meadow');game.combat.invincible=true;game.setVisualMode(modeFrom('Retro'),false);game.setCameraMode('Tactical');game.fullHorde()
 for(let i=0;i<15;i++){game.update(1/60,input);game.render(1,1/60)}
 const horde=[]
 for(let i=0;i<30;i++){const start=performance.now();game.update(1/60,input);game.render(1,1/60);horde.push(performance.now()-start)}
 console.log(JSON.stringify({fixture:'full-horde',actors:game.swarmCount,medianMs:quantile(horde,.5),p95Ms:quantile(horde,.95),...inspect()}))
}finally{game.scene.dispose();engine.dispose();await host.close()}
