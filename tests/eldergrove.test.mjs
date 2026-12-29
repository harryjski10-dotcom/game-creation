import {test} from 'node:test';
import assert from 'node:assert/strict';
import {grove,sites,radius,bridges,channel,clearings,discoveries,inland,placeName,trail} from '../src/gameplay/eldergrove.ts';
import {Movement,HEAVY} from '../src/gameplay/movement.ts';
const world=grove();
test('same seed reproduces terrain and props, alternate seed changes terrain',()=>{
 const copy=grove();
 assert.deepEqual(world.heights,copy.heights);
 assert.deepEqual(world.props,copy.props);
 assert.notDeepEqual(world.heights,grove(55).heights);
});
test('all crossings support a heavy sprint and the river blocks travel elsewhere',()=>{
 for(const x of [...bridges,18]){
  const m=new Movement(HEAVY,world.props,radius,world.floor);
  m.position.x=x;m.position.z=channel(x)-10;
  for(let i=0;i<175;i++)m.update(1/60,{x:0,z:1,sprint:true,jump:false,dash:false});
  if(x===18)assert.ok(m.position.z<channel(x)-3.9);
  else {assert.ok(m.position.z>channel(x)+8);assert.equal(m.position.y,world.floor(x,m.position.z));}
 }
});
test('flood fill from spawn reaches every landmark approach with player clearance',()=>{
 const key=(x,z)=>(z+150)*301+x+150;
 const map=new Uint8Array(301*301);
 for(const o of world.props){
   const w=o.width/2+.45,d=o.depth/2+.45;
   for(let x=Math.ceil(o.x-w);x<=o.x+w;x++)for(let z=Math.ceil(o.z-d);z<=o.z+d;z++)
    if(Math.abs(x)<=150&&Math.abs(z)<=150)map[key(x,z)]=1;
 }
 const queue=[[0,-12]];map[key(0,-12)]=2;
 for(const [x,z] of queue)for(const [a,b] of [[x+1,z],[x-1,z],[x,z+1],[x,z-1]]){
   if(Math.max(Math.abs(a),Math.abs(b))>=150||map[key(a,b)]!==0)continue;
   if(Math.abs(world.floor(a,b)-world.floor(x,z))>.4)continue;
   map[key(a,b)]=2;queue.push([a,b]);
 }
 for(const [x,z] of queue)assert.ok(inland(x,z),'mountain boundary leaked');
 for(const s of [...sites,...clearings,...discoveries])assert.equal(map[key(s.x,s.z-2)],2,JSON.stringify(s));
});
test('the chapel has a traversable north exit',()=>{
 const m=new Movement(HEAVY,world.props,radius,world.floor);
 for(let i=0;i<420;i++)m.update(1/60,{x:0,z:1,sprint:true,jump:false,dash:false});
 assert.ok(m.position.z>40);
});
test('planned landmark counts and mountain relief',()=>{
 const count=type=>world.props.filter(o=>o.style===type).length;
 assert.equal(count('chest'),18);
 assert.equal(count('shrine'),4);
 assert.equal(count('merchant'),2);
 assert.equal(count('fountain'),3);
 assert.equal(count('forge'),2);
 assert.ok(Math.max(...world.heights)>10);
 assert.ok(!inland(146,146));
 for(let z=-149;z<150;z++)for(let x=-149;x<150;x++){
   if(Math.abs(z-channel(x))<6)continue;
   const h=world.ground(x,z);
   assert.ok(Math.abs(h-world.ground(x+1,z))<.521);
   assert.ok(Math.abs(h-world.ground(x,z+1))<.521);
 }
});
test('no gaps through the new mountain rim and all water segments covered',()=>{
 for(let i=0;i<720;i++){
   const a=i*Math.PI/360;
   const edge=world.props.some(o=>o.style==='cliff' &&
     Math.abs(o.x*Math.sin(a)-o.z*Math.cos(a))<o.width/2 &&
     o.x*Math.cos(a)+o.z*Math.sin(a)>0);
   assert.ok(edge);
 }
 for(let x=-149.5;x<150;x++){
   if(bridges.some(b=>Math.abs(x-b)<=2.5))continue;
   assert.ok(world.props.some(o=>o.style==='water'&&o.x===x&&Math.abs(o.z-channel(x))<o.depth/2));
 }
});
test('secret sites have named arrivals, a chest and space off the beaten path',()=>{
 for(const {x,z} of discoveries){
   assert.notEqual(placeName(x,z-2),'Eldergrove');
   assert.ok(trail(x,z)>3);
   assert.ok(world.props.some(p=>p.style==='chest'&&p.x===x&&p.z===z));
 }
});
test('north road and side crossings rest on the same deck as the player',()=>{
 for(const b of bridges)for(let z=-4;z<=4;z+=.25){
   assert.equal(world.floor(b,channel(b)+z),0);
   assert.ok(trail(b,channel(b)+z)<1.5);
 }
});
