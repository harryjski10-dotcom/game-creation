import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Movement,HEAVY} from '../src/gameplay/movement.ts'
import {presets,kitFor,course,bank} from '../src/gameplay/movement-lab.ts'
const step=(m,n,i={})=>{while(n--)m.update(1/60,{x:0,z:0,dash:false,sprint:false,jump:false,...i})}
function start(name,x=0,z=0,boxes=[],floor=()=>0){
 const m=new Movement(HEAVY,boxes,150,floor);m.setKit(kitFor(name));m.position={x,y:floor(x,z),z};return m
}
test('preset edits are independent and disabled mechanics stay off',()=>{
 const m=start('Ironclad');m.profile.speed=13;assert.equal(kitFor('Ironclad').profile.speed,5.8)
 Object.assign(m.traversal.kit.features,{dash:false,sprint:false,jump:false})
 step(m,1,{dash:true,jump:true,sprint:true});assert.equal(m.cooldown,0);assert.equal(m.position.y,0)
})
test('extra jump only once until landing',()=>{
 const m=start('Acrobat');step(m,1,{jump:true});step(m,20);step(m,1,{jump:true});assert.ok(m.velocity.y>9)
 step(m,15);const v=m.velocity.y;step(m,1,{jump:true});assert.ok(m.velocity.y<v)
 step(m,80);assert.ok(m.grounded)
})
test('wall glide caps descent and kick moves away from the wall',()=>{
 const m=start('Wall runner',48,-62,course);step(m,1,{jump:true});step(m,34,{x:1})
 assert.ok(m.traversal.glide);assert.ok(m.velocity.y>=-2)
 step(m,1,{jump:true,x:1});assert.ok(m.velocity.x<-5&&m.velocity.y>8)
})
test('slope accelerates downhill, ice coasts and drifting lets the board retain speed',()=>{
 const m=start('Runner',40,-61.5,[],bank);step(m,20,{slide:true});assert.ok(m.velocity.z>2)
 const ice=start('Frost skate');step(ice,65,{z:1});step(ice,20);assert.ok(ice.velocity.z>6)
 const b=start('Rune board');step(b,45,{z:1});step(b,12,{x:1,slide:true});assert.ok(b.velocity.z>8&&b.velocity.x>0)
})
test('roll ends, hard landing compresses and rebound can be cancelled',()=>{
 const m=start('Tumbler');step(m,1,{dash:true});assert.ok(m.dashRemaining>.25);step(m,24);assert.equal(m.dashRemaining,0)
 for(const name of ['Juggernaut','Springfoot']){
  const p=start(name);step(p,1,{jump:true});step(p,52)
  if(name==='Juggernaut')assert.ok(p.traversal.landing>0)
  else{assert.ok(p.velocity.y>0);step(p,90,{slide:true});assert.ok(p.grounded)}
 }
})
test('levitation expires and slow fall is released',()=>{
 const m=start('Levitation');step(m,1,{jump:true});step(m,60,{heldJump:true});assert.ok(m.position.y>3)
 step(m,40,{heldJump:true});assert.equal(m.velocity.y,-1.5);step(m,90);assert.ok(m.grounded)
})
test('preset simulation benchmark with mixed input',()=>{
 const times=[]
 for(const k of Object.keys(presets)){
  const m=start(k,48,-69,course,bank)
  const t=performance.now()
  for(let j=0;j<3600;j++)step(m,1,{x:Math.sin(j*.02),z:Math.cos(j*.02),dash:j%150===0,jump:j%55===0,heldJump:j%55<40,slide:j%120<45})
  times.push(performance.now()-t);assert.ok(Number.isFinite(m.position.x+m.position.y+m.position.z))
 }
 console.log('ticks',times.length*3600,'total ms',times.reduce((a,b)=>a+b,0).toFixed(2))
})
test('every preset launches on level ground, rolls and dashes independently',()=>{
 for(const name of Object.keys(presets)){
  const m=start(name);step(m,1,{slide:true});assert.ok(m.velocity.z>6,name)
  step(m,1,{roll:true});assert.ok(m.rolling,name)
  step(m,100);step(m,1,{dash:true});assert.ok(!m.rolling&&m.dashRemaining>0,name)
 }
})
test('run along the wall before separately kicking away',()=>{
 const m=start('Wall runner',49.06,-65,course)
 step(m,1,{jump:true});step(m,25,{x:1,z:1})
 assert.ok(m.traversal.running&&m.position.z>-62)
 step(m,1,{jump:true,x:1,z:1});assert.ok(!m.traversal.running&&m.velocity.x<-6&&m.velocity.y>7)
})
test('carving charges a speed burst on release',()=>{
 const m=start('Rune board');step(m,50,{z:1});step(m,22,{x:1,slide:true})
 const speed=()=>Math.hypot(m.velocity.x,m.velocity.z),before=speed()
 step(m,12);assert.ok(speed()>before+4)
})
