import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
test.after(()=>host.close())
const load=p=>host.ssrLoadModule('/src/'+p+'.ts')
const {cameraZoom,cameraPitch,safeCamera,cameraRelative}=await load('rendering/camera-motion')
const {detailedSurfacePixels,surfacePixels}=await load('rendering/surfaces')
const {terrainColour}=await load('rendering/terrain-art')
const {grove,channel,inland,waterDepth,wadingSpeed}=await load('gameplay/eldergrove')
const {Swarm}=await load('gameplay/swarm')
const {musicFor}=await load('ui/realm-audio'),{parseUiPreferences}=await load('ui/ui-preferences')
test('native high resolution material variant retains tile layout with new micro-detail',()=>{
 const base=surfacePixels(),detail=detailedSurfacePixels()
 assert.equal(detail.width,base.width*4);assert.equal(detail.height,base.height*4)
 assert.equal(detail.albedo.length,detail.width*detail.height*4)
 assert.ok(detail.albedo.some((v,i)=>i%4===0&&v!==base.albedo[0]))
 assert.ok(detail.orm.some((v,i)=>i%4===2&&v>150));assert.ok(detail.normal.some(v=>v>220))
 const a=terrainColour(14,20,2,1.4,8),b=terrainColour(14.01,20,2,1.41,8)
 assert.ok(a.every((v,i)=>Math.abs(v-b[i])<5),'smooth rather than abrupt terrain bands')
})
test('camera zoom/pitch bounds, camera-relative controls and collision do not mutate target',()=>{
 assert.equal(cameraZoom(.2),.7);assert.equal(cameraZoom(4),1.65);assert.equal(cameraPitch(2),.83)
 assert.ok(Math.abs(cameraRelative(0,1,Math.PI/2).x-1)<.001)
 const anchor={x:0,y:1.5,z:0},wanted={x:0,y:3,z:-7}
 const result=safeCamera(anchor,wanted,[{x:0,z:-3,width:2,depth:1,height:5,bottom:0,kind:'ruin'}],()=>0)
 assert.ok(result.z>-2.6&&result.z<-.4);assert.deepEqual(anchor,{x:0,y:1.5,z:0})
 const floor=safeCamera(anchor,{x:0,y:-2,z:-8},[],()=>0);assert.ok(floor.y>=.35)
})
test('river depth remains zero on decks and enemy collision accepts traversable riverbed',()=>{
 const world=grove(),x=18,z=channel(x)
 assert.equal(waterDepth(world.floor,0,0),0)
 assert.ok(waterDepth(world.floor,x,z/1)>.4);assert.equal(wadingSpeed(.2),1);assert.ok(wadingSpeed(.7)<1)
 const swarm=new Swarm(world.floor,world.props,inland)
 assert.ok(swarm.free(x,z,.35),'enemy can enter actual river')
})
test('music chooses current scene and volume settings recover safely',()=>{
 assert.equal(musicFor(true,{kind:'beast',finished:false}),'menu')
 assert.equal(musicFor(false,{kind:'sentinel',finished:false}),'sentinel')
 assert.equal(musicFor(false,{kind:'beast',finished:true}),'eldergrove')
 assert.equal(musicFor(false,undefined,'beast'),'beast')
 const p=parseUiPreferences('{"musicVolume":4,"masterVolume":-2,"effectsVolume":0.3}')
 assert.equal(p.musicVolume,1);assert.equal(p.masterVolume,0);assert.equal(p.effectsVolume,.3)
})
test('same visual fixture, three modes and orbit do not modify character or progression',async()=>{
 const {createMovementScene}=await load('rendering/movement-scene')
 const engine=new NullEngine({renderWidth:960,renderHeight:540})
 try{
 const game=createMovementScene(engine,false,false,true)
 assert.ok(game.visualFixture('bank'));const start={...game.movement.position}
 for(const mode of ['Retro','Smooth','Realistic']){
  game.setVisualMode(mode,true);game.setCameraMode('Tactical');game.render(1,1/60)
  const wide=game.scene.activeCamera.position.clone()
  game.setCameraMode('Close');game.render(1,1/60)
  const close=game.scene.activeCamera.position.clone();assert.ok(close.y<wide.y-15)
  game.orbitCamera(210,-80);game.render(1,1/60);assert.ok(Math.abs(game.scene.activeCamera.position.x-close.x)>.2)
  assert.deepEqual(game.movement.position,start);assert.equal(game.graphicsMode,mode)
  assert.equal(game.saves.profile.active,null);assert.equal(game.combat.run.level,1)
 }
 game.scene.dispose()
 }finally{engine.dispose()}
})
