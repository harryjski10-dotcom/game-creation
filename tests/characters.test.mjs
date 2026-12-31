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
const idle={x:0,z:0,sprint:false,jump:false,dash:false}
function setup(id,boxes=[]){
 const c=new Combat(),m=new Movement(characterKit(id).profile,boxes,100),s=new Swarm(()=>0,boxes,()=>true)
 m.position={x:0,y:0,z:0};m.previous={...m.position};c.selectCharacter(id);c.autoAttack=false
 return {c,m,s}
}
test('approved 12 form registry, distinct ranges and movement, no unfinished form selection',()=>{
 assert.equal(characterRoster.length,12);assert.deepEqual(playableCharacters,['Ironclad','Embermage','Thornwalker','Rift Rider','Runegolem'])
 assert.ok(characterKit('Thornwalker').profile.speed>characterKit('Embermage').profile.speed)
 assert.ok(characterKit('Embermage').profile.speed>characterKit('Ironclad').profile.speed)
 for(const id of characterRoster)assert.ok(characters[id].hp>0&&characters[id].range>0)
 const c=new Combat();assert.equal(c.selectCharacter('Gravecaller'),false);assert.equal(c.hp,160)
 for(const [id,hp] of [['Embermage',90],['Thornwalker',95],['Rift Rider',100],['Runegolem',210]]){assert.ok(c.selectCharacter(id));c.reset();assert.equal(c.hp,hp)}
})
test('ranged weapon travels, strikes distant target, does not hit the player; walls stop shots',()=>{
 for(const id of ['Embermage','Thornwalker','Rift Rider']){
  const {c,m,s}=setup(id);s.spawn('Barkbound',0,9);const a=s.actors[0],hp=a.hp
  c.step(1/60,m,{...idle,attack:true},s)
  for(let i=0;i<20;i++)c.step(1/60,m,idle,s)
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
  assert.ok(g.selectCharacter('Embermage'));assert.ok(g.devEncounter('Barkbound',1,8,true))
  const at=g.devTarget.distance;assert.ok(Math.abs(at-8)<.2)
  g.combat.autoAttack=false;g.update(1/60,{...idle,attack:true})
  for(let i=0;i<90;i++)g.update(1/60,idle)
  assert.ok(g.devTarget.hp<g.devTarget.max);assert.equal(g.devTarget.distance,at)
  assert.equal(g.saves.profile.active,null);assert.equal(g.saves.profile.mastery,0)
  assert.equal(g.saves.profile.completedChests,0);assert.equal(g.saves.profile.travelMetres,0);assert.equal(g.saves.profile.minibossWon,false);assert.equal(g.saves.profile.enemyDefeats,0);assert.equal(g.saves.profile.jumps,0);assert.equal(g.saves.profile.shrines,0)
 }finally{g.scene.dispose();eng.dispose()}
})
