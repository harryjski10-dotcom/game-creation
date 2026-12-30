import {Stride} from './boss-stride'
import masks from './boss-masks.json'
import {sectionAxis,sweep,mask,eye} from './organic'
import type {Scene} from '@babylonjs/core/scene'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import type {Material} from '@babylonjs/core/Materials/material'
import {craftedSurface,chartSculpt,surfaceLightBias} from './surfaces'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'

type P=[number,number,number]
type Ring=[number,number,number,number,number]
type Track=[number,number][]
const {sin,cos,PI}=Math
const bark=0x393d39,shadowBark=0x26282b,grain=0x807965,cedar=0x4c5044,pale=0xd0c7a7,moss=0x53673b,lichen=0x88a45a,fern=0x748d45,coal=0x27252a,ivory=0xffedbb,emerald=0x65dfad
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
function curve(t:number,keys:Track){
 if(t<=keys[0]![0])return keys[0]![1]
 for(let i=1;i<keys.length;i++){const [b,y]=keys[i]!,[a,x]=keys[i-1]!;if(t<=b)return x+(y-x)*smooth((t-a)/(b-a))}
 return keys.at(-1)![1]
}
const pulse=(t:number,a=.33,b=.55,c=.92)=>curve(t,[[0,0],[a,1],[b,1],[c,0],[1,0]])

/**
 * Original faceted wood sculpture: continuous elliptical cross-sections rather
 * than overlapping scaled cones, tapered grain relief, joint collars, mask,
 * cloven hooves, branching crown and phase grafts. Geometry is baked once, one
 * vertex-coloured mesh per articulated part and material. No external assets.
 */
