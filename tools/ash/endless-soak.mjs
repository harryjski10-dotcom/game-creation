// node --expose-gc tools/ash/endless-soak.mjs [simulated minutes]
// Isolated simulation only. Invincibility and automated choices are not a balance test.
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
const minutes=Number(process.argv[2]??15)
assert(Number.isSafeInteger(minutes)&&minutes>0)
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
const engine=new NullEngine()
const original=Math.random
let seed=314159
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
try{
 const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
 const {validRunResult}=await host.ssrLoadModule('/src/gameplay/run-result.ts')
 const g=createMovementScene(engine,false,false,true),c=g.combat
 // Ignore incidental random calls during module loading and scene construction.
 seed=314159
 g.campaign(false,'balanced',false,'Ironclad',true)
 c.invincible=true;c.autoAttack=true
 let lastKill=0,totalKills=0
 let encounters=0,prior,peak=0,offers=0,stats=0
 const resolve=()=>{
  for(let i=0;c.paused;i++){
   assert(i<32,'Unresolved reward loop')
   if(c.magic.offers.length){offers++;c.choose(0)}
   else{
    stats++
    const power=c.run.choices.indexOf('power')
    c.choose(Math.max(0,power))
   }
  }
 }
 for(let tick=0;tick<minutes*3600;tick++){
  resolve()
  const angle=tick/150
  g.update(1/60,{x:Math.cos(angle),z:Math.sin(angle),jump:false,dash:false,sprint:false,ability:true})
  if(c.kills>totalKills){lastKill=tick;totalKills=c.kills}
  assert(tick-lastKill<180*60,'No kill for 180 active seconds')
  if(g.boss&&g.boss!==prior)encounters++
  prior=g.boss
  peak=Math.max(peak,g.swarmCount)
  assert(g.round?.endless&&g.round.fighting&&g.gates.stage==='sealed'&&!g.cinematic.active)
  assert(peak<=22&&c.run.drops.length<=256)
  if((tick+1)%3600===0){
   assert(Math.abs(c.elapsed-(tick+1)/60)<.001,'Active clock drift')
   const p=g.movement.position
   assert([p.x,p.y,p.z,c.hp,c.elapsed,c.dealt,c.run.xp,c.run.mastery].every(Number.isFinite))
   global.gc?.()
   console.log(JSON.stringify({minute:(tick+1)/3600,seconds:Math.round(c.elapsed),wave:g.round.wave,kills:c.kills,level:c.run.level,boss:g.boss?.kind,bossHealth:g.boss?.hp,encounters,offers,stats,peak,drops:c.run.drops.length,heapMiB:Math.round(process.memoryUsage().heapUsed/1048576)}))
  }
 }
 resolve()
 assert(c.kills>0&&g.round.wave>1&&c.run.level>1)
 if(minutes>=15)assert(g.round.wave>40,'Expected this scripted build to cross the campaign limit')
 const completed=g.round.completed
 c.invincible=false;c.hp=0;g.checkpoint()
 assert(g.result.endless&&g.result.waves===completed)
 assert.equal(g.result.kills,c.kills)
 assert(validRunResult(JSON.parse(JSON.stringify(g.result))))
 assert.equal(g.saves.profile.bestSurvival,g.result.elapsed)
 console.log('PASS: defeat, result round trip and best time')
}finally{
 Math.random=original
 engine.dispose()
 await host.close()
}
