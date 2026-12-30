// Original, cinematic-only props and traveller. No new playable form, item,
// unlock, world collision or realm; positions are driven by the existing director.
import type {Scene} from '@babylonjs/core/scene'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {PointLight} from '@babylonjs/core/Lights/pointLight'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {createTraveller} from './traveller'
import {relicSite} from '../gameplay/eldergrove'
import type {BossCinematic} from '../gameplay/boss-cinematic'
const saturate=(n:number)=>Math.max(0,Math.min(1,n))
const ease=(n:number)=>{const t=saturate(n);return t*t*(3-2*t)}
type Sample=NonNullable<BossCinematic['sample']>
export function createLoreVignette(scene:Scene){
 function mat(name:string,color:string,emissive?:string){
  const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(color);m.specularColor=new Color3(.18,.16,.12)
  if(emissive)m.emissiveColor=Color3.FromHexString(emissive)
  return m
 }
 const bronze=mat('Ashen Seal · tarnished bronze','#a68b54','#392d13'),voidMat=mat('Ashen Seal · empty sockets','#273b38'),
  green=mat('Verdant fragment','#5fcca2','#4ca67f'),warm=mat('Ashen Seal · rune light','#f3cb83','#b47e32')
 const glow=mat('Ashen Seal · radiating ring','#f4d3a0','#ba8d51');glow.alpha=.52;glow.disableLighting=true;glow.backFaceCulling=false
 function group(name:string,parent?:TransformNode){const n=new TransformNode(name,scene);if(parent)n.parent=parent;return n}
 function box(name:string,parent:TransformNode,m:StandardMaterial,x:number,y:number,z:number,w:number,h:number,d:number){
  const mesh=CreateBox(name,{width:w,height:h,depth:d},scene);mesh.parent=parent;mesh.material=m;mesh.position.set(x,y,z);mesh.isPickable=false;return mesh
 }
 function tapered(name:string,parent:TransformNode,m:StandardMaterial,x:number,y:number,z:number,h:number,top:number,bottom:number,sides=7){
  const mesh=CreateCylinder(name,{height:h,diameterTop:top,diameterBottom:bottom,tessellation:sides},scene)
  mesh.parent=parent;mesh.material=m;mesh.position.set(x,y,z);mesh.isPickable=false;return mesh
 }
 const actor=createTraveller(scene),traveller=actor.root
 // Shot-local bounce light: only the ordinary wayfarer meshes receive it.
 // No realm lighting or normal gameplay budget is changed.
 const bounce=new PointLight('Cinematic Seal bounce',Vector3.Zero(),scene)
 bounce.diffuse=new Color3(1,.88,.68);bounce.intensity=1.9;bounce.range=4.5
 bounce.includedOnlyMeshes=traveller.getChildMeshes();bounce.setEnabled(false)
 const seal=group('Cinematic incomplete Ashen Seal')
 // Fractured hexagonal bronze ring with six empty inset sockets, an original
 // representation of the relic. One socket receives the Verdant fragment.
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,segment=group('Seal bronze segment',seal);segment.rotation.z=a
  const top=box('Incomplete Seal rim',segment,bronze,0,.30,0,.30,.10,.085);top.rotation.z=.03*Math.sin(i)
  box('Recessed rune socket',segment,voidMat,0,.225,-.044,.12,.13,.07)
  box('Seal etched rim',segment,warm,0,.34,-.049,.16,.023,.025)
 }
 const fragment=tapered('Verdant fragment',seal,green,0,.18,-.07,.19,.035,.15,5);fragment.rotation.x=Math.PI*.5
 const aura=CreateTorus('Cinematic rune aura',{diameter:2.2,thickness:.045,tessellation:64},scene);aura.isPickable=false;aura.material=glow
 const resonance=CreateTorus('Cinematic resonance ring',{diameter:2,thickness:.035,tessellation:48},scene);resonance.isPickable=false;resonance.material=glow
 traveller.setEnabled(false);seal.setEnabled(false);aura.setEnabled(false);resonance.setEnabled(false)
 return {render(shot:Sample|undefined,ground:(x:number,z:number)=>number,origin:{x:number,y:number,z:number},phase=1){
  const intro=shot?.kind==='intro',discovery=intro&&shot.cut===2,awaken=intro&&shot.cut===3
  const victory=shot?.kind==='victory',completion=shot?.kind==='completion',transform=shot?.kind==='sentinel-transform'||shot?.kind==='beast-transform'
  traveller.setEnabled(!!discovery);bounce.setEnabled(!!discovery);seal.setEnabled(!!(discovery||awaken||victory||completion));aura.setEnabled(!!(awaken||transform));resonance.setEnabled(!!(awaken||transform))
  if(!shot)return
  const t=shot.cutProgress
  if(discovery){
   const a=ease(t/.53),reach=ease((t-.40)/.35)
   traveller.position.set(relicSite.x+1.7*(1-a)+1.02*a,ground(relicSite.x+1.7*(1-a)+1.02*a,relicSite.z+1.8*(1-a)+.38*a),relicSite.z+1.8*(1-a)+.38*a)
   traveller.rotation.y=Math.atan2(relicSite.x-traveller.position.x,relicSite.z-traveller.position.z)
   bounce.position.set(relicSite.x+.17,ground(relicSite.x,relicSite.z)+1.7,relicSite.z-1.0)
   actor.pose(t,1-ease((t-.32)/.23),reach)
   seal.position.set(relicSite.x,ground(relicSite.x,relicSite.z)+1.04+.32*reach,relicSite.z)
   seal.rotation.set(-.26,.4+t*.8,0);seal.scaling.setAll(.78)
   fragment.setEnabled(false)
  }else if(awaken){
   seal.position.set(origin.x,origin.y+1.45,origin.z-.28)
   seal.rotation.set(.03,-.36+t*3.0,0);seal.scaling.setAll(.88*(1-ease((t-.62)/.38)))
   fragment.setEnabled(false)
  }else if(victory||completion){
   seal.position.set(origin.x,origin.y+2.02,origin.z-1.6)
   seal.rotation.set(-.06,.16+.5*t,0);seal.scaling.setAll(1.25)
   fragment.setEnabled(true)
   const joined=completion?1:ease((shot.elapsed-.25)/1.35)
   fragment.position.set(0,.225+.60*(1-joined),-.075-.2*(1-joined))
   fragment.rotation.z=(1-joined)*1.8
  }
  if(awaken||transform){
   const progress=awaken?t:shot.elapsed/5
   const expansion=progress<.56?ease(progress/.56):ease((progress-.56)/.44)
   const scale=awaken?1.0:shot.kind==='beast-transform'?3.8:2.2
   aura.position.set(origin.x,origin.y+.07,origin.z)
   aura.scaling.setAll(scale*(.78+expansion*1.45))
   resonance.position.set(origin.x,origin.y+.4+Math.sin(progress*Math.PI)*(awaken?1.65:phase===3?5.8:3.8),origin.z)
   resonance.scaling.setAll(scale*(.6+Math.sin(progress*Math.PI)*.52))
   glow.alpha=.26+.30*Math.sin(progress*Math.PI)
  }
 }}
}
