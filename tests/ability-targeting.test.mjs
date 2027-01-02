import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const {Magic}=await host.ssrLoadModule('/src/gameplay/magic.ts')
const {Swarm}=await host.ssrLoadModule('/src/gameplay/swarm.ts')
const {cast}=await host.ssrLoadModule('/src/gameplay/resonance.ts')
const {Combat}=await host.ssrLoadModule('/src/gameplay/combat.ts')
const {rewardState}=await host.ssrLoadModule('/src/ui/reward-state.ts')
const p={x:0,y:.75,z:0},feet={...p,y:0},dt=1/60
const bonus=()=>({hp:50,maxHP:100,coins:0,moving:true,cooldown:2,level:1})
const swarm=()=>new Swarm(()=>0,[],()=>true,()=>.5)
function add(s,x,z,friendly=false){assert.ok(s.spawn('Barkbound',x,z));const a=s.actors.at(-1);if(friendly)a.friendly=1;return a}
test('automatic missiles and close control ignore allies, including converted targets in flight',()=>{
 const s=swarm(),ally=add(s,0,1,true),enemy=add(s,0,4),m=new Magic(),hits=[]
 m.owned.add('universal.fireball');m.owned.add('universal.halo');m.step(dt,0,feet,s,(a)=>hits.push(a))
 assert.equal(m.shots[0]?.enemy,enemy);assert.equal(ally.slow,0)
 enemy.friendly=1;m.step(dt,dt,feet,s,a=>hits.push(a));assert.equal(m.shots.length,0);assert.deepEqual(hits,[])
})
test('inscription targeting excludes allies and storm arcs never double-hit a lone target',()=>{
 const s=swarm(),ally=add(s,0,1,true),enemy=add(s,0,4),hits=[],sparks=[]
 cast('universal.U023',0,p,s,(a,n)=>hits.push([a,n]),bonus(),new Set(),new Set(),v=>sparks.push(v))
 assert.equal(hits.length,1);assert.equal(hits[0][0],enemy);assert.equal(ally.freeze,0)
 const next=add(s,2,5);hits.length=sparks.length=0
 cast('universal.U023',0,p,s,(a,n)=>hits.push([a,n]),bonus(),new Set(),new Set(),v=>sparks.push(v))
 assert.deepEqual(hits.map(x=>x[0]),[enemy,next]);assert.equal(sparks.at(-1).end.x,next.motion.x);assert.equal(sparks.at(-1).z,enemy.motion.z)
})
test('impact burst respects cover from the actual impact and reaches targets beyond cast acquisition range',()=>{
 const s=swarm(),centre=add(s,0,9.8),edge=add(s,0,12),blocked=add(s,2,10),ally=add(s,-2,10.4,true),hits=[]
 // The player can see all targets; only the burst-to-blocked segment intersects cover.
 s.lineClear=(from,to)=>!(from.z>9&&to.x>1)
 cast('universal.U042',0,p,s,a=>hits.push(a),bonus(),new Set(),new Set(),()=>{})
 assert.ok(hits.includes(centre)&&hits.includes(edge));assert.ok(!hits.includes(blocked)&&!hits.includes(ally))
})
test('reward cards describe real forge completions and directional resonance',()=>{
 const c=new Combat();c.magic.owned.add('universal.fireball');c.magic.owned.add('universal.U003');c.magic.offers=['universal.blade','universal.U006','universal.U008']
 const [blade,kiln,wisp]=rewardState(c).cards
 assert.match(blade.synergy,/Cinder Edge/);assert.match(kiln.synergy,/Cinder Ring.*35%/);assert.match(wisp.synergy,/35%.*Fireball/)
 c.magic.borrowed.add('universal.fireball');assert.doesNotMatch(rewardState(c).cards[0].synergy??'',/Cinder Edge/)
})
