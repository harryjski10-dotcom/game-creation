import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
import {Vector3} from '@babylonjs/core/Maths/math.vector.js'

test('Rift Rider keeps both soles flat on their bindings through bank, braking, jump and landing',async t=>{
 const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
 t.after(()=>host.close())
 const {createExpansionRig}=await host.ssrLoadModule('/src/rendering/expansion-rig.ts')
 const {Movement}=await host.ssrLoadModule('/src/gameplay/movement.ts')
 const {characterKit}=await host.ssrLoadModule('/src/gameplay/characters.ts')
 const engine=new NullEngine(),scene=new Scene(engine)
 t.after(()=>engine.dispose())
 const rig=createExpansionRig(scene,'Rift Rider'),m=new Movement(undefined,[],200)
 m.setKit(characterKit('Rift Rider'))
 const board=scene.getTransformNodeByName('Rift Rider hoverboard')
 const boots=scene.transformNodes.filter(n=>n.name==='Rift Rider ankle')
 assert.equal(boots.length,2)
 let bank=0,height=0
 for(let i=0;i<180;i++){
  m.update(1/60,{x:Number(i>=35&&i<80),z:Number(i<35),sprint:true,jump:i===54,dash:false,aimYaw:0})
  rig.update(m,1/60,i===0)
  const inverse=board.computeWorldMatrix(true).clone().invert()
  bank=Math.max(bank,Math.abs(board.rotation.z))
  height=Math.max(height,m.position.y)
  for(const ankle of boots){
   const local=ankle.computeWorldMatrix(true).multiply(inverse)
   for(const z of [-.075,.064,.203]){
    const p=Vector3.TransformCoordinates(new Vector3(0,-.082,z),local)
    assert.ok(Math.abs(p.y-.087)<.0001&&Math.abs(p.x)<.17&&Math.abs(Math.abs(p.z)-.31)<.035,JSON.stringify(p))
   }
  }
 }
 assert.ok(bank>.025&&height>.5&&m.grounded)
})
