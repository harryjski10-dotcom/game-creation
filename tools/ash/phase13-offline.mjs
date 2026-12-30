// Optional CPU geometry review; NOT a WebGL screenshot or shader-equivalence claim.
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
import {Vector3} from '@babylonjs/core/Maths/math.vector.js'
import {writeFileSync} from 'node:fs'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
const {createMovementScene}=await host.ssrLoadModule('/src/rendering/movement-scene.ts')
const {terrainColour}=await host.ssrLoadModule('/src/rendering/terrain-art.ts')
const {trail,channel}=await host.ssrLoadModule('/src/gameplay/eldergrove.ts')
const engine=new NullEngine({renderWidth:960,renderHeight:540})
const g=createMovementScene(engine,false,false,true)
const dest=process.argv[2]??'/tmp/ash-phase13'
try{
 const fixture=process.argv[3]??'bank';g.visualFixture(fixture);g.setVisualMode('Smooth',true)
 const views={}
 for(const mode of ['Tactical','Close']){
  g.setCameraMode(mode);if(mode==='Close'&&['lodge','interior'].includes(fixture))g.orbitCamera(Math.PI/.005,0);for(let i=0;i<24;i++)g.render(1,1/60)
  const c=g.scene.activeCamera
  views[mode]={position:c.position.asArray(),target:c.getTarget().asArray(),fov:c.fov}
 }
 // Merge by material family; export actual positions and vertex colours from the scene.
 const groups={},origin=g.movement.position
 for(const m of g.scene.meshes){
  if(!m.isEnabled()||!m.isVisible||m.visibility<.15||m.name.startsWith('Ambient bird')||m.name.includes('atmosphere')||m.name.includes('scattering sky')||m.name.includes('ripple')||m.name.startsWith('player')||m.name.includes('glint'))continue
  const p=m.getVerticesData('position'),idx=m.getIndices(),color=m.getVerticesData('color')
  if(!p?.length||!idx?.length)continue
  const mat=m.material,world=m.computeWorldMatrix(true),centre=m.getBoundingInfo().boundingSphere.centerWorld
  if(m.name!=='Blackwater reach'&&m.name!=='Eldergrove distant ridgeline'&&Math.hypot(centre.x-origin.x,centre.z-origin.z)>55)continue
  const type=m.name==='meadow'?'terrain':m.name==='Blackwater reach'?'river':mat?.name?.includes('steel')||mat?.name==='silver'||mat?.name==='gunmetal'?'metal':m.name.includes('bird')?'bird':'general'
  const data=groups[type]??={position:[],indices:[],colour:[]},offset=data.position.length/3
  const base=mat?.albedoColor??mat?.diffuseColor??{r:.42,g:.47,b:.43}
  for(let i=0;i<p.length;i+=3){
   const v=Vector3.TransformCoordinates(new Vector3(p[i],p[i+1],p[i+2]),world);data.position.push(v.x,v.z,v.y)
   const k=i/3*4
   let col
   if(type==='terrain')col=terrainColour(v.x,v.z,v.y,trail(v.x,v.z),Math.abs(v.z-channel(v.x))).map(v=>Math.pow(v/255,2.2))
   else if(type==='river')col=[.035,.14,.15]
   else if(color)col=[color[k]*base.r,color[k+1]*base.g,color[k+2]*base.b]
   else col=[base.r,base.g,base.b]
   data.colour.push(...col.map(c=>Math.max(0,Math.min(1,c))),1)
  }
  for(let i=0;i<idx.length;i+=3)data.indices.push(offset+idx[i],offset+idx[i+2],offset+idx[i+1])
 }
 writeFileSync(dest+'/geometry.json',JSON.stringify({groups,views}))
 console.log(Object.fromEntries(Object.entries(groups).map(([key,g])=>[key,g.indices.length/3])))
}finally{g.scene.dispose();engine.dispose();await host.close()}