export function beast(scene:Scene){
 const root=new TransformNode('Ancient Forest Beast',scene)
 function joint(parent:TransformNode,name:string,x=0,y=0,z=0){
  const j=new TransformNode(name,scene);j.parent=parent;j.position.set(x,y,z);return j
 }
 const frame=joint(root,'Living root frame'),body=joint(frame,'Cedar heartwood',0,4.02)
 const neck=joint(body,'Briar mane',0,.35,1.85),head=joint(neck,'Votive mask',0,2.35,1.18)
 const horns=joint(head,'Crown of the elder grove',0,.6,-.1)
 const phase2=joint(horns,'Second crown graft'),phase3=joint(horns,'Third crown graft')
 const tail=joint(body,'Trailing root',0,.16,-2.74)
 const timber=craftedSurface(scene,'Weathered heartwood',true,false),sap=new StandardMaterial('Emerald sap channels',scene)
 timber.albedoColor=new Color3(.98,.98,.94);surfaceLightBias(scene,timber,1.14,1.12,.75)
 timber.backFaceCulling=false;sap.backFaceCulling=false;sap.disableLighting=true;sap.emissiveColor=new Color3(.28,.94,.72)
 const batches=new Map<TransformNode,Map<Material,{p:number[],i:number[],c:number[]}>>()
 let seed=84
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function bucket(j:TransformNode,lit:boolean){
  const m=lit?sap:timber
  if(!batches.has(j))batches.set(j,new Map())
  const batch=batches.get(j)!
  if(!batch.has(m))batch.set(m,{p:[],i:[],c:[]})
  return batch.get(m)!
 }
 // A continuous, closed mesh with a stable, local elliptical cross-section.
 function loft(j:TransformNode,rings:Ring[],color:number,sides=10,lit=false,rough=.035){
  let previous:Vector3|undefined
  const rows:P[][]=[],centres=rings.map(r=>Vector3.FromArray(r.slice(0,3)))
  const grainStrip=Array.from({length:sides},()=>.92+rand()*.12)
  for(let k=0;k<rings.length;k++){
   const centre=centres[k]!,r=rings[k]!,t=centres[Math.min(rings.length-1,k+1)]!.subtract(centres[Math.max(0,k-1)]!).normalize()
   const u=sectionAxis(t,previous),v=Vector3.Cross(t,u)
   previous=u
   rows.push(Array.from({length:sides},(_,n)=>{
    const a=2*PI*n/sides,q=1+rough*(sin(n*3.7+k*.86))
    return centre.add(u.scale(Math.max(.001,r[3])*cos(a)*q)).add(v.scale(Math.max(.001,r[4])*sin(a)*q)).asArray() as P
   }))
  }
  sweep(bucket(j,lit),rows,color,grainStrip,rings[0]![3]<.115?undefined:[centres[0]!.asArray() as P,centres.at(-1)!.asArray() as P])
 }
 function pod(j:TransformNode,x:number,y:number,z:number,w:number,h:number,d:number,color:number,lit=false,sides=10){
  loft(j,[[x,y-h,z,.003,.003],[x,y-h*.6,z,w*.72,d*.69],[x,y+.05*h,z,w,d],[x,y+h*.65,z,w*.72,d*.74],[x,y+h,z,.003,.003]],color,w<.45?Math.min(7,sides):sides,lit)
 }
 function branch(j:TransformNode,points:P[],radius:number,color:number,lit=false,sides=6,tip=.002){
  const n=points.length-1
  if(radius<.09)sides=Math.min(sides,5)
  loft(j,points.map(([x,y,z],i)=>{const r=radius*(1-i/n)**.78+tip*(i/n);return [x,y,z,r,r] as Ring}),color,sides,lit,.055)
 }
 // Small angular leaves use a ridge rather than globular tufts.
 function leaf(j:TransformNode,a:P,b:P,w:number,color:number){
  const {p,i,c}=bucket(j,false),A=Vector3.FromArray(a),B=Vector3.FromArray(b),d=B.subtract(A)
  const side=Vector3.Cross(d,Math.abs(d.z)>.5?Vector3.Up():Vector3.Forward()).normalize().scale(w)
  const mid=A.add(d.scale(.43)),crest=mid.add(Vector3.Up().scale(w*.39)),off=p.length/3
  for(const [v,k] of [[A,.7],[mid.add(side),.92],[B,1.15],[mid.subtract(side),.86],[crest,1.04]] as [Vector3,number][]){p.push(...v.asArray());c.push((color>>16)*k/255,((color>>8)&255)*k/255,(color&255)*k/255,1)}
  i.push(off,off+1,off+4,off+1,off+2,off+4,off+2,off+3,off+4,off+3,off,off+4)
 }
 function sprig(j:TransformNode,x:number,y:number,z:number,s:number,dir=1){
  const tip:P=[x+dir*.3*s,y+.75*s,z-.4*s]
  branch(j,[[x,y,z],[x+dir*.08*s,y+.38*s,z-.16*s],tip],.045*s,moss)
  for(let n=0;n<4;n++)for(const k of [-1,1]){
   const a=.15+.18*n,px=x+dir*.3*s*a,py=y+.75*s*a,pz=z-.4*s*a
   leaf(j,[px,py,pz],[px+k*(.45-.06*n)*s,py+.27*s,pz-.18*s],(.12-.012*n)*s,n%2?lichen:fern)
  }
 }
 // Tapered torso with real chest, loin and haunch volumes.
 loft(body,[[0,.08,-3.08,.03,.03],[0,.08,-2.77,.82,.98],[0,.03,-2.16,1.24,1.22],[0,-.03,-1.45,1.12,1.03],[0,-.16,-.63,.88,.91],[0,-.17,.33,1.18,1.21],[0,-.03,1.22,1.42,1.45],[0,.1,1.86,1.37,1.53],[0,.23,2.42,.78,.88],[0,.29,2.69,.045,.045]],bark,14)
 loft(neck,[[0,-.5,-.45,.76,.87],[0,.07,-.15,1.13,1.09],[0,.66,.14,.95,1.03],[0,1.34,.55,.75,.77],[0,1.97,.86,.55,.58],[0,2.41,1.16,.48,.49]],cedar,12)
 // Wooden keel, split layers and layered back plates stay on the fitted body.
 loft(body,[[0,-.42,-2.42,.28,.34],[0,-.91,-1.65,.45,.48],[0,-1,-.15,.55,.42],[0,-1.17,1.1,.7,.51],[0,-.57,2.31,.4,.31]],shadowBark,10)
 for(let k=0;k<11;k++){
  const z=-2.45+k*.43,h=z<-.9?1.1+.14*sin(k):1.03+.4*smooth((z+.7)/2.1)
  pod(body,0,h,z,.41+.05*sin(k),.2+.06*sin(k*2),.39,k%3===1?grain:cedar)
  const peak=h+.22+.1*sin(k*4.1)
  branch(body,[[0,h,z],[.12,peak,z-.13],[-.09,peak+.12,z-.32]],.15,pale)
  if(k%2===0)sprig(body,0,h+.12,z,.78,k%4===0?1:-1)
 }
 for(const s of [-1,1]){
  // Moss overhangs the withers, tapering into the lumbar spine.
  for(let k=0;k<7;k++){
   const z=1.64-k*.53,y=1.39-k*.066
   pod(body,s*.58,y,z,.53,.25,.48,k%2?moss:fern)
   leaf(body,[s*.56,y+.13,z],[s*1.31,y-.43,z-.48],.44,k%3?moss:lichen)
   leaf(body,[s*.63,y+.14,z],[s*1.13,y-.09,z+.21],.31,fern)
  }
  // The rib plates sweep around the heartwood, not through the belly.
  for(let k=0;k<8;k++){
   const z=-1.6+k*.49,wide=z<-.8?1.05:.95+.46*smooth((z+.8)/2.2),h=z<-.8?1.08:1.06+.38*smooth((z+.8)/2.2)
   branch(body,[[s*.18,h*.91,z],[s*wide*.67,h*.71,z-.07],[s*(wide+.06),h*.12,z-.21],[s*wide*.86,-h*.66,z-.55],[s*.36,-h*.9,z-.68]],.112,k%3===0?grain:cedar)
   branch(body,[[s*wide*.66,h*.72,z-.04],[s*(wide+.105),h*.17,z-.18],[s*wide*.89,-h*.55,z-.47]],.035,k%2?shadowBark:pale)
   if(k%3===0)branch(body,[[s*(wide+.132),h*.23,z-.17],[s*wide*.96,-h*.19,z-.28],[s*wide*.83,-h*.55,z-.48]],.028,emerald,true,5)
  }
  // Chest root strands and visible grain in the keel open toward the front.
  for(let k=0;k<3;k++){
   const dx=.23+k*.24
   branch(body,[[s*dx,.76,2.25],[s*(dx+.1),.28,2.57],[s*(dx+.06),-.21,2.51],[s*dx*.74,-.73,2.08],[s*dx*.56,-1.12,1.49]],.105, k%2?grain:cedar)
  }
  // Long branching grain on haunches and flank.
  for(let n=0;n<5;n++){
   const y=-.68+n*.25
   branch(body,[[s*.71,y,-2.76],[s*1.23,y+.12,-2.25],[s*1.18,y+.02,-1.68],[s*.88,y-.12,-.92]],.062,n%2?grain:shadowBark)
  }
  // Shoulder roots and overhanging lichen divide the leg articulation naturally.
  pod(body,s*.88,.79,1.48,.59,.78,.79,cedar)
  branch(body,[[s*.34,1.42,1.57],[s*1.08,1.13,1.75],[s*1.47,.34,1.82],[s*1.15,-.45,2.04]],.18,grain)
  for(let k=0;k<4;k++)sprig(body,s*(.66+.13*k),.85+.12*sin(k),-2.11+k*.39,.6+.18*rand(),s)
  // Long interlocking mane blades, wrapping the neck in longitudinal grain.
  for(let k=0;k<6;k++){
   const y=.07+.33*k,z=.34+.15*k,w=1-.086*k
   branch(neck,[[s*.26,y+.22,z+.48],[s*w,y+.23,z+.24],[s*(w+.12),y-.14,z-.52],[s*(w+.18),y-.58,z-.92]],.22,k%3===0?grain:shadowBark)
   branch(neck,[[s*w*.68,y+.22,z+.53],[s*(w+.1),y-.04,z+.1],[s*(w+.1),y-.33,z-.41]],.07,pale)
  }
  branch(neck,[[s*.31,-.24,.84],[s*.58,.32,.94],[s*.65,1.02,1.1],[s*.41,1.85,1.29]],.07,emerald,true)
  sprig(neck,s*.86,.72,-.67,.9,s)
 }
 // A stag-like mask: elongated snout, brow, eye recesses, sculpted jaw and ears.
 mask(bucket(head,false),masks.stag,shadowBark,cedar)
 pod(head,0,-.415,1.759,.32,.207,.178,coal,false,14)
 // One tapered ivory blaze follows the nasal bridge.
 loft(head,[[0,.82,-.06,.13,.09],[0,.79,.34,.2,.11],[0,.59,.73,.16,.085],
  [0,.33,.983,.082,.05],[0,.08,1.25,.03,.031],[0,-.17,1.59,.006,.006]],pale,10)
 for(const s of [-1,1]){
  eye(bucket(head,false),bucket(head,true),s,true)
  branch(head,[[s*.295,.472,.761],[s*.401,.358,.862],[s*.502,.289,.867],[s*.565,.266,.818],[s*.667,.306,.687],[s*.732,.403,.49],[s*.704,.51,.211]],.058,pale,false,8)
  // Sweep the grain out from the lacrimal ridge into the ear.
  branch(head,[[s*.49,.192,.842],[s*.58,.227,.791],[s*.692,.28,.664],[s*.748,.31,.51],[s*.747,.31,.26]],.031,grain)
  branch(head,[[s*.717,.125,.541],[s*.721,.17,.405],[s*.739,.232,.217],[s*.764,.4,-.015]],.037,shadowBark)
  branch(head,[[s*.72,.15,.484],[s*.659,-.041,.646],[s*.493,-.166,.984],[s*.31,-.329,1.511]],.059,grain,false,8)
  pod(head,s*.157,-.419,1.871,.065,.044,.034,0x111118,false,8)
  branch(head,[[s*.04,-.615,1.742],[s*.203,-.629,1.664],[s*.288,-.612,1.352],[s*.394,-.506,.844]],.018,coal)
  loft(head,[[s*.47,.28,-.35,.25,.25],[s*.88,.39,-.47,.38,.16],[s*1.23,.64,-.66,.26,.12],[s*1.62,.89,-.89,.001,.001]],shadowBark,8)
  leaf(head,[s*.8,.44,-.52],[s*1.49,.83,-.82],.23,grain)
  branch(head,[[s*.36,.7,-.18],[s*.56,.88,-.24],[s*.72,1.14,-.38]],.2,cedar)
  // Majestic wide crown, with curved main beams and secondary crooked tines.
  const mirror=(q:P[])=>q.map(([x,y,z])=>[s*x,y,z] as P)
  const crown=(j:TransformNode,pts:P[],r:number,c=emerald,lit=false)=>branch(j,mirror(pts),r,c,lit,9)
  const beam:P[]=[[.42,0,0],[.72,.6,-.22],[1.13,1.15,-.56],[1.95,1.52,-.73],[2.86,1.75,-.82],[3.76,2.34,-.74],[4.47,3.24,-.47],[4.82,4.17,.04],[4.74,4.91,.39]]
  crown(horns,beam,.43,pale)
  crown(horns,[[.45,.08,.26],[.77,.66,.03],[1.17,1.24,-.29],[1.94,1.67,-.47],[2.84,1.88,-.58],[3.71,2.48,-.55],[4.38,3.34,-.32]],.065,grain)
  const tines:[P[],number][]=[
   [[[.72,.63,-.23],[.77,1.42,-.13],[.9,2.3,.23],[.73,3.13,.67],[.44,3.7,.92]],.27],
   [[[1.22,1.18,-.49],[1.6,2.0,-.65],[1.7,2.86,-.34],[1.52,3.75,.11],[1.83,4.69,.48]],.28],
   [[[1.96,1.51,-.7],[2.33,2.17,-1],[2.62,3.01,-1.08],[2.51,3.78,-.8],[2.86,4.48,-.59]],.25],
   [[[2.87,1.74,-.76],[3.11,2.67,-.33],[3.02,3.54,.02],[3.3,4.3,.42],[3.76,4.84,.66]],.24],
   [[[3.76,2.34,-.71],[4.07,2.98,-1.17],[4.13,3.72,-1.29],[4.54,4.39,-1.12]],.19],
   [[[1.65,2.69,-.36],[1.08,3.03,-.41],[.93,3.61,-.11]],.14],
   [[[2.59,3.12,-.98],[2.03,3.61,-1.18],[1.99,4.12,-.96]],.135],
   [[[3.1,3.46,.04],[2.71,4.01,.43],[2.68,4.63,.67]],.14],
   [[[4.41,3.2,-.45],[4.96,3.72,-.58],[5.23,4.22,-.29]],.15],
  ]
  for(const [q,r] of tines)crown(horns,q,r,pale)
  // Fine sap channels follow the main beam's taper; they never float below it.
  crown(horns,[[.48,.11,.31],[.77,.66,.11],[1.18,1.20,-.26],[1.99,1.56,-.47],[2.9,1.79,-.60],[3.78,2.38,-.55],[4.48,3.28,-.33]],.032,emerald,true)
  // Crown overgrowth and bright phase-specific shoots.
  crown(phase2,[[1.13,1.16,-.57],[1.2,1.81,-1.2],[1.05,2.72,-1.65],[.7,3.66,-1.66]],.21,cedar)
  crown(phase2,[[2.86,1.77,-.8],[3.48,2.41,-1.72],[4.01,3.17,-1.94],[4.62,3.66,-1.81]],.24,grain)
  crown(phase2,[[1.35,1.41,-.09],[1.43,2.18,.43],[1.22,3.02,.96],[1.5,3.58,1.23]],.12,ivory,true)
  crown(phase3,[[.65,.57,-.18],[.96,1.65,.18],[.69,2.9,.71],[.34,4.09,1.1],[.26,4.81,1.55]],.17,ivory,true)
  crown(phase3,[[3.76,2.35,-.68],[4.58,2.63,-1.48],[5.31,3.23,-1.57],[5.67,4.02,-1.13],[5.88,4.78,-.58]],.2,pale)
  for(let i=0;i<4;i++)leaf(phase2,[s*(1.2+i*.56),1.55+i*.2,-.65],[s*(1.6+i*.59),1.98+i*.18,-1.05],.16,fern)
 }
 // A tufted articulated tail with a woody taper and leaf fringe.
 branch(tail,[[0,0,0],[0,-.23,-.62],[0,-.68,-1.16],[0,-1.42,-1.43]],.3,shadowBark)
 for(let i=0;i<4;i++)for(const s of [-1,1])leaf(tail,[0,-.5-i*.23,-.9-i*.1],[s*.48,-.87-i*.21,-1.25-i*.11],.18,i%2?moss:fern)
 // Leg joints are independently posed with two-bone inverse kinematics, and
 // interlocking carved root collars conceal pivots in every stance.
 const L1=2.02,L2=2.06
 const legs:{hip:TransformNode,knee:TransformNode,hoof:TransformNode,sign:number,front:number,x:number,z:number}[]=[]
 for(const sign of [-1,1])for(const front of [-1,1]){
  const x=sign*(front>0?1.02:.91),z=front>0?1.7:-2.03
  const hip=joint(frame,front>0?'Foreleg · shoulder':'Haunch · hip',x,4.02,z)
  const knee=joint(hip,front>0?'Carpal joint':'Hock',0,-L1,0),hoof=joint(knee,'Split hoof',0,-L2)
  legs.push({hip,knee,hoof,sign,front,x,z})
  // Forward scapula and fuller haunch have distinct muscle and tendon lines.
  loft(hip,[[0,1.01,-front*.24,.23,.31],[0,.66,-front*.156,.54,.72],
   [0,.18,0,front>0?.63:.73,front>0?.78:.92],[0,-.32,front*.09,.661,.72],
   [0,-.79,front*.119,.54,.56],[0,-1.22,front*.07,.383,.412],
   [0,-1.62,0,.309,.323],[0,-2.01,0,.32,.34]],front>0?cedar:bark,12)
  // curved root wrap following the shoulder/haunch into the narrow lower bone
  for(let j=0;j<4;j++){
   const angle=j/4*PI*2,dx=cos(angle),dz=sin(angle)
   branch(hip,[[dx*.45,.49,dz*.61],[dx*.71,-.16,dz*.75],[dx*.51,-.83,dz*.56],[dx*.31,-1.63,dz*.37],[dx*.31,-1.98,dz*.36]],.095,j%2?grain:shadowBark)
  }
  loft(knee,[[0,.36,-.03,.22,.25],[0,.12,.015,.343,.386],
   [0,-.08,-front*.061,.364,.401],[0,-.33,-front*.09,.314,.316],
   [0,-.57,0,.24,.24]],cedar,9)
  loft(knee,[[0,.31,0,.32,.4],[0,-.12,.04,.38,.38],[0,-.65,.06,.28,.28],[0,-1.23,-.03,.21,.23],[0,-1.76,0,.27,.28],[0,-2.07,0,.28,.28]],shadowBark,10)
  for(let j=0;j<3;j++){
   const a=j*PI*2/3,xx=cos(a),zz=sin(a)
   branch(knee,[[xx*.3,.17,zz*.3],[xx*.34,-.28,zz*.33],[xx*.23,-1.37,zz*.24],[xx*.3,-1.88,zz*.29]],.06,j===0?grain:cedar)
  }
  branch(knee,[[sign*.34,-.27,.07],[sign*.26,-.88,.1],[sign*.23,-1.37,.06]],.03,ivory,true,5)
  pod(hoof,0,.17,0,.31,.34,.33,bark)
  // Both toes are closed trapezoidal lofts, not floating cones.
  for(const s of [-1,1])loft(hoof,[[s*.13,.29,.04,.11,.21],[s*.16,.08,.05,.16,.32],[s*.17,-.15,.16,.19,.42],[s*.17,-.25,.19,.19,.39]],coal,8)
  branch(hoof,[[sign*.23,.18,-.16],[sign*.35,-.05,-.02],[sign*.33,-.22,.12]],.07,pale)
 }
 // Batches contain only model data. Material count remains two, with no extra
 // lights or per-frame mesh creation. Keep the matte pixel-friendly silhouette.
 for(const [parent,map] of batches)for(const [material,data] of map){
  const mesh=new Mesh('Heartwood · '+parent.name,scene),d=new VertexData()
  const normals:number[]=[]
  VertexData.ComputeNormals(data.p,data.i,normals)
  d.positions=data.p;d.colors=data.c;d.indices=data.i;d.normals=normals;if(material===timber)Object.assign(d,chartSculpt(data.p,data.c,data.i,normals));d.applyToMesh(mesh)
  mesh.parent=parent;mesh.material=material;mesh.isPickable=false;mesh.receiveShadows=true
 }
 batches.clear()

 const walk=new Stride(3.27)
 let rushPhase=0,last=0,rushWeight=0
 function pose(move:string,t:number,phase:number,time:number,walking:boolean){
  const dt=Math.max(0,Math.min(.1,time-last));last=time
  const rush=move==='charge'&&t>=.28&&t<.56
  walk.advance(time,root.position.x,root.position.z,walking&&!rush)
  if(time===0)rushWeight=0
  rushWeight+=((rush?1:0)-rushWeight)*(1-Math.exp(-22*dt))
  if(rushWeight>.001)rushPhase+=dt*14
  else rushPhase=0
  const gait=rushWeight>.001?rushPhase:walk.phase*PI*2,pace=Math.max(walk.weight,rushWeight)
  const breath=sin(time*1.86),growth=phase-1-(phase>1&&move==='transform'?1-smooth(t/.8):0)
  let lift=.025*breath,bodyDrop=0,pitch=0,neckPitch=0,headPitch=0,neckYaw=0,neckRoll=0,frontLift=0,frontReach=0,tailWhip=0
  const attack=curve(t,[[0,0],[.28,.5],[.42,1],[.55,.8],[.76,.23],[1,0]])
  // Anticipation holds, then impact lands at exactly the combat hit marker
  // (.55); recovery takes visibly longer than the downswing.
  switch(move){
   case 'emerge':{
    const e=curve(t,[[0,.87],[.19,1],[.68,-.065],[.9,0],[1,0]])
    const crown=curve(t,[[0,.91],[.24,1],[.73,-.12],[.92,.03],[1,0]])
    bodyDrop=-1.1*e;pitch=.28*e;neckPitch=.53*crown;headPitch=.29*crown
    neckYaw=curve(t,[[0,-.18],[.43,.22],[.81,-.055],[1,0]])
    tailWhip=.31*sin(t*Math.PI*2);break
   }
   case 'charge':{
    const coil=curve(t,[[0,0],[.21,1],[.28,1],[.42,.35],[.55,.48],[.62,1],[.83,.78],[1,.92]])
    bodyDrop=-.6*coil;pitch=.10*coil;neckPitch=.74*coil;headPitch=.27*coil
    frontReach=curve(t,[[0,0],[.27,-.28],[.39,.45],[.55,.12],[.8,0],[1,0]])
    tailWhip=.48*coil*(1-smooth((t-.64)/.36));break
   }
   case 'antlers':{
    neckYaw=curve(t,[[0,0],[.28,-.85],[.42,-1.04],[.55,1.16],[.64,.84],[1,0]])
    neckRoll=neckYaw*.12;bodyDrop=-.29*attack;pitch=.13*attack;neckPitch=.42*attack;tailWhip=-neckYaw*.5;break
   }
   case 'tremor':{
    const rear=curve(t,[[0,0],[.28,.83],[.4,1],[.47,.96],[.55,0],[1,0]])
    const crush=curve(t,[[0,0],[.47,0],[.55,1],[.65,.92],[.9,.1],[1,0]])
    pitch=-.51*rear+.18*crush;bodyDrop=.30*rear-.59*crush
    neckPitch=-.14*rear+.52*crush;headPitch=-.15*rear+.23*crush;frontLift=1.6*rear;frontReach=.68*rear+.29*crush;break
   }
   case 'leap':{
    const crouch=curve(t,[[0,0],[.23,1],[.28,.55],[.34,0],[.52,0],[.55,1],[.67,.82],[.94,0],[1,0]])
    lift=t>=.28&&t<=.55?2.9*sin(PI*(t-.28)/.27):0
    pitch=curve(t,[[0,0],[.23,.09],[.30,-.28],[.44,-.13],[.55,.18],[.73,.06],[1,0]])
    bodyDrop=-.63*crouch;frontLift=.66*Math.max(0,lift)/2.9;frontReach=.51*Math.max(0,lift)/2.9;neckPitch=.45*crouch-.16*Math.max(0,lift)/2.9
    const brace=smooth((t-.69)/.31)
    bodyDrop-=.552*brace;pitch+=.129*brace;neckPitch+=.736*brace;headPitch+=.147*brace;break
   }
   case 'roots':{bodyDrop=-.37*attack;neckPitch=.74*attack;headPitch=.25*attack;frontLift=.3*pulse(t,.32,.42,.55);break}
   case 'resonance':{neckPitch=-.23*attack-.3*pulse(t,.29,.55,.88);headPitch=-.24*attack;pitch=-.1*attack;tailWhip=.4*attack;break}
   case 'wisps':{neckYaw=.48*sin(t*PI*2)*attack;neckPitch=-.18*attack;headPitch=-.23*attack;bodyDrop=.13*attack;break}
   case 'tempest':{neckYaw=sin(t*PI*2)*.7*attack;neckRoll=.24*attack;neckPitch=-.37*attack;pitch=-.12*attack;frontLift=.35*attack;tailWhip=-.5*attack;break}
   case 'ascend':{const p=pulse(t,.23,.55,.96);lift=2.4*p;pitch=-.18*p;neckPitch=-.48*p;headPitch=-.35*p;frontLift=.68*p;tailWhip=.4*p;break}
   case 'wrath':{
    const p=curve(t,[[0,0],[.34,1],[.46,1],[.55,0],[1,0]])
    const slam=curve(t,[[0,0],[.46,0],[.55,1],[.7,.7],[1,0]])
    lift=.75*p;bodyDrop=.3*p-.45*slam;pitch=-.37*p+.16*slam;neckPitch=-.47*p+.55*slam
    headPitch=-.38*p+.21*slam;frontLift=1.35*p;frontReach=.52*p;tailWhip=.46*p;break
   }
   case 'stuck':{const p=curve(t,[[0,.92],[.2,1],[.58,.86],[.83,.25],[1,0]]);bodyDrop=-.6*p;pitch=.14*p;neckPitch=.8*p;headPitch=.16*p;neckYaw=.075*sin(time*13)*p;neckRoll=.05*sin(time*16)*p;break}
   case 'transform':{
    const p=pulse(t,.27,.55,.92),coil=pulse(t,.02,.17,.30),land=pulse(t,.67,.75,.99),air=t>=.28&&t<=.68?sin(PI*(t-.28)/.40):0
    bodyDrop=.25*p-.64*coil-.58*land;lift=(phase===3?3.3:2.25)*air;pitch=-.30*p+.18*land;neckPitch=-.55*p+.33*land;headPitch=-.28*p;frontLift=.88*p;frontReach=.34*p;tailWhip=.5*p;break
   }
   case 'defeat':{const p=smooth(t/.88);lift=0;bodyDrop=-1.7*p;pitch=.17*p;neckPitch=.68*p;headPitch=.31*p;break}
  }
  const dying=move==='defeat'?smooth(t/.88):0
  const bob=.035*breath+.069*sin(gait*2)*pace
  frame.scaling.setAll(1+Math.max(0,growth)*.048)
  frame.position.y=lift
  frame.rotation.set(0,0,dying*.68)
  body.position.y=4.02+bob+bodyDrop
  body.rotation.set(pitch+.014*breath,move==='antlers'?neckYaw*.10:0,0)
  neck.rotation.set(neckPitch+.025*sin(gait)*pace+.028*breath,neckYaw+.025*sin(time),neckRoll)
  head.rotation.set(.06+headPitch+.035*sin(time*2),neckYaw*.18,.015*cos(time*1.7))
  tail.rotation.y=tailWhip+.15*sin(time*3.1)+.26*sin(gait-.6)*pace
  tail.rotation.x=.12*pace
  horns.scaling.set(1+growth*.1,1+growth*.075,1+growth*.06)
  const graft2=Math.max(.001,Math.min(1,growth)),graft3=Math.max(.001,Math.min(1,growth-1))
  phase2.setEnabled(growth>.015);phase2.scaling.setAll(graft2)
  phase3.setEnabled(growth>1.015);phase3.scaling.setAll(graft3)
  // A warm organic luminous current which shifts naturally as the crown changes.
  sap.emissiveColor.set(.28+.12*attack,.94+.06*growth+.13*attack,.72+.04*growth)
  timber.albedoColor.set(.98,.98-growth*.055,.94-growth*.075)
  for(const {hip,knee,hoof,sign,front,x,z} of legs){
   // Maintain planted feet when the body pitches and drops. Diagonal trot pairs
   // plus forward reach during a rear/impact, instead of oscillating pivots.
   const cycle=gait+(front*sign<0?PI:0)+sign*.45*rushWeight
   const footfall=walk.foot(front*sign<0)
   const stride=footfall.reach+sin(cycle)*1.62*rushWeight
   const step=Math.max(0,cos(cycle))*.95*rushWeight+footfall.lift*(front>0?.52:.395)
   const plantedY=.25+step+(front>0?frontLift:0)+dying*.22
   const targetZ=z+stride+(front>0?frontReach:0)
   const cy=cos(body.rotation.y),sy=sin(body.rotation.y),rx=x*cy+z*sy,rz=z*cy-x*sy
   const pitchY=body.rotation.x
   hip.position.set(rx,body.position.y-rz*sin(pitchY),rz*cos(pitchY))
   const d=hip.position.y-plantedY,dz=targetZ-hip.position.z
   const reach=Math.max(.12,Math.min(L1+L2-.015,Math.hypot(d,dz)))
   const upper=Math.acos(Math.max(-1,Math.min(1,(L1*L1+reach*reach-L2*L2)/(2*L1*reach))))
   const bend=Math.acos(Math.max(-1,Math.min(1,(reach*reach-L1*L1-L2*L2)/(2*L1*L2))))
   const s=front>0?1:-1
   hip.rotation.x=-Math.atan2(dz,d)+s*upper
   knee.rotation.x=-s*bend
   hoof.rotation.x=-hip.rotation.x-knee.rotation.x+.22*step
  }
 }
 return {root,pose}
}
