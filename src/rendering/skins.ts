import {Color3} from '@babylonjs/core/Maths/math.color'
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import type {Combat} from '../gameplay/combat'
import {forms,choice,gates} from '../gameplay/expansion'
const originals=new WeakMap<Color3,Color3>()
const applied=new WeakMap<TransformNode,string>()
export function dress(root:TransformNode,c:Combat,preview:boolean){
 const id=c.character,idx=preview&&c.previewSkin!==undefined?c.previewSkin:choice(id,'skin')
 const skin=preview||c.run.masteryLevel>=gates[idx]!?idx:0
 const transform=c.signature.alternate&&c.signature.time>0
 const key=id+skin+transform
 if(applied.get(root)===key)return
 applied.set(root,key)
 const palette=(forms[id].skins[skin]?.[1]??'').split(' ').filter(Boolean).map(h=>Color3.FromHexString('#'+h))
 const seen=new Set<object>()
 for(const mesh of root.getChildMeshes()){
  const mat=mesh.material as unknown as {name:string,metadata?:{sculptDye?:boolean},albedoColor?:Color3,diffuseColor?:Color3,emissiveColor?:Color3}
  if(!mat||seen.has(mat))continue
  seen.add(mat)
  if(mat.metadata?.sculptDye&&mat.albedoColor){
   const tint=skin>0?palette[0]:undefined
   mat.albedoColor.copyFrom(tint?Color3.Lerp(Color3.White(),tint.toLinearSpace(),.38):Color3.White());continue
  }
  // Only dye authored costume materials. Leave flesh, beard, leather, wood,
  // eye details, shadows and future unclassified finishes in their native colours.
  const name=mat.name.startsWith(id+' ')?mat.name.slice(id.length+1):mat.name
  const slot=id==='Ironclad'&&name==='gunmetal'?1:slots.get(name)
  if(slot===undefined&&name!=='crimson shadow'&&name!=='oxblood'&&name!=='aubergine')continue
  const tint=slot===undefined?palette[name==='aubergine'?1:3]?.scale(.61):palette[slot]
  const base=mat.albedoColor??mat.diffuseColor
  if(base){
   const source=original(base)
   base.copyFrom(tint?Color3.Lerp(source.toGammaSpace(),tint,slot===4?.96:.87).toLinearSpace():source)
  }
  const glow=mat.emissiveColor
  if(glow&&slot===4){
   const source=original(glow)
   glow.copyFrom(tint?tint.scale(Math.max(source.r,source.g,source.b)):source)
   if(transform)glow.scaleInPlace(2.5)
  }
 }
}

function original(channel:Color3){
 if(!originals.has(channel))originals.set(channel,channel.clone())
 return originals.get(channel)!
}

// Palette order also drives the five swatches in Equipment. Use exact finish
// names so e.g. silver hair and a polished silver blade never share a dye.
const slots=new Map<string,number>()
const finishes=[
 ['tempered steel','outer fabric','weathered stone','violet brocade','oxblood lacquer','canopy','gunmetal','hammered steel','copper silk','woven silk'],
 ['mail','underlayer','slate plates','winding cloth','blued mail','moss','workshirt','plum silk','midnight velvet'],
 ['silver','embroidery','high ridges','antique piping','antique gold','autumn leaf','fasteners','inlay','white gold'],
 ['carmine','sash','worn copper','bronze','patinated bronze','blackened silver'],
 ['focus','blue runes','wisp','crimson fire','living sap','furnace','forge light','airstream','crystal','soul fire','forge gold']
]
finishes.forEach((group,i)=>group.forEach(name=>slots.set(name,i)))
