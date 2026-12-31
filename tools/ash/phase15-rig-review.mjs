// Export actual new character mesh geometry to the existing offline Blender
// review tool; original PBR base atlas and UVs, approximate studio lighting.
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Scene} from '@babylonjs/core/scene.js'
import {Vector3} from '@babylonjs/core/Maths/math.vector.js'
import {mkdirSync,writeFileSync} from 'node:fs'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
const {createIronclad}=await host.ssrLoadModule('/src/rendering/ironclad.ts')
const {createExpansionRig}=await host.ssrLoadModule('/src/rendering/expansion-rig.ts')
const {createSealRig}=await host.ssrLoadModule('/src/rendering/seal-rig.ts')
const {createGolemRig}=await host.ssrLoadModule('/src/rendering/golem-rig.ts')
const {characterKit,playableCharacters}=await host.ssrLoadModule('/src/gameplay/characters.ts')
const {skyProbe}=await host.ssrLoadModule('/src/rendering/surfaces.ts')
const {Movement}=await host.ssrLoadModule('/src/gameplay/movement.ts')
const {Combat}=await host.ssrLoadModule('/src/gameplay/combat.ts')
const out=process.argv[2]??'/tmp/ash15-rigs'
try{
 for(const id of (process.argv.slice(3).length?process.argv.slice(3):playableCharacters.slice(1))){
  const engine=new NullEngine(),scene=new Scene(engine),dest=out+'/'+id;mkdirSync(dest,{recursive:true});skyProbe(scene)
  const rig=id==='Ironclad'?createIronclad(scene):id==='Runegolem'?createGolemRig(scene):['Gravecaller','Bloodforged','Scrapling','Rootkeeper','Runesmith','Windstrider','Frostweaver'].includes(id)?createSealRig(scene,id):createExpansionRig(scene,id),movement=new Movement(),combat=new Combat();combat.selectCharacter(id);movement.setKit(characterKit(id))
  rig.update(movement,1/60,true,combat)
  if(process.env.ASH_POSE==='guard')combat.blockBlend=1
  if(process.env.ASH_POSE==='contact'){combat.combo=Number(process.env.ASH_COMBO??1);combat.swingTime=combat.spec.attackHit}
  rig.update(movement,1/60,false,combat)
  if(process.env.ASH_POSE==='slide'){
   for(let i=0;i<30;i++){
    movement.update(1/60,{x:0,z:1,jump:false,dash:false,sprint:false,slide:true})
    rig.update(movement,1/60,false,combat)
   }
  }
  if(process.env.ASH_POSE==='grapple'&&id==='Scrapling'){
   movement.position={x:0,y:0,z:0}
   movement.grappleSurfaces=[{x:0,z:14,width:1,depth:1,bottom:0,height:9,kind:'ruin'}]
   for(let i=0;i<3;i++){
    movement.update(1/60,{x:0,z:0,jump:false,dash:false,sprint:false,grapple:true})
    rig.update(movement,1/60,false,combat)
    rig.trails(movement,false)
   }
  }
  const pose=process.env.ASH_POSE
  if(id==='Windstrider'&&pose){
   const ticks={run:19,frontflip:20,backflip:12,twist:12,tuck:36,vault:27,tempest:13}[pose]??0
   for(let i=0;i<ticks;i++){
    const input={x:Number(pose==='twist'),z:pose==='backflip'?-1:Number(['run','frontflip','tuck'].includes(pose)),sprint:pose==='run',
     jump:i===0&&['frontflip','tuck'].includes(pose)||pose==='tuck'&&i===18,dash:i===0&&(pose==='backflip'||pose==='twist'),
     ability:pose==='vault'&&!i,block:pose==='tempest',attack:pose==='tempest'&&!i}
    movement.update(1/60,input);combat.step(1/60,movement,input);rig.update(movement,1/60,false,combat)
   }
  }
  const groups={},textures={}
  for(const m of rig.root.getChildMeshes()){
   if(!m.isEnabled())continue
   const p=m.getVerticesData('position'),ix=m.getIndices(),uv=m.getVerticesData('uv'),mat=m.material,base=mat.albedoColor
   if(!p?.length||!ix?.length||!uv||!base)continue
   const world=m.computeWorldMatrix(true),d=groups[mat.name]??={position:[],indices:[],uv:[],colour:[],type:'general'},offset=d.position.length/3
   for(let i=0;i<p.length;i+=3){const v=Vector3.TransformCoordinates(new Vector3(p[i],p[i+1],p[i+2]),world);d.position.push(v.x,v.z,v.y);d.colour.push(base.r,base.g,base.b,1);d.uv.push(uv[i/3*2],uv[i/3*2+1])}
   for(let i=0;i<ix.length;i+=3)d.indices.push(offset+ix[i],offset+ix[i+2],offset+ix[i+1])
   const texture=mat.albedoTexture,raw=texture?.getInternalTexture()?._bufferView
   if(!textures[mat.name]&&raw instanceof Uint8Array&&raw.length===texture.getSize().width*texture.getSize().height*4){
    const {width,height}=texture.getSize(),filename='atlas-'+texture.uniqueId
    writeFileSync(dest+'/'+filename+'.rgba',raw);textures[mat.name]={width,height,filename:filename+'.png'}
   }
  }
  const views={Front:{position:[.85,1.16,4.2],target:[0,1.05,0],fov:.63},Rear:{position:[-1.1,1.2,-4.1],target:[0,1.05,0],fov:.63}}
  if(id==='Windstrider'){
   views.Front={position:[-1.94,1.36,3.74],target:[0,.91,0],fov:.56}
   views.Rear={position:[-1.6,1.24,-3.8],target:[0,.91,0],fov:.56}
   if(pose==='idle')views.Side={position:[4.2,1.23,.16],target:[0,.91,0],fov:.56}
   if(['run','tuck','frontflip','backflip'].includes(pose))views.Front={position:[3.5,1.16,2.1],target:[0,.94,.08],fov:.61}
   if(pose==='contact')views.Front={position:[3.7,1.36,2.24],target:[0,.95,.38],fov:.66}
   if(pose==='guard')views.Front={position:[.6,1.44,4.35],target:[0,1.10,0],fov:.61}
  }
  if(process.env.ASH_POSE==='slide')views.Front={position:[3.95,1.04,1.57],target:[0,.9,0],fov:.61}
  if(process.env.ASH_POSE==='grapple')views.Front={position:[-5.4,1.51,3.1],target:[0,1.18,1.05],fov:.62}
  writeFileSync(dest+'/geometry.json',JSON.stringify({groups,views,textures,turntable:true}))
  console.log(id,Object.values(groups).reduce((n,g)=>n+g.indices.length/3,0),'triangles')
  scene.dispose();engine.dispose()
 }
}finally{await host.close()}
