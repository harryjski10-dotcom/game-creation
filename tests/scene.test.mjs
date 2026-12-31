import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
test('headless Babylon scene renders, follows player, resets and checks occluders',async()=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
 const engine=new NullEngine({renderWidth:640,renderHeight:480});
 try {
   const {createMovementScene,obstructsCamera}=await host.ssrLoadModule('/src/rendering/movement-scene.ts');
   const game=createMovementScene(engine);
   const start=game.movement.position.z, cameraStart=game.scene.activeCamera.position.z;
   try {
     game.render(1,1/60);
     for(let i=0;i<90;i++){
       game.update(1/60,{x:0,z:1,sprint:true,jump:i===4,dash:i===50});
       game.render(1,1/60);
     }
     assert.ok(game.movement.position.z>start);
     assert.ok(game.scene.activeCamera.position.z>cameraStart);
     game.update(1/60,{x:0,z:0,sprint:false,jump:false,dash:false,reset:true});
     game.render(1,1/60);
     assert.equal(game.movement.position.z,start);
     const box={x:0,z:0,width:2,depth:2,bottom:0,height:2,kind:'ruin'};
     assert.equal(obstructsCamera({x:0,y:1,z:-3},{x:0,y:1,z:3},box),true);
     assert.equal(obstructsCamera({x:0,y:3,z:-3},{x:0,y:3,z:3},box),false);
   } finally {game.scene.dispose();}
 } finally {engine.dispose();await host.close();}
});

test('Ironclad animates independently of collision and switches between elevated and trailing cameras',async()=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
 const engine=new NullEngine();
 try {
   const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts');
   const game=createMovementScene(engine);
   try {
     const idle={x:0,z:0,sprint:false,jump:false,dash:false};
     const step=(input={})=>{game.update(1/60,{...idle,...input});game.render(1,1/60);};
     step();
     const camera=game.scene.activeCamera;
     const body=game.scene.getTransformNodeByName('cuirass');
     const legs=game.scene.transformNodes.filter(n=>n.name==='thigh');
     assert.equal(legs.length,2);
     assert.ok(game.scene.getTransformNodeByName('Bastion Blade'));
     assert.ok(game.scene.getTransformNodeByName('heater shield'));
     assert.equal(game.scene.getTransformNodeByName('mantle'),null);
     assert.equal(game.scene.meshes.filter(m=>m.name==='visor flute').length,7);
     for(const [name,sign] of [['heater face',1],['backing',-1],['dawn star',1]]){
       const mesh=game.scene.getMeshByName(name);assert.ok(mesh.getVerticesData('normal')[14]*sign>0,name)
     }
     assert.equal(game.scene.meshes.filter(m=>m.name==='swept plume').length,3);
     const start={...game.movement.position};
     const main=camera.position.clone();
     game.render(1,1/60,0,Math.PI/2);assert.ok(camera.position.z>start.z-4);assert.deepEqual(game.movement.position,start);step();
     assert.ok(start.z-main.z>13.4 && main.y-start.y>12);
     game.toggleView();for(let i=0;i<9;i++)game.render(1,.1);
     assert.ok(camera.position.z<start.z && start.z-camera.position.z<13.4);
     assert.ok(camera.position.y<main.y && camera.position.y<start.y+5.0);
     assert.ok(Math.abs(camera.position.x-start.x)<1);
     assert.deepEqual(game.movement.position,start);
     game.toggleView();for(let i=0;i<9;i++)game.render(1,.1);assert.equal(game.cameraMode,'Tactical');assert.ok(camera.position.y>main.y+15);assert.ok(camera.position.z<main.z-8);assert.ok(game.scene.fogEnd>=100)
     game.toggleView();for(let i=0;i<10;i++)game.render(1,.1);assert.ok(camera.position.equalsWithEpsilon(main,.01));assert.equal(game.cameraMode,'Normal')
     game.toggleView();
     for(let i=0;i<50;i++)step({x:1});
     assert.ok(camera.position.x<game.movement.position.x-2);
     for(let i=0;i<50;i++)step({z:-1});
     assert.ok(camera.position.z>game.movement.position.z+2);
     step({reset:true});assert.ok(camera.position.equalsWithEpsilon(main,.001));
     for(let i=0;i<25;i++)step({z:1,sprint:true});
     assert.ok(Math.abs(legs[0].rotation.x-legs[1].rotation.x)>.05);
     step({jump:true});assert.ok(!game.movement.grounded);
     for(let i=0;i<55;i++)step();
     assert.ok(game.movement.grounded);
     step({dash:true});for(let i=0;i<5;i++)step();
     assert.ok(body.rotation.x>.5);
     step({reset:true});assert.deepEqual(game.movement.position,start);
     assert.ok(body.rotation.x<.1);
   }finally{game.scene.dispose();}
 }finally{engine.dispose();await host.close();}
});

