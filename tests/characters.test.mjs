import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
test.after(()=>host.close())
const load=name=>host.ssrLoadModule('/src/gameplay/'+name+'.ts')
const {characters,characterRoster,playableCharacters,characterKit}=await load('characters')
const {Combat}=await load('combat'),{Movement}=await load('movement'),{Swarm}=await load('swarm')
const {journal,snapshot,restore}=await load('checkpoint'),{Exploration}=await load('exploration'),{Round}=await load('round')
const {runResult}=await load('run-result')
const additions=['Gravecaller','Bloodforged','Scrapling']
const idle={x:0,z:0,sprint:false,jump:false,dash:false}
function setup(id,boxes=[]){
 const c=new Combat(),m=new Movement(characterKit(id).profile,boxes,100),s=new Swarm(()=>0,boxes,()=>true)
 m.position={x:0,y:0,z:0};m.previous={...m.position};c.selectCharacter(id);c.autoAttack=false
 return {c,m,s}
}
test('approved 12 form registry, distinct ranges and movement, reject unknown form selection',()=>{
 assert.equal(characterRoster.length,12);assert.deepEqual(playableCharacters,['Ironclad','Embermage','Thornwalker','Rift Rider','Runegolem',...additions,'Rootkeeper','Runesmith','Windstrider','Frostweaver'])
 assert.ok(characterKit('Thornwalker').profile.speed>characterKit('Embermage').profile.speed)
 assert.ok(characterKit('Embermage').profile.speed>characterKit('Ironclad').profile.speed)
 for(const id of characterRoster)assert.ok(characters[id].hp>0&&characters[id].range>0)
 const c=new Combat();assert.equal(c.selectCharacter('unknown'),false);assert.equal(c.hp,160);assert.ok(c.selectCharacter('Windstrider'));assert.equal(c.hp,80)
 for(const [id,hp] of [['Embermage',90],['Thornwalker',95],['Rift Rider',100],['Runegolem',210],['Gravecaller',85],['Bloodforged',130],['Scrapling',105]]){assert.ok(c.selectCharacter(id));c.reset();assert.equal(c.hp,hp)}
})
test('ranged weapon travels, strikes distant target, does not hit the player; walls stop shots',()=>{
 for(const id of ['Embermage','Thornwalker','Rift Rider','Gravecaller','Scrapling','Frostweaver']){
  const {c,m,s}=setup(id);s.spawn('Barkbound',0,9);const a=s.actors[0],hp=a.hp
  c.step(1/60,m,{...idle,attack:true},s)
  for(let i=0;i<23;i++)c.step(1/60,m,idle,s)
  assert.ok(c.playerProjectiles.length);assert.equal(a.hp,hp)
  for(let i=0;i<80;i++)c.step(1/60,m,idle,s)
  assert.ok(a.hp<hp);assert.equal(c.hp,c.maxHP);assert.equal(c.playerProjectiles.length,0)
  const w=setup(id,[{x:0,z:3,width:5,depth:.5,bottom:0,height:3,kind:'ruin'}]);w.s.spawn('Barkbound',0,9)
  w.c.step(1/60,w.m,{...idle,attack:true},w.s)
  for(let i=0;i<100;i++)w.c.step(1/60,w.m,idle,w.s)
  assert.equal(w.s.actors[0].hp,100);assert.equal(w.c.playerProjectiles.length,0)
 }
})
test('Rift Rider uses Rune board momentum; Runegolem delivers a heavy short-range strike',()=>{
 const kit=characterKit('Rift Rider');assert.ok(kit.features.board&&kit.features.drift);assert.ok(kit.profile.speed>characterKit('Thornwalker').profile.speed)
 assert.ok(characterKit('Runegolem').profile.speed<characterKit('Ironclad').profile.speed)
 const {c,m,s}=setup('Runegolem');s.spawn('Barkbound',0,2.7);const target=s.actors[0];c.step(1/60,m,{...idle,attack:true},s)
 for(let i=0;i<30;i++)c.step(1/60,m,idle,s);assert.ok(target.hp<100);assert.equal(c.playerProjectiles.length,0);assert.equal(c.hp,210)
})
test('new innate abilities use distinct target, radial ward, directional and heavy slam profiles',()=>{
 const ember=setup('Embermage');ember.s.spawn('Barkbound',0,10);ember.c.step(1/60,ember.m,{...idle,ability:true},ember.s);assert.ok(ember.s.actors[0].hp<100)
 const rider=setup('Rift Rider');rider.s.spawn('Barkbound',0,4);rider.s.spawn('Barkbound',0,-4);rider.c.step(1/60,rider.m,{...idle,ability:true},rider.s);assert.ok(rider.s.actors[0].hp<100);assert.equal(rider.s.actors[1].hp,100)
 const thorn=setup('Thornwalker');thorn.s.spawn('Barkbound',0,4);thorn.s.spawn('Barkbound',0,-4);thorn.c.step(1/60,thorn.m,{...idle,ability:true},thorn.s);assert.ok(thorn.s.actors.every(a=>a.hp<100))
 const golem=setup('Runegolem');golem.s.spawn('Barkbound',0,4);golem.c.step(1/60,golem.m,{...idle,ability:true},golem.s);assert.equal(golem.s.actors[0].hp,46)
})
test('per-form mastery, legacy default, end-of-run chest unlock and no double-credit',()=>{
 let raw=null
 const read=()=>journal(()=>({getItem:()=>raw,setItem:(_,s)=>raw=s}))
 let j=read();assert.equal(j.unlocked('Embermage'),true);assert.equal(j.unlocked('Thornwalker'),false);assert.equal(j.unlocked('Rift Rider'),false);assert.equal(j.unlocked('Runegolem'),false)
 const c=new Combat(),e=new Exploration([],[]),r=new Round()
 c.selectCharacter('Embermage');c.run.mastery=250;c.magic.opened=new Set(Array.from({length:15},(_,i)=>i))
 const saved=snapshot(c,e,r,{x:0,z:0},new Set())
 j.write(250,saved);j=read();assert.equal(j.masteryFor('Ironclad'),0);assert.equal(j.masteryFor('Embermage'),250)
 const other=new Combat();restore(j.profile.active,other,new Exploration([],[]),new Round());assert.equal(other.character,'Embermage');assert.equal(other.maxHP,90)
 const result=runResult(c,e,r,'defeat');j.write(250,null,false,result);assert.equal(j.profile.completedChests,15);assert.ok(j.unlocked('Thornwalker'))
 j.write(250,null,false,result);assert.equal(j.profile.completedChests,15)
 j.profile.travelMetres=10000;j.profile.minibossWon=true;j.write(250,null,false,undefined,'Embermage');j=read();assert.ok(j.unlocked('Rift Rider'));assert.ok(j.unlocked('Runegolem'))
 raw=JSON.stringify({version:2,mastery:800,cleared:false,active:{...saved,character:undefined}})
 j=read();assert.equal(j.masteryFor('Ironclad'),800);assert.equal(j.masteryFor('Embermage'),0);assert.ok(j.profile.active)
 restore(j.profile.active,other,new Exploration([],[]),new Round());assert.equal(other.character,'Ironclad')
})
test('all available forms render both modes and all cameras; lab does not write campaign saves',async()=>{
 const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
 const eng=new NullEngine({renderWidth:640,renderHeight:360}),g=createMovementScene(eng,false,false,true)
 try{
  for(const id of playableCharacters){
   assert.ok(g.selectCharacter(id));assert.ok(g.visualFixture('meadow'));assert.equal(g.combat.character,id)
   for(const mode of ['Retro','Smooth']){
    g.setVisualMode(mode,false)
    for(const camera of ['Normal','Close','Tactical']){
     g.setCameraMode(camera);g.update(1/60,{...idle,attack:true});g.render(1,1/60)
     assert.equal(g.healthMarkers(1)[0].name,id);assert.ok(g.scene.activeCamera.position.asArray().every(Number.isFinite))
    }
   }
   assert.ok(g.devEncounter('Barkbound',1));assert.equal(g.combat.character,id)
  }
  assert.ok(g.selectCharacter('Windstrider'));assert.ok(g.visualFixture('wall'))
  for(let i=0;i<22;i++)g.update(1/60,{...idle,z:1,jump:i===0})
  assert.ok(g.movement.traversal.running)
  g.update(1/60,{...idle,z:1,jump:true})
  assert.equal(g.movement.traversal.wind.kind,'dismount')
  assert.ok(g.visualFixture('meadow'))
  const shaft=g.scene.getTransformNodeByName('Windstrider bō staff'),veil=g.scene.getTransformNodeByName('Windstrider wind ward')
  for(let i=0;i<20;i++)g.update(1/60,{...idle,block:true})
  const before=shaft.rotationQuaternion.clone()
  for(let i=0;i<12;i++)g.update(1/60,{...idle,block:true})
  assert.ok(veil.isEnabled()&&!before.equalsWithEpsilon(shaft.rotationQuaternion,.1))
  g.update(1/60,{...idle,block:true,attack:true})
  assert.ok(g.combat.tempest)
  assert.ok(g.selectCharacter('Scrapling'));assert.ok(g.visualFixture('meadow'))
  const hook=g.movement.traversal.grapple
  for(let i=0;i<8&&!hook.tip;i++){
   g.update(1/60,idle)
   g.movement.facing=Math.PI*i/4
   g.update(1/60,{...idle,grapple:true})
  }
  assert.ok(hook.tip,'expected an accessible anchor in the meadow')
  const claw=g.scene.getTransformNodeByName('Scrapling flying claw')
  for(let i=0;i<40&&!hook.attached;i++)g.update(1/60,{...idle,grapple:true})
  assert.ok(hook.attached)
  g.render(1,1/60)
  const p=claw.getAbsolutePosition()
  assert.ok(Math.hypot(p.x-hook.tip.x,p.y-hook.tip.y,p.z-hook.tip.z)<.01)
  g.update(1/60,idle);g.render(1,1/60)
  assert.equal(claw.position.length(),0)
  assert.ok(!g.scene.getTransformNodeByName('Scrapling cable').isEnabled())
  assert.ok(g.selectCharacter('Embermage'));assert.ok(g.devEncounter('Barkbound',1,8,true))
  const at=g.devTarget.distance;assert.ok(Math.abs(at-8)<.2)
  g.combat.autoAttack=false;g.update(1/60,{...idle,attack:true})
  for(let i=0;i<90;i++)g.update(1/60,idle)
  assert.ok(g.devTarget.hp<g.devTarget.max);assert.equal(g.devTarget.distance,at)
  assert.equal(g.saves.profile.active,null);assert.equal(g.saves.profile.mastery,0)
  assert.equal(g.saves.profile.completedChests,0);assert.equal(g.saves.profile.travelMetres,0);assert.equal(g.saves.profile.minibossWon,false);assert.equal(g.saves.profile.enemyDefeats,0);assert.equal(g.saves.profile.jumps,0);assert.equal(g.saves.profile.shrines,0)
 }finally{g.scene.dispose();eng.dispose()}
})
test('15C counters unlock at the exact thresholds, persist and resume independent forms',()=>{
 let raw=null
 const read=()=>journal(()=>({getItem:()=>raw,setItem:(_,v)=>raw=v}))
 let j=read()
 Object.assign(j.profile,{enemyDefeats:999,jumps:249})
 j.write(0,null);j=read()
 for(const id of additions)assert.equal(j.unlocked(id),false)
 j.profile.enemyDefeats++;assert.equal(j.unlocked('Gravecaller'),true)
 assert.equal(j.unlocked('Scrapling'),false);j.profile.jumps++
 assert.equal(j.unlocked('Bloodforged'),false);j.write(0,null,true)
 j=read()
 for(const [i,id] of additions.entries()){
  assert.equal(j.unlocked(id),true)
  const {c}=setup(id);c.hp-=17
  j.write(101+i,snapshot(c,new Exploration([],[]),new Round(),{x:0,z:0},new Set()))
  j=read()
  const copy=new Combat()
  restore(j.profile.active,copy,new Exploration([],[]),new Round())
  assert.equal(copy.character,id);assert.equal(copy.hp,characters[id].hp-17)
 }
 assert.deepEqual(additions.map(id=>j.masteryFor(id)),[101,102,103])
 assert.equal(j.masteryFor('Ironclad'),0);assert.equal(j.unlocked('Rootkeeper'),false)
})
test('15C grounded movement, attack timing, five-hit cycle and held guard',()=>{
 const profiles=additions.map(id=>characterKit(id).profile)
 assert.deepEqual(profiles.map(x=>x.acceleration),[34,50,68])
 assert.ok(profiles[2].jumpSpeed>profiles[1].jumpSpeed)
 for(const id of additions){
  const {c,m,s}=setup(id)
  const kit=characterKit(id);assert.equal(kit.features.float||kit.features.board||kit.features.double,false)
  const frames=[],combos=[]
  for(let frame=0;frame<300&&frames.length<5;frame++){
   c.step(1/60,m,{...idle,attack:true},s)
   const effect=c.effects.find(e=>e.kind===(id==='Bloodforged'?'slash':'release')&&e.life===e.total)
   if(effect){frames.push(frame);combos.push(c.combo)}
  }
  assert.deepEqual(combos,[1,2,3,4,0])
  assert.ok(Math.abs(frames[0]-60*c.spec.attackHit/c.attackRate)<=1)
  assert.ok(Math.abs(frames[1]-frames[0]-60*c.spec.attackEnd/c.attackRate)<=2)
  c.reset();c.projectiles.push({x:0,y:.8,z:.58,vx:0,vz:-12,life:1,damage:20})
  c.step(1/60,m,{...idle,block:true},s)
  assert.equal(c.guard,1);assert.ok(c.blockImpact>0);assert.ok(c.hp>c.maxHP-20)
 }
})
test('spectral implosion, axe arc and close mechanical repulse use distinct targeting',()=>{
 const mage=setup('Gravecaller');mage.s.spawn('Barkbound',0,9);mage.s.spawn('Barkbound',2,9)
 mage.c.step(1/60,mage.m,{...idle,ability:true},mage.s)
 assert.equal(mage.s.actors[0].hp,62);assert.ok(mage.s.actors[1].knockX<0)
 const axe=setup('Bloodforged');axe.s.spawn('Barkbound',0,2.9);axe.s.spawn('Barkbound',0,-2.9)
 axe.c.step(1/60,axe.m,{...idle,attack:true},axe.s)
 for(let i=0;i<15;i++)axe.c.step(1/60,axe.m,idle,axe.s)
 assert.ok(axe.s.actors[0].hp<100);assert.equal(axe.s.actors[1].hp,100)
 axe.c.step(1/60,axe.m,{...idle,ability:true},axe.s)
 assert.equal(axe.s.actors.length,1);assert.equal(axe.s.actors[0].hp,100)
 const bot=setup('Scrapling');bot.s.spawn('Barkbound',0,-2)
 for(const z of [2,8])bot.c.projectiles.push({x:0,y:.8,z,vx:0,vz:-12,life:1,damage:20})
 bot.c.step(1/60,bot.m,{...idle,ability:true},bot.s)
 assert.equal(bot.c.projectiles.length,1);assert.ok(bot.c.projectiles[0].z>7)
 assert.equal(bot.s.actors[0].hp,76);assert.ok(bot.s.actors[0].knockZ<0)
})
test('Rootkeeper, Runesmith and Frostweaver require distinct earned progress across loads',async()=>{
 const {frostIds}=await load('relics'),{recipes}=await load('runes')
 let raw=null
 const read=()=>journal(()=>({getItem:()=>raw,setItem:(_,v)=>raw=v}))
 let j=read()
 const runeIds=Object.keys(recipes)
 Object.assign(j.profile,{shrines:19,forgedRecipes:[...runeIds.slice(0,4),runeIds[0],'fake'],frostAbilities:[...frostIds.slice(0,4),frostIds[0],'universal.fireball']})
 j.write(0,null);j=read()
 const ids=['Rootkeeper','Runesmith','Frostweaver']
 for(const id of ids)assert.equal(j.unlocked(id),false)
 j.profile.shrines++;j.profile.forgedRecipes.push(runeIds[4]);j.profile.frostAbilities.push(frostIds[4])
 j.write(0,null,true);j=read()
 assert.equal(j.unlocked('Windstrider'),false)
 for(const id of ids){
  assert.ok(j.unlocked(id))
  const {c,m,s}=setup(id)
  s.spawn('Barkbound',0,2.5)
  c.step(1/60,m,{...idle,attack:true},s)
  for(let i=0;i<35;i++)c.step(1/60,m,idle,s)
  assert.ok(c.dealt>0)
  const dealt=c.dealt
  c.step(1/60,m,{...idle,ability:true},s)
  assert.ok(c.dealt>dealt)
 }
})
test('Scrapling fires a moving claw, swings past a trunk, coasts on release and cannot fire through a wall',()=>{
 const tree={kind:'ruin',x:0,z:14,bottom:0,width:1,depth:1,height:9}
 const testHook=(boxes)=>{
  const {m}=setup('Scrapling',boxes)
  m.setKit(characterKit('Scrapling'))
  return m
 }
 const m=testHook([tree]),hold={...idle,grapple:true},hook=m.traversal.grapple
 m.update(1/60,hold)
 assert.ok(hook.tip.z>0&&hook.tip.z<1);assert.equal(hook.attached,false)
 for(let i=1;i<90;i++)m.update(1/60,hold)
 assert.ok(hook.attached);assert.ok(m.position.y>2&&m.position.z>14)
 const before=m.velocity.z
 m.update(1/60,idle)
 assert.equal(hook.tip,undefined);assert.ok(before>10&&m.velocity.z>=before-.01)
 m.reset();assert.equal(m.traversal.grapple.attached,false)
 const blocked=testHook([tree,{...tree,z:3.075,width:10,height:3,depth:.02}])
 blocked.update(1/60,hold);assert.equal(blocked.traversal.grapple.tip,undefined)
 assert.ok(!characterKit('Ironclad').grapple)
})

