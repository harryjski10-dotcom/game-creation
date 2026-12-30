import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {NullEngine} from '@babylonjs/core/Engines/nullEngine.js'
const host=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'})
test.after(()=>host.close())
const load=p=>host.ssrLoadModule('/src/'+p+'.ts')
const {cameraZoom,cameraPitch,safeCamera,cameraRelative}=await load('rendering/camera-motion')
const {detailedSurfacePixels,surfacePixels}=await load('rendering/surfaces')
const {terrainColour}=await load('rendering/terrain-art')
const {grove,channel,inland,waterDepth,wadingSpeed}=await load('gameplay/eldergrove')
const {Swarm}=await load('gameplay/swarm')
const {musicFor}=await load('ui/realm-audio'),{parseUiPreferences}=await load('ui/ui-preferences')
test('native high resolution material variant retains tile layout with new micro-detail',()=>{
 const base=surfacePixels(),detail=detailedSurfacePixels()
 assert.equal(detail.width,base.width*4);assert.equal(detail.height,base.height*4)
 assert.equal(detail.albedo.length,detail.width*detail.height*4)
 assert.ok(detail.albedo.some((v,i)=>i%4===0&&v!==base.albedo[0]))
 assert.ok(detail.orm.some((v,i)=>i%4===2&&v>150));assert.ok(detail.normal.some(v=>v>220))
 const a=terrainColour(14,20,2,1.4,8),b=terrainColour(14.01,20,2,1.41,8)
 assert.ok(a.every((v,i)=>Math.abs(v-b[i])<5),'smooth rather than abrupt terrain bands')
})
test('camera zoom/pitch bounds, camera-relative controls and collision do not mutate target',()=>{
 assert.equal(cameraZoom(.2),.7);assert.equal(cameraZoom(4),1.65);assert.equal(cameraPitch(2),.83)
 assert.ok(Math.abs(cameraRelative(0,1,Math.PI/2).x-1)<.001)
 const anchor={x:0,y:1.5,z:0},wanted={x:0,y:3,z:-7}
 const result=safeCamera(anchor,wanted,[{x:0,z:-3,width:2,depth:1,height:5,bottom:0,kind:'ruin'}],()=>0)
 assert.ok(result.z>-2.6&&result.z<-.4);assert.deepEqual(anchor,{x:0,y:1.5,z:0})
 const floor=safeCamera(anchor,{x:0,y:-2,z:-8},[],()=>0);assert.ok(floor.y>=.35)
})
test('river depth remains zero on decks and enemy collision accepts traversable riverbed',()=>{
 const world=grove(),x=18,z=channel(x)
 assert.equal(waterDepth(world.floor,0,0),0)
 assert.ok(waterDepth(world.floor,x,z/1)>.4);assert.equal(wadingSpeed(.2),1);assert.ok(wadingSpeed(.7)<1)
 const swarm=new Swarm(world.floor,world.colliders,inland)
 assert.ok(swarm.free(x,z,.35),'enemy can enter actual river')
})
test('music chooses current scene and volume settings recover safely',()=>{
 assert.equal(musicFor(true,{kind:'beast',finished:false}),'menu')
 assert.equal(musicFor(false,{kind:'sentinel',finished:false}),'sentinel')
 assert.equal(musicFor(false,{kind:'beast',finished:true}),'eldergrove')
 assert.equal(musicFor(false,undefined,'beast'),'beast')
 const p=parseUiPreferences('{"musicVolume":4,"masterVolume":-2,"effectsVolume":0.3}')
 assert.equal(p.musicVolume,1);assert.equal(p.masterVolume,0);assert.equal(p.effectsVolume,.3)
})
test('same visual fixture, three modes and orbit do not modify character or progression',async()=>{
 const {createMovementScene}=await load('rendering/movement-scene')
 const engine=new NullEngine({renderWidth:960,renderHeight:540})
 try{
 const game=createMovementScene(engine,false,false,true)
 const sizes=[]
 assert.ok(game.visualFixture('encounter'));assert.equal(game.swarmCount,7)
 game.render(1,1/60);assert.ok(game.scene.getMeshByName('Hollowling body').renderOutline)
 assert.ok(game.visualFixture('riverbank'));const water=game.scene.getMeshByName('Blackwater reach');assert.ok(water.material.needAlphaBlending()&&water.material.disableDepthWrite);assert.ok(game.visualFixture('bank'));const start={...game.movement.position}
 for(const mode of ['Retro','Smooth','Realistic']){
  game.setVisualMode(mode,true);game.setCameraMode('Tactical');game.render(1,1/60)
  const wood=game.scene.getMaterialByName('Woodland crafted PBR atlas')
  sizes.push(wood.albedoTexture.getSize().width)
  assert.ok(wood.metallicTexture&&wood.albedoTexture)
  assert.equal(game.scene.getMeshByName('Eldergrove scattering sky').isEnabled(),true)
  assert.equal(game.scene.particleSystems.length,0,'NullEngine has safe CPU fallback')
  const sward=game.scene.getMaterialByName('sward');assert.ok(sward?.albedoTexture&&sward?.metallicTexture)
  const foliage=game.scene.getMaterialByName('Eldergrove broadleaf sprays')
  assert.ok(foliage.albedoTexture.hasAlpha&&foliage.needAlphaTesting())
  assert.equal(foliage.albedoTexture.getSize().width,mode==='Retro'?96:mode==='Smooth'?160:256)
  const wide=game.scene.activeCamera.position.clone()
  game.setCameraMode('Close');game.render(1,1/60)
  const close=game.scene.activeCamera.position.clone();assert.ok(close.y<wide.y-15)
  game.orbitCamera(210,-80);game.render(1,1/60);assert.ok(Math.abs(game.scene.activeCamera.position.x-close.x)>.2)
  assert.deepEqual(game.movement.position,start);assert.equal(game.graphicsMode,mode)
  assert.equal(game.saves.profile.active,null);assert.equal(game.combat.run.level,1)
 }
 assert.deepEqual(sizes,[512,1024,2048])
 game.scene.dispose()
 }finally{engine.dispose()}
})