test('mill clears the player sightline, turns its sails and releases the rotor on unload',async()=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
 const engine=new NullEngine()
 try {
  const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
  const game=createMovementScene(engine)
  try {
   const visit=(x,z)=>{
    Object.assign(game.movement.position,{x,y:0,z})
    for(let i=0;i<7;i++)game.render(1,.1)
   }
   visit(-51,-106)
   const sails=game.scene.getMeshByName('mill sails')
   const mill=game.scene.getMeshByName('mill')
   assert.ok(sails && mill && mill.visibility<.50&&mill.visibility>.20)
   assert.equal(sails.visibility,mill.visibility)
   const angle=sails.rotation.z
   visit(-45,-108)
   assert.ok(mill.visibility>.99 && sails.rotation.z>angle)
   visit(0,-12)
   assert.ok(sails.isDisposed())
  }finally{game.scene.dispose()}
 }finally{engine.dispose();await host.close()}
})

test('swarm preview is isolated, spawns seven types and resets without touching the gate',async()=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
 const engine=new NullEngine({renderWidth:640,renderHeight:480});
 try{
  const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts');
  const g=createMovementScene(engine),idle={x:0,z:0,sprint:false,jump:false,dash:false};
  assert.equal(g.swarmActive,false);
  g.toggleSwarm();g.update(1/60,idle);g.render(1,1/60);
  assert.equal(g.swarmActive,true);assert.ok(g.swarmCount>=15 && g.swarmCount<=23);
  assert.equal(g.gates.stage,'sealed');
  g.toggleSwarm();assert.equal(g.swarmCount,0);
  g.fullHorde();assert.equal(g.swarmCount,200)
  assert.deepEqual({x:g.movement.position.x,z:g.movement.position.z},{x:48,z:-62})
  g.update(1/60,idle);g.render(1,1/60);
  assert.equal(g.swarmDrawn,200)
  for(let i=0;i<1800&&!g.combat.defeated;i++){if(g.combat.run.paused)g.combat.choose(0);g.update(1/60,{...idle,ability:i===110})}
  assert.ok(g.combat.kills>0);assert.equal(g.combat.defeated,true)
  const t=g.combat.elapsed;g.update(1/60,idle);assert.equal(g.combat.elapsed,t)
  g.startRun();g.update(1/60,idle);g.render(1,1/60)
  const run=g.combat.run
  run.drop("Duskfang",g.movement.position.x+6,g.movement.position.y,g.movement.position.z)
  g.render(1,1/60);assert.ok(g.scene.getMeshByName("shard")?.isEnabled());assert.ok(g.scene.getMeshByName("mark")?.isEnabled())
  for(let i=0;i<38;i++)run.drop('Hollowling',g.movement.position.x,g.movement.position.y,g.movement.position.z)
  g.update(1/60,idle);assert.equal(run.level,5);assert.ok(run.paused)
  const frozen=g.combat.elapsed,mastery=run.mastery
  g.update(1/60,{...idle,z:1});assert.equal(g.combat.elapsed,frozen)
  g.combat.choose(1);g.update(1/60,idle);assert.ok(g.combat.elapsed>frozen)
  g.startRun();assert.equal(run.level,1);assert.equal(run.mastery,mastery)
  assert.equal(g.combat.hp,160);assert.equal(g.combat.kills,0);assert.equal(g.swarmCount,18)
  assert.equal(g.combat.projectiles.length+g.combat.hazards.length,0)
  assert.equal(g.gates.stage,'sealed');
  g.update(1/60,{...idle,reset:true});assert.equal(g.swarmActive,false);
  assert.equal(g.gates.stage,'sealed');g.scene.dispose();
 }finally{engine.dispose();await host.close();}
})
test('practice stations, every rig preset and reset work in the isolated movement scene',async()=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
 const engine=new NullEngine()
 try{
 const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
 const {stations,presets}=await host.ssrLoadModule('/src/gameplay/movement-lab.ts')
 const game=createMovementScene(engine,true)
 const idle={x:0,z:0,jump:false,dash:false,sprint:false}
 for(const [name,[x,z]] of Object.entries(stations)){
  game.goTo(name);game.update(1/60,idle);game.render(1,.016)
  assert.equal(game.movement.position.x,x);assert.equal(game.movement.position.z,z)
  assert.ok(game.movement.grounded)
 }
 for(const name of Object.keys(presets)){
  game.selectPreset(name);game.update(1/60,{...idle,jump:true});game.render(1,.016)
  assert.equal(!!game.scene.getTransformNodeByName('Rune board')?.isEnabled(),name==='Rune board')
  game.update(1/60,{...idle,reset:true})
 }
 const wakes=()=>game.scene.meshes.filter(m=>m.name==='Fading frost wake'&&m.isEnabled())
 for(const name of ['Rune board','Frost skate']){
  game.selectPreset(name);game.goTo('Wall lane')
  for(let j=0;j<20;j++)game.update(1/60,{...idle,z:1})
  for(let j=0;j<5;j++){game.update(1/60,{...idle,z:1});game.render(1,1/60)}
  assert.equal(wakes().length,2)
  for(const w of wakes()){
   const vs=w.getVerticesData('position')
   assert.ok(vs.every(Number.isFinite)&&Math.abs(vs[2]-vs[48+2])>.1)
  }
  game.setVisualMode('Retro',true);game.render(1,1/60);assert.equal(wakes().length,0)
  game.setVisualMode('Retro',false)
 }
 assert.equal(game.scene.meshes.filter(m=>m.name==='Crystal runner'&&m.isEnabled()).length,2)
 assert.equal(game.swarmActive,false);game.scene.dispose()
 }finally{engine.dispose();await host.close()}
})
test('chest playtest starts in range, freezes the swarm and grants a free run-only ability',async()=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
 const engine=new NullEngine()
 try{
  const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
  const g=createMovementScene(engine),i={x:0,z:0,jump:false,dash:false,sprint:false},c=g.combat
  g.startRun(true);g.update(1/60,i);g.render(1,1/60)
  assert.equal(c.magic.nearby,0);const coins=c.run.coins;g.openChest();assert.equal(c.magic.offers.length,3);assert.equal(c.run.coins,coins)
  const t=c.elapsed;g.update(1/60,i);assert.equal(c.elapsed,t)
  c.choose(0);g.update(1/60,i);assert.ok(c.elapsed>t);assert.equal(c.magic.owned.size,1)
  g.openChest();assert.ok(!c.paused)
  const {ids}=await host.ssrLoadModule('/src/gameplay/relics.ts')
  for(const id of ids)c.magic.owned.add(id)
  for(let k=0;k<20;k++){g.update(1/60,i);if(k%5===0)g.render(1,1/60)}
  assert.ok(c.magic.sparks.length>0)
  g.startRun();assert.equal(c.magic.owned.size,0);g.scene.dispose()
 }finally{engine.dispose();await host.close()}
})
test('exploration chests carry into survival, actual enemy defeats grant XP and level up',async()=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
 const engine=new NullEngine()
 try{
  const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
  const {sites}=await host.ssrLoadModule('/src/gameplay/eldergrove.ts')
  const g=createMovementScene(engine),i={x:0,z:0,jump:false,dash:false,sprint:false},c=g.combat
  const m=g.movement
  for(const {x,z} of sites.filter(s=>s.type==='chest')){
   m.position={x,y:m.floor(x,z-2),z:z-2}
   g.update(1/60,i);g.openChest();assert.equal(c.magic.offers.length,3,'at '+x+','+z)
   c.choose(0);g.openChest();assert.equal(c.magic.offers.length,0)
  }
  assert.equal(c.magic.owned.size,18)
  g.startRun();assert.equal(c.magic.owned.size,18)
  g.startRun(true);assert.equal(c.magic.owned.size,0)
  for(let j=0;j<1200&&c.run.level<2&&!c.defeated;j++)g.update(1/60,{...i,ability:j%60===0})
  console.log('chest spawn',c.kills,'kills',c.run.earned,'XP',c.run.level,'level')
  assert.ok(c.kills>0&&c.run.earned>=25&&!c.run.paused&&c.run.level===2&&c.run.coins>0)
  assert.equal(c.run.mastery,c.run.earned)
  g.scene.dispose()
 }finally{engine.dispose();await host.close()}
})
test('all exploration landmarks and secrets have safe trial approaches; forging survives combat and clears on reset',async()=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
 const engine=new NullEngine()
 try{
  const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
  const g=createMovementScene(engine),e=g.exploration,c=g.combat
  const {recipes}=await host.ssrLoadModule('/src/gameplay/runes.ts')
  g.startExplorationTrial()
  assert.equal(c.run.coins,100);assert.equal(c.magic.owned.size,12)
  assert.equal(e.stations.length,11);assert.equal(e.secrets.length,3)
  for(const station of e.stations){
   assert.ok(g.visitTrial(station.id),'approach '+station.name)
   assert.equal(e.nearby?.id,station.id,station.name)
  }
  for(const secret of e.secrets){
   assert.ok(g.visitTrial(secret.id),'approach '+secret.name)
   assert.ok(e.secretsFound.has(secret.id),secret.name)
  }
  assert.equal(c.run.coins,115)
  assert.ok(g.visitTrial('forge:0'))
  for(const id of Object.keys(recipes))assert.ok(g.useStation('forge:0',id))
  assert.equal(c.run.coins,19);assert.equal(c.magic.forged.size,8)
  assert.ok(g.visitTrial('shrine:0'));assert.ok(g.useStation('shrine:0','blessing'))
  assert.ok(g.visitTrial('merchant:0'));assert.ok(g.useStation('merchant:0','steel'))
  assert.ok(g.visitTrial('fountain:0'));assert.ok(g.useStation('fountain:0','heal'))
  assert.equal(c.hp,c.maxHP)
  g.testForgingSwarm()
  for(let i=0;i<120;i++){g.update(1/60,{x:0,z:1,jump:false,dash:false,sprint:true});if(i%20===0)g.render(1,1/60)}
  assert.equal(c.magic.forged.size,8);assert.ok(g.swarmActive);assert.ok(c.elapsed>0)
  g.update(1/60,{x:0,z:0,jump:false,dash:false,sprint:false,reset:true})
  assert.equal(e.used.size,0);assert.equal(e.secretsFound.size,0);assert.equal(c.magic.forged.size,0)
  g.scene.dispose()
 }finally{engine.dispose();await host.close()}
})

