import {test} from 'node:test';
import assert from 'node:assert/strict';
import {grove,sites,radius,bridges,channel,clearings,discoveries,inland,placeName,trail,districts,relicSite} from '../src/gameplay/eldergrove.ts';
import {Movement,HEAVY} from '../src/gameplay/movement.ts';
const world=grove();
test('same seed reproduces terrain and props, alternate seed changes terrain',()=>{
 const copy=grove();
 assert.deepEqual(world.heights,copy.heights);
 assert.deepEqual(world.props,copy.props);
 assert.notDeepEqual(world.heights,grove(55).heights);
});
test('bridges and riverbed support a heavy sprint',()=>{
 for(const x of [...bridges,18]){
  const m=new Movement(HEAVY,world.colliders,radius,world.floor);
  m.position.x=x;m.position.z=channel(x)-10;
  for(let i=0;i<175;i++)m.update(1/60,{x:0,z:1,sprint:true,jump:false,dash:false});
  assert.ok(m.position.z>channel(x)+8);assert.equal(m.position.y,world.floor(x,m.position.z));
 }
});
test('flood fill from spawn reaches every landmark approach with player clearance',()=>{
 const key=(x,z)=>(z+150)*301+x+150;
 const map=new Uint8Array(301*301);
 for(const o of world.colliders){
   if(o.bottom>world.floor(o.x,o.z)+1.9)continue;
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
 for(const s of [...sites,...clearings,...discoveries,...districts])assert.equal(map[key(s.x,s.z-2)],2,JSON.stringify(s));
});
test('the chapel has a traversable north exit',()=>{
 const m=new Movement(HEAVY,world.colliders,radius,world.floor);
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
test('no gaps through the mountain rim or invisible water wall',()=>{
 for(let i=0;i<720;i++){
   const a=i*Math.PI/360;
   const edge=world.props.some(o=>o.style==='cliff' &&
     Math.abs(o.x*Math.sin(a)-o.z*Math.cos(a))<o.width/2 &&
     o.x*Math.cos(a)+o.z*Math.sin(a)>0);
   assert.ok(edge);
 }
 assert.ok(!world.props.some(o=>o.style==='water'));
 for(let x=-149.5;x<150;x++){
   if(bridges.some(b=>Math.abs(x-b)<=2.5))continue;
   assert.ok(world.floor(x,channel(x))<-.35);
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

test('authored districts connect to roads; visible new buildings, paving and open arches have correct collision',()=>{
 assert.equal(world.props.filter(p=>p.style==='lodge').length,6)
 assert.equal(world.props.filter(p=>p.style==='ruined-arch').length,3)
 assert.equal(world.props.filter(p=>p.style==='paving').length,5)
 assert.ok(world.props.some(p=>p.style==='relic-plinth'&&p.x===relicSite.x&&p.z===relicSite.z))
 for(const d of districts)assert.ok(trail(d.x,d.z)<1.5)
 for(const p of world.props.filter(p=>p.style==='ruined-arch')){
  assert.equal(world.colliders.filter(o=>o.style==='ruined-arch'&&Math.abs(o.x-p.x)<p.width/2&&o.z===p.z).length,2)
  assert.ok(!world.colliders.some(o=>o.style==='ruined-arch'&&o.x===p.x&&o.z===p.z))
 }
 assert.ok(!world.colliders.some(o=>o.style==='paving'))
})

test('204 ordinary walking crossings exit Blackwater on both banks without jumps or dash',async()=>{
 const {waterDepth,wadingSpeed,submergedDepth,waterLevel}=await import('../src/gameplay/eldergrove.ts')
 let crossings=0
 for(let x=-110;x<=110;x+=2)for(const sign of [-1,1]){
  if(bridges.some(b=>Math.abs(x-b)<3.4))continue
  const z=channel(x)-sign*7.2,m=new Movement(HEAVY,world.colliders,radius,world.floor)
  m.position={x,y:world.floor(x,z),z};m.previous={...m.position}
  let peak=0
  for(let i=0;i<300;i++){
   const p=m.position,d=waterDepth(world.floor,p.x,p.z);peak=Math.max(peak,d)
   m.update(1/60,{x:0,z:sign,sprint:false,jump:false,dash:false},wadingSpeed(d))
   if((m.position.z-channel(x))*sign>=7)break
  }
  assert.ok((m.position.z-channel(x))*sign>=7,'blocked crossing '+x+' '+sign)
  assert.ok(peak>.4&&peak<=.59)
  assert.equal(waterDepth(world.floor,m.position.x,m.position.z),0)
  crossings++
 }
 assert.equal(crossings,204)
 assert.equal(submergedDepth(world.floor,18,waterLevel+1,channel(18)),0)
 assert.equal(wadingSpeed(.25),1)
 assert.ok(wadingSpeed(.58)>.85&&wadingSpeed(.58)<.9)
})
