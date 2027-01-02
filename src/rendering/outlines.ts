import '@babylonjs/core/Rendering/outlineRenderer'
import type {Scene} from '@babylonjs/core/scene'
import type {Mesh} from '@babylonjs/core/Meshes/mesh'
import {Color3} from '@babylonjs/core/Maths/math.color'
import type {Mode} from './graphics'
type Camera='Portrait'|'Normal'|'Close'|'Tactical'
type Role='hero'|'enemy'|'boss'
export function silhouetteWidth(mode:Mode,camera:Camera,role:Role){
 const base=camera==='Portrait'?.004:camera==='Close'?.012:camera==='Tactical'?.041:.030
 return base*(mode==='Retro'?1:mode==='Smooth'?.82:.64)*(role==='boss'?1.46:role==='hero'?1.06:1)
}
const scenes=new WeakMap<Scene,{mode:Mode,camera:Camera,meshes:Map<Mesh,Role>}>()
function state(scene:Scene){
 let s=scenes.get(scene)
 if(!s){s={mode:'Retro',camera:'Normal',meshes:new Map()};scenes.set(scene,s)}
 return s
}
function apply(m:Mesh,r:Role,mode:Mode,camera:Camera){
 m.renderOutline=true;m.outlineWidth=silhouetteWidth(mode,camera,r)*(m.metadata?.sculptOutline?.valueOf()? .38:1)
 m.outlineColor=new Color3(.048,.043,.047)
}
/** Native depth-tested outline pass supports thin instances. No per-actor
 * duplicate shell, x-ray marker, or extra collision geometry. */
export function registerSilhouette(scene:Scene,mesh:Mesh,role:Role){
 const s=state(scene)
 if(s.meshes.has(mesh))return
 s.meshes.set(mesh,role);apply(mesh,role,s.mode,s.camera)
 mesh.onDisposeObservable.add(()=>s.meshes.delete(mesh))
}
export function configureSilhouettes(scene:Scene,mode:Mode,camera:Camera){
 const s=state(scene)
 if(s.mode===mode&&s.camera===camera)return
 s.mode=mode;s.camera=camera
 for(const [m,r] of s.meshes)apply(m,r,mode,camera)
}
