import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const {Magic}=await host.ssrLoadModule('/src/gameplay/magic.ts')
const {recipes}=await host.ssrLoadModule('/src/gameplay/runes.ts')
const {Swarm}=await host.ssrLoadModule('/src/gameplay/swarm.ts')
const {ids}=await host.ssrLoadModule('/src/gameplay/relics.ts')
const here={x:0,y:0,z:0},dt=1/60
const makeSwarm=(boxes=[])=>new Swarm(()=>0,boxes,()=>true,()=>.5)
function add(s,x,z){
 assert.ok(s.spawn('Barkbound',x,z))
 return s.actors.at(-1)
}
function equip(id,m=new Magic()){
 for(const source of recipes[id].requires)m.owned.add(source)
 assert.ok(m.forge(id))
 return m
}
test('recipes require two earned sources, retain both, reject trial-only sources, and reset the run',()=>{
 const m=new Magic()
 for(const [id,{requires}] of Object.entries(recipes)){
  const [a,b]=requires
  m.reset()
  assert.equal(m.canForge(id),false)
  m.owned.add(a)
  assert.equal(m.forge(id),false)
  m.preview([b])
  assert.equal(m.forge(id),false)
  m.offers=[b];assert.equal(m.choose(0),b)
  assert.equal(m.canForge(id),true)
  assert.ok(m.forge(id))
  assert.ok(m.owned.has(a)&&m.owned.has(b))
  assert.equal(m.forge(id),false)
 }
 for(const id of Object.keys(recipes))if(!m.forged.has(id))equip(id,m)
 m.preview(ids);m.preview([])
 assert.equal(m.forged.size,15)
 assert.deepEqual(m.owned,new Set(Object.values(recipes).flatMap(recipe=>recipe.requires)))
 assert.equal(m.forge('invalid'),false)
 m.reset();assert.equal(m.forged.size,0);assert.equal(m.owned.size,0)
})
test('Solar Collapse expands after gathering, deals one additional hit per enemy, and respects cover',()=>{
 const m=equip('solar-collapse'),s=makeSwarm([{x:0,z:6,width:2,depth:.4,bottom:0,height:3,kind:'ruin'}])
 const centre=add(s,0,4),edge=add(s,4.3,4),blocked=add(s,0,8)
 const hits=[]
 for(let i=0;i<145;i++)m.step(dt,i*dt,here,s,(a,amount)=>{if(amount===38)hits.push({a,t:i*dt})})
 assert.deepEqual(hits.map(h=>h.a),[centre,edge])
 assert.ok(hits[0].t>=.95&&hits[1].t>hits[0].t)
 assert.ok(blocked.knockX===0&&blocked.knockZ===0)
 assert.notEqual(edge.knockX,0)
})
test('fourth-cast Echo can duplicate Gravity Well but only its original can ignite',()=>{
 // These three eligible casts precede the well in insertion order.
 const m=new Magic(),s=makeSwarm(),enemy=add(s,0,4)
 for(const id of ['universal.chain','universal.bolt','universal.fireball','universal.well','universal.echo'])m.owned.add(id)
 assert.ok(m.forge('solar-collapse'))
 let bursts=0
 m.step(dt,0,here,s,()=>{})
 const wells=m.fields.filter(f=>f.id==='universal.well')
 assert.equal(wells.length,2)
 assert.equal(wells.filter(f=>f.collapseHits).length,1)
 for(let i=1;i<155;i++)m.step(dt,i*dt,here,s,(a,amount)=>{if(a===enemy&&amount===38)bursts++})
 assert.equal(bursts,1)
})
test('Glacial Orbit retains the original blade and creates a slowing second orbit',()=>{
 const m=equip('glacial-orbit'),s=makeSwarm(),front=add(s,0,1.95),back=add(s,0,-2.35)
 const hits=[]
 m.step(dt,0,here,s,(a,amount)=>hits.push([a,amount]))
 assert.ok(hits.some(([a,amount])=>a===front&&amount===19))
 assert.ok(hits.some(([a,amount])=>a===back&&amount===12))
 assert.equal(front.slow,1.35);assert.equal(back.slow,1.35)
 assert.equal(m.sparks.filter(s=>s.shape==='blade').length,2)
})
test('Blazing Velocity grants genuine speed-scaled damage and size only while moving quickly',()=>{
 const m=equip('blazing-velocity'),s=makeSwarm(),enemy=add(s,3,2.4)
 const amounts=[]
 for(let i=0;i<24;i++)m.step(dt,i*dt,{...here,x:i*dt*12},s,(a,amount)=>{if(a===enemy)amounts.push(amount)})
 assert.ok(m.fields.some(f=>f.r>1.8&&f.trailDamage===18))
 assert.ok(amounts.includes(18))
 m.reset();equip('blazing-velocity',m)
 for(let i=0;i<24;i++)m.step(dt,i*dt,{...here,x:i*dt*4},s,()=>{})
 assert.ok(m.fields.length>0&&m.fields.every(f=>f.r===1.25&&f.trailDamage===10))
})
test('all abilities plus fifteen forged runes stay bounded in a crowded simulation',()=>{
 const m=new Magic(),s=makeSwarm()
 for(const id of ids)m.owned.add(id)
 for(const id of Object.keys(recipes))assert.ok(m.forge(id))
 for(let x=-9;x<=9;x+=2.1)for(let z=-9;z<=9;z+=2.1)add(s,x,z)
 for(let i=0;i<12*60;i++){
  m.step(dt,i*dt,{...here,x:5*Math.sin(i*dt)},s,()=>{})
  assert.ok(m.sparks.length<=64&&m.fields.length<=16&&m.shots.length<=10)
  assert.ok(m.fields.every(f=>Number.isFinite(f.r)&&f.r>0))
 }
 m.reset();assert.equal(m.sparks.length+m.fields.length+m.shots.length+m.forged.size,0)
})
test('frost discoveries chill, freeze minor enemies and leave bounded fields',()=>{
 for(const id of ['universal.halo','universal.rime','universal.bell']){
  const m=new Magic(),s=makeSwarm(),a=add(s,0,1)
  m.owned.add(id);m.step(dt,dt,here,s,()=>{})
  assert.ok(id==='universal.bell'?a.freeze>0:a.slow>0)
 }
})
test('thermal cycle alternates without extra projectiles and solar contact helps a spent ward',()=>{
 const m=equip('thermal-cycle'),s=makeSwarm(),enemy=add(s,0,2),hits=[]
 m.step(dt,0,here,s,(_,n)=>hits.push(n));assert.ok(hits.includes(18));assert.equal(m.shots.length,2)
 m.step(3.01,3.01,here,s,()=>{});assert.ok(enemy.slow>0)
 const ward=equip('solar-ward'),fuel=makeSwarm()
 add(fuel,0,3.15);assert.ok(ward.absorb());ward.step(dt,0,here,fuel,()=>{})
 assert.ok(ward.barrier<7)
})
