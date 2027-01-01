import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
test.after(()=>host.close())
const {Boss,moveList,crystalSites}=await host.ssrLoadModule('/src/gameplay/boss.ts')
const p={x:0,y:0,z:0},ground=()=>0
function step(b,seconds=4,pos=p,hit=()=>{}){for(let i=0;i<seconds*60;i++)b.step(1/60,pos,ground,hit)}
test('boss phases cannot be skipped, emergence and transformations are invulnerable and defeat resolves',()=>{
 for(const kind of ['sentinel','beast']){
  const b=new Boss(kind,p);b.ai=false;assert.equal(b.damage(100),0);step(b)
  b.damage(10000);assert.equal(b.phase,2);assert.equal(b.damage(100),0);step(b)
  b.damage(10000);if(kind==='beast'){assert.equal(b.phase,3);step(b);b.damage(10000)}
  assert.equal(b.hp,0);assert.equal(b.move,'defeat');step(b);assert.ok(b.finished)
 }
})
test('boss attack telegraphs before damage, hit once, and grants recovery window',()=>{
 const b=new Boss('sentinel',p);let hits=0;const player={x:0,y:0,z:3}
 for(let i=0;i<600&&b.move!=='stuck';i++){
  if(b.warning)assert.equal(hits,0)
  b.step(1/60,player,ground,()=>hits++)
 }
 assert.equal(hits,1);assert.equal(b.move,'stuck')
 const hp=b.hp;b.damage(10);assert.equal(hp-b.hp,14)
})
test('all animations and phase poses produce finite scene transforms',async()=>{
 const engine=new NullEngine(),scene=new Scene(engine)
 try{
  for(const kind of ['sentinel','beast']){
   const m=await host.ssrLoadModule('/src/rendering/'+kind+'.ts'),rig=m[kind](scene)
   let triangles=0
   for(const mesh of rig.root.getChildMeshes()){
    const pos=mesh.getVerticesData('position'),norm=mesh.getVerticesData('normal'),colors=mesh.getVerticesData('color'),ix=mesh.getIndices()
    assert.ok(pos?.length&&norm?.length===pos.length&&ix?.length)
    assert.ok(pos.every(Number.isFinite)&&norm.every(Number.isFinite))
    if(colors)assert.ok(colors.every(Number.isFinite))
    assert.ok(ix.every(n=>Number.isInteger(n)&&n>=0&&n<pos.length/3))
    triangles+=ix.length/3
   }
   assert.ok(triangles>1000&&triangles<100000,'bounded detailed model geometry')
   console.log(kind,'triangles',triangles,'meshes',rig.root.getChildMeshes().length)
   for(const phase of Array.from({length:kind==='sentinel'?2:3},(_,i)=>i+1))
    for(const move of ['emerge','idle',...moveList(kind),'stuck','transform','defeat'])
     for(const t of [0,.23,.55,.8,1]){
      rig.pose(move,t,phase,phase*15+t,move==='idle')
      for(const node of rig.root.getChildTransformNodes())assert.ok([...node.position.asArray(),...node.rotation.asArray(),...node.scaling.asArray(),...(node.rotationQuaternion?.asArray()??[])].every(Number.isFinite))
     }
  }
  assert.ok(scene.meshes.length>20)
 }finally{scene.dispose();engine.dispose()}
})
test('boss workshop gate traversal preserves relics, runs actual abilities, healing and exit',async()=>{
 const engine=new NullEngine()
 try{
  const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
  const {north,exitZ}=await host.ssrLoadModule('/src/gameplay/gates.ts')
  const g=createMovementScene(engine,false,true),c=g.combat,m=()=>g.movement
  const idle={x:0,z:0,jump:false,dash:false,sprint:false}
  const tick=(n)=>{for(let i=0;i<n;i++)g.update(1/60,idle)}
  g.startMini(500);assert.ok(g.boss);assert.equal(g.cinematic.kind,'sentinel');const frozen={...m().position};for(let i=0;i<60;i++)g.update(1/60,{...idle,z:1,attack:true});assert.deepEqual(m().position,frozen);assert.equal(c.hp,300);assert.ok(g.cinematic.sample.blend>.9);g.render(1,1/60);tick(180);assert.equal(g.cinematic.active,false);assert.ok(g.swarmCount<=2)
  g.render(1,1/60)
  assert.equal(g.scene.activeCamera.fov,.88,'reset cinematic lens')
  c.magic.owned.add('universal.fireball');c.hp=0;g.visitBossGate(1000,300);assert.equal(c.hp,300);g.unlockBossGate();assert.equal(g.cinematic.kind,'threshold');tick(150);assert.equal(g.cinematic.active,false)
  assert.equal(g.gates.stage,'open');m().position={x:0,y:0,z:north+.1};m().previous={x:0,y:0,z:north-.1}
  // Movement updates previous itself; cross naturally from just south.
  m().position.z=north-.2;for(let i=0;i<40&&!g.gates.inside;i++)g.update(1/60,{...idle,z:1})
  assert.equal(g.gates.stage,'arena');assert.equal(g.boss.kind,'beast');assert.equal(g.cinematic.kind,'beast');assert.equal(c.hp,300);assert.ok(c.magic.owned.has('universal.fireball'));assert.equal(g.swarmCount,0)
  const floor=g.scene.meshes.find(m=>m.name==='paving'&&m.material?.albedoTexture)
  assert.ok(floor)
  const texture=floor.material.albedoTexture
  assert.equal(texture.wrapU,1,'tile across negative X')
  assert.equal(texture.wrapV,1,'tile across negative Z')
  c.invincible=true;g.boss.ai=false;tick(240)
  m().position={x:0,y:0,z:-2};const hp=g.boss.hp;tick(180);assert.ok(g.boss.hp<hp,'ability/sword damage reaches boss')
  c.hp=200;const crystal=crystalSites[0];m().position={...crystal,y:0};tick(10);assert.equal(c.hp,225);tick(10);assert.equal(c.hp,225)
  for(let i=0;i<3;i++){g.boss.damage(1e6);tick(g.boss.move==='transform'?360:240)}
  assert.ok(g.boss.finished);assert.equal(g.cinematic.kind,'victory');tick(150);assert.equal(g.cinematic.active,false);assert.equal(g.gates.stage,'exit')
  m().position={x:0,y:0,z:exitZ-.2};for(let i=0;i<40&&g.gates.stage!=='complete';i++)g.update(1/60,{...idle,z:1})
  assert.equal(g.gates.stage,'complete');g.render(1,1/60);g.scene.dispose()
 }finally{engine.dispose()}
})

