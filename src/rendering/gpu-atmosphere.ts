import {waterLevel} from '../gameplay/eldergrove'
import type {Scene} from '@babylonjs/core/scene'
import {GPUParticleSystem} from '@babylonjs/core/Particles/gpuParticleSystem'
import '@babylonjs/core/Particles/webgl2ParticleSystem'
import {ParticleSystem} from '@babylonjs/core/Particles/particleSystem'
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture'
import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {Color4} from '@babylonjs/core/Maths/math.color'
import type {Mode} from './graphics'

export function gpuParticleBudget(mode:Mode,crowd:number,reduced:boolean,cinematic=false){
 if(reduced)return {pollen:0,embers:0,spray:0}
 const dense=crowd>=80
 const base=mode==='Retro'?30:mode==='Smooth'?48:72
 return {pollen:dense?Math.floor(base*.38):cinematic?Math.floor(base*1.25):base,embers:dense?10:cinematic?42:18,spray:dense?18:36}
}
export function gpuParticlesSupported(caps:{supportTransformFeedbacks:boolean,supportComputeShaders:boolean}){
 // ASHWROUGHT deliberately uses Babylon's WebGL engine. WebGL2 transform
 // feedback is GPU simulation; WebGL1 and NullEngine use the existing CPU pools.
 return caps.supportTransformFeedbacks&&!caps.supportComputeShaders
}
export function createGpuAtmosphere(scene:Scene){
 const unsupported={active:false,render:(_x:number,_y:number,_z:number,_mode:Mode,_crowd:number,_reduced:boolean,_arena:boolean,_torch?:{x:number,y:number,z:number},_water=false,_cinematic=false)=>false}
 if(!gpuParticlesSupported(scene.getEngine().getCaps()))return unsupported
 const pixels=new Uint8Array(32*32*4)
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  const r=Math.hypot((x-15.5)/15.5,(y-15.5)/15.5),a=Math.max(0,1-r)**2
  pixels.set([255,255,255,Math.round(a*255)],(y*32+x)*4)
 }
 const texture=RawTexture.CreateRGBATexture(pixels,32,32,scene,false,false,Texture.BILINEAR_SAMPLINGMODE)
 texture.name='Original soft particle sprite';texture.hasAlpha=true
 const created:GPUParticleSystem[]=[]
 function build(name:string,capacity:number,min:number,max:number,c1:Color4,c2:Color4,extent:Vector3,velocity1:Vector3,velocity2:Vector3,life:[number,number],gravity:number){
  const p=new GPUParticleSystem(name,{capacity,emitRateControl:true,randomTextureSize:256},scene)
  created.push(p);p.particleTexture=texture;p.emitter=Vector3.Zero();p.emitRate=0
  p.minSize=min;p.maxSize=max;p.minLifeTime=life[0];p.maxLifeTime=life[1];p.minEmitPower=.35;p.maxEmitPower=1
  p.color1=c1;p.color2=c2;p.colorDead=new Color4(c2.r,c2.g,c2.b,0)
  p.createBoxEmitter(velocity1,velocity2,extent.scale(-1),extent)
  p.blendMode=ParticleSystem.BLENDMODE_STANDARD;p.gravity=new Vector3(0,gravity,0);p.updateSpeed=.016
  p.disposeOnStop=false;p.start();return p
 }
 try{
  const pollen=build('GPU woodland pollen',560,.045,.13,new Color4(.96,.85,.48,.65),new Color4(.81,.75,.50,.44),new Vector3(12,2.2,12),new Vector3(-.26,.06,-.20),new Vector3(.32,.22,.25),[3.2,5.8],.009)
  const embers=build('GPU fire and cinematic embers',180,.045,.18,new Color4(1,.46,.12,.88),new Color4(1,.82,.27,.75),new Vector3(.24,.18,.24),new Vector3(-.5,.7,-.5),new Vector3(.5,1.55,.5),[.7,2.3],.16)
  const spray=build('GPU water spray',96,.035,.09,new Color4(.68,.88,.88,.74),new Color4(.9,.98,1,.63),new Vector3(.2,.11,.2),new Vector3(-1.3,.8,-1.3),new Vector3(1.3,1.7,1.3),[.26,.52],-4.4)
  let reducedBefore=false,lastX=Infinity,lastZ=Infinity,failed=false
  const readiness=()=>!failed&&created.every(p=>p.isReady())
  // No partial GPU path may hide the CPU fallback while textures/effects compile.
  return {get active(){return readiness()},render(x:number,y:number,z:number,mode:Mode,crowd:number,reduced:boolean,arena:boolean,torch?:{x:number,y:number,z:number},water=false,cinematic=false){
   if(failed)return false
   try{
   const budget=gpuParticleBudget(mode,crowd,reduced,cinematic),ready=readiness()
   if(reduced!==reducedBefore||Number.isFinite(lastX)&&Math.hypot(x-lastX,z-lastZ)>24){for(const p of created){p.reset()}reducedBefore=reduced}
   lastX=x;lastZ=z
   ;(pollen.emitter as Vector3).set(x,y+2.5,z);pollen.emitRate=ready&&!arena?budget.pollen:0
   ;(embers.emitter as Vector3).set(torch?.x??x,torch?.y??y+.9,torch?.z??z);embers.emitRate=ready&&(!!torch||cinematic)?budget.embers:0
   ;(spray.emitter as Vector3).set(x,waterLevel+.07,z);spray.emitRate=ready&&water&&!arena?budget.spray:0
   return ready&&!reduced
   }catch(error){
    failed=true;console.warn('GPU atmosphere unavailable; preserving CPU ambience.',error)
    for(const p of created){try{p.dispose(false)}catch{/* engine may already have lost its context */}}
    texture.dispose();return false
   }
  }}
 }catch(error){
  console.warn('GPU particle setup failed; retaining bounded CPU fallback.',error)
  for(const p of created)p.dispose(false);texture.dispose();return unsupported
 }
}
