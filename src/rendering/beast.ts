import type {Scene} from '@babylonjs/core/scene'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'

type P=[number,number,number]
const {sin,cos,PI}=Math
const bark=0x683e29,wood=0x996239,heart=0x362627,moss=0x516537,leaf=0x879546,gilt=0xd7943e,ivory=0xffe9ac,coal=0x211d26
const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}

/** Original Eldergrove stag. One baked facet batch per moving part and material. */
export function beast(scene:Scene){
 const root=new TransformNode('Ancient Forest Beast',scene)
 function joint(parent:TransformNode,name:string,x=0,y=0,z=0){
  const j=new TransformNode(name,scene);j.parent=parent;j.position.set(x,y,z);return j
 }
 const frame=joint(root,'Crown of autumn'),body=joint(frame,'Withers',0,4.15)
 const neck=joint(body,'Mane',0,.3,1.92),head=joint(neck,'Stag mask',0,2.35,1.12)
 const horns=joint(head,'Royal antlers',0,.5,-.12),tail=joint(body,'Fern tail',0,.3,-2.35)
 const timber=new StandardMaterial('Split cedar',scene),sap=new StandardMaterial('Honeyfire',scene)
 timber.specularColor=new Color3(.07,.045,.02)
 sap.disableLighting=true;sap.emissiveColor=new Color3(1,.63,.19)
 const batches=new Map<TransformNode,Map<StandardMaterial,{p:number[],i:number[],c:number[]}>>()
 function piece(parent:TransformNode,a:P,b:P,r:number,s:number,color:number,lit=false,shape:P=[1,1,1],sides=7){
  if(!batches.has(parent))batches.set(parent,new Map())
  const map=batches.get(parent)!,material=lit?sap:timber
  if(!map.has(material))map.set(material,{p:[],i:[],c:[]})
  const {p,i,c}=map.get(material)!
  const A=Vector3.FromArray(a),B=Vector3.FromArray(b),axis=B.subtract(A).normalize()
  const u=Vector3.Cross(axis,Math.abs(axis.y)>.92?Vector3.Right():Vector3.Up()).normalize(),v=Vector3.Cross(axis,u)
  function edge(o:Vector3,k:number,size:number){
   const angle=2*PI*(k%sides)/sides
   return o.add(u.scale(cos(angle)*size).add(v.scale(sin(angle)*size)).multiplyByFloats(...shape))
  }
  function tri(x:Vector3,y:Vector3,z:Vector3,f:number){
   const n=p.length/3
   p.push(...x.asArray(),...y.asArray(),...z.asArray())
   i.push(n,n+2,n+1)
   for(let k=0;k<3;k++)c.push((color>>16)*f/255,((color>>8)&255)*f/255,(color&255)*f/255,1)
  }
  for(let k=0;k<sides;k++){
   const l=edge(A,k,r),h=edge(A,k+1,r),q=edge(B,k,s),w=edge(B,k+1,s)
   const shade=.76+.22*cos(k*2.25)
   if(r){tri(l,h,q,shade);tri(A,h,l,.8)}
   if(s){tri(q,h,w,shade);tri(B,q,w,.95)}
  }
 }
 function bud(j:TransformNode,x:number,y:number,z:number,w:number,h:number,d:number,color:number,lit=false){
  piece(j,[x,y-h,z],[x,y-h*.13,z],0,1,color,lit,[w,1,d])
  piece(j,[x,y-h*.13,z],[x,y+h*.46,z],1,.88,color,lit,[w,1,d])
  piece(j,[x,y+h*.46,z],[x,y+h,z],.88,0,color,lit,[w,1,d])
 }
 function branch(j:TransformNode,points:P[],r:number,color:number,lit=false){
  for(let k=1;k<points.length;k++)piece(j,points[k-1]!,points[k]!,r*(1-(k-1)/(points.length-1)),r*(1-k/(points.length-1)),color,lit,[1,1,1],5)
 }
 bud(body,0,.15,0,1.12,1.28,3.14,bark)
 bud(body,0,.03,1.54,1.32,1.68,1.49,heart)
 bud(body,0,.01,-1.73,1.17,1.32,1.33,bark)
 piece(neck,[0,-.3,-.23],[0,2.47,1.15],1.28,.65,bark)
 bud(head,0,.04,.18,.76,.94,1.04,wood)
 piece(head,[0,0,.42],[0,-.52,1.71],.69,.38,bark)
 bud(head,0,-.48,1.66,.43,.33,.39,coal)
 bud(head,0,-.71,1.12,.4,.28,.72,heart)
 bud(head,0,.49,.98,.17,.54,.13,ivory,true)
 branch(tail,[[0,0,0],[0,-.05,-.69],[0,-1.13,-1.18],[0,-1.5,-1.02]],.46,moss)
 const legs:{hip:TransformNode,knee:TransformNode,hoof:TransformNode,sign:number,front:number}[]=[]
 for(const sign of [-1,1]){
  for(const front of [-1,1]){
   const hip=joint(frame,'Shoulder',sign*.87,4.15,front*1.8)
   const knee=joint(hip,'Hock',0,-2.04,0),hoof=joint(knee,'Cloven hoof',0,-2.04,0)
   legs.push({hip,knee,hoof,sign,front})
   bud(hip,0,-.31,0,.69,1.41,.85,front>0?wood:bark)
   piece(hip,[0,-.38,0],[0,-2.04,0],.63,.32,bark)
   branch(hip,[[sign*.3,.88,.42],[sign*.69,-.3,.22],[sign*.34,-1.8,-.1]],.25,wood)
   bud(knee,0,.02,0,.42,.48,.44,wood)
   piece(knee,[0,0,0],[0,-2.07,0],.29,.23,heart)
   piece(knee,[0,-1.42,0],[0,-1.82,0],.32,.36,gilt)
   piece(knee,[0,-1.54,0],[0,-1.63,0],.345,.36,ivory,true)
   for(const side of [-1,1])piece(hoof,[.14*side,.21,0],[.22*side,-.38,.16],.2,.31,coal,false,[.82,1,1.6])
  }
  for(let k=0;k<8;k++){
   const z=2.27-.61*k,h=1.22+.17*cos(k*1.2)
   branch(body,[[sign*.2,h,z],[sign*1.09,h*.64,z+.27],[sign*1.22,-.14,z],[sign*.81,-.98,z-.37]],.24,k%2?wood:bark)
   bud(body,sign*.64,h-.2,z,.53,.4,.72,k%3?moss:leaf)
   if(k%2===0)branch(body,[[sign*1.26,.68,z+.27],[sign*1.35,.01,z],[sign*1.04,-.86,z-.18]],.065,ivory,true)
  }
  for(let k=0;k<5;k++){
   const y=k*.48
   branch(neck,[[sign*(.94-k*.08),y,y*.5],[sign*(1.17-k*.09),y-.43,y*.5-.61],[sign*.68,y-.87,y*.5-1.24]],.44,k%2?wood:heart)
   branch(neck,[[sign*.33,y,y*.45+.8],[sign*.7,y-.5,y*.45+.91],[sign*.2,y-1.25,y*.45+1.09]],.36,k%2?bark:wood)
  }
  branch(head,[[sign*.39,.36,-.05],[sign*1.14,.57,-.31],[sign*1.54,.92,-.69]],.33,bark)
  bud(head,sign*.46,.04,.85,.31,.18,.17,coal)
  bud(head,sign*.48,.04,.96,.2,.086,.11,ivory,true)
  branch(head,[[sign*.18,.16,1.1],[sign*.59,.34,.89],[sign*.87,.51,.21]],.16,gilt)
  const crown=(points:P[],r:number,light=false)=>branch(horns,points.map(([x,y,z])=>[x*sign,y,z]),r,light?ivory:gilt,light)
  crown([[.39,0,0],[.78,.89,-.4],[1.92,1.37,-.62],[3.3,1.88,-.71],[4.33,2.76,-.3],[5.06,4,.18]],.39)
  crown([[.72,.79,-.36],[1.09,1.84,-.21],[.86,3.1,.16],[1.22,4.46,.6]],.25)
  crown([[1.87,1.35,-.56],[2.36,2.55,-.46],[2.27,3.84,-.2],[2.9,4.91,.27]],.24)
  crown([[3.21,1.82,-.71],[3.61,3,-1.1],[3.51,4.22,-.88]],.17)
  for(const [x,y,z] of [[.9,2.78,.12],[2.31,3.59,-.23],[3.63,2.95,-1],[4.21,2.65,-.3]] as P[]){
   crown([[x,y,z],[x+.53,y+.45,z+.1],[x+.75,y+1.14,z+.42]],.116,true)
   crown([[x,y,z],[x-.52,y+.56,z+.17],[x-.68,y+.98,z+.47]],.105,true)
  }
  crown([[.44,.08,.32],[.8,.94,-.09],[1.95,1.45,-.41],[3.28,1.95,-.59],[4.4,2.83,-.21]],.084,true)
  for(let i=0;i<4;i++)bud(horns,sign*(1.6+i*.62),1.04+i*.24,-.52,.09,.34,.09,ivory,true)
 }
 for(const [parent,map] of batches)for(const [material,data] of map){
  const mesh=new Mesh('Cedar · '+parent.name,scene),d=new VertexData()
  d.positions=data.p;d.colors=data.c;d.indices=data.i;d.normals=[]
  VertexData.ComputeNormals(data.p,data.i,d.normals);d.applyToMesh(mesh)
  mesh.parent=parent;mesh.material=material;mesh.isPickable=false
 }
 batches.clear()
 let gait=0,last=0,pace=0
 function pose(move:string,t:number,phase:number,time:number,walking:boolean){
  const dt=Math.max(0,Math.min(.1,time-last));last=time
  const gallop=move==='charge'
  pace+=((walking||gallop?1:0)-pace)*(1-Math.exp(-12*dt))
  gait+=dt*(gallop?12:phase===1?5:7)
  const rise=smooth(t/.55),release=1-smooth((t-.55)/.45),pulse=rise*release
  const growth=phase-1-(phase>1&&move==='transform'?1-rise:0)
  const bow=move==='charge'||move==='stuck'?1:move==='tremor'||move==='leap'?smooth((t-.35)/.2):0
  const ritual=['transform','ascend','wrath','tempest','roots','wisps','resonance'].includes(move)
  const death=move==='defeat'?smooth(t):0
  const rear=ritual?pulse:move==='tremor'?sin(PI*Math.min(1,t/.53)):0
  const leap=move==='leap'?sin(PI*smooth((t-.1)/.45)):0
  const breath=sin(time*1.78),floating=Math.max(0,growth-1)*(.34+.25*breath)
  frame.scaling.setAll(1+growth*.058)
  frame.position.y=floating+leap*3.8+(move==='ascend'?pulse*2:0)-death*2.2
  frame.rotation.z=death*1.22
  const bob=.06*breath+.12*sin(gait*2)*pace
  body.position.y=4.15+bob
  body.rotation.x=.18*bow*release-.35*rear+.014*breath
  neck.rotation.x=bow*release*.68-.39*rear+.06*sin(gait)*pace+.03*breath
  neck.rotation.y=move==='antlers'?sin((rise-.5)*PI)*release*1.3:.055*sin(time)
  head.rotation.x=.16+.35*bow*release-.26*rear+.06*sin(time*2)
  if(move==='stuck')head.rotation.z=.13*sin(time*15)*release
  else head.rotation.z=.025*cos(time*1.7)
  tail.rotation.y=.32*sin(time*3.2)
  horns.scaling.set(1+growth*.18,1+growth*.1,1+growth*.12)
  sap.emissiveColor.set(1.23+growth*.38,.62+growth*.23+.2*pulse,.21+growth*.23)
  timber.diffuseColor.set(.8+.1*growth,.82+.04*growth,.82-.08*growth)
  for(const {hip,knee,hoof,sign,front} of legs){
   const cycle=gait+(front*sign<0?PI:0)+(gallop?sign*.6:0)
   const stride=sin(cycle)*pace*(gallop?1.38:.84)
   const lift=Math.max(0,cos(cycle))*pace*.64+leap*.62
   const anchor=4.15+bob-.54*front*rear
   hip.position.y=anchor
   const drop=anchor-.38-lift-(front>0?rear*1.05:0)
   const bend=front*Math.acos(Math.min(1,Math.hypot(drop,stride)/4.08))
   hip.rotation.x=bend-Math.atan2(stride,drop)
   knee.rotation.x=-bend*2
   hoof.rotation.x=-hip.rotation.x-knee.rotation.x+lift*.3
  }
 }
 return {root,pose}
}
