import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KeyboardInput } from '../src/gameplay/input.ts';
const send=(target,type,code,repeat=false)=>{
 const event=new Event(type,{cancelable:true});
 Object.assign(event,{code,repeat,ctrlKey:false,metaKey:false,altKey:false});
 target.dispatchEvent(event);return event;
};
test('held movement, edge-triggered actions, and clear on blur',()=>{
 const target=new EventTarget();const input=new KeyboardInput(target);
 try {
   assert.equal(send(target,'keydown','KeyW').defaultPrevented,true);
   send(target,'keydown','Space');send(target,'keydown','KeyE');
   assert.deepEqual(input.sample(),{x:0,z:1,heldJump:true,sprint:false,jump:true,dash:true,reset:false,ability:false,attack:false});
   send(target,'keydown','Space',true);
   assert.deepEqual(input.sample(),{x:0,z:1,heldJump:true,sprint:false,jump:false,dash:false,reset:false,ability:false,attack:false});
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
