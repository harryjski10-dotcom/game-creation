// Standalone fixture. Never imported from the game.
import { Engine } from '@babylonjs/core/Engines/engine'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder'
import { createSmokeScene } from '../../src/rendering/smoke-scene'
import { createIronclad } from '../../src/rendering/ironclad'
import { Movement } from '../../src/gameplay/movement'
import { checkMesh } from './mesh.mjs'

const engine = new Engine(document.querySelector('canvas'), false, {preserveDrawingBuffer:true})
const {scene} = createSmokeScene(engine)
scene.getMeshByName('technical-sample').dispose()
scene.activeCamera.radius=6.6
scene.activeCamera.alpha=1.02
scene.activeCamera.target.y=1.45
const hero=createIronclad(scene), motion=new Movement(undefined,[])
const ring=CreateTorus('seal',{diameter:3,thickness:.085,tessellation:16},scene)
ring.position.y=.06
const glow=new ShaderMaterial('rune',scene,{
  vertexSource:`precision highp float;
  attribute vec3 position; uniform mat4 worldViewProjection; varying vec3 p;
  void main(){p=position;gl_Position=worldViewProjection*vec4(position,1.);}`,
  fragmentSource:`precision highp float;
  varying vec3 p;uniform float phase;
  void main(){float a=atan(p.z,p.x);
  float band=step(.25,cos(16.*a+phase));
  gl_FragColor=vec4(mix(vec3(.04,.25,.32),vec3(.45,1.,.89),band),1.);}`
},{attributes:['position'],uniforms:['worldViewProjection','phase']})
ring.material=glow
const data={positions:Array.from(ring.getVerticesData('position')),indices:Array.from(ring.getIndices()),
  uv:Array.from(ring.getVerticesData('uv')),normals:Array.from(ring.getVerticesData('normal'))}
checkMesh(data)
glow.setFloat('phase',0)
scene.render()
await scene.whenReadyAsync()
function pose(tick){
  motion.reset()
  for(let i=0;i<=tick;i++){
    motion.update(1/60,{x:0,z:tick===0?0:1,jump:i===12,dash:false,sprint:false})
    hero.update(motion,1/60,i===0)
  }
  // Treadmill framing retains the physical jump height.
  hero.root.position.y=motion.position.y
  glow.setFloat('phase',tick*.1)
  scene.render()
  if(!glow.isReady(ring))throw Error('Rune shader unavailable')
  return {tick,height:motion.position.y,grounded:motion.grounded,meshes:scene.meshes.length,
    activeTriangles:scene.getActiveIndices()/3}
}
pose(0)
window.study={pose,data}