test('procedural trunks and voussoirs are deterministic, finite and nondegenerate',async()=>{
 const {taperedTube,archStone}=await load('rendering/procedural-mesh')
 const sections=[{point:[0,0,0],radius:.55},{point:[.35,2,.2],radius:.3},{point:[1.5,3,.5],radius:.09}]
 const tube=taperedTube(sections,9,27)
 assert.deepEqual(tube,taperedTube(sections,9,27))
 for(const g of [tube,archStone(0,3.48,25,2.05,2.59,.92,0.1,.32)]){
  assert.ok(g.positions.every(Number.isFinite)&&g.uv.every(Number.isFinite))
  assert.equal(g.uv.length,g.positions.length/3*2)
  for(let i=0;i<g.indices.length;i+=3){
   const [a,b,c]=g.indices.slice(i,i+3).map(j=>g.positions.slice(j*3,j*3+3))
   const u=b.map((v,j)=>v-a[j]),v=c.map((v,j)=>v-a[j])
   assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-7)
  }
 }
})
test('PBR ground microtexture, GPU capability fallback and bounded particle budgets',async()=>{
 const {terrainMicroPixels}=await load('rendering/terrain-art')
 const {gpuParticleBudget,gpuParticlesSupported}=await load('rendering/gpu-atmosphere')
 const {scatteringProfiles,atmosphereHorizon}=await load('rendering/scattering')
 const m=terrainMicroPixels();assert.equal(m.orm.length,m.size**2*4)
 for(let k=0;k<m.orm.length;k+=4){assert.equal(m.orm[k+2],0);assert.ok(m.normal[k+2]>230);assert.ok(m.orm[k+1]>160)}
 assert.equal(gpuParticlesSupported({supportTransformFeedbacks:false,supportComputeShaders:false}),false)
 assert.equal(gpuParticlesSupported({supportTransformFeedbacks:true,supportComputeShaders:false}),true)
 for(const mode of ['Retro','Smooth','Realistic']){
  assert.equal(gpuParticleBudget(mode,200,true).pollen,0)
  assert.ok(gpuParticleBudget(mode,200,false).pollen<gpuParticleBudget(mode,0,false).pollen)
  assert.ok(gpuParticleBudget(mode,0,false,true).embers>gpuParticleBudget(mode,0,false).embers)
  assert.ok(scatteringProfiles[mode].haze>0)
  const day=atmosphereHorizon(mode,false),dusk=atmosphereHorizon(mode,true)
  assert.ok(day.r>dusk.r&&day.g>dusk.g)
 }
})
test('lodge opening is genuinely traversable; walls and furniture block actors',async()=>{
 const {Movement,HEAVY}=await load('gameplay/movement')
 const world=grove(),m=new Movement(HEAVY,world.colliders,150,world.floor)
 m.position={x:0,y:0,z:-113};m.previous={...m.position}
 const step=(x,z,n)=>{for(let i=0;i<n;i++)m.update(1/60,{x,z,jump:false,dash:false,sprint:false})}
 step(0,-1,95);assert.ok(m.position.z<-117&&m.position.z>-120.1)
 const inside=m.position.z;step(1,0,110);assert.ok(m.position.x<2.65&&m.position.x>1)
 assert.ok(Math.abs(m.position.z-inside)<.1)
 const swarm=new Swarm(world.floor,world.colliders,inland)
 assert.ok(swarm.free(0,-117,.82));assert.ok(!swarm.free(2.9,-118,.36));assert.ok(!swarm.free(0,-120,.36))
})
test('intro, transformation and gate completion cinematics have authored rails, captions and skip',async()=>{
 const {BossCinematic}=await load('gameplay/boss-cinematic')
 const d=new BossCinematic()
 d.start('intro',{x:0,y:0,z:-12});assert.equal(d.sample.title,'Eldergrove')
 d.step(8);assert.equal(d.sample.cut,1);assert.equal(d.sample.title,'The broken seal')
 d.step(21.9);assert.ok(d.active);d.step(.2);assert.equal(d.active,false)
 d.start('beast-transform',{x:400,y:0,z:0},false,3);d.step(4);assert.match(d.sample.subtitle,/Phase III/);d.step(1);assert.equal(d.active,false)
 d.start('completion',{x:400,y:0,z:22});d.step(4);assert.equal(d.sample.title,'Eldergrove cleared')
 d.stop();assert.equal(d.active,false)
 d.start('intro',{x:0,y:0,z:0},true);assert.equal(d.active,false)
})

