// Original ASHWROUGHT cinematic character. The ordinary wayfarer is not a
// playable form or an Ironclad reskin. All mesh geometry and material charts
// are authored here; no third-party character files or animations are used.
import type {Scene} from '@babylonjs/core/scene'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {craftedSurface,atlasUV,surfaceLightBias,linear,type Surface} from './surfaces'
import {taperedTube} from './procedural-mesh'
import type {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial'

type Point=readonly [number,number,number]
type Ring=readonly [number,number,number,number?,number?]
type Finish={mat:PBRMaterial,tile:Surface}
const TAU=Math.PI*2
export function createTraveller(scene:Scene){
 const root=new TransformNode('Cinematic ordinary adventurer',scene)
 const group=(name:string,parent:TransformNode,x=0,y=0,z=0)=>{const n=new TransformNode('Traveller · '+name,scene);n.parent=parent;n.position.set(x,y,z);return n}
 function finish(name:string,hex:string,tile:Surface,detail=true):Finish{
  const mat=craftedSurface(scene,'Traveller · '+name,detail,false)
  const c=Color3.FromHexString(hex);mat.albedoColor.set(linear(c.r),linear(c.g),linear(c.b))
  surfaceLightBias(scene,mat,1.15,1.24,.85)
  return {mat,tile}
 }
 const wool=finish('woven forest wool','#647b64','cloth'),fold=finish('deep cloak lining','#394c43','cloth'),
  tunic=finish('weathered sage tunic','#798270','cloth'),pants=finish('charcoal breeches','#55564c','cloth'),
  leather=finish('aged chestnut leather','#795239','organic'),edge=finish('leather piping','#382e25','organic'),
  strap=finish('stitched oxhide','#a08151','organic'),brass=finish('antique brass','#c5a671','brass'),
  steel=finish('scuffed iron','#87908d','steel'),skin=finish('sun-weathered skin','#d1a489','organic',false),
  lip=finish('lips','#956c5d','organic',false),hair=finish('brown hair and brows','#514333','cloth',false),
  eye=finish('eye whites','#d3cfc1','organic',false),iris=finish('grey-green iris','#545f51','organic',false),
  bed=finish('rolled canvas blanket','#a99b79','cloth'),sole=finish('dark boot soles','#40382c','organic')
 function mesh(name:string,parent:TransformNode,f:Finish,p:number[],indices:number[],uv:number[]){
  const m=new Mesh('Traveller · '+name,scene),v=new VertexData(),normals:number[]=[]
  VertexData.ComputeNormals(p,indices,normals);v.positions=p;v.indices=indices;v.normals=normals;v.uvs=uv
  v.applyToMesh(m);m.parent=parent;m.material=f.mat;m.isPickable=false
  return m
 }
 // Connected oval sections. Longitudinal seam shares its normal, and the ring
 // profile follows the actual shape of a garment, body part or accessory.
 function rings(name:string,parent:TransformNode,f:Finish,rows:readonly Ring[],n=20,folds=0,start=0,end=TAU){
  const p:number[]=[],uv:number[]=[],ix:number[]=[],closed=end-start>TAU-.001
  const count=closed?n:n+1
  for(let j=0;j<rows.length;j++){
   const [y,rx,rz,z=0,x=0]=rows[j]!
   for(let i=0;i<count;i++){
    const a=start+(end-start)*i/n,wrinkle=1+folds*(.62*Math.cos(a*7+j*.19)+.38*Math.sin(a*11-j*.35))
    p.push(x+Math.sin(a)*rx*wrinkle,y+(folds*.03)*Math.sin(a*5),z+Math.cos(a)*rz*wrinkle)
    uv.push(...atlasUV(f.tile,i/n,j/(rows.length-1)))
    if(j&&i<n&&(closed||i+1<count)){
     const k=(j-1)*count+i,k1=(j-1)*count+(i+1)%count,l=j*count+i,l1=j*count+(i+1)%count
     ix.push(k,l,l1,k,l1,k1)
    }
   }
  }
  if(closed)for(let i=1;i<n-1;i++)ix.push(0,i,i+1,(rows.length-1)*n,(rows.length-1)*n+i+1,(rows.length-1)*n+i)
  return mesh(name,parent,f,p,ix,uv)
 }
 function trim(name:string,parent:TransformNode,f:Finish,pts:readonly Point[],r=.009,sides=6){
  const d=taperedTube(pts.map(point=>({point,radius:r})),sides,0)
  return mesh(name,parent,f,d.positions,d.indices,Array.from({length:d.uv.length/2},(_,i)=>atlasUV(f.tile,d.uv[2*i]!,d.uv[2*i+1]!)).flat())
 }
 function band(name:string,parent:TransformNode,f:Finish,y:number,rx:number,rz:number,h:number,z=0){
  return rings(name,parent,f,[[y-h/2,rx*.98,rz*.98,z],[y-h*.35,rx,rz,z],[y+h*.35,rx,rz,z],[y+h/2,rx*.98,rz*.98,z]],24)
 }
 function oval(name:string,parent:TransformNode,f:Finish,x:number,y:number,z:number,rx:number,ry:number,rz:number,n=16){
  const rows:Ring[]=Array.from({length:9},(_,i)=>{const a=-Math.PI/2+.025+(Math.PI-.05)*i/8;return [y+ry*Math.sin(a),rx*Math.cos(a),rz*Math.cos(a),z,x]})
  return rings(name,parent,f,rows,n)
 }
 // Full scale proportion: 1.91m hood height, narrow head, shoulders distinct
 // from hips. Joint pivots align under overlapping tailored clothing.
 const hips=group('pelvis rig',root,0,.87),torso=group('spine rig',hips)
 rings('belt-length tailored jerkin',torso,tunic,[[-.12,.218,.134],[-.04,.242,.15],[.09,.204,.135],[.24,.217,.146],[.39,.266,.157],[.49,.28,.141],[.56,.196,.116],[.60,.104,.091]],28,.034)
 rings('leather fitted waistcoat',torso,leather,[[.025,.209,.145],[.13,.219,.152],[.29,.237,.159],[.43,.271,.164],[.49,.257,.145]],24,.015)
 // Layered coat skirts; open centre split leaves separate moving legs readable.
 rings('knee-length split coat',hips,wool,[[-.35,.32,.202,-.03],[-.27,.30,.197,-.027],[-.13,.258,.174,-.01],[.015,.229,.156]],28,.064,.38,TAU-.38)
 for(const s of [-1,1]){
  trim('coat front stitched edging',hips,strap,[[s*.12,-.35,.158],[s*.105,-.25,.16],[s*.09,-.12,.15],[s*.086,.012,.147]],.008)
  trim('waistcoat seam',torso,edge,[[s*.12,.025,.126],[s*.136,.22,.139],[s*.16,.38,.135],[s*.12,.49,.13]],.006)
 }
 band('waist belt',hips,edge,.005,.244,.164,.072)
 band('belt raised border',hips,strap,.032,.245,.166,.012)
 band('belt lower stitching',hips,strap,-.021,.245,.167,.011)
 trim('rectangular belt buckle',hips,brass,[[-.045,-.023,.174],[.045,-.023,.174],[.045,.032,.174],[-.045,.032,.174],[-.045,-.023,.174]],.009)
 trim('buckle tongue',hips,brass,[[0,.004,.181],[.051,.004,.181]],.005)
 // Broad layered cloak collar and open drape: fold crests are true geometry,
 // not a painted cylinder. Front opening and overlapping hem remain legible.
 rings('shoulder mantle',torso,wool,[[.37,.30,.182,-.016],[.44,.335,.195,-.012],[.51,.30,.178,-.022],[.57,.19,.13],[.62,.115,.105]],32,.045,.42,TAU-.42)
 const cape=group('cloak drape rig',torso,0,.48,-.025)
 rings('long open travelling cloak',cape,wool,[[-.90,.353,.206,-.07],[-.76,.33,.204,-.06],[-.54,.285,.178,-.049],[-.30,.28,.17,-.035],[-.10,.30,.184,-.008],[.018,.28,.175]],36,.10,.98,TAU-.98)
 rings('cloak woven hem',cape,fold,[[-.905,.357,.209,-.07],[-.875,.355,.210,-.07],[-.84,.345,.208,-.066]],36,.10,.98,TAU-.98)
 for(const s of [-1,1])trim('cloak bound edge',cape,fold,[[s*.295,-.90,.045],[s*.267,-.72,.058],[s*.238,-.44,.065],[s*.26,-.20,.086],[s*.235,.01,.097]],.012)
 oval('mantle clasp',torso,brass,.037,.48,.179,.034,.034,.011)
 trim('clasp chain',torso,brass,[[-.09,.48,.173],[-.048,.452,.186],[.018,.48,.19]],.006)
 // Face and hood: shaped chin, cheekbones, temple, brow and crown.
 const head=group('neck and head rig',torso,0,.602,0)
 rings('neck',head,skin,[[-.05,.066,.064],[.02,.066,.064],[.06,.08,.069]],18)
 rings('sculpted face',head,skin,[[.033,.038,.053,.027],[.058,.071,.070,.018],[.095,.093,.086,.006],[.145,.102,.094,.002],[.192,.100,.095,-.002],[.238,.095,.087,-.006],[.275,.070,.070,-.011],[.296,.031,.035,-.012]],32)
 // Nose bridge, nostril wings, eyes and recessed brows use small connected
 // anatomical surfaces, not oversized spherical features.
 const nose= rings('nose bridge',head,skin,[[.117,.021,.014,.102],[.139,.025,.023,.106],[.162,.015,.017,.094],[.192,.011,.008,.087]],12)
 void nose
 for(const s of [-1,1]){
  oval('nostril wing',head,skin,s*.017,.127,.112,.013,.009,.012,12)
  oval('eye socket',head,lip,s*.042,.172,.086,.030,.014,.008,12)
  oval('eye',head,eye,s*.042,.173,.091,.024,.009,.008,12)
  oval('iris',head,iris,s*.040,.173,.100,.008,.008,.003,12)
  trim('upper eyelid',head,hair,[[s*.02,.175,.096],[s*.042,.182,.099],[s*.064,.174,.088]],.003,5)
  trim('brow',head,hair,[[s*.015,.197,.095],[s*.04,.201,.096],[s*.069,.194,.082]],.006,6)
  oval('ear',head,skin,s*.098,.14,-.005,.016,.035,.021,12)
 }
 trim('closed mouth',head,lip,[[-.025,.087,.080],[0,.084,.094],[.025,.087,.080]],.004,6)
 rings('hair under hood',head,hair,[[.17,.105,.099,-.010],[.22,.108,.101,-.011],[.27,.088,.079,-.010],[.302,.026,.034,-.01]],24,0,.75,TAU-.75)
 // The hood is open at the face all the way down; front rim wraps around
 // temples and crown, leaving eyes, cheekbones and nose unobstructed.
 rings('structured open wool hood',head,wool,[[.014,.111,.106,-.012],[.08,.137,.139,-.024],[.17,.132,.149,-.027],[.25,.137,.147,-.039],[.31,.121,.128,-.048],[.346,.073,.083,-.052],[.363,.016,.025,-.054]],32,.04,.89,TAU-.89)
 for(const s of [-1,1])trim('hood face binding',head,fold,[[s*.086,.014,.054],[s*.106,.08,.063],[s*.103,.17,.067],[s*.107,.25,.054],[s*.095,.31,.032],[s*.057,.346,0],[s*.013,.363,-.038]],.009)
 // Practical pack frame, stitched flap, canvas roll, retaining straps and
 // side pouch. Packed equipment is visually attached to the body.
 const pack=group('travelling pack',torso,0,.28,-.193)
 rings('soft leather backpack',pack,leather,[[-.25,.14,.075,-.065],[-.21,.20,.105,-.081],[.04,.198,.113,-.086],[.19,.16,.101,-.072],[.22,.10,.06,-.065]],24,.03)
 rings('overlapping pack flap',pack,strap,[[.06,.177,.121,-.087],[.13,.188,.125,-.083],[.208,.157,.103,-.069]],24,.02,1.25,TAU-1.25)
 for(const s of [-1,1]){
  trim('pack strap front',torso,strap,[[s*.14,.01,.15],[s*.173,.22,.154],[s*.184,.43,.153],[s*.145,.54,.026],[s*.15,.47,-.16]],.018,8)
  trim('pack flap strap',pack,edge,[[s*.10,-.23,-.172],[s*.11,-.02,-.199],[s*.105,.16,-.196],[s*.085,.21,-.09]],.017,8)
  oval('pack fastener',pack,steel,s*.105,.08,-.211,.018,.021,.007,12)
 }
 const roll=group('bedroll axis',pack,0,.245,-.105);roll.rotation.z=Math.PI/2
 rings('canvas rolled blanket',roll,bed,[[-.245,.067,.067],[-.22,.083,.081],[.22,.083,.081],[.245,.067,.067]],24,.025)
 for(const a of [-.12,.12])band('blanket lash',roll,edge,a,.087,.085,.028)
 for(const s of [-1,1])trim('blanket spiral',roll,fold,Array.from({length:24},(_,i)=>{
  const a=i/23*TAU*2.2,r=.006+.064*i/23;return [r*Math.sin(a),s*.247,r*Math.cos(a)] as const
 }),.004)
 const pouch=group('small hip satchel',hips,-.252,-.025,.057);pouch.rotation.z=-.17
 rings('satchel body',pouch,leather,[[-.22,.09,.065],[-.20,.12,.083],[.01,.128,.087],[.045,.10,.07]],20,.022)
 rings('satchel flap',pouch,strap,[[-.09,.113,.09,.008],[.012,.129,.093,.004],[.047,.10,.073]],20,.025,-1.42,1.42)
 oval('satchel stud',pouch,brass,0,-.057,.101,.016,.016,.009,12)
 const legs=[-1,1].map(s=>{
  const hip=group('hip '+s,hips,s*.13,-.003,0)
  rings('tailored thigh',hip,pants,[[-.435,.087,.084,.01],[-.34,.108,.102],[ -.13,.128,.12],[-.03,.125,.122],[.05,.106,.10]],22,.035)
  const knee=group('knee '+s,hip,0,-.42,.006)
  rings('lower breeches',knee,pants,[[-.25,.072,.065],[-.11,.092,.081],[.015,.092,.089],[.059,.08,.082]],20,.05)
  rings('fitted leather boot shaft',knee,leather,[[-.36,.079,.077],[-.24,.085,.086],[-.10,.105,.087],[ -.074,.107,.085]],24,.018)
  band('boot cuff',knee,edge,-.093,.109,.093,.055)
  const ankle=group('ankle '+s,knee,0,-.355,0)
  rings('shaped boot and rounded toe',ankle,leather,[[-.072,.095,.166,.065],[-.046,.096,.168,.064],[.013,.09,.154,.052],[.06,.077,.112,.016],[.09,.074,.075,-.005]],28)
  band('welt and sole',ankle,sole,-.069,.099,.17,.032,.065)
  for(let j=0;j<5;j++){
   const y=-.14-j*.036
   trim('crossed boot laces',knee,strap,[[-.032,y,.085],[.032,y-.024,.084]],.0038,5)
   trim('crossed boot laces',knee,strap,[[.032,y,.085],[-.032,y-.024,.084]],.0038,5)
  }
  return {hip,knee,ankle}
 })
 const arms=[-1,1].map(s=>{
  const shoulder=group('shoulder '+s,torso,s*.274,.485,-.005)
  rings('upper sleeve',shoulder,tunic,[[-.295,.066,.067],[-.21,.088,.084],[-.06,.104,.102],[.035,.101,.095],[.065,.068,.067]],22,.045)
  const elbow=group('elbow '+s,shoulder,0,-.284,0)
  rings('forearm sleeve',elbow,wool,[[-.235,.056,.056],[-.13,.075,.078],[.016,.074,.073],[.06,.065,.065]],20,.05)
  rings('reinforced leather bracer',elbow,leather,[[-.23,.06,.061],[-.19,.072,.077],[-.09,.081,.085],[ -.065,.074,.075]],20)
  for(const y of [-.205,-.085])band('bracer cinch',elbow,strap,y,.079,.081,.025)
  const hand=group('wrist '+s,elbow,0,-.245,0)
  rings('hand in fingerless glove',hand,edge,[[-.082,.04,.026,.008],[-.055,.044,.034],[.02,.043,.035],[.04,.032,.03]],16)
  for(let i=0;i<4;i++)oval('articulated finger tip',hand,skin,s*(-.028+i*.018),-.092+Math.abs(i-1.5)*.009,.012,.009,.038,.012,9)
  trim('curled thumb',hand,skin,[[s*.039,-.024,.009],[s*.053,-.044,.027],[s*.046,-.066,.034]],.014,8)
  return {shoulder,elbow,hand}
 })
 return {root,pose(t:number,walk:number,reach:number){
  const turn=t*TAU*2.15,stride=Math.sin(turn)*walk
  hips.position.y=.87+.023*Math.abs(Math.sin(turn))*walk-.026*reach
  hips.rotation.y=stride*.05;torso.rotation.x=.06*walk+.09*reach;torso.rotation.z=.035*stride
  head.rotation.x=.12*reach-.025*walk;head.rotation.y=.07*(1-reach)*Math.sin(t*4)
  cape.rotation.x=.04+.08*walk+.032*Math.sin(t*14);cape.rotation.z=.035*stride
  legs.forEach(({hip,knee,ankle},i)=>{
   const a=turn+i*Math.PI,swing=Math.sin(a)
   hip.rotation.x=.43*swing*walk;knee.rotation.x=.52*Math.max(0,-swing)*walk
   ankle.rotation.x=-hip.rotation.x*.45-knee.rotation.x*.52
   hip.rotation.z=(i===0?-.03:.03)
  })
  arms.forEach(({shoulder,elbow,hand},i)=>{
   const s=i===0?-1:1,r=i===1?reach:0
   shoulder.rotation.z=s*(.105-.04*r)
   shoulder.rotation.x=.34*Math.sin(turn+i*Math.PI+Math.PI)*walk-1.23*r
   elbow.rotation.x=-.13-.18*walk-.36*r
   hand.rotation.x=.11*r
  })
 }}
}
