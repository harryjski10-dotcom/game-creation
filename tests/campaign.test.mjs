import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
test.after(()=>host.close())
const load=name=>host.ssrLoadModule('/src/gameplay/'+name+'.ts')
const {Round}=await load('round'),{Combat}=await load('combat'),{Exploration}=await load('exploration')
const {journal,snapshot,restore}=await load('checkpoint')
test('two five-minute halves separated by Sentinel and twelve seconds of peace',()=>{
 const r=new Round()
 const step=n=>{while(n--)r.step()}
 step(17999);assert.equal(r.wave,20)
 step(3000);assert.equal(r.phase,'sentinel');assert.equal(r.ticks,18000)
 assert.ok(r.win());assert.ok(!r.win())
 step(719);assert.equal(r.phase,'rest')
 step(1);assert.equal(r.wave,21)
 step(17999);assert.equal(r.wave,40);assert.equal(r.phase,'second')
 step(1);assert.equal(r.phase,'gate');assert.ok(!r.win())
 r.phase='beast';assert.ok(r.win());assert.ok(!r.win())
})
test('checkpoint retains pending rewards and claims, death clears only run',()=>{
 const c=new Combat(),e=new Exploration([],[]),r=new Round()
 let raw=null
 const open=()=>journal(()=>({getItem:()=>raw,setItem:(_,s)=>raw=s}))
 c.magic.nearby=3;c.magic.open();c.run.coins=13;e.used.add('forge:0')
 c.style='ward';r.step()
 open().write(150,snapshot(c,e,r,{x:2,z:3},new Set()))
 const j=open(),saved=j.profile.active
 assert.deepEqual(saved.offers,c.magic.offers)
 c.reset();e.reset();restore(saved,c,e,r)
 assert.equal(c.run.coins,13);assert.ok(e.used.has('forge:0'));assert.equal(c.style,'ward')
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
  const tick=(n,z=0)=>{while(n--)g.update(1/60,{x:0,z,jump:false,dash:false,sprint:false})}
  g.campaign(false);tick(20);g.render(1,1/60)
  c.run.coins=7;g.suspend();assert.equal(c.run.coins,0)
  g.campaign(true);assert.equal(c.run.coins,7);assert.equal(g.round.ticks,20)
  c.invincible=true;g.round.ticks=17999;tick(1)
  assert.equal(g.swarmCount,0);assert.equal(g.boss.kind,'sentinel')
  tick(260);g.boss.damage(50);const hp=g.boss.hp;g.suspend();g.campaign(true);assert.equal(g.boss.hp,hp);c.invincible=true;tick(260)
  for(let i=0;i<2;i++){g.boss.damage(1e6);tick(240)}
  assert.equal(g.round.phase,'rest');assert.ok(c.run.coins>=32);tick(720)
  assert.equal(g.round.phase,'second');assert.ok(g.swarmActive)
  g.round.ticks=35999;tick(200);assert.equal(g.gates.stage,'open')
  g.movement.position={x:0,y:0,z:north-.2};tick(40,1)
  assert.equal(g.boss.kind,'beast');tick(260)
  for(let i=0;i<3;i++){g.boss.damage(1e6);tick(240)}
  tick(200);assert.equal(g.gates.stage,'exit')
  g.movement.position={x:0,y:0,z:exitZ-.2};tick(40,1)
  g.checkpoint();assert.equal(g.saves.profile.cleared,true)
  assert.equal(g.saves.profile.active,null);g.scene.dispose()
 }finally{engine.dispose()}
})
test('mastery thresholds and run-only Ascension reset',()=>{
 const c=new Combat()
 c.run.mastery=4500;assert.equal(c.run.masteryLevel,10)
 c.run.mastery=19000;assert.equal(c.run.masteryLevel,20)
 c.path='fortress';c.style='blade'
 assert.equal(c.strength,1.1)
 c.reset();assert.equal(c.path,'none');assert.equal(c.strength,1)
 assert.equal(c.run.masteryLevel,20)
})