test('visible retro texture motifs survive higher-resolution mode conversion',async()=>{
 const {terrainTexel}=await load('rendering/terrain-art')
 const patterns=[[],[],[]]
 for(let z=0;z<40;z++)for(let x=0;x<40;x++){
  patterns[0].push(terrainTexel(x/8,z/8,0,8,12)[1])
  patterns[1].push(terrainTexel(x/8,z/8,0,.5,12)[1])
  patterns[2].push(terrainTexel(x/8,z/8,0,1,12,1)[1])
 }
 for(const values of patterns)assert.ok(Math.max(...values)-Math.min(...values)>25)
 const base=surfacePixels(),retro=detailedSurfacePixels(2),smooth=detailedSurfacePixels(4)
 for(let tile=0;tile<8;tile++){
  const range=(p,scale)=>{const v=[];for(let y=0;y<p.height;y++)for(let x=tile*32*scale;x<(tile+1)*32*scale;x++)v.push(p.albedo[(y*p.width+x)*4]);return Math.max(...v)-Math.min(...v)}
  assert.ok(range(base,1)>25);assert.ok(range(retro,2)>24);assert.ok(range(smooth,4)>24)
 }
})
test('realm opening visits actual scenery, shows discovery and awakens Ironclad, then returns to play',async()=>{
 const {BossCinematic}=await load('gameplay/boss-cinematic')
 const {relicSite}=await load('gameplay/eldergrove')
 const d=new BossCinematic();d.start('intro',{x:0,y:0,z:-12})
 const vista=d.sample.target
 d.step(7);assert.ok(Math.hypot(d.sample.target.x-vista.x,d.sample.target.z-vista.z)>30)
 d.step(6);assert.equal(d.sample.cut,2);assert.ok(Math.hypot(d.sample.target.x-relicSite.x,d.sample.target.z-relicSite.z)<.01)
 d.step(7);assert.equal(d.sample.title,'Ironclad')
 d.step(6);assert.equal(d.sample.cut,4);assert.equal(d.sample.target.z,-12)
 d.step(4);assert.equal(d.active,false)
})
test('development storyboard displays original Seal and traveller only during actual opening and leaves campaign state alone',async()=>{
 const {createMovementScene}=await load('rendering/movement-scene')
 const engine=new NullEngine({renderWidth:800,renderHeight:450})
 try{
  const g=createMovementScene(engine,false,false,true)
  assert.ok(g.devIntro());assert.equal(g.cinematic.kind,'intro');assert.equal(g.swarmCount,0)
  const start={...g.movement.position}
  const traveller=g.scene.getTransformNodeByName('Cinematic ordinary adventurer')
  const seal=g.scene.getTransformNodeByName('Cinematic incomplete Ashen Seal')
  assert.ok(traveller&&seal)
  const light=g.scene.getLightByName('Cinematic Seal bounce')
  assert.ok(light&&!light.isEnabled())
  g.cinematic.step(9);g.render(1,1/60)
  assert.ok(g.scene.activeCamera.getTarget().z>20,'camera streams to chapel rather than staying at spawn')
  assert.equal(traveller.isEnabled(),false)
  g.cinematic.step(5);g.render(1,1/60)
  assert.equal(traveller.isEnabled(),true);assert.equal(seal.isEnabled(),true);assert.ok(light.isEnabled())
  assert.deepEqual(g.movement.position,start);assert.equal(g.round.ticks,0)
  g.cinematic.step(7);g.render(1,1/60)
  assert.equal(traveller.isEnabled(),false);assert.equal(seal.isEnabled(),true);assert.equal(light.isEnabled(),false)
  g.skipCinematic();g.render(1,1/60)
  assert.equal(seal.isEnabled(),false)
  assert.equal(g.scene.getMeshByName('Cinematic rune aura').isEnabled(),false)
  assert.equal(g.saves.profile.active?.ticks,0)
  assert.ok(g.devBoss('beast'));assert.ok(g.devTransform(3));g.cinematic.step(2);g.render(1,1/60)
  assert.equal(g.cinematic.kind,'beast-transform');assert.equal(g.scene.getMeshByName('Cinematic rune aura').isEnabled(),true)
  g.skipCinematic();g.render(1,1/60);assert.equal(g.scene.getMeshByName('Cinematic rune aura').isEnabled(),false)
  assert.ok(g.visualFixture('interior'));g.render(1,1/60)
  assert.equal(g.scene.getLightByName('Nearby lodge hearth').isEnabled(),true)
  assert.ok(g.visualFixture('court'));g.render(1,1/60)
  assert.equal(g.scene.getLightByName('Nearby lodge hearth').isEnabled(),false)
  g.scene.dispose()
 }finally{engine.dispose()}
})

