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
 const fixture=process.argv[3]??'bank',textured=process.argv[4]==='textured'
 const film=fixture==='traveller'?16:fixture.startsWith('intro-')?Number(fixture.slice(6)):undefined
 const turntable=fixture==='traveller'
 if(film===undefined&&!g.visualFixture(fixture))throw Error('Unknown fixture '+fixture)
 const mode=process.argv[5]??(textured?'Retro':'Smooth')
 g.setVisualMode(mode,film===undefined)
 const views={}
 if(film!==undefined){
  if(!g.devIntro())throw Error('Cannot start storyboard')
  g.cinematic.step(film);for(let i=0;i<24;i++)g.render(1,1/60)
  const c=g.scene.activeCamera
  views['Story-'+film]={position:c.position.asArray(),target:c.getTarget().asArray(),fov:c.fov}
  if(turntable){
   delete views['Story-'+film]
   const actor=g.scene.getTransformNodeByName('Cinematic ordinary adventurer')
   const p=actor.position,a=actor.rotation.y
   for(const [name,offset] of [['Front',.30],['Rear',Math.PI+.48],['Profile',Math.PI/2]]){
    const r=a+offset;views[name]={position:[p.x+3.3*Math.sin(r),p.y+1.05,p.z+3.3*Math.cos(r)],target:[p.x,p.y+.93,p.z],fov:.66}
   }
  }
 }else for(const mode of ['Normal','Tactical','Close']){
  g.setCameraMode(mode);if(mode==='Close'&&['lodge','interior'].includes(fixture))g.orbitCamera(Math.PI/.005,0);for(let i=0;i<24;i++)g.render(1,1/60)
  const c=g.scene.activeCamera
  views[mode]={position:c.position.asArray(),target:c.getTarget().asArray(),fov:c.fov}
 }
 // Merge by material family; export actual positions and vertex colours from the scene.
 const groups={},textures={},origin=g.cinematic.sample?.target??g.movement.position
 for(const m of g.scene.meshes){
  if(turntable&&!m.name.startsWith('Traveller · '))continue
  if(!m.isEnabled()||!m.isVisible||m.visibility<.15||m.name.startsWith('Ambient bird')||m.name.includes('atmosphere')||m.name.includes('atmospheric accents')||m.name.includes('scattering sky')||m.name.includes('ripple')||m.name.startsWith('player')||m.name.includes('glint'))continue
  const p=m.getVerticesData('position'),idx=m.getIndices(),color=m.getVerticesData('color')
  if(!p?.length||!idx?.length)continue
  const mat=m.material,world=m.computeWorldMatrix(true),centre=m.getBoundingInfo().boundingSphere.centerWorld
  if(m.name!=='Blackwater reach'&&m.name!=='Eldergrove distant ridgeline'&&Math.hypot(centre.x-origin.x,centre.z-origin.z)>55)continue
  const type=m.name.includes('leaf sprays')||m.name.includes('needle sprays')?'foliage':m.name==='meadow'?'terrain':m.name==='Blackwater reach'?'river':mat?.name?.includes('steel')||mat?.name==='silver'||mat?.name==='gunmetal'?'metal':m.name.includes('bird')?'bird':'general'
  // When requested, export the actual generated albedo atlas / terrain chunk,
  // not a substitute pattern, plus the mesh's own UVs. Offline lighting is still approximate.
  const uv=m.getVerticesData('uv'),texture=mat?.albedoTexture??mat?.diffuseTexture,raw=texture?.getInternalTexture()?._bufferView
  const key=textured&&uv&&raw instanceof Uint8Array&&raw.length===texture.getSize().width*texture.getSize().height*4?'texture-'+texture.uniqueId:type
  if(key!==type&&!textures[key]){
   const {width,height}=texture.getSize();writeFileSync(dest+'/'+key+'.rgba',raw)
   textures[key]={width,height,filename:key+'.png',alpha:type==='foliage'}
  }
  const data=groups[key]??={position:[],indices:[],colour:[],uv:[],type},offset=data.position.length/3
  const base=mat?.albedoColor??mat?.diffuseColor??{r:.42,g:.47,b:.43}
  for(let i=0;i<p.length;i+=3){
   const v=Vector3.TransformCoordinates(new Vector3(p[i],p[i+1],p[i+2]),world);data.position.push(v.x,v.z,v.y)
   const k=i/3*4
   let col
   if(type==='terrain'&&key===type)col=terrainColour(v.x,v.z,v.y,trail(v.x,v.z),Math.abs(v.z-channel(v.x))).map(v=>Math.pow(v/255,2.2))
   else if(type==='river')col=[.035,.14,.15]
   else if(color)col=[color[k]*base.r,color[k+1]*base.g,color[k+2]*base.b]
   else col=[base.r,base.g,base.b]
   data.colour.push(...col.map(c=>Math.max(0,Math.min(1,c))),1)
   if(key!==type)data.uv.push(uv[i/3*2],uv[i/3*2+1])
  }
  for(let i=0;i<idx.length;i+=3)data.indices.push(offset+idx[i],offset+idx[i+2],offset+idx[i+1])
 }
 writeFileSync(dest+'/geometry.json',JSON.stringify({groups,views,textures,turntable}))
 console.log(Object.fromEntries(Object.entries(groups).map(([key,g])=>[key,g.indices.length/3])))
}finally{g.scene.dispose();engine.dispose();await host.close()}