function monk(boxes=[]){
 const {c,m,s}=setup('Windstrider',boxes)
 m.setKit(characterKit(c.character))
 const step=(action={})=>{
  const input={...idle,...action}
  m.update(1/60,input);c.step(1/60,m,input,s)
 }
 return {c,m,s,step}
}
test('Windstrider has the approved stats, timed unlock and persistent Tempest cooldown',()=>{
 const {c,m,step}=monk(),{hp,move,rate,damage,defence}=c.spec
 assert.deepEqual([hp,move,rate,damage,defence],[80,135,130,90,70])
 assert.equal(c.attackRate,1.3);assert.ok(Math.abs(m.profile.speed-9.45)<.001)
 let raw=null
 const read=()=>journal(()=>({getItem:()=>raw,setItem:(_,value)=>raw=value}))
 const e=new Exploration([],[]),r=new Round()
 c.elapsed=601;read().write(0,null,true,runResult(c,e,r,'clear'));assert.ok(!read().unlocked(c.character))
 c.elapsed=600;read().write(0,null,true,runResult(c,e,r,'clear'));assert.ok(read().unlocked(c.character))
 step({block:true,attack:true});step()
 read().write(0,snapshot(c,e,r,m.position,new Set()))
 const other=new Combat();restore(read().profile.active,other,e,r)
 assert.equal(other.character,c.character);assert.equal(other.tempestCooldown,c.tempestCooldown)
 assert.ok(other.tempestCooldown>4);assert.equal(other.swinging,false)
})
test('Gale Step follows raw dodge direction, a second jump tucks and wall kick flips clear',()=>{
 for(const [x,z,kind] of [[0,-1,'back'],[1,0,'right'],[-1,0,'left'],[0,1,'front']]){
  const {m,c,step}=monk();step({x,z,dash:true})
  assert.equal(m.traversal.wind.kind,kind);assert.ok(c.effects.some(e=>e.kind==='gust'))
  assert.ok(m.velocity.x*x+m.velocity.z*z>25);assert.ok(!m.grounded)
  for(let i=0;i<38;i++)step()
  assert.ok(m.grounded);assert.equal(m.traversal.wind.kind,undefined)
 }
 const {m,step}=monk()
 step({z:1,jump:true});assert.equal(m.traversal.wind.kind,'front')
 step({jump:true});assert.equal(m.traversal.wind.kind,'tuck')
 const serial=m.traversal.wind.serial
 step({jump:true});assert.equal(m.traversal.wind.serial,serial)
 const side=monk([{kind:'ruin',x:-.95,z:0,width:1,depth:9,bottom:0,height:4}])
 side.step({z:1,jump:true});side.step({z:1});assert.ok(side.m.traversal.running)
 side.step({z:1,jump:true});assert.equal(side.m.traversal.wind.kind,'dismount')
 assert.ok(side.m.velocity.x>6&&!side.m.traversal.running)
})
test('One held attack reaches five separate staff contacts, with a longer thrust and a physical airborne finish',()=>{
 const {m,c,s,step}=monk()
 for(const [x,z] of [[0,2],[0,-2],[0,4.12],[2,0]])assert.ok(s.spawn('Barkbound',x,z))
 const [front,back,far,side]=s.actors
 const beats=[],seen=new Set()
 for(let i=0;i<160&&beats.length<5;i++){
  step({attack:true})
  for(const e of c.effects){
   if(seen.has(e)||!['slash','thrust','tempest'].includes(e.kind))continue
   seen.add(e);beats.push([c.combo,e.kind])
   if(c.combo===2){assert.ok(front.hp<100);assert.equal(far.hp,100)}
   if(c.combo===3){assert.ok(far.hp<100);assert.equal(side.hp,100);assert.equal(back.hp,100)}
   if(c.combo===4){assert.ok(side.hp<100&&back.hp<100);assert.ok(m.grounded)}
   if(!c.combo)assert.ok(m.position.y>.3&&!m.grounded)
  }
 }
 assert.deepEqual(beats,[[1,'slash'],[2,'slash'],[3,'thrust'],[4,'tempest'],[0,'tempest']])
})
test('Cyclone Vault bursts on landing once, Tempest is radial, on a separate cooldown and leaves the combo intact',()=>{
 const {c,m,s,step}=monk()
 s.spawn('Barkbound',0,-3.9);s.spawn('Barkbound',0,3.9)
 step({ability:true});assert.ok(c.vaulting);assert.equal(c.dealt,0)
 for(let i=0;i<80&&!m.grounded;i++){assert.equal(c.dealt,0);step()}
 assert.ok(m.grounded&&!c.vaulting);assert.equal(c.dealt,102)
 for(let i=0;i<27;i++)step()
 assert.equal(c.dealt,102);assert.ok(c.cooldown>0)
 step({block:true,attack:true});assert.ok(c.tempest&&c.tempestCooldown>0)
 for(let i=0;i<36;i++)step()
 assert.ok(s.actors.every(a=>a.hp<=0));assert.equal(c.combo,0)
 step({block:true,attack:true});assert.ok(!c.tempest&&c.blocking)
})
test('Whirlwind Guard intercepts frontal shots while rear hits still damage the monk',()=>{
 for(const z of [1,-1]){
  const {c,step}=monk()
  const shot={x:0,y:.72,z}
  c.projectiles.push({...shot,vx:0,vz:-z*40,life:1,damage:14,previous:shot})
  step({block:true});assert.equal(c.projectiles.length,0)
  assert.equal(c.hp,z>0?80:60);assert.equal(c.guard,z>0?1:0)
 }
})
test('Windstrider blends a mid-flip double jump and guard release without a single-frame reversal',async()=>{
 const {Scene}=await import('@babylonjs/core/scene.js')
 const {createSealRig}=await host.ssrLoadModule('/src/rendering/seal-rig.ts')
 const {skyProbe}=await host.ssrLoadModule('/src/rendering/surfaces.ts')
 const eng=new NullEngine(),scene=new Scene(eng)
 try{
  skyProbe(scene)
  const {m,c,step}=monk(),rig=createSealRig(scene,'Windstrider')
  const hip=scene.getTransformNodeByName('Windstrider pelvis'),shaft=scene.getTransformNodeByName('Windstrider bō staff')
  rig.update(m,1/60,true,c)
  let pitch=hip.rotation.x,peak=0,guardChange=0
  const rotation=shaft.rotationQuaternion.clone()
  for(let i=0;i<145;i++){
   step({z:Number(i<20),jump:i===0||i===24,block:i>=90&&i<106})
   rig.update(m,1/60,false,c)
   const delta=hip.rotation.x-pitch
   peak=Math.max(peak,Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta))))
   pitch=hip.rotation.x
   const q=shaft.rotationQuaternion
   const dot=q.x*rotation.x+q.y*rotation.y+q.z*rotation.z+q.w*rotation.w
   guardChange=Math.max(guardChange,2*Math.acos(Math.min(1,Math.abs(dot))))
   rotation.copyFrom(q)
  }
  assert.ok(peak<.43&&guardChange<.45,'max radians per tick for flip '+peak+' and staff '+guardChange)
  assert.ok(m.grounded&&Math.abs(pitch)<.01)
 }finally{scene.dispose();eng.dispose()}
})

