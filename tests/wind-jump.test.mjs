import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'

test('Windstrider jumps use the accepted camera-relative press and drive the actual rig',async t=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
 t.after(()=>host.close())
 const {KeyboardInput}=await host.ssrLoadModule('/src/gameplay/input.ts')
 const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
 const engine=new NullEngine({renderWidth:640,renderHeight:360})
 t.after(()=>engine.dispose())
 const game=createMovementScene(engine,false,false,true)
 assert.ok(game.selectCharacter('Windstrider'))
 for(const [keys,kind,axis,sign] of [
  ['W','front','x',1],['S','back','x',-1],['A','left','z',1],['D','right','z',-1],
  ['',undefined,'x',0],['WD','front','x',1],['SA','back','x',-1],
  ['pad','left','z',1],['drift',undefined,'z',0]
 ]){
  assert.ok(game.visualFixture('meadow'))
  game.resetCameraOrbit()
  game.orbitCamera(397,0)
  const hip=game.scene.getTransformNodeByName('Windstrider pelvis')
  const handlers={}
  const input=new KeyboardInput({addEventListener(name,fn){handlers[name]=fn}})
  const down=code=>handlers.keydown({code,preventDefault(){}})
  const frame=()=>game.update(1/60,game.cameraInput(input.sample()))
  const pad=keys==='pad'||keys==='drift'
  const poll=pressed=>input.poll({connected:true,mapping:'standard',buttons:[{pressed}],axes:[keys==='pad'?-.85:.04,-.1,0,0]})
  if(pad)poll(false)
  else for(const k of keys)down('Key'+k)
  for(let i=0;i<12;i++)frame()
  const m=game.movement,wind=m.traversal.wind
  assert.equal(wind.kind,undefined)
  const before=wind.serial
  if(pad)poll(true)
  else down('Space')
  frame()
  assert.ok(m.didJump&&!m.grounded,keys)
  assert.equal(wind.kind,kind,keys)
  let turn=0,last=hip.rotation[axis]
  for(let i=0;i<75;i++){
   if(pad)poll(true)
   frame()
   const delta=hip.rotation[axis]-last
   const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
   assert.ok(Math.abs(angle)<.4,keys+' unsmoothed rotation')
   turn+=angle
   last=hip.rotation[axis]
   if(i===20&&sign)assert.ok(hip.computeWorldMatrix(true).m[5]<-.8,keys+' must invert')
  }
  assert.ok(Math.abs(turn-sign*2*Math.PI)<.15,keys+' turn '+turn)
  assert.equal(wind.serial,before+Math.abs(sign))
  assert.ok(m.grounded&&!wind.kind&&Math.abs(last)<.05,keys+' must land upright')
 }
})

test('jump transitions preserve the second jump, dive and roll instead of stacking rotations',async t=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
 t.after(()=>host.close())
 const {Movement}=await host.ssrLoadModule('/src/gameplay/movement.ts')
 const {characterKit}=await host.ssrLoadModule('/src/gameplay/characters.ts')
 const m=new Movement(undefined,[],100)
 m.setKit(characterKit('Windstrider'))
 const step=(action={})=>m.update(1/60,{x:-1,z:0,sprint:false,jump:false,dash:false,...action})
 step({jump:true})
 assert.equal(m.traversal.wind.kind,'left')
 step({jump:true})
 assert.equal(m.traversal.wind.kind,'tuck')
 step({attackPressed:true,attack:true})
 assert.ok(m.traversal.plunge&&!m.traversal.wind.kind)
 for(let i=0;i<50;i++)step()
 assert.ok(m.grounded&&!m.traversal.wind.kind)
 step({jump:true,roll:true})
 assert.ok(m.rolling&&!m.traversal.wind.kind)
})