test('traveller is an original detailed articulated mesh, with persistent PBR charts and animated joints',async()=>{
 const {createTraveller}=await load('rendering/traveller')
 const {configureSurfaces}=await load('rendering/surfaces')
 const {Scene}=await import('@babylonjs/core/scene.js')
 const engine=new NullEngine({renderWidth:800,renderHeight:450}),scene=new Scene(engine)
 try{
  const actor=createTraveller(scene),meshes=actor.root.getChildMeshes()
  assert.ok(meshes.length>60)
  const triangles=meshes.reduce((n,m)=>n+m.getTotalIndices()/3,0)
  assert.ok(triangles>6000&&triangles<50000,String(triangles))
  for(const m of meshes){
   const p=m.getVerticesData('position'),uv=m.getVerticesData('uv'),n=m.getVerticesData('normal')
   assert.ok(p.every(Number.isFinite)&&uv.every(Number.isFinite)&&n.every(Number.isFinite))
   assert.equal(uv.length,p.length/3*2);assert.ok(m.material.albedoTexture&&m.material.metallicTexture)
  }
  const elbow=scene.getTransformNodeByName('Traveller · elbow 1'),hip=scene.getTransformNodeByName('Traveller · hip 1')
  actor.pose(.14,1,0);const a=hip.rotation.x,b=elbow.rotation.x
  actor.pose(.86,0,1)
  assert.notEqual(hip.rotation.x,a);assert.ok(elbow.rotation.x<b-.1)
  for(const mode of ['Retro','Smooth','Realistic']){configureSurfaces(scene,mode);assert.ok(meshes.every(m=>m.material.albedoTexture&&m.material.metallicTexture))}
  actor.root.setEnabled(false);assert.ok(meshes.every(m=>!m.isEnabled()))
  console.log('Original traveller:',meshes.length,'meshes,',triangles,'triangles')
 }finally{scene.dispose();engine.dispose()}
})

test('Hollowling navigation pursues across six Blackwater sections in both directions',()=>{
 const w=grove()
 for(const x of [-66,-6,6,18,64,108])for(const direction of [-1,1]){
  const s=new Swarm(w.floor,w.colliders,inland,()=>.5,10),z=channel(x),target={x,z:z+direction*8}
  assert.ok(s.spawn('Hollowling',x,z-direction*6.9))
  for(let i=0;i<700;i++)s.step(1/60,target,false,false)
  assert.ok(Math.hypot(s.actors[0].motion.x-target.x,s.actors[0].motion.z-target.z)<1.1)
 }
})

test('native foliage sprays are deterministic, have real cutout gaps and distinct species',async()=>{
 const {foliagePixels,undergrowthDensity}=await load('rendering/foliage-art')
 for(const size of [96,160,256])for(const pine of [false,true]){
  const a=foliagePixels(pine,size),b=foliagePixels(pine,size)
  assert.deepEqual(a,b)
  let opaque=0;const shades=new Set()
  for(let i=0;i<a.pixels.length;i+=4)if(a.pixels[i+3]){opaque++;shades.add(a.pixels[i])}
  assert.ok(opaque>size*size*.12&&opaque<size*size*.82,'cut-out '+pine+' '+size+' '+opaque)
  assert.ok(shades.size>30)
  assert.equal(a.pixels[3],0)
 }
 assert.notDeepEqual(foliagePixels(true,96).pixels,foliagePixels(false,96).pixels)
 assert.ok(undergrowthDensity(14,22,3,0)>undergrowthDensity(14,22,3,15))
})