test('Thornwalker holds the nock at full draw and releases on the simulated shot',async()=>{
 const {Scene}=await import('@babylonjs/core/scene.js')
 const {createExpansionRig}=await host.ssrLoadModule('/src/rendering/expansion-rig.ts')
 const engine=new NullEngine(),scene=new Scene(engine)
 try{
  const rig=createExpansionRig(scene,'Thornwalker'),{c,m}=setup('Thornwalker')
  const limbs=scene.transformNodes.filter(node=>node.name==='Thornwalker hand')
  const arrow=scene.getTransformNodeByName('Thornwalker nocked shaft')
  const pos=node=>node.computeWorldMatrix(true).getTranslation()
  c.swingTime=c.spec.attackHit-.02;rig.update(m,1/60,false,c)
  assert.ok(arrow.isEnabled())
  assert.ok(pos(limbs[1]).subtract(pos(arrow)).length()<.01)
  assert.ok(pos(limbs[0]).z-pos(limbs[1]).z>.5)
  c.swingTime=c.spec.attackHit;rig.update(m,1/60,false,c)
  assert.equal(arrow.isEnabled(),false)
 }finally{scene.dispose();engine.dispose()}
})

test('staff grips remain upright at rest, extend forward at contact and recover',async()=>{
 const {Scene}=await import('@babylonjs/core/scene.js')
 const {Vector3}=await import('@babylonjs/core/Maths/math.vector.js')
 const {createExpansionRig}=await host.ssrLoadModule('/src/rendering/expansion-rig.ts')
 const {createSealRig}=await host.ssrLoadModule('/src/rendering/seal-rig.ts')
 const engine=new NullEngine(),scene=new Scene(engine)
 try{
  for(const id of ['Embermage','Gravecaller']){
   const rig=id==='Embermage'?createExpansionRig(scene,id):createSealRig(scene,id)
   const {c,m}=setup(id)
   const staff=rig.root.getChildTransformNodes().find(n=>n.name.endsWith(id==='Embermage'?' staff':' crozier'))
   assert.ok(staff&&staff.position.length()<.05,id)
   for(let beat=0;beat<5;beat++){
    c.combo=beat
    for(const t of [-1,c.spec.attackHit,c.spec.attackEnd]){
     c.swingTime=t;rig.update(m,1/60,false,c)
     const axis=Vector3.TransformNormal(Vector3.Up(),staff.computeWorldMatrix(true)).normalize()
     assert.ok(t===c.spec.attackHit?axis.z>.55:axis.y>.89,id+' '+beat+' '+t+' '+axis)
    }
   }
  }
 }finally{scene.dispose();engine.dispose()}
})

test('both default sprint keys accelerate every playable form and release back to run',async()=>{
 const {KeyboardInput}=await load('input')
 const target=new EventTarget(),input=new KeyboardInput(target)
 const key=(code,type='keydown')=>target.dispatchEvent(Object.assign(new Event(type,{cancelable:true}),{code}))
 try{
  for(const id of playableCharacters){
   const m=new Movement(undefined,[],500)
   m.setKit(characterKit(id))
   key('KeyW')
   const steady=()=>{
    for(let i=0;i<90;i++)m.update(1/60,input.sample())
    return Math.hypot(m.velocity.x,m.velocity.z)
   }
   const run=steady()
   assert.ok(run>0,id)
   for(const code of ['ShiftLeft','ShiftRight']){
    key(code)
    assert.ok(steady()>run*1.2,id+' '+code)
    key(code,'keyup')
    assert.ok(Math.abs(steady()-run)<.01,id+' release')
   }
   input.clear()
  }
 }finally{input.dispose()}
})