test('cinematics are deterministic, ease camera, support skipping and reduced motion',async()=>{
 const {BossCinematic}=await host.ssrLoadModule('/src/gameplay/boss-cinematic.ts')
 const d=new BossCinematic()
 for(const kind of ['sentinel','threshold','beast','victory']){
  d.start(kind,{x:400,y:0,z:3});assert.equal(d.sample.blend,0)
  d.step(.5);assert.ok(d.sample.blend>.99);assert.ok(d.sample.position.x>350)
  d.step(10);assert.equal(d.active,false);assert.equal(d.sample,undefined)
  d.start(kind,{x:0,y:0,z:0},true);assert.equal(d.active,false)
  d.start(kind,{x:0,y:0,z:0});d.stop();assert.equal(d.active,false)
 }
})

test('director stages distinct cuts, delays titles and eases back into play',async()=>{
 const {BossCinematic}=await host.ssrLoadModule('/src/gameplay/boss-cinematic.ts')
 for(const [kind,count] of Object.entries({sentinel:3,threshold:3,beast:3,victory:2})){
  const d=new BossCinematic(),cuts=new Set(),lenses=new Set()
  d.start(kind,{x:0,y:0,z:0})
  let last
  for(let i=0;i<240&&d.active;i++){
   const s=d.sample
   assert.equal(Boolean(s.title),s.cut===count-1)
   assert.ok(s.fov>.5&&s.fov<1)
   cuts.add(s.cut);lenses.add(s.fov)
   last=s;d.step(1/60)
  }
  assert.equal(cuts.size,count);assert.ok(lenses.size>20)
  assert.ok(last.blend<.01);assert.equal(d.active,false)
 }
})

test('boss stride counteracts travel in stance and settles after stopping',async()=>{
 const {Stride,stepArc}=await host.ssrLoadModule('/src/rendering/boss-stride.ts')
 for(const length of [2.54,3.27]){
  const stride=new Stride(length)
  for(let tick=0;tick<=120;tick++)stride.advance(tick/60,0,length*tick/120,true)
  const z=stride.foot(false).reach
  for(let tick=1;tick<=60;tick++){
   const distance=length*tick/120
   stride.advance(2+tick/60,0,length+distance,true)
   const foot=stride.foot(false)
   assert.equal(foot.lift,0)
   assert.ok(Math.abs(z-distance-foot.reach)<1e-6)
  }
  assert.ok(stepArc(.78,length).lift>.99)
  assert.ok(Math.abs(stepArc(.999999,length).reach-stepArc(0,length).reach)<.00001)
  stride.advance(4,0,length*1.5,false)
  assert.ok(stride.weight<1e-6)
  stride.advance(0,0,0,true)
  assert.equal(stride.phase,0)
 }
})

