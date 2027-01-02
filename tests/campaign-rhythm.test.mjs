import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}})
after(()=>server.close())
const load=id=>server.ssrLoadModule('/src/gameplay/'+id+'.ts')
const {Round,WAVE_BREAK}=await load('round'),{Swarm}=await load('swarm'),{randomStream}=await load('eldergrove')
const {Progression}=await load('progression')
const here={x:0,y:0,z:0}
test('first three encounters reserve one windup and ease into the first ranged fight',()=>{
 const round=new Round()
 for(let wave=1;wave<=6;wave++){
  round.ticks=(wave-1)*900
  assert.equal(round.activeCap,Math.max(3,wave))
  if(wave>3)continue
  const s=new Swarm(()=>0,[],()=>true)
  s.wave=wave
  for(const angle of [0,2,4])assert.ok(s.spawn('Hollowling',Math.sin(angle),Math.cos(angle)))
  s.step(1/60,here,false,true)
  assert.equal(s.actors.filter(a=>a.motion.phase==='prepare').length,1)
 }
})
test('five different packs after tutorials and denser specialist groups after sanctuary',()=>{
 function roster(wave){
  const s=new Swarm(()=>0,[],()=>true,randomStream(121))
  s.wave=wave
  assert.equal(s.seedNear(here,10),10)
  return s.actors.map(a=>a.motion.kind)
 }
 const early=[8,9,10,11,12].map(roster)
 assert.equal(new Set(early.map(list=>list[0])).size,5)
 for(const [i,list] of early.entries()){
  const count=row=>row.filter(x=>x!=='Hollowling').length
  assert.ok(count(roster(i+23))>count(list))
 }
})
test('the four-second respite gathers visible loot once without extra rewards or bypassing cover',()=>{
 const r=new Round(),p=new Progression()
 p.interval=3
 for(const x of [7,10,13,14])p.drop('Hollowling',x,0,0)
 p.drop('Barkbound',9,0,1)
 p.drop('Duskfang',8,4,0)
 const collect=()=>p.collect(here,(_,b)=>b.z===0,r.pickupSweep)
 collect();assert.equal(p.earned,0)
 r.step(r.total)
 for(let n=0;n<WAVE_BREAK;n++){
  collect()
  if(n===60)assert.equal(p.earned,10)
  r.step()
 }
 assert.equal(r.pickupSweep,0)
 assert.deepEqual([p.earned,p.mastery,p.coins,p.drops.length,p.level],[20,20,4,2,1])
})
