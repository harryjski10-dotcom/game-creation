import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const load=name=>host.ssrLoadModule('/src/gameplay/'+name+'.ts')
const {ids,catalogue}=await load('relics'),{inscriptions}=await load('inscriptions'),{Magic}=await load('magic')
const {icon}=await host.ssrLoadModule('/src/ui/icons.ts')
test('all 241 icons and data, all new casts in isolation',()=>{
 assert.equal(new Set(ids.map(id=>catalogue[id][0])).size,241)
 for(const id of ids){
  assert.match(icon(id),/svg/)
  if(!inscriptions[id])continue
  assert.ok(ids.includes(inscriptions[id][4]))
  const m=new Magic();m.owned.add(id)
  const actors=[1,2,3,4,5].map(z=>({motion:{x:z===1?2.4:0,z},y:0,hp:100,maxHp:100,radius:.6,slow:0,freeze:0,root:0}))
  let total=0
  m.step(.016,0,{x:0,y:0,z:0},{actors,lineClear:()=>true},(_,n)=>total+=n,{hp:30,maxHP:100,moving:true,level:1,coins:0,cooldown:2})
  assert.ok(total>0&&m.remaining(id)>0&&m.sparks.length,id)
 }
})
test('all forms expose five passives and each can be deselected',async()=>{
 const {characterRoster}=await load('characters'),{talents,Attunement}=await load('talents')
 assert.equal(new Set(characterRoster.flatMap(id=>talents(id).map(t=>t.name))).size,60)
 for(const character of characterRoster)for(let excluded=0;excluded<5;excluded++){
  const a=new Attunement();a.excluded=excluded
  const c={character,elapsed:3,guard:0,hp:20,maxHP:100,hurt:1,cooldown:3,magic:{forged:new Set()},run:{earnCoins(){}}}
  a.trigger(c,{hp:50,maxHp:50,root:0,slow:0,freeze:0,motion:{interrupt(){}}})
  assert.equal(a.ready,5)
 }
})
test('Endless boss cycles, death and reload preserve suspended campaign',async()=>{
 const {NullEngine}=await import('@babylonjs/core/Engines/nullEngine.js')
 const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
 const {journal}=await load('checkpoint')
 const engine=new NullEngine()
 let data=null
 globalThis.localStorage={getItem:()=>data,setItem:(_,v)=>data=v}
 try{
  const g=createMovementScene(engine),c=g.combat
  g.campaign(false);g.suspend()
  const saved=structuredClone(g.saves.profile.active)
  g.campaign(false,'balanced',false,'Ironclad',true)
  c.invincible=true
  const tick=()=>{while(c.paused)c.choose(0);g.update(1/60,{x:0,z:0,jump:false,dash:false,sprint:false})}
  for(let i=1;i<=17;i++){
   tick();assert.ok(g.round.wave>=i)
   g.round.defeated=g.round.total;tick()
   assert.ok(g.round.fighting&&!g.cinematic.active)
   if(i===4||i===12){
    const oldRandom=Math.random
    const origin={...g.movement.position}
    try{
     for(let k=0;k<40&&!g.boss;k++){
      let first=true
      Math.random=()=>{if(first){first=false;return i===4?.1:.9}return oldRandom()}
      g.round.encounterIn=0;tick()
     }
    }finally{Math.random=oldRandom}
    assert.equal(g.boss?.kind,i===4?'sentinel':'beast')
    assert.ok(Math.hypot(g.movement.position.x-origin.x,g.movement.position.z-origin.z)<1)
    assert.ok(g.swarmActive&&!g.gates.inside)
    for(let j=0;j<1500&&g.boss;j++){assert.ok(!g.cinematic.active);g.boss.damage(9999);tick()}
    assert.equal(g.boss,undefined);assert.ok(g.round.fighting&&g.swarmActive)
   }
  }
  c.hp=0;g.checkpoint()
  assert.ok(g.result.endless)
  const profile=journal(()=>localStorage).profile
  assert.ok(profile.bestSurvival>0)
  assert.deepEqual(profile.active,JSON.parse(JSON.stringify(saved)))
  assert.ok(profile.lastResult.waves>=17)
 }finally{engine.dispose();delete globalThis.localStorage}
})
test('long director progression stays bounded and never opens campaign gates',async()=>{
 const {Round}=await load('round')
 const r=new Round();r.endless=true
 const {survivalBonus}=await load('swarm')
 assert.deepEqual([1,40,41,100,160].map(survivalBonus),[0,0,3,200,400])
 for(let wave=1;wave<=10000;wave++){
  assert.equal(r.wave,wave)
  assert.ok(r.activeCap<=22&&r.fighting&&!r.breakTicks)
  r.step(r.total)
  assert.ok(r.fighting)
 }
 assert.equal(r.wave,10001)
})
test('stacked catalogue stays within the spark budget and clears on reset',async()=>{
 const {Swarm}=await load('swarm')
 const m=new Magic(),s=new Swarm(()=>0,[],()=>true,()=>.5)
 for(const id of ids)m.owned.add(id)
 for(let i=0;i<22;i++)s.spawn('Barkbound',Math.sin(i*2.4)*(2+i*.35),Math.cos(i*2.4)*(2+i*.35))
 assert.ok(s.actors.length>10)
 for(let i=0;i<600;i++){
  m.step(1/60,i/60,{x:Math.cos(i/60),y:0,z:0},s,(_,n)=>assert.ok(Number.isFinite(n)))
  assert.ok(m.sparks.length<=64)
 }
 m.reset();assert.equal(m.sparks.length+m.shots.length+m.fields.length+m.owned.size,0)
})
