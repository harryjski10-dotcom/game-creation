import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
import {Vector3} from '@babylonjs/core/Maths/math.vector.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const load=name=>host.ssrLoadModule('/src/'+name+'.ts')
const {Magic}=await load('gameplay/magic'),{Swarm}=await load('gameplay/swarm')
const {createExpansionRig}=await load('rendering/expansion-rig'),{magicView}=await load('rendering/magic-view')
const {Combat}=await load('gameplay/combat'),{Movement}=await load('gameplay/movement')
const {characterKit}=await load('gameplay/characters'),{configureSilhouettes,registerSilhouette}=await load('rendering/outlines')
const p={x:0,y:0,z:0},dt=1/60
const spawn=(s,x,z)=>{assert.ok(s.spawn('Barkbound',x,z));return s.actors.at(-1)}
test('Cinder Ring hits enemies only when the front reaches them, once, and respects walls',()=>{
 const m=new Magic(),s=new Swarm(()=>0,[],()=>true,()=>.5),a=spawn(s,0,1.9),b=spawn(s,0,4),wall=spawn(s,3,0),ally=spawn(s,-3,0)
 ally.friendly=1;s.lineClear=(from,to)=>to.x<2
 m.owned.add('universal.U003');const hits=[]
 for(let i=0;i<40;i++)m.step(dt,i*dt,p,s,(target,amount)=>hits.push({target,amount,i}))
 assert.deepEqual(hits.map(h=>h.target),[a,b])
 assert.ok(hits[0].i>=7&&hits[1].i>hits[0].i);assert.ok(hits.every(h=>h.amount>30))
 assert.ok(!hits.some(h=>h.target===wall||h.target===ally))
})
test('Crystal Seed grows visibly before impact; only hostile visible targets freeze',()=>{
 const m=new Magic(),s=new Swarm(()=>0,[],()=>true,()=>.5),a=spawn(s,0,7),b=spawn(s,0,9.3),wall=spawn(s,2.2,7),ally=spawn(s,-2.2,7)
 ally.friendly=1;s.lineClear=(from,to)=>from.z<2||to.x<1
 m.owned.add('universal.U018');const hits=[]
 for(let i=0;i<40;i++)m.step(dt,i*dt,p,s,target=>hits.push(target))
 assert.equal(hits.length,0);assert.ok(m.sparks.some(v=>v.shape==='crystalSeed'))
 for(let i=40;i<51;i++)m.step(dt,i*dt,p,s,target=>hits.push(target))
 assert.deepEqual(hits,[a,b]);assert.equal(a.freeze,1.05);assert.equal(b.freeze,1.05);assert.ok(!wall.freeze&&!ally.freeze)
 assert.ok(m.sparks.some(v=>v.shape==='crystalBurst'))
 m.clearTransient();assert.equal(m.sparks.length,0)
})
test('elemental effect geometry is finite and reused and the Embermage authored meshes remain finite in both modes',()=>{
 const engine=new NullEngine(),scene=new Scene(engine)
 try{
  const m=new Magic(),view=magicView(scene,[])
  for(const shape of ['emberWave','crystalSeed','crystalBurst'])m.sparks.push({...p,shape,colour:'#86eaff',r:3,life:.25,total:.5})
  view(m,1,true,p,false)
  const count=scene.meshes.length
  for(let i=0;i<120;i++)view(m,i/60,true,p,false)
  assert.equal(scene.meshes.length,count)
  const rig=createExpansionRig(scene,'Embermage'),c=new Combat(),move=new Movement()
  c.selectCharacter('Embermage');move.setKit(characterKit('Embermage'))
  const hair=rig.root.getChildMeshes().find(m=>m.name.endsWith('sculpted swept hair')),crown=rig.root.getChildMeshes().find(m=>m.name.endsWith('forged flame crown'))
  for(const mesh of [hair,crown,...['firefront','seedstone','icefragment'].map(name=>scene.getMeshByName(name))]){
   assert.ok(mesh);const v=mesh.getVerticesData('position'),ix=mesh.getIndices()
   assert.ok(v.length>=90&&v.every(Number.isFinite));assert.ok(ix.length%3===0&&ix.every(i=>i>=0&&i<v.length/3))
  }
  registerSilhouette(scene,hair,'hero');registerSilhouette(scene,crown,'hero')
  for(const mode of ['Smooth','Retro']){
   configureSilhouettes(scene,mode,'Normal')
   assert.ok(hair.renderOutline&&hair.outlineColor.r<.07&&crown.outlineColor.r<.07)
   for(let beat=0;beat<5;beat++){
    c.combo=beat
    for(const t of [-1,c.spec.attackHit,c.spec.attackEnd]){
     c.swingTime=t;rig.update(move,dt,false,c)
     assert.ok(hair.computeWorldMatrix(true).m.every(Number.isFinite))
     const staff=rig.root.getChildTransformNodes().find(n=>n.name.endsWith(' staff'))
     const axis=Vector3.TransformNormal(Vector3.Up(),staff.computeWorldMatrix(true)).normalize()
     assert.ok(t===c.spec.attackHit?axis.z>.55:axis.y>.89)
    }
   }
  }
  c.swingTime=-1
  const palm=rig.root.getChildTransformNodes().filter(n=>n.name.endsWith(' shoulder'))[0]
  rig.update(move,dt,true,c);const idle=palm.rotation.x
  c.magic.sparks.push({...p,shape:'crystalSeed',colour:'#86eaff',r:2.9,total:.78,life:.55})
  rig.update(move,dt,false,c);assert.ok(palm.rotation.x<idle-.25)
 }finally{scene.dispose();engine.dispose()}
})

test('reference-driven Embermage uses valid sculpt surfaces, UVs and animated joint attachments',()=>{
 const engine=new NullEngine(),scene=new Scene(engine)
 try{
  const rig=createExpansionRig(scene,'Embermage'),c=new Combat(),move=new Movement()
  c.selectCharacter('Embermage');move.setKit(characterKit('Embermage'))
  const models=rig.root.getChildMeshes().filter(m=>m.metadata?.sculptOutline)
  assert.equal(models.length,39);assert.ok(models.every(m=>m.parent))
  assert.ok(!rig.root.getChildMeshes().some(m=>m.name.endsWith('fitted vest')))
  const triangleCount=models.reduce((n,m)=>n+m.getIndices().length/3,0)
  assert.ok(triangleCount>35000&&triangleCount<50000)
  for(const m of models){
   const pos=m.getVerticesData('position'),uv=m.getVerticesData('uv'),normal=m.getVerticesData('normal'),ix=m.getIndices()
   assert.ok(pos.every(Number.isFinite)&&normal.every(Number.isFinite))
   assert.equal(uv.length,pos.length/3*2)
   assert.ok(uv.every(x=>x>=0&&x<=1)&&ix.every(i=>i<pos.length/3&&i>=0))
  }
  const head=models.find(m=>m.name.endsWith('sculpted swept hair'))
  const palm=models.find(m=>m.name.endsWith('articulated palm L'))
  rig.update(move,dt,true,c)
  const idle=palm.computeWorldMatrix(true).getTranslation().clone(),origin=head.computeWorldMatrix(true).getTranslation()
  c.swingTime=c.spec.attackHit;rig.update(move,dt,false,c)
  assert.ok(Vector3.Distance(idle,palm.computeWorldMatrix(true).getTranslation())>.05)
  assert.ok(origin.y>1.3&&origin.y<1.7)
  assert.ok(models.every(m=>m.computeWorldMatrix(true).m.every(Number.isFinite)))
 }finally{scene.dispose();engine.dispose()}
})
