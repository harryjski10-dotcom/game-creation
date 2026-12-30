// Repeatable 200-body rendered fixture, same map/camera/actor models as production.
import {Engine} from '@babylonjs/core/Engines/engine'
import {Vector3,Matrix} from '@babylonjs/core/Maths/math.vector'
import {createMovementScene} from '../../src/rendering/movement-scene'
import {createSwarmView} from '../../src/rendering/swarm-view'
import {Swarm,roster} from '../../src/gameplay/swarm'
import {grove,inland,randomStream} from '../../src/gameplay/eldergrove'
import {pixelPass} from '../../src/rendering/pixel-pass'
import {renderSize} from '../../src/rendering/graphics'
const world=grove(),rng=randomStream(14)
const engine=new Engine(document.querySelector('canvas'),false,{preserveDrawingBuffer:true,stencil:true})
const game=createMovementScene(engine),view=createSwarmView(game.scene),swarm=new Swarm(world.floor,world.props,inland,rng)
const target={x:48,z:-62},pos={...target,y:world.floor(target.x,target.z)}
Object.assign(game.movement.position,pos);game.movement.previous={...pos}
const size=renderSize(960,540,'Classic');engine.setSize(size.width,size.height);pixelPass(game.scene.activeCamera)
for(let i=0;i<15000&&swarm.actors.length<200;i++){
 const a=rng()*Math.PI*2,r=Math.sqrt(4**2+rng()*(16**2-4**2))
 swarm.spawn(roster[swarm.actors.length%7],target.x+Math.sin(a)*r,target.z+Math.cos(a)*r)
}
if(swarm.actors.length!==200)throw Error('Expected 200 actors, got '+swarm.actors.length)
for(let i=0;i<30;i++)swarm.step(1/60,target,false)
const frame=()=>{view.render(swarm,1,1/60,target.x,target.z);game.render(1,.1,swarm.actors.length)}
const engineInfo=engine.getGlInfo()
function countOnScreen(){
 const cam=game.scene.activeCamera,viewport=cam.viewport.toGlobal(engine.getRenderWidth(),engine.getRenderHeight())
 return swarm.actors.filter(a=>{const v=Vector3.Project(new Vector3(a.motion.x,a.y+.8,a.motion.z),Matrix.IdentityReadOnly,game.scene.getTransformMatrix(),viewport);return v.x>=0&&v.x<viewport.width&&v.y>=0&&v.y<viewport.height&&v.z>=0&&v.z<=1}).length
}
window.benchmark=async function(){
 for(let i=0;i<12;i++){frame();await new Promise(requestAnimationFrame)}
 await game.scene.whenReadyAsync()
 for(let i=0;i<6;i++){frame();await new Promise(requestAnimationFrame)}
 const times=[],submit=[]
 for(let i=0;i<24;i++){
  const start=performance.now()
  frame()
  submit.push(performance.now()-start)
  await new Promise(requestAnimationFrame)
  times.push(performance.now()-start)
 }
 const sort=a=>a.slice().sort((a,b)=>a-b)
 const stats=a=>({median:+sort(a)[Math.floor(a.length/2)].toFixed(2),p95:+sort(a)[Math.ceil(a.length*.95)-1].toFixed(2)})
 const onScreen=countOnScreen()
 document.querySelector('#label').textContent='ASHWROUGHT · '+swarm.actors.length+' enemies · '+onScreen+' centres in view'
 return {actors:swarm.actors.length,onScreen,submitted:view.drawn??null,viewport:[960,540],internal:[engine.getRenderWidth(),engine.getRenderHeight()],engineInfo,activeMeshes:game.scene.getActiveMeshes().length,sceneMeshes:game.scene.meshes.length,frameMs:stats(times),submitMs:stats(submit),frames:times.length}
}
window.advanceCrowd=async function(){for(let n=0;n<180;n++)swarm.step(1/60,target,false);frame();await new Promise(requestAnimationFrame);frame();document.querySelector('#label').textContent='ASHWROUGHT · '+swarm.actors.length+' enemies · '+countOnScreen()+' centres in view'}
