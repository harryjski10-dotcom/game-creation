import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',optimizeDeps:{noDiscovery:true}})
after(()=>host.close())
const load=id=>host.ssrLoadModule('/src/'+id+'.ts')
test('Runesmith switches distinct wrist-mounted builds without swapping cooldowns or forcing a sword into a slam',async()=>{
 const {Combat}=await load('gameplay/combat'),{Movement}=await load('gameplay/movement')
 const {createSealRig}=await load('rendering/seal-rig'),{skyProbe}=await load('rendering/surfaces')
 const engine=new NullEngine(),scene=new Scene(engine)
 try{
  skyProbe(scene)
  const rig=createSealRig(scene,'Runesmith'),c=new Combat(),m=new Movement(undefined,[],200)
  c.selectCharacter('Runesmith');c.reset();c.run.mastery=110000;c.signature.cooldown=11
  const node=name=>scene.getTransformNodeByName('Runesmith '+name)
  const heads=['forged head','longsword','axe edge','spear','right hammer','greatsword','siege maul','worldbreaker'].map(node)
  for(const [i,level] of [1,3,5,8,12,16,20,25].entries()){
   if(i){
    c.run.level=level-1;assert.ok(!c.forge(i))
    c.run.level++;assert.ok(c.forge(i))
    assert.equal(c.signature.cooldown,11)
    assert.ok(!c.forge(0))
    c.forgeTime=0
   }
   c.combo=0
   assert.equal(c.heavy,[0,6,7].includes(i))
   for(const t of [-1,0,c.spec.attackHit,.41]){
    c.swingTime=t;rig.update(m,1/60,true,c)
    assert.deepEqual(heads.map(n=>n.isEnabled()),heads.map((_,j)=>j===i))
    assert.equal(node('left hammer').isEnabled(),i===4)
    const tip=node('impact tip').computeWorldMatrix(true).getTranslation()
    assert.ok(Number.isFinite(tip.x+tip.y+tip.z))
    assert.ok(heads[i].getChildMeshes().length>=2)
   }
  }
 }finally{engine.dispose()}
})
