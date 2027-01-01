import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KeyboardInput, normalizeControls, stick } from '../src/gameplay/input.ts';
const send=(target,type,code,repeat=false)=>{
 const event=new Event(type,{cancelable:true});
 Object.assign(event,{code,repeat,ctrlKey:false,metaKey:false,altKey:false});
 target.dispatchEvent(event);return event;
};
test('held movement, edge-triggered actions, and clear on blur',()=>{
 const target=new EventTarget();const input=new KeyboardInput(target);
 try {
   assert.equal(send(target,'keydown','KeyW').defaultPrevented,true);
   send(target,'keydown','Space');send(target,'keydown','ShiftLeft');send(target,'keydown','ControlLeft');
   assert.deepEqual(input.sample(),{x:0,z:1,heldJump:true,sprint:true,jump:true,dash:true,reset:false,ability:false,special:false,attack:false,attackPressed:false});
   send(target,'keydown','Space',true);
   assert.deepEqual(input.sample(),{x:0,z:1,heldJump:true,sprint:true,jump:false,dash:false,reset:false,ability:false,special:false,attack:false,attackPressed:false});
   send(target,'keyup','Space');send(target,'keydown','Space');assert.equal(input.sample().jump,true);
   target.dispatchEvent(new Event('blur'));assert.equal(input.sample().z,0);
 } finally {input.dispose();}
 send(target,'keydown','KeyW');assert.equal(input.sample().z,0);
});

test('short manual attacks survive between ticks and Shieldquake triggers once',()=>{
 const target=new EventTarget(),input=new KeyboardInput(target)
 try{
  input.setAttack(true);input.setAttack(false);assert.equal(input.sample().attack,true);assert.equal(input.sample().attack,false)
  send(target,'keydown','KeyQ');send(target,'keydown','KeyF')
  const first=input.sample();assert.equal(first.ability,true);assert.equal(first.attack,true)
  assert.equal(input.sample().ability,false);assert.equal(input.sample().attack,true)
  target.dispatchEvent(new Event('blur'));assert.equal(input.sample().attack,false)
 }finally{input.dispose()}
})

test('controller edges, radial deadzone, held guard and remappable keys',()=>{
 const target=new EventTarget(),settings=normalizeControls({keys:{attack:'KeyP'},buttons:{ability:4},deadzone:.2})
 const input=new KeyboardInput(target,()=>settings)
 const pad=(pressed=[],axes=[0,0,0,0])=>({connected:true,mapping:'standard',axes,buttons:Array.from({length:16},(_,i)=>({pressed:pressed.includes(i),value:pressed.includes(i)?1:0}))})
 try{
  assert.deepEqual(stick(.1,.1,.2),{x:0,y:0})
  input.poll(pad([0,6,4],[.7,-.8,.5,0]));const a=input.sample()
  assert.ok(a.x>0&&a.z>0&&a.jump&&a.block&&a.ability);assert.equal(input.device,'controller')
  assert.ok(input.cameraMotion(1/60).x>0)
  input.poll(pad([0,6,4]));assert.equal(input.sample().jump,false)
  input.clear();input.poll(pad([7]));assert.equal(input.sample().attack,false)
  input.poll(pad());input.poll(pad([7]));assert.equal(input.sample().attack,true)
  input.poll(null);send(target,'keydown','KeyP');assert.equal(input.sample().attack,true);assert.equal(input.device,'keyboard')
 }finally{input.dispose()}
})
test('grapple is held and released with G, right stick or a rebound key',()=>{
 const target=new EventTarget(),settings=normalizeControls({}),input=new KeyboardInput(target,()=>settings)
 try{
  send(target,'keydown','KeyG');assert.ok(input.sample().grapple);assert.ok(input.sample().grapple)
  send(target,'keyup','KeyG');assert.ok(!input.sample().grapple)
  settings.keys.grapple='KeyL';send(target,'keydown','KeyL');assert.ok(input.sample().grapple)
  send(target,'keyup','KeyL')
  const pad={connected:true,mapping:'standard',axes:[],buttons:Array.from({length:16},()=>({pressed:false,value:0}))}
  pad.buttons[11].pressed=true;input.poll(pad);assert.ok(input.sample().grapple)
  input.poll(null);assert.ok(!input.sample().grapple)
 }finally{input.dispose()}
})