test('both Blender head surfaces are closed with consistent winding',async()=>{
 const {default:masks}=await host.ssrLoadModule('/src/rendering/boss-masks.json')
 for(const {p,i} of [masks.oak,masks.stag]){
  const edges=new Set()
  for(let j=0;j<i.length;j+=3){
   const [a,b,c]=i.slice(j,j+3)
   for(const [u,v] of [[a,b],[b,c],[c,a]]){
    assert.ok(u!==v&&u>=0&&u<p.length/3)
    assert.ok(!edges.has(u+':'+v))
    edges.add(u+':'+v)
   }
  }
  for(const edge of edges)assert.ok(edges.has(edge.split(':').reverse().join(':')))
 }
})

test('Beast charge and leap finish braced for the recovery opening',async()=>{
 const engine=new NullEngine()
 try{
  const {beast}=await host.ssrLoadModule('/src/rendering/beast.ts')
  const scene=new Scene(engine),rig=beast(scene)
  const neck=scene.getTransformNodeByName('Briar mane')
  const body=scene.getTransformNodeByName('Cedar heartwood')
  for(const move of ['charge','leap']){
   rig.pose(move,1,1,3,false)
   const pitch=neck.rotation.x,y=body.position.y
   rig.pose('stuck',0,1,3,false)
   assert.ok(Math.abs(neck.rotation.x-pitch)<.08)
   assert.ok(Math.abs(body.position.y-y)<.02)
  }
 }finally{engine.dispose()}
})

test('campaign boss rotations exercise every existing move and phase two starts with its own attacks',()=>{
 for(const kind of ['sentinel','beast']){
  const b=new Boss(kind,p,kind==='sentinel'?950:1800,true),player={x:0,y:0,z:3}
  const seen=new Set()
  for(let phase=1;phase<=b.phases;phase++){
   if(phase>1){b.damage(1e6);assert.equal(b.phase,phase);assert.equal(b.move,'transform')}
   const first=[]
   for(let n=0;n<60*55;n++){
    b.step(1/60,player,ground,()=>{})
    if(b.data){seen.add(b.move);if(first.at(-1)!==b.move)first.push(b.move)}
   }
   if(phase===2)assert.equal(first[0],kind==='sentinel'?'leap':'resonance')
   if(phase===3)assert.equal(first[0],'ascend')
  }
  assert.deepEqual([...seen].sort(),moveList(kind).sort())
 }
})

test('roaming Beast charge telegraph and impact stop before a blocked lane',()=>{
 for(const blocked of [true,false]){
  const b=new Boss('beast',p),player={x:0,y:0,z:16}
  b.roamingClear=(_,z)=>!blocked||z<6||z>9
  let hits=0
  for(let i=0;i<600&&b.move!=='charge';i++)b.step(1/60,player,ground,()=>hits++)
  assert.equal(b.move,'charge')
  assert.equal(b.target.z<6,blocked,'warning endpoint')
  for(let i=0;i<240&&b.move==='charge';i++)b.step(1/60,player,ground,()=>hits++)
  assert.notEqual(b.move,'charge')
  assert.equal(b.p.z<6,blocked,'actual endpoint')
  assert.equal(hits,blocked?0:1)
 }
})

test('diagonal charge radius cannot hit through thin cover beside the endpoint',async()=>{
 const {Swarm}=await host.ssrLoadModule('/src/gameplay/swarm.ts')
 const player={x:13,y:0,z:8}
 for(const blocked of [true,false]){
  const walls=blocked?[{x:12.4,z:12.4*8/13,width:.05,depth:5,height:3,bottom:0}]:[]
  const world=new Swarm(ground,walls,()=>true)
  const b=new Boss('beast',p)
  b.roamingClear=(x,z,y)=>world.free(x,z,2.28,y)
  b.chargeReachable=(a,b)=>world.chargeReachable(a,b)
  let hits=0
  for(let i=0;i<600&&b.move!=='charge';i++)b.step(1/60,player,ground,()=>hits++)
  assert.equal(b.move,'charge')
  for(let i=0;i<240&&b.move==='charge';i++)b.step(1/60,player,ground,()=>hits++)
  assert.equal(hits,blocked?0:1)
 }
})
