import {Stride} from './boss-stride'
import masks from './boss-masks.json'
import {sectionAxis,sweep,mask,eye} from './organic'
import type {Scene} from '@babylonjs/core/scene'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture'
import {Texture} from '@babylonjs/core/Materials/Textures/texture'
import {Matrix,Quaternion,Vector3} from '@babylonjs/core/Maths/math.vector'
import {Color3} from '@babylonjs/core/Maths/math.color'

type V=[number,number,number]
type Ring=[number,number,number,number,number]
const oak=0x65402a,oakLight=0xa47744,oakDark=0x42291b,granite=0x718379,slate=0x42544d,edge=0xa7ac91,moss=0x50752b,lichen=0x89a443,fern=0x42692c,ember=0xffc04b,deep=0x211b17
const ease=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const ramp=(t:number,a:number,b:number)=>ease((t-a)/(b-a))
const envelope=(t:number,a:number,b:number,c:number,d:number)=>ramp(t,a,b)*(1-ramp(t,c,d))
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const vec=(p:V)=>Vector3.FromArray(p)

// An original, asymmetrical ancient oak guardian with layered granite armour.
// Every branch and plate has a baked facet colour. Geometry is batched per moving joint;
// there is no texture fetch, skeleton loader, or dependency beyond Babylon.
export function sentinel(scene:Scene){
 const joint=(name:string,parent?:TransformNode,x=0,y=0,z=0)=>{
  const n=new TransformNode(name,scene);n.parent=parent??null;n.position.set(x,y,z);return n
 }
 const root=joint('Rootbound Sentinel'),hips=joint('root knot',root,0,2.6),torso=joint('granite mantle',hips)
 const head=joint('witness mask',torso,0,2.48,.68),growth=joint('elder branches',torso)
 const surface=new StandardMaterial('ancient oak and granite',scene),fire=new StandardMaterial('heart of amber',scene)
 surface.diffuseColor=Color3.White();surface.specularColor=new Color3(.09,.08,.05);surface.specularPower=24
 // Outward winding lets the rasterizer discard hidden sides of the fitted shells.
 surface.backFaceCulling=fire.backFaceCulling=true
 fire.disableLighting=true;fire.emissiveColor=new Color3(1.05,.52,.10)
 let seed=691
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // Subtle nearest-neighbour mineral flecks and weathered grain. This small,
 // deterministic grayscale map modulates the hand-authored vertex palette.
 const grain=new Uint8Array(64*64*4)
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const striation=(Math.sin(x*1.3+Math.sin(y*.24)*1.2)+Math.sin(x*.61+y*.12))*.5
  const value=Math.round(226+12*striation+22*(rng()-.5)-(rng()<.035?28:0))
  grain.set([value,value,value,255],(y*64+x)*4)
 }
 const grainTexture=RawTexture.CreateRGBATexture(grain,64,64,scene,true,false,Texture.NEAREST_SAMPLINGMODE)
 grainTexture.wrapU=grainTexture.wrapV=Texture.WRAP_ADDRESSMODE;surface.diffuseTexture=grainTexture
 const batches=new Map<TransformNode,{p:number[],c:number[],i:number[],lit:boolean}[]>()
 function bucket(n:TransformNode,color:number){
  let bins=batches.get(n)
  if(!bins){bins=[false,true].map(lit=>({p:[],c:[],i:[],lit}));batches.set(n,bins)}
  return bins[color===ember?1:0]!
 }
 // Ridged, continuous tapered tubes: establish one cross-section for each bend,
 // instead of separate primitive cylinders. Preserve a bark ridge along each branch.
 function branch(n:TransformNode,points:V[],radius:number[],color=oak,sides=8,flatten=1){
  if(radius[0]!<.12)sides=Math.min(5,sides)
  const twist=rng()*.7,ring:number[]=Array.from({length:sides},(_,i)=>.93+.09*rng()+.045*Math.sin(i*2.7))
  let previous:Vector3|undefined
  const rows=points.map((p,i)=>{
   const axis=vec(points[Math.min(i+1,points.length-1)]!).subtract(vec(points[Math.max(0,i-1)]!)).normalize()
   const u=sectionAxis(axis,previous),v=Vector3.Cross(axis,u)
   previous=u
   return Array.from({length:sides},(_,j)=>{
    const a=j*Math.PI*2/sides+twist,r=radius[i]!*ring[j]!
    return vec(p).add(u.scale(Math.cos(a)*r)).add(v.scale(Math.sin(a)*r*flatten)).asArray() as V
   })
  })
  sweep(bucket(n,color),rows,color,ring.map((_,j)=>.95+.08*Math.sin(j*2.4+twist)),radius[0]!<.1?undefined:[points[0]!,points.at(-1)!])
 }
 function loft(n:TransformNode,rs:Ring[],color:number,count=8){
  const phase=rng()*.35,ragged=Array.from({length:count},()=>.92+.13*rng())
  const rows=rs.map(([x,y,z,w,d])=>Array.from({length:count},(_,j)=>{
   const a=j*Math.PI*2/count+phase,r=ragged[j]!,dy=(rng()-.5)*.12*Math.min(w,d)
   return [x+Math.sin(a)*w*r,y+dy,z+Math.cos(a)*d*r] as V
  }))
  sweep(bucket(n,color),rows,color,ragged.map(r=>.72+.27*r))
 }
 function plate(n:TransformNode,x:number,y:number,z:number,w:number,h:number,d:number,color:number=granite){
  // Broken asymmetric bevels read as granite strata, not rounded spheres.
  loft(n,[[x+w*.08,y-h,z-.11*d,.002,.002],[x-w*.1,y-h*.76,z-.08*d,w*.68,d*.58],
   [x-w*.06,y-h*.22,z,w*.96,d],[x+w*.11,y+h*.5,z+.06*d,w,d*.94],
   [x+w*.24,y+h*.72,z-.19*d,w*.66,d*.55],[x+w*.18,y+h,z-.25*d,.002,.002]],color,w>.38?10:5)
 }
 function crystal(n:TransformNode,x:number,y:number,z:number,w:number,h:number,d:number,color=ember){
  loft(n,[[x,y-h,z-.17*d,.001,.001],[x-w*.1,y-.22*h,z,w,d],[x+w*.08,y+.32*h,z+.03*d,w*.72,d*.82],[x+w*.14,y+h,z+.11*d,.002,.002]],color,5)
 }
 function roots(n:TransformNode,from:V,to:V,w:number,color=oakLight){
  const mid:V=[mix(from[0],to[0],.5)+(rng()-.5)*.25,mix(from[1],to[1],.5),mix(from[2],to[2],.5)+.12]
  branch(n,[from,mid,to],[w,w*.6,.008],color,6)
 }
 function tuft(n:TransformNode,x:number,y:number,z:number,s:number){
  for(let j=0;j<5;j++){
   const a=j*Math.PI*2/5+rng()*.8,dx=Math.sin(a)*s*.66,dz=Math.cos(a)*s*.48
   plate(n,x+dx,y+.026,z+dz,s*.49,s*.13,s*.3,j%2?lichen:moss)
  }
  for(let j=0;j<3;j++){
   const a=rng()*Math.PI*2,dx=Math.sin(a)*s,dz=Math.cos(a)*s
   branch(n,[[x,y-.04,z],[x+dx*.6,y+s*.24,z+dz*.6],[x+dx,y+s*.42,z+dz]],[s*.045,s*.06,.004],j%2?fern:lichen,5,.38)
  }
 }
 // Twisted timber understructure, overlaid with a broken breastplate and root grain.
 loft(hips,[[0,-.58,0,.35,.45],[0,-.26,0,.97,.65],[0,.22,-.07,1.1,.7],[0,.63,-.04,.7,.47],[0,.8,-.1,.05,.06]],oakDark,10)
 loft(torso,[[0,-.25,0,.48,.52],[0,.25,0,.73,.69],[0,.97,-.1,1.13,.84],[0,1.64,-.11,1.55,.92],[0,2.2,-.17,1.49,.8],[0,2.67,-.2,.82,.52],[0,2.87,-.17,.47,.34]],oak,12)
 // Amber remains exposed in a recessed chest split framed by overgrown bark.
 plate(torso,0,1.67,.68,.64,.92,.37,deep)
 crystal(torso,0,1.8,.99,.36,.58,.22)
 crystal(torso,.04,1.83,1.17,.18,.39,.09)
 for(const s of [-1,1]){
  plate(torso,.64*s,1.93,.64,.71,.65,.37,granite)
  plate(torso,.83*s,1.52,.46,.54,.4,.36,slate)
  plate(torso,.46*s,.64,.56,.45,.45,.27,granite)
  // Broken, overlapping bark ridges follow the chest rather than blocking the moving joints.
  for(let k=0;k<5;k++){
   const xx=s*(.47+k*.12),yy=.31+k*.34
   branch(torso,[[xx*.82,yy-.14,.64],[xx+s*.18,yy+.09,.85],[xx+s*.29,yy+.29,.69]],[.09,.14,.01],k%2?oakDark:oakLight,5,.62)
  }
  branch(torso,[[s*.34,2.47,.51],[s*.67,2.06,.96],[s*.47,1.61,1.08],[s*.25,.98,.86],[s*.02,.57,.73]],[.19,.16,.11,.14,.009],oakLight,7)
  for(let k=0;k<5;k++){
   const x=(.37+k*.22)*s
   roots(torso,[x*.67,.08,-.45],[x,2.64,-.7],.10+k*.013,k%2?oakDark:oakLight)
   roots(torso,[x*.57,.29,.57],[x*.88,1.25,.8],.07,k===1?ember:oakLight)
  }
  for(let k=0;k<3;k++)plate(hips,s*(.53+.18*k),.15-k*.17,.29,.37,.34,.42,k===0?granite:slate)
  tuft(torso,s*1.04,2.36,.48,.48)
 }
 // A shattered mantle held together by a diagonal braid across the back.
 for(let k=0;k<4;k++){
  const y=.64+k*.47
  plate(torso,-.22-k*.13,y,-.83,.55+.08*k,.51,.31,k%2?slate:granite)
  branch(torso,[[1.22,2.12-k*.23,-.42],[.7,2.35-k*.34,-.97],
   [-.22,1.88-k*.33,-1.22],[-.88,1.34-k*.29,-.84]], [.15,.18,.125,.018],k%2?oakLight:oakDark)
 }
 tuft(torso,-.65,2.47,-.97,.78)
 // A sculpted visage, undercut amber eyes beneath massive angular brows.
 mask(bucket(head,oak),masks.oak,oakDark,granite)
 // The crown grows out of the brow and the cheek grain converges at the chin.
 branch(head,[[0,.82,.13],[0,.715,.467],[0,.46,.638],[0,.21,.726],[0,-.12,.78]], [.025,.092,.082,.052,.008],edge)
 for(const s of [-1,1]){
  eye(bucket(head,deep),bucket(head,ember),s,false)
  branch(head,[[s*.1,.19,.713],[s*.24,.235,.763],[s*.41,.314,.71],[s*.56,.404,.598],[s*.665,.55,.26]], [.02,.052,.058,.042,.005],slate,8)
  branch(head,[[s*.625,.21,.41],[s*.51,-.05,.591],[s*.39,-.26,.59],[s*.21,-.48,.64],[s*.05,-.65,.48]], [.03,.063,.078,.045,.008],oakLight)
  branch(head,[[s*.54,.01,.44],[s*.47,-.29,.43],[s*.29,-.54,.49],[s*.17,-.73,.59]], [.097,.104,.079,.009],oak)
  branch(head,[[s*.16,-.19,.68],[s*.24,-.31,.636],[s*.11,-.55,.64]], [.012,.034,.003],deep)
  // Shallow concentric growth lines on the forehead and temple.
  branch(head,[[s*.051,.42,.65],[s*.159,.51,.609],[s*.294,.591,.555],[s*.458,.65,.322]], [.012,.026,.017,.002],slate,5)
  branch(head,[[s*.111,.683,.454],[s*.23,.71,.396],[s*.34,.764,.232]], [.007,.022,.003],oakLight,5)
  branch(head,[[s*.495,.208,.575],[s*.585,.287,.555],[s*.643,.358,.431],[s*.654,.448,.238],[s*.572,.596,.088]], [.014,.036,.047,.043,.011],oak,7)
  branch(head,[[s*.46,.64,-.16],[s*.7,.93,-.43],[s*.5,1.31,-.61]], [.17,.12,.005],oakLight,7)
 }
 tuft(head,-.18,.72,-.33,.43)
 // An old trunk is visible over one shoulder, with a ragged branching silhouette.
 for(const s of [-1,1]){
  const a=s<0?1:1.18
  const pts:V[]=[[s*.76,1.2,-.71],[s*1.09,2.54,-.73],[s*1.69,3.28*a,-.95],[s*1.82,3.68*a,-.8],[s*1.67,4.08*a,-.86]]
  branch(torso,pts,[.34,.29,.18,.095,.012],oakDark)
  branch(torso,[pts[2]!,[s*1.99,3.59*a,-.64],[s*2.31,3.9*a,-.43]],[.11,.078,.007],oakLight)
  branch(torso,[pts[1]!,[s*.72,3.38*a,-1.07],[s*.51,3.93*a,-1.18]],[.17,.11,.005],oak)
  tuft(torso,s*1.2,2.7,-.63,.39)
 }
 // Phase two adds visible sap veins and a fan of root-backed antler branches.
 for(const s of [-1,1])for(let j=0;j<4;j++){
  const x=s*(.47+j*.36),h=2.84+j*.28
  branch(growth,[[x,.85,-.5],[x,2.3,-.77],[x*1.52,h,-.8],[x*1.83,h+.65,-.51],[x*1.84,h+1.02,-.36]],[.12,.18,.14,.08,.004],oakLight)
  branch(growth,[[x,2.29,-.72],[x*1.51,h,-.69],[x*1.83,h+.62,-.43]],[.055,.042,.006],ember,5)
  branch(growth,[[x*1.4,h-.2,-.79],[x*1.8,h+.14,-1.11],[x*2.13,h+.43,-1.22]],[.084,.058,.004],oak)
 }
 const U=1.68,L=1.81,THIGH=1.29,SHIN=1.43
 const limbs=[-1,1].map(s=>{
  const arm=joint('oak shoulder '+s,torso,s*1.64,2.01,-.02),elbow=joint('root elbow '+s,arm,0,-U),hand=joint('maul '+s,elbow,0,-L)
  branch(arm,[[0,.28,0],[s*.13,-.5,.01],[s*.02,-1.15,.04],[0,-U,0]],[.55,.57,.4,.32],oak)
  branch(arm,[[s*.32,.25,-.02],[s*.53,-.48,.17],[s*.31,-1.22,.22],[s*.03,-1.8,.18]],[.18,.14,.112,.008],oakLight)
  // Deliberately unequal shoulder slabs: the left has heavier stone, the right exposed roots.
  const span=s<0?1.18:.91
  loft(arm,[[s*.46,-.92,0,.16,.23],[s*.41,-.61,0,.61,.58],
   [s*.29,-.16,-.03,span,.84],[s*.19,.21,-.08,span*.98,.83],
   [s*.09,.51,-.08,span*.82,.68],[-s*.17,.71,-.11,.52,.43],
   [-s*.31,.82,-.12,.04,.07]],granite,14)
  plate(arm,s*.55,-.34,.3,.59,.61,.44,slate)
  plate(arm,0,-.02,.44,.46,.53,.26,edge)
  tuft(arm,s*.13,.604,-.03,s<0?.63:.45)
  // The mantle overlaps the overarm. Tendons run into the elbow crease.
  branch(arm,[[s*.2,.32,.62],[s*.5,-.04,.671],[s*.44,-.57,.502],[s*.26,-1.04,.316],[s*.17,-1.63,.16]], [.08,.134,.141,.098,.038],oak)
  branch(arm,[[s*.12,.25,.71],[s*.36,-.15,.72],[s*.3,-.68,.484],[s*.12,-1.41,.303]],[.023,.06,.048,.01],oakLight)
  // Roots visibly clasp and pierce the stone mantle at the shoulder.
  if(s>0){
   branch(arm,[[.03,.25,-.23],[.38,.58,.06],[.9,.49,.26],[1.12,.1,.45],[.71,-.38,.51]],[.18,.18,.14,.09,.015],oakDark)
   branch(arm,[[.26,.5,-.16],[.93,.81,-.2],[1.24,1.13,-.28],[1.41,1.26,-.1]],[.18,.15,.07,.006],oakLight)
   branch(arm,[[.91,.8,-.22],[1.25,.76,-.56],[1.44,.9,-.68]],[.073,.05,.005],oak)
   tuft(arm,.93,.81,-.2,.34)
  }else{
   plate(arm,-.67,.19,-.38,.43,.35,.48,edge)
   plate(arm,-.81,-.26,.22,.29,.36,.39,granite)
   branch(arm,[[-.26,.57,.03],[-.82,.38,.35],[-.97,-.15,.36],[-.62,-.57,.27]],[.19,.11,.085,.005],oakLight)
  }
  for(let j=0;j<3;j++){
   const x=(j-1)*.23
   roots(arm,[x,.22,.47],[x-.1*s,-1.55,.4],.088,j%2?oakDark:oakLight)
  }
  branch(elbow,[[0,.21,0],[.04*s,-.46,0],[s*.09,-1.19,.05],[0,-L+.02,.02]],[.39,.57,.49,.32],oakDark)
  loft(elbow,[[s*.09,-1.67,.09,.29,.32],[s*.13,-1.25,.04,.49,.53],
   [s*.18,-.69,0,.61,.64],[s*.18,-.31,0,.58,.6],[s*.09,.06,0,.42,.45],
   [0,.26,0,.14,.12]],granite,12)
  plate(elbow,s*.37,-.91,.23,.41,.66,.49,slate)
  plate(elbow,s*.28,-1.35,.24,.43,.46,.42,edge)
  // Forearm chipped flanges and moss hide the angular seam into the wrist.
  for(let i=0;i<3;i++)plate(elbow,s*(.32+i*.08),-.29-i*.44,-.36,.27,.28,.26,i%2?slate:granite)
  branch(elbow,[[s*.42,-.15,.39],[s*.57,-.57,.55],[s*.38,-1.09,.64],[s*.32,-1.61,.37]],[.115,.09,.13,.006],oakLight)
  tuft(elbow,s*.28,-.25,-.3,.26)
  branch(elbow,[[s*.23,.1,.4],[s*.38,-.35,.61],[s*.15,-.76,.63],[s*.51,-1.19,.47]],[.034,.057,.04,.008],ember)
  for(let j=0;j<4;j++){
   const x=(j-1.5)*.2
   roots(elbow,[x,-.06,-.39],[x-.12*s,-1.65,-.27],.09,j%2?oakDark:oakLight)
  }
  // Gnarled open palm, four clenching fingers and an opposable thumb.
  loft(hand,[[0,.19,0,.38,.34],[0,.02,0,.48,.42],[0,-.24,.06,.59,.35],[0,-.46,.1,.51,.32],[0,-.52,.1,.02,.02]],oak,9)
  plate(hand,0,-.17,-.29,.43,.39,.23,slate)
  const fingers=[0,1,2,3].map(i=>{
   const x=(i-1.5)*.27,f=joint('finger '+i,hand,x,-.42,.09),tip=joint('finger tip '+i,f,0,-.44)
   branch(f,[[0,.12,0],[.025*s,-.19,.035],[0,-.44,.07]],[.135,.15,.103],oakDark)
   plate(f,0,-.09,-.09,.15,.22,.135,granite)
   branch(tip,[[0,.06,0],[.045*s,-.2,.035],[.065*s,-.41,.12]],[.103,.097,.022],oakLight)
   return {f,tip}
  })
  const thumb=joint('thumb',hand,-s*.48,-.1,.15)
  branch(thumb,[[0,0,0],[-s*.2,-.24,.14],[-s*.15,-.48,.30]],[.18,.15,.033],oakLight)
  const leg=joint('pillar hip '+s,hips,s*.73,.02,-.06),knee=joint('pillar knee '+s,leg,0,-THIGH),foot=joint('root foot '+s,knee,0,-SHIN)
  branch(leg,[[0,.23,0],[s*.06,-.44,-.02],[0,-THIGH,0]],[.55,.56,.35],oak)
  plate(leg,s*.12,-.31,.32,.49,.6,.39,slate)
  roots(leg,[s*.22,.16,.33],[s*.17,-1.2,.35],.15,oakLight)
  plate(knee,0,.07,.3,.48,.46,.31,granite)
  branch(knee,[[0,.17,0],[s*.12,-.62,-.03],[0,-SHIN,0]],[.38,.43,.32],oakDark)
  plate(knee,s*.12,-.67,.17,.42,.72,.47,granite)
  roots(knee,[-s*.25,-.09,.35],[s*.17,-SHIN,.28],.10,oakLight)
  loft(foot,[[0,-.28,.24,.49,.75],[0,-.16,.18,.62,.8],[0,.08,.07,.57,.67],[0,.29,-.14,.32,.38],[0,.4,-.16,.05,.07]],oakDark,8)
  for(let j=-1;j<=1;j++){
   const x=j*.32
   branch(foot,[[x*.5,.04,.2],[x,-.12,.59],[x*1.48,-.18,.95],[x*1.65,-.22,1.11]], [.23,.20,.12,.012],oakLight)
   plate(foot,x,-.07,.58,.22,.17,.32,j===0?granite:slate)
  }
  tuft(foot,s*.23,.2,.3,.3)
  return {s,arm,elbow,hand,fingers,thumb,leg,knee,foot}
 })
 for(const [bone,parts] of batches)for(const {p,c,i,lit} of parts){
  if(!i.length)continue
  const mesh=new Mesh(bone.name+(lit?' · ember':' · sculpt'),scene),data=new VertexData(),normals:number[]=[]
  VertexData.ComputeNormals(p,i,normals);data.positions=p;data.indices=i;data.colors=c;data.normals=normals
  if(!lit){
   const uv:number[]=[]
   for(let j=0;j<p.length;j+=3)uv.push((p[j]!+p[j+2]!*.61)*.52,p[j+1]!*.44)
   data.uvs=uv
  }
  data.applyToMesh(mesh);mesh.parent=bone;mesh.material=lit?fire:surface;mesh.isPickable=false;mesh.receiveShadows=true
 }
 batches.clear()
 // Two-bone analytical IK. Target in the upper joint's parent space and pole
 // define the bend plane. This closes the shoulder/elbow and knee/foot chains,
 // and makes the slam actually hit its visible contact point at t=.55.
 function solve(upper:TransformNode,lower:TransformNode,target:Vector3,pole:Vector3,len1:number,len2:number){
  const delta=target.subtract(upper.position),d=Math.max(.05,Math.min(len1+len2-.006,Math.max(Math.abs(len1-len2)+.006,delta.length()))),dir=delta.normalize()
  const bend=pole.subtract(dir.scale(Vector3.Dot(pole,dir)))
  if(bend.lengthSquared()<1e-6)bend.copyFrom(Vector3.Cross(dir,Math.abs(dir.y)>.9?Vector3.Right():Vector3.Up()))
  bend.normalize()
  const a=(len1*len1-len2*len2+d*d)/(2*d),h=Math.sqrt(Math.max(0,len1*len1-a*a))
  const first=dir.scale(a).add(bend.scale(h)),second=dir.scale(d).subtract(first)
  const q1=Quaternion.Identity();Quaternion.FromUnitVectorsToRef(new Vector3(0,-1,0),first.normalize(),q1)
  const secondLocal=Vector3.TransformNormal(second.normalize(),q1.conjugate().toRotationMatrix(Matrix.Identity()))
  const q2=Quaternion.Identity();Quaternion.FromUnitVectorsToRef(new Vector3(0,-1,0),secondLocal.normalize(),q2)
  upper.rotation.copyFrom(q1.toEulerAngles());lower.rotation.copyFrom(q2.toEulerAngles())
  return q1.multiply(q2)
 }
 const walk=new Stride(2.54)
 function pose(move:string,t:number,phase:number,time:number,walking:boolean){
  // Pose logic follows the gameplay telegraph and impact timeline.
  t=Math.max(0,Math.min(1,t))
  const rage=phase>1?(move==='transform'?ramp(t,.22,.72):1):0
  walk.advance(time,root.position.x,root.position.z,walking&&move==='idle')
  const cycle=walk.phase*2*Math.PI
  const breathe=Math.sin(time*1.8),stride=Math.sin(cycle)*walk.weight
  let hipHeight=2.64+.041*breathe-.085*walk.weight*(1+Math.cos(2*cycle)),lean=.15+.048*walk.weight,twist=.095*stride,bank=-.054*stride
  let grip=.25,armRaise=0,slam=0,sweep=0,guard=0,cast=0,leap=0,down=0,headPitch=-.09
  let lift=0
  const wind=envelope(t,.05,.32,.4,.55),release=ramp(t,.4,.55)
  const settle=1-ramp(t,.7,1)
  if(move==='slam'){
   armRaise=wind;slam=release;hipHeight+=.22*wind-.78*release
   lean=.15-.43*wind+.85*release;grip=.3+.5*wind+.2*release;headPitch=.03-.32*release
  }else if(move==='stuck'){
   const hold=1-ramp(t,.52,.98);slam=hold;hipHeight-=.78*hold;lean=.15+.85*hold
   grip=.43+.56*hold;headPitch=-.15+.15*Math.sin(time*11)*hold
  }else if(move==='leap'){
   const preload=envelope(t,0,.17,.22,.28),air=t<.28||t>.55?0:Math.sin(Math.PI*(t-.28)/.27)
   leap=air;lift=2.8*air;armRaise=envelope(t,.12,.28,.32,.48);slam=ramp(t,.45,.55)
   hipHeight-=.52*preload+.78*slam;lean+=.36*preload-.23*air+.85*slam;grip=.88
  }else if(move==='sweep'){
   const load=envelope(t,.02,.27,.34,.53),hit=ramp(t,.36,.55)*(1-ramp(t,.63,.96))
   sweep=load-hit;lean+=.16*load+.3*hit;twist=-1.03*load+1.07*hit
   hipHeight-=.17*load+.28*hit;grip=.25+.6*hit
  }else if(move==='armour'){
   guard=envelope(t,.07,.31,.72,.98);hipHeight-=.3*guard;lean+=.27*guard;headPitch-=.2*guard;grip=.88
  }else if(move==='vine'){
   cast=envelope(t,.1,.32,.63,.97);grip=1-ramp(t,.26,.51)+.9*ramp(t,.55,.78)
   lean+=.34*cast;twist=-.42*cast;hipHeight-=.22*cast
  }else if(move==='roots'||move==='forest'){
   cast=envelope(t,.06,.3,.67,.98);armRaise=wind*.65;slam=release*.62*settle
   hipHeight-=.49*slam;lean+=.48*slam-.18*wind;grip=.1
  }else if(move==='fury'){
   cast=envelope(t,.02,.32,.7,.98);armRaise=wind*.82;twist=.16*Math.sin(time*7)*cast
   lean-=.27*cast;hipHeight+=.14*cast;grip=.9*cast;headPitch=.13+.22*cast
  }else if(move==='transform'){
   armRaise=envelope(t,.02,.39,.6,.98);cast=armRaise
   hipHeight+=.15*armRaise;lean-=.43*armRaise;headPitch=.23*armRaise;twist=.09*Math.sin(time*10)*armRaise;grip=.7
  }else if(move==='emerge'){
   const rise=ramp(t,.09,.85);down=1-rise;slam=envelope(t,.01,.17,.5,.82)*.7
   hipHeight-=.77*down;lean+=.75*down;headPitch-=.3*down;grip=.25+.47*down;lift=-5.4*down
   const brace=envelope(t,.28,.59,.66,.94)
   twist=-.21*brace;bank+=.1*brace;armRaise=.18*brace
   headPitch+=.14*brace-.16*envelope(t,.59,.78,.85,1)
   hipHeight-=.18*envelope(t,.75,.87,.89,1)
  }else if(move==='defeat'){
   down=ramp(t,.14,.86);hipHeight-=1.64*down;lean+=1.25*down;bank=.28*down;twist=.22*down;grip=.08
  }
  hips.position.set(.136*stride,hipHeight+lift,0)
  torso.rotation.set(lean,twist,bank)
  head.rotation.set(headPitch-.09*breathe,-twist*.22, -.06*stride)
  growth.scaling.setAll(.08+.92*rage)
  growth.position.y=-.08*(1-rage)
  surface.diffuseColor.set(1,.99-rage*.08,.91-rage*.1)
  fire.emissiveColor.set(1.05+.58*rage+.18*cast,.66+.1*rage+.06*breathe,.14+.04*rage)
  // World-space roots may translate/rotate with the gameplay actor. Transform a
  // model-local target through root, then into the shoulder parent's coordinate space.
  root.computeWorldMatrix(true);hips.computeWorldMatrix(true);torso.computeWorldMatrix(true)
  const toTorso=torso.getWorldMatrix().clone().invert(),toHips=hips.getWorldMatrix().clone().invert(),fromRoot=root.getWorldMatrix()
  const local=(target:V,matrix:typeof toTorso)=>Vector3.TransformCoordinates(Vector3.TransformCoordinates(vec(target),fromRoot),matrix)
  for(const {s,arm,elbow,hand,fingers,thumb,leg,knee,foot} of limbs){
   const footfall=walk.foot(s<0),step=footfall.reach,stepLift=.32*footfall.lift
   const wide=move==='slam'?ramp(t,.03,.21):move==='leap'?ramp(t,.32,.54):move==='stuck'?slam:0
   const width=1.02+.28*wide+.26*guard+.18*down
   const planted:V=[s*width,.27+stepLift+lift+leap*.62,.2+step+leap*.23-down*.17]
   const legQ=solve(leg,knee,local(planted,toHips),new Vector3(s*.21,.03,1),THIGH,SHIN)
   foot.rotation.copyFrom(legQ.conjugate().toEulerAngles());foot.rotation.y+=s*.10;foot.rotation.x+=stepLift*step*.9
   let x=s*(2.23+.14*rage),y=1.45+lift+.22*stride*s,z=.69-.63*step+.05*breathe
   if(armRaise>0){x=mix(x,s*2.15,armRaise);y=mix(y,6.6+lift,armRaise);z=mix(z,.5,armRaise)}
   if(slam>0){x=mix(x,s*2.0,slam);y=mix(y,1.12+lift,slam);z=mix(z,3.26,slam)}
   if(sweep){
    if(s>0){x=mix(x,sweep>0?3.65:-.65,Math.abs(sweep));y=mix(y,3.58,Math.abs(sweep));z=mix(z,sweep>0?-.5:3.67,Math.abs(sweep))}
    else {x=mix(x,-2.65,Math.abs(sweep));y=mix(y,2.66,Math.abs(sweep));z=mix(z,1.04,Math.abs(sweep))}
   }
   if(guard){x=mix(x,s*.55,guard);y=mix(y,3.45,guard);z=mix(z,1.83,guard)}
   if(move==='vine'&&cast){x=mix(x,s>0?.75:-2.2,cast);y=mix(y,s>0?3.12:1.0,cast);z=mix(z,s>0?3.75:.3,cast)}
   if(move==='forest'&&cast){x=mix(x,s*3.12,cast*.8);z=mix(z,2.4,cast)}
   if(move==='fury'||move==='transform'){
    x=mix(x,s*3.6,cast*.82);y=mix(y,4.1+lift,cast*.7);z=mix(z,.91,cast)
   }
   if(move==='defeat'){x=mix(x,s*2.7,down);y=mix(y,.64,down);z=mix(z,2.55,down)}
   const armQ=solve(arm,elbow,local([x,y,z],toTorso),new Vector3(s*.88,.02,-.47),U,L)
   // Wrist counter-rotation makes fists meet the floor and palms face forward when casting.
   hand.rotation.copyFrom(armQ.conjugate().toEulerAngles())
   hand.rotation.x+=-.24-.36*slam+.68*cast*Number(move==='vine')-.3*armRaise
   hand.rotation.z+=s*(.13+.21*armRaise)
   for(const {f,tip} of fingers){f.rotation.x=-.08-grip*.98;tip.rotation.x=-.09-grip*.74}
   thumb.rotation.set(-.12-grip*.74,0,-s*(.33-grip*.12))
  }
 }
 return {root,pose}
}
