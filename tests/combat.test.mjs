import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const {Combat}=await host.ssrLoadModule('/src/gameplay/combat.ts')
const {Swarm,roster}=await host.ssrLoadModule('/src/gameplay/swarm.ts')
const {Movement,HEAVY}=await host.ssrLoadModule('/src/gameplay/movement.ts')
const {MAX_HP,MAX_EFFECTS,MAX_PROJECTILES,MAX_HAZARDS,ATTACK_SLOTS}=await host.ssrLoadModule('/src/gameplay/combat-data.ts')
const idle={x:0,z:0,sprint:false,jump:false,dash:false}
const setup=(boxes=[])=>{
 const s=new Swarm(()=>0,boxes,()=>true,()=>.53),m=new Movement(HEAVY,boxes,100)
 m.position={x:0,y:0,z:0};m.previous={...m.position};return {s,m,c:new Combat()}
}
const add=(s,kind,x,z)=>{assert.ok(s.spawn(kind,x,z));return s.actors.at(-1)}
const tick=(c,m,s,n,input=idle)=>{for(let i=0;i<n;i++){s.attacks.length=0;c.step(1/60,m,input,s)}}
function fire(s,c,m,a,action){a.motion.phase='attack';a.motion.yaw=Math.atan2(-a.motion.x,-a.motion.z);s.attacks.length=0;s.attacks.push({actor:a,action});c.step(1/60,m,idle,s);s.attacks.length=0}
test('automatic Bastion Blade hits once at strike timing, uses arc and removes defeated enemy',()=>{
 const {s,m,c}=setup(),a=add(s,'Hollowling',0,2),back=add(s,'Barkbound',0,-2.6)
 tick(c,m,s,5);assert.ok(c.swinging);assert.equal(a.hp,25)
 tick(c,m,s,14);assert.equal(c.kills,1);assert.equal(a.hp,0);assert.equal(back.hp,100);assert.equal(s.fallen.length,1);assert.equal(s.actors.length,1)
 assert.equal(c.dealt,25);tick(c,m,s,7);assert.equal(c.kills,1)
})
test('wall and height block automatic sword, manual swing still animates',()=>{
 const box={x:0,z:1,width:3,depth:.2,bottom:0,height:3,kind:'ruin'}
 const {s,m,c}=setup([box]),a=add(s,'Hollowling',0,2)
 tick(c,m,s,50,{...idle,attack:true});assert.equal(a.hp,25)
 m.position.y=3;tick(c,m,s,50);assert.equal(a.hp,25)
})
test('Shieldquake damages and interrupts in radius, has fixed cooldown, cannot spam',()=>{
 const {s,m,c}=setup(),a=add(s,'Barkbound',0,3),b=add(s,'Barkbound',0,-6)
 a.motion.phase='prepare';c.step(1/60,m,{...idle,ability:true},s)
 assert.equal(a.hp,52);assert.equal(a.motion.phase,'recover');assert.equal(b.hp,100);assert.equal(c.cooldown,5)
 tick(c,m,s,30,{...idle,ability:true});assert.equal(a.hp,52);assert.ok(c.cooldown>4)
})
test('hollow cut blocks front, takes full rear damage, dash avoids; three blocks charge retaliation',()=>{
 const {s,m,c}=setup(),a=add(s,'Hollowling',0,1.5),b=add(s,'Hollowling',0,-1.5)
 for(let i=0;i<3;i++){c.hurt=0;c.swingTime=-1;fire(s,c,m,a,'cut')}
 assert.equal(c.hp,MAX_HP-9);assert.equal(c.guard,3)
 c.swingTime=-1;tick(c,m,s,1);assert.equal(c.swingCharged,true);assert.equal(c.guard,3)
 c.hurt=0;c.swingTime=-1;fire(s,c,m,b,'cut');assert.equal(c.hp,MAX_HP-14)
 c.hurt=0;c.swingTime=-1;m.dashRemaining=.2;fire(s,c,m,b,'cut');assert.equal(c.hp,MAX_HP-14)

})
test('Barkbound slam hits radially but not across walls',()=>{
 const {s,m,c}=setup(),a=add(s,'Barkbound',2.4,0);fire(s,c,m,a,'slam');assert.equal(c.hp,MAX_HP-15)
 const box={x:0,z:1,width:3,depth:.2,bottom:0,height:3,kind:'ruin'}
 const w=setup([box]),b=add(w.s,'Barkbound',0,2.1);fire(w.s,w.c,w.m,b,'slam');assert.equal(w.c.hp,MAX_HP)
})
test('Thornstalker fires persistent visible projectiles, impact and obstruction work',()=>{
 const {s,m,c}=setup(),a=add(s,'Thornstalker',0,7)
 fire(s,c,m,a,'arrow');assert.equal(c.projectiles.length,1);assert.equal(c.hp,MAX_HP)
 tick(c,m,s,35);assert.equal(c.projectiles.length,0);assert.ok(c.hp<MAX_HP)
 const w=setup([{x:0,z:3,width:3,depth:.3,bottom:0,height:3,kind:'ruin'}]),b=add(w.s,'Thornstalker',0,7)
 fire(w.s,w.c,w.m,b,'arrow');tick(w.c,w.m,w.s,35);assert.equal(w.c.hp,MAX_HP);assert.equal(w.c.projectiles.length,0)
})
test('Ruinboar swept rush damages only once during each charge',()=>{
 const {s,m,c}=setup(),a=add(s,'Ruinboar',0,1.2)
 a.previous.z=2;a.motion.phase='attack';a.motion.yaw=Math.PI
 c.step(1/60,m,idle,s);assert.ok(c.hp<MAX_HP);assert.equal(a.ramHit,true)
 const hp=c.hp;c.hurt=0;c.step(1/60,m,idle,s);assert.equal(c.hp,hp)
})
test('Blightwisp buffs nearby, not remote enemies; Sporekeeper creates bounded damage zones',()=>{
 const {s,m,c}=setup(),w=add(s,'Blightwisp',4,0),a=add(s,'Barkbound',4,3),b=add(s,'Hollowling',14,0)
 fire(s,c,m,w,'rally');assert.equal(a.buff,4);assert.equal(b.buff,0)
 const sp=add(s,'Sporekeeper',0,2)
 fire(s,c,m,sp,'cloud');assert.equal(c.hazards.length,1)
 tick(c,m,s,20);assert.ok(c.hp<MAX_HP)
 const hp=c.hp;m.position.y=3;tick(c,m,s,65);assert.equal(c.hp,hp)
})
test('Duskfang twin strike can land twice when global damage window permits',()=>{
 const {s,m,c}=setup(),a=add(s,'Duskfang',0,1.9)
 fire(s,c,m,a,'twin');const hp=c.hp;assert.ok(hp<MAX_HP)
 tick(c,m,s,10);fire(s,c,m,a,'twin');assert.ok(c.hp<hp)
})
test('combat capacities, full horde attack reservations, defeat and reset',()=>{
 const {s,m,c}=setup()
 for(let i=0;i<200;i++){const a=i*2.39996,r=5+2.6*Math.floor(i/21);s.spawn(roster[i%7],r*Math.sin(a),r*Math.cos(a))}
 for(let i=0;i<900&&!c.defeated;i++){
   s.step(1/60,m.position,true,true,c.elapsed,true);c.step(1/60,m,{...idle,ability:i%310===0},s)
   assert.ok(s.actors.length<=200);assert.ok(s.actors.filter(a=>a.motion.phase==='prepare'||a.motion.phase==='attack').length<=ATTACK_SLOTS)
   assert.ok(c.projectiles.length<=MAX_PROJECTILES&&c.hazards.length<=MAX_HAZARDS&&c.effects.length<=MAX_EFFECTS)
 }
 assert.ok(c.kills>0);assert.ok(c.hp<MAX_HP)
 c.hp=0;assert.ok(c.defeated);c.reset();assert.equal(c.hp,MAX_HP);assert.equal(c.kills,0);assert.equal(c.projectiles.length,0);assert.equal(c.hazards.length,0)
})

