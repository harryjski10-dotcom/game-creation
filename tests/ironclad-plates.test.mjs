import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
after(()=>host.close())
const {createIronclad}=await host.ssrLoadModule('/src/rendering/ironclad.ts')
const {Movement}=await host.ssrLoadModule('/src/gameplay/movement.ts')
const {Combat}=await host.ssrLoadModule('/src/gameplay/combat.ts')
test('Ironclad shield and cuirass panels use all vertices without row wraps',()=>{
 const engine=new NullEngine()
 try{
  const scene=new Scene(engine)
  const rig=createIronclad(scene)
  const names=['cuirass chevron','gilded chevron','heart of the seal','seal diamond','heater face','backing','dawn star']
  const plates=rig.root.getChildMeshes().filter(m=>names.includes(m.name))
  assert.equal(plates.length,13)
  for(const mesh of plates){
   const indices=mesh.getIndices(),vertices=mesh.getTotalVertices()
   const stride=13
   assert.equal(new Set(indices).size,vertices,mesh.name)
   assert.equal(indices.length,6*(stride-1)*(vertices/stride-1))
   for(let i=0;i<indices.length;i+=3){
    const tri=Array.from(indices.slice(i,i+3))
    for(const coords of [tri.map(v=>v%stride),tri.map(v=>Math.floor(v/stride))]){
     assert.equal(Math.max(...coords)-Math.min(...coords),1,mesh.name)
    }
   }
   assert.ok(mesh.getVerticesData('normal').every(Number.isFinite))
  }
 }finally{engine.dispose()}
})

function fixture(t){
 const engine=new NullEngine(),scene=new Scene(engine)
 t.after(()=>engine.dispose())
 const rig=createIronclad(scene),move=new Movement(),combat=new Combat()
 const world=name=>scene.getTransformNodeByName(name).computeWorldMatrix(true)
 const frame=(reset=false)=>rig.update(move,1/120,reset,combat)
 return {world,frame,move,combat,feet:scene.transformNodes.filter(n=>n.name==='ankle hinge')}
}

test('guard faces the threat, retracts on impact and drives forward on bash with planted boots',t=>{
 const {world,frame,combat,feet}=fixture(t)
 assert.equal(feet.length,2)
 const pose=()=>{
  frame()
  const shield=world('heater shield')
  assert.ok(shield.m[10]>.85,'shield face turned away')
  for(const foot of feet)assert.ok(Math.abs(foot.computeWorldMatrix(true).m[13]-.076)<.005,'lost foot contact')
  return shield.getTranslation()
 }
 for(let i=0;i<=20;i++){combat.blockBlend=i/20;pose()}
 const guard=pose()
 assert.ok(Math.abs(guard.x)<.15&&guard.z>.5&&guard.y>1.15&&guard.y<1.45)
 combat.blockImpact=.115
 assert.ok(pose().z<guard.z-.04)
 combat.blockImpact=combat.blockBlend=0
 combat.shieldPose=.2
 assert.ok(pose().z>guard.z+.08)
})

test('three cuts reach in front on the gameplay contact beat and recover above ground',t=>{
 const {frame,world,combat,move}=fixture(t)
 for(const speed of [0,9.6]){
  move.velocity.z=speed
  for(const combo of [0,1,2]){
   combat.combo=combo
   combat.swingDirection=combo===1?-1:1
   combat.swingTime=-1
   for(let i=0;i<60;i++){move.position.z+=speed/120;frame(i===0);move.previous.z=move.position.z}
   const sample=time=>{
    combat.swingTime=time
    move.position.z+=speed/120
    frame()
    move.previous.z=move.position.z
    return world('impact tip').getTranslation()
   }
   const hit=combat.spec.attackHit
   const windup=sample(hit-.055)
   const point=sample(hit)
   assert.ok(point.z>1.5&&Math.abs(point.x)<.38&&point.y>.48&&point.y<1.4,JSON.stringify({speed,combo,point}))
   const follow=sample(hit+.055)
   if(combo===2)assert.ok(windup.y>follow.y+1.4)
   else assert.ok((windup.x-follow.x)*combat.swingDirection>1.5)
   for(let i=0;i<=60;i++)assert.ok(sample(combat.spec.attackEnd*i/60).y>.05,'blade below terrain')
  }
 }
})
