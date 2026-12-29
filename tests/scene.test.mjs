import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
test('headless Babylon scene renders, follows player, resets and checks occluders',async()=>{
 const host=await createServer({server:{middlewareMode:true},appType:'custom'});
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