test('HUD sandbox selects real campaign waves and bosses without touching campaign storage',async()=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
 const engine=new NullEngine()
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 let reads=0,writes=0
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem(){reads++;return null},setItem(){writes++}}})
 try{
  const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
  const g=createMovementScene(engine,false,false,true)
  assert.ok(g.devIntro());g.skipCinematic();assert.ok(g.devWave(7));assert.equal(g.round.wave,7);assert.equal(g.round.phase,'first')
  assert.equal(g.round.total,10);assert.ok(g.swarmActive);assert.ok(g.mapState().position)
  assert.ok(g.devReward('upgrade'));assert.equal(g.combat.run.level,3);g.combat.choose(0)
  assert.equal(g.combat.magic.offers.length,3);g.combat.choose(0);assert.equal(g.combat.paused,false)
  assert.ok(g.devReward('chest'));assert.ok(g.combat.magic.offers.length>0);g.combat.choose(0)
  assert.ok(g.devWave(40));assert.equal(g.round.phase,'second');assert.equal(g.round.completed,39)
  assert.equal(g.devWave(41),false)
  assert.ok(g.devBoss('sentinel'));assert.equal(g.boss.kind,'sentinel');assert.equal(g.round.completed,20)
  assert.ok(g.devBoss('beast'));assert.equal(g.boss.kind,'beast');assert.equal(g.round.completed,40);assert.ok(g.mapState().arena)
  g.skipCinematic();g.combat.run.mastery=100;g.checkpoint(true)
  assert.equal(g.saves.profile.mastery,100);assert.ok(g.devResult('clear'));assert.equal(g.result.waves,40);assert.equal(g.result.outcome,'clear')
  assert.ok(g.devWave(1));assert.equal(g.result,undefined);assert.ok(g.devResult('defeat'));assert.equal(g.result.waves,0);assert.equal(g.result.outcome,'defeat')
  assert.equal(reads,0);assert.equal(writes,0)
  g.scene.dispose()
 }finally{
  if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage
  engine.dispose();await host.close()
 }
})
