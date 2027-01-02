import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
test.after(()=>host.close())
const load=name=>host.ssrLoadModule('/src/gameplay/'+name+'.ts')
const {Round}=await load('round'),{Combat}=await load('combat'),{Exploration}=await load('exploration')
const {journal,snapshot,restore}=await load('checkpoint')
test('finite waves only advance after quota; countdown and bosses retain milestones',()=>{
 const r=new Round()
 const step=n=>{while(n--)r.step()}
 step(18000);assert.equal(r.wave,1)
 assert.equal(r.total,4);r.step(2);assert.equal(r.remaining,2)
 r.step(2);assert.equal(r.completed,1);assert.equal(r.breakTicks,240)
 r.step(20);assert.equal(r.defeated,0);step(239)
 while(r.phase==='first'){r.step(r.remaining);step(r.breakTicks)}
 assert.equal(r.phase,'sentinel');assert.equal(r.completed,20);assert.equal(r.ticks,18000)
 assert.ok(r.win());assert.ok(!r.win())
 step(719);assert.equal(r.phase,'rest')
 step(1);assert.equal(r.wave,21)
 while(r.phase==='second'){r.step(r.remaining);step(r.breakTicks)}
 assert.equal(r.phase,'gate');assert.equal(r.completed,40);assert.ok(!r.win())
 r.phase='beast';assert.ok(r.win());assert.ok(!r.win())
})
test('checkpoint retains pending rewards and claims, death clears only run',()=>{
 const c=new Combat(),e=new Exploration([],[]),r=new Round()
 let raw=null
 const open=()=>journal(()=>({getItem:()=>raw,setItem:(_,s)=>raw=s}))
 c.magic.nearby=3;c.magic.open();c.run.coins=13;e.used.add('forge:0')
 c.style='ward';r.step(2)
 open().write(150,snapshot(c,e,r,{x:2,z:3},new Set()))
 const j=open(),saved=j.profile.active
 assert.deepEqual(saved.offers,c.magic.offers)
 c.reset();e.reset();restore(saved,c,e,r)
 assert.equal(c.run.coins,13);assert.ok(e.used.has('forge:0'));assert.equal(c.style,'ward');assert.equal(r.defeated,2)
 c.choose(0);c.magic.nearby=3;c.magic.open();assert.equal(c.magic.offers.length,0)
 j.write(150,null);assert.equal(open().profile.active,null);assert.equal(open().profile.mastery,150)
 j.write(160,null,true);j.write(160,null);assert.equal(open().profile.cleared,true)
 raw='broken';assert.ok(open().failed)
 raw=JSON.stringify({version:2,mastery:150,cleared:false,active:{...saved,ticks:-1}})
 assert.equal(open().profile.active,null);assert.equal(open().profile.mastery,150)
})
test('storage blocked is recoverable',()=>{
 const j=journal(()=>{throw Error()})
 j.write(100,null);assert.ok(j.failed);assert.equal(j.profile.mastery,100)
})
test('normal campaign, suspended checkpoint, Sentinel, rest, gate, Beast and first clear',async()=>{
 const {NullEngine}=await import('@babylonjs/core/Engines/nullEngine.js')
 const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
 const {north,exitZ}=await load('gates')
 const engine=new NullEngine()
 try{
  const g=createMovementScene(engine),c=g.combat
  const tick=(n,z=0)=>{while(n--){if(c.paused)c.choose(0);g.update(1/60,{x:0,z,jump:false,dash:false,sprint:false})}}
  for(const id of ['Gravecaller','Bloodforged','Scrapling'])assert.equal(g.selectCharacter(id),false)
  g.saves.profile.enemyDefeats=996
  g.campaign(false,'balanced',true);assert.equal(g.cinematic.kind,'intro');assert.equal(g.swarmCount,0);const arrival={...g.movement.position};tick(120,1);assert.deepEqual(g.movement.position,arrival);assert.equal(g.round.ticks,0);g.skipCinematic();assert.equal(g.devReward('chest'),false);assert.equal(g.devResult('clear'),false);tick(20);g.render(1,1/60);assert.equal(g.round.wave,1);assert.ok(g.swarmCount<=3);assert.equal(g.healthMarkers(1)[0].name,'Ironclad')
  c.run.coins=7;g.suspend();assert.equal(c.run.coins,0)
  g.campaign(true);assert.equal(c.run.coins,7);assert.equal(g.round.ticks,0)
  // Real first-wave play: allow foes to approach the automatic blade, using shield as available.
  for(let n=0;n<2400&&g.round.completed===0;n++)g.update(1/60,{x:0,z:0,jump:false,dash:false,sprint:false,ability:true})
  assert.equal(g.round.completed,1);assert.equal(c.kills,4);assert.ok(g.saves.unlocked('Gravecaller'));assert.ok(c.hp>100)
  assert.equal(c.magic.offers.length,0);assert.equal(c.run.interval,3);assert.equal(c.run.level,1)
  assert.ok(g.round.breakTicks>0);g.checkpoint(true);const pause=g.round.breakTicks
  g.suspend();g.campaign(true);assert.equal(g.round.completed,1);assert.equal(g.round.breakTicks,pause);assert.equal(c.magic.owned.size,0)
  tick(pause+5);assert.equal(g.round.wave,2)
  c.invincible=true;g.round.ticks=17999;g.round.breakTicks=0;g.round.defeated=g.round.total;tick(1)
  assert.equal(g.swarmCount,0);assert.equal(g.boss.kind,'sentinel');assert.equal(g.boss.maxHp,950)
  tick(260);g.boss.damage(50);const hp=g.boss.hp;g.suspend();g.campaign(true);assert.equal(g.boss.hp,hp);c.invincible=true;tick(260)
  for(let i=0;i<2;i++){g.boss.damage(1e6);tick(g.boss.move==='transform'?360:240)}
  assert.equal(g.round.phase,'rest');assert.ok(c.run.coins>=32);tick(720)
  assert.equal(g.round.phase,'second');assert.ok(g.swarmActive)
  g.round.ticks=35999;g.round.breakTicks=0;g.round.defeated=g.round.total;tick(200);assert.equal(g.gates.stage,'open')
  g.movement.position={x:0,y:0,z:north-.2};tick(40,1)
  assert.equal(g.boss.kind,'beast');assert.equal(g.boss.maxHp,1800);tick(260)
  for(let i=0;i<3;i++){g.boss.damage(1e6);tick(g.boss.move==='transform'?360:240)}
  tick(200);assert.equal(g.gates.stage,'exit')
  g.movement.position={x:0,y:0,z:exitZ-.2};tick(40,1)
  assert.equal(g.cinematic.kind,'completion');g.skipCinematic();g.checkpoint();assert.equal(g.saves.profile.cleared,true)
  assert.equal(g.saves.profile.active,null);assert.equal(g.result.outcome,'clear');assert.equal(g.result.waves,40);assert.ok(g.result.newFragment);assert.equal(g.saves.profile.lastResult.outcome,'clear')
  assert.ok(g.saves.unlocked('Bloodforged'))
  g.saves.profile.jumps=249
  for(const id of ['Bloodforged','Gravecaller','Scrapling']){
   assert.ok(g.selectCharacter(id));g.campaign(false,'balanced',false,id)
   assert.equal(c.character,id);assert.equal(c.hp,c.spec.hp)
   assert.equal(g.selectCharacter('Ironclad'),false)
   if(id==='Bloodforged'){
    for(let i=0;i<4;i++)g.update(1/60,{x:0,z:0,jump:true,dash:false,sprint:false})
    assert.equal(g.saves.profile.jumps,250)
   }
   tick(5);g.suspend();g.campaign(true);assert.equal(c.character,id);g.suspend()
  }
  g.scene.dispose()
 }finally{engine.dispose()}
})
test('mastery thresholds and run-only Ascension reset',()=>{
 const c=new Combat()
 c.run.mastery=4500;assert.equal(c.run.masteryLevel,10)
 c.run.mastery=19000;assert.equal(c.run.masteryLevel,20)
 // Phase 16.5 grants permanent mastery strength before the temporary Blade modifier.
 const mastered=1.05*(1+.009*19)
 assert.equal(c.strength,mastered)
 c.path='fortress';c.style='blade'
 assert.equal(c.strength,mastered*1.1)
 c.reset();assert.equal(c.path,'none');assert.equal(c.strength,mastered)
 assert.equal(c.run.masteryLevel,20)
})
