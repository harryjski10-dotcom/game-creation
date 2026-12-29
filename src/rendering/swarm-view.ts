import type {Scene} from '@babylonjs/core/scene'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {enemyRig,kinds} from './enemies'
import type {Kind,Swarm} from '../gameplay/swarm'
const colors:Record<Kind,string>={Hollowling:'#f4c879',Barkbound:'#dba961',Thornstalker:'#a9e56b',Ruinboar:'#ec9766',Blightwisp:'#69deca',Sporekeeper:'#bf8bea',Duskfang:'#ef759e'}
const range:Record<Kind,number>={Hollowling:1.3,Barkbound:2.2,Thornstalker:10,Ruinboar:7,Blightwisp:5,Sporekeeper:3,Duskfang:3.8}
const line=(k:Kind)=>k==='Ruinboar'||k==='Thornstalker'||k==='Duskfang'
export function createSwarmView(scene:Scene){
 const templates=new Map(kinds.map(k=>{
   const m=line(k)?CreateBox(k+' direction',{width:k==='Ruinboar'?.42:.15,height:.032,depth:1},scene):CreateTorus(k+' circle',{diameter:2,thickness:.045,tessellation:28},scene)
   const mat=new StandardMaterial(k+' attack cue',scene);mat.disableLighting=true;mat.emissiveColor=Color3.FromHexString(colors[k]);mat.alpha=.68
   m.material=mat;m.setEnabled(false);m.isPickable=false
   return [k,m]
 }))
 const views=new Map<number,{rig:ReturnType<typeof enemyRig>,cue:ReturnType<ReturnType<typeof CreateTorus>['createInstance']>}>()
 let time=0
 function clear(){for(const v of views.values()){v.rig.root.dispose();v.cue.dispose()}views.clear();time=0}
 return {clear,render(swarm:Swarm,alpha:number,dt:number,x:number,z:number){
   time+=Math.min(dt,.1)
   for(const a of swarm.actors){
    const m=a.motion
    let v=views.get(a.id)
    if(!v){v={rig:enemyRig(scene,m.kind),cue:templates.get(m.kind)!.createInstance(m.kind+' cue '+a.id)};v.cue.isPickable=false;views.set(a.id,v)}
    const visible=Math.hypot(x-m.x,z-m.z)<45
    v.rig.root.setEnabled(visible)
    v.cue.setEnabled(visible&&(m.phase==='prepare'||m.phase==='attack'))
    if(!visible)continue
    const root=v.rig.root,px=a.previous.x+(m.x-a.previous.x)*alpha,pz=a.previous.z+(m.z-a.previous.z)*alpha
    root.position.set(px,a.y,pz);root.rotation.y=m.yaw-(m.kind==='Thornstalker'?Math.PI/2:0)
    v.rig.pose(time+a.id*.49,m.walk,m.wind,m.strike)
    if(v.cue.isEnabled()){
     v.cue.position.set(px,a.y+.055,pz);v.cue.rotation.y=m.yaw
     if(line(m.kind)){const d=range[m.kind];v.cue.scaling.setAll(1);v.cue.scaling.z=d;v.cue.position.x+=Math.sin(m.yaw)*d*.5;v.cue.position.z+=Math.cos(m.yaw)*d*.5}
     else v.cue.scaling.set(range[m.kind],1,range[m.kind])
    }
   }
 }}
}
