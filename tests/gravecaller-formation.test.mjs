import {after,test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}})
after(()=>host.close())
const load=name=>host.ssrLoadModule('/src/gameplay/'+name+'.ts')
const {Combat}=await load('combat'),{Movement}=await load('movement'),{Swarm}=await load('swarm')
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function party(boxes=[]){
 const c=new Combat(),m=new Movement(undefined,[],100),s=new Swarm(()=>0,boxes,()=>true)
 c.selectCharacter('Gravecaller');c.reset();c.autoAttack=false;c.run.mastery=91500
 const p=m.position={x:0,y:0,z:0},g=c.signature
 for(const x of [-1,0,1]){
  assert.ok(s.spawn('Hollowling',x,-3))
  assert.ok(g.convert(s.actors[0],s,c))
 }
 const tick=(special=false)=>c.step(1/60,m,{x:0,z:0,dash:false,jump:false,sprint:false,special},s)
 tick(true)
 const allies=()=>[...g.units,...g.converts.map(a=>a.motion)]
 return {g,p,s,c,tick,allies}
}
test('Gravecaller recruits and skeletons keep their distance at rest and regroup after sprinting',()=>{
 const {g,p,s,c,tick,allies}=party()
 assert.equal(g.units.length,5)
 assert.ok(g.units.some(u=>u.kind==='archer'))
 for(let n=0;n<650;n++){
  if(n>=180&&n<360)p.z+=.145
  tick()
  if(n<120)continue
  const group=allies()
  for(const [i,a] of group.entries()){
   assert.ok(d(a,p)>.82,'player clearance '+d(a,p))
   for(const b of group.slice(i+1))assert.ok(d(a,b)>.68,'ally clearance '+d(a,b))
  }
 }
 assert.ok(allies().every(a=>d(a,p)<4),'all arrived')
 assert.equal(c.kills,3);assert.equal(s.actors.length,0)
 for(let n=0;n<260;n++)tick()
 assert.equal(g.converts.length,0);assert.equal(c.kills,3);assert.equal(c.run.drops.length,0)
})
test('party rounds a wall, never shoots through it and can attack on arrival',()=>{
 const wall={x:0,z:4,width:6,depth:.5,height:3,bottom:0}
 const {p,s,tick,allies}=party([wall])
 assert.ok(s.spawn('Hollowling',0,8))
 const enemy=s.actors[0];enemy.hp=enemy.maxHp=10000
 for(let i=0;i<90;i++)tick()
 assert.equal(enemy.hp,10000)
 p.z=11
 for(let i=0;i<520;i++){
  s.step(1/60,p,false,true)
  enemy.motion.x=0;enemy.motion.z=8
  tick()
  for(const a of allies())assert.ok(s.free(a.x,a.z,.29))
 }
 assert.ok(enemy.hp<10000)
 assert.ok(allies().every(a=>a.z>4.5),'followed through opening')
})

test('summons settle at rest and share nearby opponents without changing strike power',()=>{
 const {g,s,tick,c}=party()
 for(let n=0;n<300;n++)tick()
 assert.ok(g.units.every(u=>u.walk<.01))
 assert.ok(s.spawn('Hollowling',-2,3)&&s.spawn('Hollowling',2,3))
 for(const a of s.actors)a.hp=a.maxHp=10000
 const hits=new Set()
 for(let n=0;n<120;n++)g.step(1/60,c,{position:{x:0,y:0,z:0},facing:0},s,false,(a,damage,push)=>{
  if(push===1){
   assert.equal(damage,32*c.spec.damage/115*.35)
   hits.add(a)
  }
 },()=>{})
 assert.equal(hits.size,2)
})

test('converted melee windup locks its target and misses if it runs out of reach',()=>{
 const c=new Combat(),m=new Movement(undefined,[],100),s=new Swarm(()=>0,[],()=>true)
 c.selectCharacter('Gravecaller');c.reset();c.autoAttack=false
 m.position={x:0,y:0,z:-2}
 assert.ok(s.spawn('Hollowling',0,0))
 const recruit=s.actors[0];assert.ok(c.signature.convert(recruit,s,c))
 assert.ok(s.spawn('Hollowling',0,1))
 const enemy=s.actors[0];enemy.hp=enemy.maxHp=1000
 let prepared=false
 for(let i=0;i<160;i++){
  c.step(1/60,m,{x:0,z:0,dash:false,jump:false,sprint:false},s)
  if(recruit.motion.phase==='prepare'){enemy.motion.z=8;prepared=true;break}
 }
 assert.ok(prepared)
 const hp=enemy.hp
 for(let i=0;i<20;i++)c.step(1/60,m,{x:0,z:0,dash:false,jump:false,sprint:false},s)
 assert.equal(enemy.hp,hp)
})
