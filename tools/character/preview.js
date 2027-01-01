import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color3,Color4 } from '@babylonjs/core/Maths/math.color'
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import { ImportMeshAsync } from '@babylonjs/core/Loading/sceneLoader'
import '@babylonjs/loaders/glTF/index.js'
const canvas=document.querySelector('canvas'),engine=new Engine(canvas,true,{preserveDrawingBuffer:true})
const scene=new Scene(engine)
scene.clearColor=new Color4(.075,.11,.12,1)
const camera=new FreeCamera('camera',new Vector3(2.2,1.7,4),scene)
const sky=new HemisphericLight('sky',Vector3.Up(),scene);sky.intensity=1.3;sky.groundColor=new Color3(.45,.42,.39)
const sun=new DirectionalLight('key',new Vector3(-.48,-.7,-.6),scene);sun.intensity=2.3;sun.diffuse=new Color3(1,.9,.78)
window.inspectGLB=async (encoded,frame,clipName,angle)=>{
 const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 const res=await ImportMeshAsync(raw,scene,{pluginExtension:'.glb'})
 if(res.skeletons.length!==1||!res.animationGroups.length)throw Error('Missing rig or motion clip')
 const g=clipName?res.animationGroups.find(group=>group.name===clipName):res.animationGroups[0]
 if(!g)throw Error('Unknown animation '+clipName)
 res.animationGroups.forEach(group=>group.stop())
 g.start(false);g.pause()
 const m=res.meshes.filter(m=>m.getTotalVertices()>0)
 const b=res.meshes[0].getHierarchyBoundingVectors(true),h=b.max.y-b.min.y
 const center=b.min.add(b.max).scale(.5)
 camera.position.copyFrom(center).addInPlaceFromFloats(.5*h,.26*h,2.05*h)
 if(Number.isFinite(angle))camera.position.copyFrom(center).addInPlaceFromFloats(Math.sin(angle)*1.85*h,.14*h,Math.cos(angle)*1.85*h)
 camera.setTarget(center)
 g.goToFrame(g.from+(g.to-g.from)*frame)
 await scene.whenReadyAsync();scene.render();scene.render()
 const stats={meshes:m.length,bones:res.skeletons[0].bones.map(b=>b.name),clip:g.name,from:g.from,to:g.to,vertices:m.reduce((n,m)=>n+m.getTotalVertices(),0),height:h,colors:m.every(m=>m.isVerticesDataPresent('color')),joints:m.every(m=>m.isVerticesDataPresent('matricesIndices'))}
 const png=canvas.toDataURL()
 res.animationGroups.forEach(group=>group.dispose());res.meshes[0].dispose(false,true);res.skeletons.forEach(s=>s.dispose())
 return {stats,png}
}
