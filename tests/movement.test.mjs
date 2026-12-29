import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Movement, BALANCED, LIGHT, HEAVY, PLAYER_RADIUS } from '../src/gameplay/movement.ts';
import { FixedStepClock } from '../src/core/fixed-step.ts';
import { SPAWN } from '../src/gameplay/course.ts';
const dt=1/60;
const neutral={x:0,z:0,sprint:false,jump:false,dash:false};
const tick=(m,n,input={})=>{for(let i=0;i<n;i++)m.update(dt,{...neutral,...input});};
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
test('normalised diagonal movement, speed caps and acceleration',()=>{
 const a=new Movement(BALANCED,[],100),b=new Movement(BALANCED,[],100);
 tick(a,1,{z:1});assert.ok(a.velocity.z>0 && a.velocity.z<BALANCED.speed);
 tick(a,119,{z:1});tick(b,120,{x:1,z:1});
 near(Math.hypot(a.velocity.x,a.velocity.z),BALANCED.speed);
 near(Math.hypot(b.velocity.x,b.velocity.z),BALANCED.speed);
 tick(a,60,{z:1,sprint:true});near(a.velocity.z,BALANCED.sprintSpeed);
 tick(a,20);near(a.velocity.z,0);
});
test('frame-rate independent fixed steps',()=>{
 const run=(fps)=>{const m=new Movement(BALANCED,[],100),clock=new FixedStepClock();
 for(let i=0;i<fps*2;i++)clock.advance(1/fps,dt=>m.update(dt,{...neutral,x:1,z:1,sprint:true}));return m.position;};
 assert.deepEqual(run(30),run(60));assert.deepEqual(run(60),run(120));
});
test('jump respects gravity, cannot double jump, and lands',()=>{
 const m=new Movement(BALANCED,[],100);
 tick(m,1,{jump:true});const start=m.velocity.y;assert.ok(m.position.y>0);
 tick(m,7);tick(m,1,{jump:true});assert.ok(m.velocity.y<start);
 tick(m,100);near(m.position.y,0);assert.equal(m.grounded,true);
});
test('dash accelerates immediately and has cooldown',()=>{
 const m=new Movement(BALANCED,[],100);
 tick(m,1,{x:1,dash:true});near(m.velocity.x,BALANCED.dashSpeed);
 const cd=m.cooldown; tick(m,5,{x:1,dash:true});assert.ok(m.cooldown<cd);
 tick(m,22,{x:1});assert.equal(m.dashRemaining,0);
 tick(m,1,{x:1,dash:true});assert.equal(m.dashRemaining,0);
 tick(m,60);tick(m,1,{z:1,dash:true});assert.ok(m.dashRemaining>0);
});
test('solid obstacle blocks sprint and dash without tunneling',()=>{
 const wall={x:0,z:-7,width:5,depth:.2,bottom:0,height:4,kind:'ruin'};
 const m=new Movement(BALANCED,[wall],100);
 tick(m,20,{z:1,sprint:true});tick(m,1,{z:1,dash:true});tick(m,40,{z:1,sprint:true});
 near(m.position.z,wall.z-wall.depth/2-PLAYER_RADIUS);
});
test('jump onto platform and walk off, landing on ground',()=>{
 const step={x:0,z:-9,width:4,depth:3,bottom:0,height:.55,kind:'step'};
 const m=new Movement(BALANCED,[step],100);
 tick(m,1,{jump:true,z:1});tick(m,22,{z:1});tick(m,80);
 near(m.position.y,step.height);assert.ok(m.grounded);
 tick(m,90,{x:1});tick(m,60);near(m.position.y,0);
});
test('jump cannot pass through underside of raised box',()=>{
 const box={x:0,z:-12,width:4,depth:4,bottom:2.15,height:.5,kind:'step'};
 const m=new Movement(BALANCED,[box],100);
 tick(m,1,{jump:true});tick(m,12);
 assert.ok(m.position.y<=2.15-1.72+1e-6);tick(m,90);near(m.position.y,0);
});
test('course edges, reset and interpolation',()=>{
 const m=new Movement(BALANCED,[],14);
 tick(m,120,{z:1,sprint:true});tick(m,120,{z:1,sprint:true});near(m.position.z,14-PLAYER_RADIUS);
 tick(m,1,{reset:true});assert.deepEqual(m.position,SPAWN);assert.deepEqual(m.sample(.5),SPAWN);
 tick(m,1,{x:1});near(m.sample(.5).x,m.position.x/2);
});
test('light and heavy profiles and knockback resistance differ',()=>{
 const light=new Movement(LIGHT,[],100),heavy=new Movement(HEAVY,[],100);
 tick(light,60,{z:1});tick(heavy,60,{z:1});assert.ok(light.position.z>heavy.position.z);
 light.applyKnockback(20,0);heavy.applyKnockback(20,0);assert.ok(light.velocity.x>heavy.velocity.x);
});

test('turn speed differs by movement profile',()=>{
 const light=new Movement(LIGHT,[],100),heavy=new Movement(HEAVY,[],100);
 tick(light,1,{x:1});tick(heavy,1,{x:1});
 assert.ok(light.facing>heavy.facing);
});
test('heightfield ledges block walk, sprint and diagonal dash without blocking a small step',()=>{
 for(const input of [{z:1},{z:1,sprint:true},{z:1,x:1,dash:true}]){
   const m=new Movement(LIGHT,[],26,(_,z)=>z>=-11?3:0)
   tick(m,36,input)
   assert.ok(m.position.z < -11);near(m.position.y,0)
 }
 const small=new Movement(BALANCED,[],26,(_,z)=>z>=-11?.25:0)
 tick(small,36,{z:1});near(small.position.y,.25)
})
test('jump clears a one metre ledge and lands on top',()=>{
 const m=new Movement(BALANCED,[],26,(_,z)=>z>=-10?1:0)
 tick(m,1,{z:1,jump:true});tick(m,60,{z:1})
 assert.ok(m.position.z>-10 && m.grounded);near(m.position.y,1)
})