test('charged swing only consumes a full guard meter on contact',t=>{
 t.mock.method(Math,'random',()=>.5) // Assert non-critical damage.
 const {s,m,c}=setup();c.guard=3;tick(c,m,s,42,{...idle,attack:true});assert.equal(c.guard,3)
 c.swingTime=-1;const a=add(s,'Barkbound',0,2)
 tick(c,m,s,18);assert.equal(c.guard,0);assert.equal(a.hp,55)
})
test('Shieldquake stays visible even when a crowd fills the effect budget',()=>{
 const {s,m,c}=setup()
 for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(Math.hypot(i,j)<=4.6&&Math.hypot(i,j)>1)s.spawn('Hollowling',i,j)
 c.step(1/60,m,{...idle,ability:true},s)
 assert.ok(c.kills>32);assert.equal(c.effects.length,MAX_EFFECTS)
 assert.ok(c.effects.some(e=>e.kind==='shield'))
})
test('air Q strikes once on landing, leaves Shieldquake ready and respects range',async()=>{
 const {kitFor}=await host.ssrLoadModule('/src/gameplay/movement-lab.ts')
 const {s,m,c}=setup(),a=add(s,'Barkbound',0,2),far=add(s,'Barkbound',0,7)
 m.setKit(kitFor('Juggernaut'));m.grounded=false;m.position.y=1
 // The shared dive now suspends the player briefly before accelerating down.
 c.autoAttack=false
 for(let j=0;j<60&&!m.grounded;j++){
  const i={...idle,ability:j===0}
  m.update(1/60,i);c.step(1/60,m,i,s)
  if(!m.grounded)assert.equal(a.hp,100)
 }
 assert.ok(m.grounded&&m.traversal.blast)
 assert.equal(m.traversal.recharge,1.5)
 // Base mastery landing damage is 1.6 times the 32-point blade.
 assert.equal(a.hp,49);assert.equal(far.hp,100);assert.equal(c.cooldown,0)
 m.update(1/60,idle);c.step(1/60,m,idle,s)
 assert.equal(a.hp,49);assert.ok(!m.traversal.blast)
})
test('Ironclad earns drops on lethal strikes, stacks attributes and loses bonuses on restart',t=>{
 t.mock.method(Math,'random',()=>.5) // Assert non-critical damage.
 const {s,m,c}=setup()
 add(s,'Hollowling',0,2)
 tick(c,m,s,12)
 assert.equal(c.run.drops.length,1)
 c.run.collect(m.position,()=>true)
 assert.equal(c.run.mastery,5)
 c.run.choices=['life','power','speed'];c.choose(0)
 assert.equal(c.hp,190);assert.equal(c.maxHP,190)
 c.run.choices=['life','power','speed'];c.choose(1)
 const target=add(s,'Barkbound',0,2)
 tick(c,m,s,34)
 // Phase 16.5 Ironclad starts with a two-hit chain, ending at 145% damage.
 assert.equal(c.combo,0);assert.equal(target.hp,100-Math.round(32*1.45*1.15))
 c.reset();assert.equal(c.maxHP,160);assert.equal(c.run.ranks.power,0);assert.equal(c.run.mastery,5)
})
test('individual spell hits, slows, roots, freeze, gravity, companion, trail and orbit',()=>{
 for(const [id,x,z] of [['fireball',0,5],['bolt',0,5],['guardian',0,5],['chain',0,5],['thunder',0,5],['storm',0,4],['root',0,5],['well',0,5],['blade',0,1.95],['orb',0,3.15],['trail',0,1]]){
  const {c,m,s}=setup(),a=add(s,'Barkbound',x,z),b=add(s,'Barkbound',2.5,5)
  c.magic.owned.add('universal.'+id)
  let hits=0
  for(let j=0;j<35;j++)c.magic.step(1/60,j/60,m.position,s,enemy=>{if(enemy===a)hits++})
  if(id==='root')assert.ok(a.root>0)
  else if(id==='well')assert.ok(b.knockX<0)
  else assert.ok(hits>0,id)
  if(id==='storm')assert.ok(a.freeze>0)
  if(id==='bolt')assert.ok(a.slow>0)
 }
})
test('echo copies the fourth eligible cast exactly once and cover prevents targeting',()=>{
 const {s,m,c}=setup();add(s,'Barkbound',0,6)
 c.magic.owned.add('universal.chain');c.magic.owned.add('universal.echo')
 let hits=0
 for(let i=0;i<600;i++)c.magic.step(1/60,i/60,m.position,s,()=>hits++)
 assert.equal(hits,5)
 s.lineClear=()=>false
 for(let i=0;i<240;i++)c.magic.step(1/60,i/60,m.position,s,()=>hits++)
 assert.equal(hits,5)
})
test('passive health, armour, barrier, regeneration, attack rate and reset',()=>{
 const {s,m,c}=setup()
 c.magic.offers=['universal.vitality'];c.choose(0);assert.equal(c.hp,200)
 for(const key of ['iron','oath','regrowth','fury'])c.magic.owned.add('universal.'+key)
 const a=add(s,'Barkbound',0,-1)
 fire(s,c,m,a,'slam');assert.equal(c.hp,200);assert.ok(c.magic.barrier>0)
 c.hurt=0;fire(s,c,m,a,'slam');assert.equal(c.hp,188)
 tick(c,m,s,10);assert.ok(c.swingTime>.18)
 tick(c,m,s,52);assert.ok(c.hp>=191)
 c.reset();assert.equal(c.maxHP,160);assert.equal(c.magic.barrier,0)
})
test('all ability trials can be toggled without removing chest rewards or stacking vitality',async()=>{
 const {ids}=await host.ssrLoadModule('/src/gameplay/relics.ts')
 const {c}=setup()
 c.preview(ids);assert.equal(c.magic.owned.size,ids.length);assert.equal(c.hp,200)
 c.magic.nearby=0;c.magic.open(()=>0);assert.equal(c.magic.offers.length,3)
 c.choose(2);assert.equal(c.hp,200)
 c.preview([]);assert.deepEqual([...c.magic.owned],['universal.vitality'])
 c.reset();c.preview(ids);c.preview([]);assert.equal(c.hp,160);assert.equal(c.magic.owned.size,0)
})

