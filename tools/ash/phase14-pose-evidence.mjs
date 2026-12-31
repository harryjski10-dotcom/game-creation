// Compare actual authored texture data and rig joint transforms with the prior
// committed source. No browser or GPU; no substitute visual rendered frames.
// Run: node tools/ash/phase14-pose-evidence.mjs BASE_COMMIT OUTPUT_DIRECTORY
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
import {execFileSync} from 'node:child_process'
import {writeFile,mkdir,rm} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
const base=process.argv[2],out=resolve(process.argv[3]??'/tmp/ash-phase14-evidence')
if(!base||!(/^[a-f0-9]{7,40}$/.test(base)))throw Error('Pass the verified baseline commit SHA')
await mkdir(out,{recursive:true})
const temp=['src/rendering/.phase14-baseline-ironclad.ts','src/rendering/.phase14-baseline-surfaces.ts']
const sources=['src/rendering/ironclad.ts','src/rendering/surfaces.ts']
for(let i=0;i<temp.length;i++)await writeFile(temp[i],execFileSync('git',['show',base+':'+sources[i]],{encoding:'utf8'}),{flag:'wx'})
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
try{
 const old=await host.ssrLoadModule('/'+temp[0]),oldMat=await host.ssrLoadModule('/'+temp[1])
 const now=await host.ssrLoadModule('/'+sources[0]),newMat=await host.ssrLoadModule('/'+sources[1])
 const {Movement}=await host.ssrLoadModule('/src/gameplay/movement.ts'),{Combat}=await host.ssrLoadModule('/src/gameplay/combat.ts')
 const round=v=>Math.round(v*10000)/10000
 const versions=[]
 for(const [label,rigModule,material] of [['before',old,oldMat],['after',now,newMat]]){
  const engine=new NullEngine(),scene=new Scene(engine),rig=rigModule.createIronclad(scene),movement=new Movement(),combat=new Combat();combat.autoAttack=false
  const shield=rig.root.getChildTransformNodes().find(n=>n.name==='shoulder'&&n.position.x<0)
  const sword=rig.root.getChildTransformNodes().find(n=>n.name==='shoulder'&&n.position.x>0)
  const shieldElbow=shield.getChildren().find(n=>n.name==='elbow')
  const pose=()=>({shieldShoulder:shield.rotation.asArray().map(round),shieldElbow:shieldElbow.rotation.asArray().map(round),swordShoulder:sword.rotation.asArray().map(round)})
  const input={x:0,z:0,sprint:false,jump:false,dash:false}
  const step=action=>{combat.step(1/60,movement,action);rig.update(movement,1/60,false,combat)}
  rig.update(movement,1/60,true,combat);const idle=pose()
  const guard=[];for(let i=0;i<30;i++){step({...input,block:true});if([0,5,14,29].includes(i))guard.push({tick:i+1,...pose()})}
  const release=[];for(let i=0;i<24;i++){step(input);if([0,5,14,23].includes(i))release.push({tick:i+1,...pose()})}
  const swing=[];for(let i=0;i<34;i++){step({...input,attack:i===0});if([0,4,9,14,20,32].includes(i))swing.push({tick:i+1,progress:round(combat.swingProgress),...pose()})}
  const meshes=rig.root.getChildMeshes(),texture=[]
  for(const scale of [2,4]){
   const data=material.detailedSurfacePixels(scale),hash=createHash('sha256').update(data.albedo).update(data.normal).digest('hex')
   await writeFile(join(out,label+'-'+scale+'x.rgba'),data.albedo)
   texture.push({scale,width:data.width,height:data.height,hash})
  }
  versions.push({label,meshes:meshes.length,triangles:Math.round(meshes.reduce((sum,m)=>sum+m.getTotalIndices()/3,0)),idle,guard,release,swing,texture})
  scene.dispose();engine.dispose()
 }
 await writeFile(join(out,'phase14-pose-evidence.json'),JSON.stringify({baseline:base,method:'Actual NullEngine joint angles and original material atlas bytes; no GPU capture',versions},null,2)+'\n')
 console.log(JSON.stringify(versions.map(v=>({label:v.label,meshes:v.meshes,triangles:v.triangles,guard:v.guard.at(-1),release:v.release.at(-1),textures:v.texture})),null,2))
}finally{await host.close();for(const file of temp)await rm(file,{force:true})}
