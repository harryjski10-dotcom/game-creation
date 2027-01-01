import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import type {Scene} from '@babylonjs/core/scene'
import type {Signature} from '../gameplay/signature'
import {rigMesh} from './rig-mesh'
type Unit=Signature['units'][number]
export function summonView(scene:Scene){
 const {joint,shell,material,tube,flush}=rigMesh(scene,'Ashen pact')
 const bone=material('ivory','#d9cdab','organic'),steel=material('blackened steel','#46505c','steel'),jade=material('soul fire','#39ffa3','brass',true),brass=material('forge gold','#edb952','brass',true)
 function build(kind:Unit['kind']){
  const root=new TransformNode('Ally '+kind,scene),arm=joint('weapon',root,.2,.87,0),stone=new TransformNode('grave',scene)
  const legs:TransformNode[]=[]
  if(kind==='wolf'){
   shell('haunch',root,steel,[[.32,.12,.42],[.51,.2,.52],[.68,.14,.41],[.73,0,0]],10)
   shell('muzzle',root,bone,[[.51,.08,.13,.61],[.69,.15,.24,.58],[.81,.13,.13,.5],[.84,0,0,.5]],8)
   for(const side of [-1,1]){
    tube('ear',root,steel,[[side*.08,.78,.48],[side*.1,.94,.43]],[.067,.005])
    tube('eye',root,jade,[[side*.055,.723,.69],[side*.11,.74,.665]],[.019,.014])
    for(const z of [.31,-.31]){
     const leg=joint('paw',root,side*.12,.45,z);legs.push(leg)
     tube('leg',leg,steel,[[0,0,0],[0,-.24,-z*.23],[0,-.44,.04]],[.084,.05,.043])
    }
   }
   tube('tail',root,steel,[[0,.58,-.38],[0,.39,-.72],[0,.33,-.89]],[.095,.09,.01])
  }else if(kind==='guardian'){
   const bark=material('bark','#60432a','organic')
   shell('trunk',root,bark,[[0,.37,.31],[.88,.25,.23],[1.34,.56,.38],[1.61,.26,.3],[1.78,0,0]],9)
   for(const side of [-1,1]){
    tube('bough',root,bark,[[0,1.25,0],[side*.67,1.13,.08],[side*.72,.48,.26]],[.18,.19,.12])
    tube('crown',root,bark,[[0,1.41,0],[side*.38,1.96,0],[side*.49,2.25,.13]],[.16,.08,.01])
    tube('eye',root,jade,[[side*.05,1.42,.36],[side*.18,1.46,.34]],[.039,.02])
   }
  }else if(kind==='drone'){
   shell('rotor',root,steel,[[-.18,0,0],[0,.24,.24],[.14,.13,.13],[.18,0,0]],8)
   tube('sensor',root,brass,[[0,0,.16],[0,0,.29]],[.1,.05])
  }else if(kind==='copy'){
   shell('projection',root,jade,[[.16,.05,.06],[.52,.15,.12],[1,.25,.15],[1.1,.09,.08],[1.24,.14,.14],[1.39,0,0]],9)
   tube('board',root,steel,[[0,.1,-.6],[0,.05,0],[0,.14,.6]],[.06,.15,.06])
  }else if(kind!=='weapon'&&kind!=='turret'){
   if(kind!=='grave'){
    shell('helm',root,steel,[[1.09,.157,.16],[1.23,.16,.16],[1.32,0,0]],10)
    tube('visor',root,brass,[[-.1,1.105,.14],[.1,1.105,.14]],[.019,.019])
    for(const side of [-1,1])tube('pauldron',root,steel,[[side*.13,.94,0],[side*.32,.89,0]],[.11,.12])
   }
   shell('headstone',stone,steel,[[0,.31,.12],[.61,.28,.1],[.78,.18,.08],[.83,0,0]],8)
   tube('seal',stone,jade,[[0,.23,.125],[0,.68,.125]],[.028,.028])
   tube('seal',stone,jade,[[-.14,.52,.125],[.14,.52,.125]],[.022,.022])
   shell('breastplate',root,steel,[[.46,.16,.12],[.62,.11,.1],[.88,.23,.14],[.96,.15,.11]],10)
   shell('skull',root,bone,[[.94,.074,.1],[1.05,.14,.15],[1.17,.135,.14],[1.23,.07,.08],[1.25,0,0]],12)
   for(const s of [-1,1]){
    const leg=joint('femur',root,s*.098,.51);legs.push(leg)
    tube('shin',leg,bone,[[0,0,0],[0,-.24,.035],[0,-.47,0],[0,-.48,.13]],[.055,.048,.03,.044])
    tube('arm',s===1?arm:root,bone,s===1?[[0,0,0],[.08,-.26,0],[.08,-.35,.2]]:[[-.2,.88,0],[-.31,.61,0],[-.27,.56,.2]],[.054,.041,.035])
    tube('eye',root,jade,[[s*.025,1.096,.145],[s*.09,1.11,.12]],[.028,.018])
    for(let j=0;j<3;j++)tube('rib',root,bone,[[0,.64+j*.07,.13],[s*.16,.68+j*.07,.09]],[.016,.02])
   }
  }else stone.setEnabled(false)
  if(kind==='turret'){
   shell('tripod',root,steel,[[0,.52,.52],[.13,.43,.43],[.19,.21,.21],[.75,.17,.17],[.87,.35,.35],[1.02,.23,.23]],10)
   arm.position.set(0,.94,0)
   for(const s of [-1,1])tube('cannon',arm,brass,[[s*.12,0,0],[s*.12,0,.48],[s*.12,0,.65]],[.11,.08,.095],10)
  }else{
   if(kind==='archer')tube('bow',arm,bone,[[0,-.53,.2],[0,0,.4],[0,.5,.2]],[.02,.035,.02])
   if(kind==='weapon')arm.position.set(0,0,0)
   tube('edge',arm,kind==='grave'?steel:brass,[[.08,-.52,.21],[.08,-.18,.21],[.08,.34,.21],[.08,.53,.21]],[.03,.081,.063,.002],6)
   tube('crossguard',arm,kind==='grave'?jade:steel,[[-.09,-.21,.21],[.25,-.21,.21]],[.03,.03])
  }
  if(['wolf','guardian','copy','drone'].includes(kind))arm.setEnabled(false)
  flush()
  return {root,arm,stone,legs,kind}
 }
 const pool:ReturnType<typeof build>[]=[]
 return (sig:Signature,offset:number)=>{
  for(const item of pool){item.root.setEnabled(false);item.stone.setEnabled(false)}
  for(const u of sig.units){
   let item=pool.find(v=>v.kind===u.kind&&!v.root.isEnabled())
   if(!item){item=build(u.kind);pool.push(item)}
   const {root,arm,stone,legs}=item
   root.setEnabled(true);root.position.set(u.x+offset,u.y-Math.max(0,.6-u.age)*2,u.z)
   root.rotation.y=u.yaw;root.scaling.setAll(Math.min(1,u.life*2))
   if(legs.length){
    stone.setEnabled(u.age<2&&['grave','archer','armoured'].includes(u.kind));stone.position.set(u.home.x+offset,u.home.y-.85*Math.max(0,1-u.age*5,u.age-1),u.home.z-.38)
    legs.forEach((leg,i)=>leg.rotation.x=Math.sin((u.stride??u.age*9)+i*Math.PI)*.47*(u.walk??1))
   }
   arm.rotation.x=u.kind==='turret'?0:u.kind==='weapon'?1.45+.6*Math.sin(u.age*5):1.6*Math.max(0,(u.attack-.54)*3.5)
  }
 }
}