test('campaign goblin takes exactly two normal sword hits; Warborn updates real damage',t=>{
 t.mock.method(Math,'random',()=>.5) // Assert non-critical damage.
 const {s,m,c}=setup();s.wave=1
 const a=add(s,'Hollowling',0,2)
 assert.equal(a.maxHp,50);assert.equal(c.swordDamage,32)
 tick(c,m,s,19);assert.equal(a.hp,18);assert.equal(c.kills,0)
 tick(c,m,s,36);assert.equal(a.hp,0);assert.equal(c.kills,1)
 c.run.ranks.power=1;assert.equal(c.swordDamage,37)
 const b=add(s,'Barkbound',0,2);c.swingTime=-1
 tick(c,m,s,19);assert.equal(b.hp,63)
})

test('manual sword toggle, sustained guard, recovery buffer and reset',()=>{
 const {s,m,c}=setup(),a=add(s,'Barkbound',0,2)
 c.autoAttack=false;tick(c,m,s,25);assert.equal(c.swinging,false)
 tick(c,m,s,20,{...idle,block:true,attack:true});assert.ok(c.blocking&&c.blockBlend>.9);assert.equal(c.swinging,false)
 c.hurt=0;fire(s,c,m,a,'slam');assert.ok(c.hp<MAX_HP)
 tick(c,m,s,1,{...idle,attack:true});assert.ok(c.swinging)
 tick(c,m,s,28);tick(c,m,s,1,{...idle,attack:true});tick(c,m,s,7)
 assert.ok(c.swinging);assert.equal(c.autoAttack,false)
 c.reset();assert.equal(c.blockBlend,0);assert.equal(c.blocking,false);assert.equal(c.autoAttack,false)
})
