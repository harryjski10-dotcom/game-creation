import type {Scene} from '@babylonjs/core/scene'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Vector3} from '@babylonjs/core/Maths/math.vector'
import {Color3} from '@babylonjs/core/Maths/math.color'

type V=[number,number,number]
const stone=0x626e69,slate=0x394547,rim=0x9e9c82,bark=0x604231,moss=0x668139,ember=0xff9d27
const ease=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}

// Original articulated sculpture. Bake the bark, granite plates and moss together per bone.
export function sentinel(scene:Scene){
 const joint=(name:string,parent?:TransformNode,x=0,y=0,z=0)=>{
  const n=new TransformNode(name,scene);n.parent=parent??null;n.position.set(x,y,z);return n
 }
 const root=joint('Rootbound Sentinel'),hips=joint('root knot',root,0,2.3),torso=joint('granite mantle',hips)
 const head=joint('witness mask',torso,0,2.76,.59),growth=joint('elder branches',torso)
 const rock=new StandardMaterial('weathered gneiss',scene),fire=new StandardMaterial('honeyfire',scene)
 rock.specularColor=new Color3(.09,.08,.06);rock.backFaceCulling=fire.backFaceCulling=false
 fire.disableLighting=true;fire.emissiveColor=new Color3(1,.55,.08)
 let seed=691
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const batches=new Map<TransformNode,{p:number[],c:number[],i:number[],lit:boolean}[]>()
 function loft(n:TransformNode,rings:[number,number,number,number,number][],color:number,count=7){
  let bins=batches.get(n)
  if(!bins){bins=[false,true].map(lit=>({p:[],c:[],i:[],lit}));batches.set(n,bins)}
  const {p,c,i}=bins[color===ember?1:0]!
  let prev:V[]=[]
  for(const [x,y,z,w,d] of rings){
   const row:V[]=Array.from({length:count},(_,j)=>{
    const a=2*Math.PI*j/count,q=.92+.15*rng()
    return [x+Math.sin(a)*w*q,y,z+Math.cos(a)*d*q]
   })
   if(prev.length)for(let j=0;j<count;j++){
    const k=(j+1)%count,b=p.length/3,v=.69+.34*rng()
    p.push(...prev[j]!,...row[j]!,...row[k]!,...prev[k]!)
    i.push(b,b+1,b+2,b,b+2,b+3)
    for(let l=0;l<4;l++)c.push(v*(color>>16)/255,v*((color>>8)&255)/255,v*(color&255)/255,1)
   }
   prev=row
  }
 }
 function plate(n:TransformNode,x:number,y:number,z:number,w:number,h:number,d:number,color:number){
  loft(n,[[x,y-h,z,.001,.001],[x,y-.62*h,z,w*.88,d*.84],[x,y+.42*h,z,w,d],[x,y+.84*h,z,.71*w,.72*d],[x,y+h,z,.001,.001]],color)
 }
 function twig(n:TransformNode,a:V,b:V,w:number,r:number,color=bark){
  const axis=Vector3.FromArray(b).subtract(Vector3.FromArray(a))
  const u=Vector3.Cross(axis,Math.abs(axis.x)<Math.abs(axis.y)?Vector3.Right():Vector3.Up()).normalize()
  const v=Vector3.Cross(axis,u).normalize()
  // Bake a vertical prism and orient its vertices along the branch.
  loft(n,[[0,0,0,w,w],[0,1,0,r,r]],color,5)
  const {p}=batches.get(n)![color===ember?1:0]!
  for(let i=p.length-60;i<p.length;i+=3){
   const q=axis.scale(p[i+1]!).add(u.scale(p[i]!)).add(v.scale(p[i+2]!))
   p[i]=a[0]+q.x;p[i+1]=a[1]+q.y;p[i+2]=a[2]+q.z
  }
 }
 function tuft(n:TransformNode,x:number,y:number,z:number,s:number){
  plate(n,x,y,z,s,s*.36,s*.72,moss)
  for(let j=0;j<9;j++){
   const dx=(rng()-.5)*s*1.5,dz=(rng()-.5)*s
   twig(n,[x+dx,y,z+dz],[x+dx*1.4,y+s*(.24+rng()*.55),z+dz*1.36],s*.12,0,j%2?0x819342:0x476630)
  }
 }
 plate(hips,0,.1,0,1,.68,.76,slate)
 loft(torso,[[0,-.2,0,.64,.54],[0,.7,0,.93,.67],[0,1.84,0,1.63,.97],[0,2.64,-.18,1.42,.84],[0,3.14,-.22,.38,.45]],bark,12)
 plate(torso,0,1.82,.78,.58,.91,.36,slate)
 plate(torso,0,1.85,1.08,.26,.5,.13,ember)
 plate(head,0,.3,0,.72,.88,.59,slate)
 plate(head,0,.15,.46,.46,.63,.28,rim)
 plate(head,0,.18,.7,.11,.33,.1,ember)
 tuft(head,0,1.03,-.05,.57)
 const limbs=[-1,1].map(s=>{
  for(let j=0;j<3;j++){
   const x=s*(.58+.17*j),y=.73+.61*j
   plate(torso,x,y,.49,.51+.06*j,.52,.42,j===2?stone:slate)
   twig(torso,[s*.21,y-.3,.94],[x,y+.07,.95],.026,.059,ember)
   twig(torso,[x,y+.07,.95],[x+s*.31,y+.24,.79],.059,.017,ember)
  }
  plate(head,.34*s,.51,.51,.36,.24,.24,stone)
  twig(head,[s*.1,.26,.75],[s*.53,.42,.68],.069,.033,ember)
  twig(head,[s*.52,.25,.4],[s*.37,-.6,.56],.13,.018)
  for(let j=0;j<4;j++){
   const x=(.43+j*.34)*s
   twig(torso,[x*.6,.54,-.51],[x,2.82,-.84],.11,.16)
   twig(growth,[x,2,-.42],[x*1.54,3.2+j*.27,-.71],.22,.076)
   twig(growth,[x*1.54,3.2+j*.27,-.71],[x*1.45,3.96+j*.27,-.54],.084,.001)
   twig(growth,[x*1.41,3.12+j*.22,-.66],[x*1.98,3.72+j*.22,-.74],.075,0,ember)
  }
  const arm=joint('oak shoulder',torso,1.66*s,2.24),elbow=joint('root elbow',arm,0,-1.53),hand=joint('maul',elbow,0,-1.52)
  plate(arm,0,-.72,0,.49,1.09,.5,bark)
  plate(arm,0,.04,0,.99,.97,.92,stone)
  plate(arm,.35*s,.24,.25,.75,.63,.79,slate)
  tuft(arm,.16*s,.78,.09,.82)
  for(let j=0;j<4;j++){
   const x=(j-.8)*.32*s
   twig(arm,[x,.71,.55],[x+.16*s,-.14-j*.15,.86],.084,.02,moss)
   twig(elbow,[x*.51,.06,.35],[x*.83,-1.68,.68],.115,.065)
   plate(hand,x*.85,-.44,.18,.215,.46,.36,j%2?slate:stone)
  }
  plate(elbow,0,-.68,0,.73,1.12,.63,stone)
  plate(elbow,.42*s,-.88,.06,.47,.84,.68,slate)
  twig(elbow,[.6*s,-.42,.61],[.36*s,-.8,.73],.05,.08,ember)
  twig(elbow,[.36*s,-.8,.73],[.68*s,-1.36,.6],.08,.025,ember)
  plate(hand,0,-.08,0,.71,.64,.62,slate)
  plate(hand,-.52*s,-.19,.4,.26,.46,.35,rim)
  const leg=joint('pillar hip',hips,.76*s,0,0),knee=joint('pillar knee',leg,0,-1.06,.07)
  plate(leg,0,-.38,0,.61,.91,.69,bark)
  plate(knee,0,-.31,0,.58,.94,.59,stone)
  plate(knee,0,.09,.41,.52,.54,.38,slate)
  plate(knee,0,-.91,.14,.74,.38,.89,slate)
  for(let j=-1;j<=1;j++)plate(knee,j*.37,-1,.75,.26,.24,.46,stone)
  tuft(knee,.34*s,-.55,.32,.35)
  return {s,arm,elbow,hand,leg,knee}
 })
 for(const [bone,parts] of batches)for(const {p,c,i,lit} of parts){
  if(!i.length)continue
  const mesh=new Mesh(bone.name+(lit?' rune':' shell'),scene),data=new VertexData(),normals:number[]=[]
  VertexData.ComputeNormals(p,i,normals);data.positions=p;data.indices=i;data.colors=c;data.normals=normals
  data.applyToMesh(mesh);mesh.parent=bone;mesh.material=lit?fire:rock;mesh.isPickable=false;mesh.receiveShadows=true
 }
 batches.clear()
 function pose(move:string,t:number,phase:number,time:number,walking:boolean){
  const rage=phase>1?(move==='transform'?ease(t*1.7):1):0
  const stride=walking?Math.sin(time*(3.1+rage)):0,breath=Math.sin(time*2.3)
  const wind=ease(t/.36)*(1-ease((t-.36)/.19)),strike=ease((t-.33)/.22)*(1-ease((t-.62)/.38))
  const wake=move==='emerge'?1-ease(t/.85):0,fall=move==='defeat'?ease(t/.91):0
  const slam=move==='slam',stuck=move==='stuck'?1-ease((t-.58)/.42):0
  const impact=slam?ease((t-.35)/.2):stuck
  const cast=['vine','roots','forest','fury','transform'].includes(move)
  const leap=move==='leap'?Math.sin(Math.PI*ease(t/.55)):0
  const sweep=move==='sweep'?wind-strike:0
  growth.scaling.setAll(.22+.78*rage)
  fire.emissiveColor.set(1.4+rage,.86+.36*rage+.12*breath,.26)
  hips.position.y=2.3+.065*breath+.12*stride*stride-6.95*wake-1.87*fall+3*leap-.64*impact
  torso.rotation.set(.13+impact*.97-.51*wind*Number(slam)+.38*wake+1.32*fall-.21*Number(cast)*strike,.16*stride+1.3*sweep,.05*stride+.18*fall)
  head.rotation.x=-.14-.48*impact+.07*breath+.54*fall
  for(const {s,arm,elbow,hand,leg,knee} of limbs){
   const weight=s*stride
   leg.rotation.x=.4*weight-.49*impact-.85*fall-.65*leap
   knee.rotation.x=.48*Math.max(0,weight)+.61*impact+1.06*fall+.7*leap
   const reach=cast?wind*.95+strike*(move==='vine'?1.52:2.3):0
   arm.rotation.x=.16-.34*weight-2.55*wind*Number(slam)-reach-1.09*(move==='sweep'?wind+strike:0)-.92*Number(move==='armour')*(wind+strike)+.19*impact
   arm.rotation.z=s*(.18+.4*reach+.48*leap+.6*wind*Number(slam)-.75*Number(move==='armour')*(wind+strike))
   elbow.rotation.x=-.41-.53*wind+.25*impact+.22*weight
   hand.rotation.x=.14+.34*wind-.32*impact
  }
 }
 return {root,pose}
}
