import {guardWeight,guardKick} from './guard-pose'
import {grip} from './grip'
// Original Runegolem development model; not the selected external GLB.
// Rounded irregular stone anatomy, blue rune seams, weighted hammer action.
import type {Scene} from '@babylonjs/core/scene'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {Color3} from '@babylonjs/core/Maths/math.color'
import {craftedSurface,atlasUV,surfaceLightBias,type Surface} from './surfaces'
import {taperedTube} from './procedural-mesh'
import {advanceGait,gaitStep,legPose,kneeSlide,slideHeight} from './ironclad-gait'
import type {Movement} from '../gameplay/movement'
import type {Combat} from '../gameplay/combat'
type Pt=readonly [number,number,number]
type Ring=readonly [number,number,number,number?]
export function createGolemRig(scene:Scene){
 const root=new TransformNode('Runegolem prototype',scene)
 function joint(name:string,parent:TransformNode,x=0,y=0,z=0){const n=new TransformNode('Runegolem '+name,scene);n.parent=parent;n.position.set(x,y,z);return n}
 function finish(name:string,hex:string,tile:Surface,glow=false){
  const mat=craftedSurface(scene,'Runegolem '+name,!glow,false)
  mat.albedoColor=Color3.FromHexString(hex).toLinearSpace();surfaceLightBias(scene,mat,1.08,1.23,.75)
  if(glow)mat.emissiveColor=Color3.FromHexString(hex).scale(.52)
  return {mat,tile}
 }
 const granite=finish('weathered stone','#626e79','stone'),slate=finish('slate plates','#46525e','stone'),edge=finish('high ridges','#848f98','stone'),blue=finish('blue runes','#4cb5ef','steel',true),dark=finish('dark fissures','#273746','stone')
 type Mat=typeof granite
 function mesh(name:string,parent:TransformNode,f:Mat,p:number[],ix:number[],uv:number[]){
  const m=new Mesh('Runegolem '+name,scene),v=new VertexData(),n:number[]=[]
  VertexData.ComputeNormals(p,ix,n);v.positions=p;v.indices=ix;v.normals=n;v.uvs=uv.flatMap((u,i)=>i%2===0?atlasUV(f.tile,u,uv[i+1]!):[])
  v.applyToMesh(m);m.parent=parent;m.material=f.mat;m.isPickable=false;return m
 }
 function mass(name:string,parent:TransformNode,f:Mat,rings:Ring[],seed:number,sides=20){
  const p:number[]=[],ix:number[]=[],uv:number[]=[]
  rings.forEach(([y,x,z,off=0],j)=>{for(let i=0;i<=sides;i++){
   const a=i*Math.PI*2/sides,r=1+.065*Math.sin(a*5+seed)+.035*Math.cos(a*3+j*.3+seed)
   p.push(Math.sin(a)*x*r,y+.014*Math.sin(a*4+seed)*Math.min(1,x*9),Math.cos(a)*z*r+off)
   uv.push(i/sides,j/(rings.length-1));const k=j*(sides+1)+i;if(j&&i)ix.push(k-sides-2,k-1,k,k-sides-2,k,k-sides-1)
  }})
  return mesh(name,parent,f,p,ix,uv)
 }
 function seam(name:string,parent:TransformNode,points:Pt[],radius=.011){
  for(const [f,r] of [[dark,radius*1.9],[blue,radius]] as const){
   const d=taperedTube(points.map((point,i)=>({point:f===blue?[point[0],point[1],point[2]+radius*1.65]:point,radius:r*(i===0||i===points.length-1?.35:1)})),7,3)
   mesh(name,parent,f,d.positions,d.indices,d.uv)
  }
 }
 const hips=joint('pelvis',root,0,.97),torso=joint('chest',hips),head=joint('head',torso,0,.70,.015)
 mass('stone pelvis',hips,slate,[[-.19,0,0],[-.12,.22,.15],[-.02,.30,.22],[.16,.29,.21],[.28,.20,.14],[.33,0,0]],3)
 mass('massive carved chest',torso,granite,[[.03,.18,.13],[.13,.29,.20],[.3,.37,.255],[.49,.45,.29],[.61,.41,.24],[.72,.26,.16],[.77,.10,.10]],1,26)
 mass('sternum',torso,edge,[[.16,0,0,.22],[.23,.125,.044,.244],[.42,.18,.062,.265],[.59,.14,.041,.254],[.65,0,0,.195]],7)
 seam('heart seam',torso,[[0,.20,.268],[-.05,.31,.30],[.02,.40,.331],[-.018,.49,.332],[.065,.57,.283]])
 for(const s of [-1,1]){
  const plate=joint('rib stone',torso,s*.255,.35,.02)
  mass('rib plating',plate,slate,[[-.13,0,0],[-.07,.10,.16],[.07,.13,.23],[.19,.17,.23],[.25,.08,.12],[.28,0,0]],s*5)
  seam('rib seam',plate,[[s*.01,-.07,.16],[s*.08,.06,.237],[s*.035,.17,.23]],.009)
 }
 mass('carved skull',head,slate,[[0,.09,.10],[.055,.155,.145],[.185,.19,.177],[.29,.179,.16],[.37,.12,.115],[.415,.04,.05],[.43,0,0]],9,22)
 mass('brow ridge',head,edge,[[.182,0,0,.14],[.205,.183,.055,.144],[.24,.183,.039,.145],[.278,.155,.02,.124],[.29,0,0,.1]],4)
 for(const s of [-1,1])seam('eye slit',head,[[s*.022,.183,.167],[s*.066,.172,.181],[s*.137,.186,.145]],.017)
 const limbs=[-1,1].map(s=>{
  const leg=joint('thigh',hips,s*.20),knee=joint('knee',leg,0,-.424),ankle=joint('ankle',knee,0,-.415)
  mass('thigh stone',leg,granite,[[-.45,.08,.085],[-.36,.127,.126],[-.17,.17,.15],[-.02,.155,.15],[.05,.095,.086]],4+s)
  mass('knee hinge',knee,dark,[[-.09,.095,.09],[-.01,.127,.125],[.08,.11,.11]],s)
  mass('shin',knee,slate,[[-.42,.095,.12],[-.32,.13,.12],[-.17,.16,.16],[-.05,.165,.15],[.015,.10,.10]],5+s)
  seam('shin fissure',knee,[[0,-.34,.12],[s*.037,-.26,.151],[-s*.025,-.17,.166],[s*.03,-.06,.16]])
  mass('spreading foot',ankle,granite,[[-.075,.13,.17,.08],[-.035,.17,.22,.07],[.05,.15,.20,.075],[.12,.095,.11]],3+s)
  const arm=joint('shoulder',torso,s*.43,.55),elbow=joint('elbow',arm,0,-.35),hand=joint('hand',elbow,0,-.35)
  mass('shoulder boulder',arm,edge,[[-.20,.11,.12],[-.11,.20,.20],[.02,.24,.23],[.15,.20,.19],[.24,.11,.10],[.27,0,0]],s+12)
  mass('upper limb',arm,granite,[[-.37,.105,.11],[-.24,.14,.14],[-.10,.16,.14],[.03,.12,.11]],s+5)
  mass('elbow bearing',elbow,dark,[[-.075,.105,.105],[.005,.128,.13],[.10,.104,.10]],3)
  mass('forearm',elbow,slate,[[-.35,.12,.13],[-.23,.17,.17],[-.07,.19,.15],[.02,.12,.12]],s+8)
  mass('knuckle mass',hand,granite,[[-.135,.08,.09],[-.08,.13,.13],[.05,.115,.12],[.09,.09,.085]],s+3)
  seam('arm fissure',elbow,[[s*.035,-.31,.135],[s*.09,-.23,.153],[s*.015,-.15,.173],[s*.075,-.05,.145]],.012)
  return {s,leg,knee,ankle,arm,elbow,hand}
 })
 const hammer=joint('rune hammer',limbs[1]!.hand,0,-.035,0)
 const handle=taperedTube([{point:[0,-.22,0],radius:.043},{point:[0,.76,0],radius:.048}],12)
 mesh('heavy stone handle',hammer,slate,handle.positions,handle.indices,handle.uv)
 const face=joint('hammer head',hammer,0,.74,0)
 const tip=joint('impact tip',hammer,0,.93)
 mass('etched hammer',face,granite,[[-.13,.14,.16],[-.09,.36,.19],[.06,.39,.20],[.15,.27,.16],[.18,.09,.09],[.19,0,0]],22,20)
 seam('hammer blue binding',face,[[-.28,-.02,.139],[-.13,.03,.188],[0,-.01,.201],[.16,.05,.179],[.31,.024,.13]],.014)
 let clock=0,gait=0,slide=0,pace=0,tuck=0,air=0,land=0,death=0,ground=true
 return {root,trails(_m:Movement,_reduced:boolean){},update(m:Movement,dt:number,reset=false,c?:Combat){
  if(reset){clock=gait=slide=pace=tuck=air=land=death=0;ground=true}
  clock+=dt;const dtBlend=1-Math.exp(-10*dt),speed=c?.defeated?0:Math.hypot(m.velocity.x,m.velocity.z)
  pace+=(Math.min(1,speed/2.5)-pace)*dtBlend;air+=(Number(!m.grounded)-air)*dtBlend;tuck+=(Number(!!m.traversal?.slide||m.dashRemaining>0)-tuck)*dtBlend
  slide+=(Number(!!m.traversal?.slide&&m.grounded&&!m.dashRemaining)-slide)*dtBlend
  if(!ground&&m.grounded)land=1;ground=m.grounded;land=Math.max(0,land-dt*3.4)
  if(m.grounded&&!m.dashRemaining)gait=advanceGait(gait,Math.hypot(m.position.x-m.previous.x,m.position.z-m.previous.z),dt,Math.min(1,speed/7))
  const stride=pace*(1-air)*(1-tuck),wind=c?.swinging?Math.sin(Math.PI*c.swingProgress)**2:0,pulse=(c?.shieldPose??0)/.4,guard=guardWeight(c),impact=guardKick(c)
  death+=(Number(!!c?.defeated)-death)*(1-Math.exp(-3*dt))
  hips.position.y=.97-.075*stride-.19*land-.20*tuck-.62*death
  hips.rotation.z=death*1.32;hips.rotation.x=m.rolling&&m.dashRemaining>0?Math.PI*2*(1-m.dashRemaining/m.dodgeDuration):0
  torso.rotation.set(.1+.1*stride+.22*castRecover(c)+.25*land,.18*(c?.swingDirection??1)*wind*(1-(c?.swingProgress??0)),.055*Math.sin(gait*6.28)*stride)
  hips.position.y=slideHeight(hips.position.y,slide,1,.195);torso.rotation.x-=.25*slide
  const brace=guard*(1-air)*(1-tuck)*(1-death)
  hips.position.y-=brace*(.095+.045*impact)
  torso.rotation.x+=guard*(.105-.15*impact)
  head.rotation.x=-torso.rotation.x*.45
  for(const {s,leg,knee,ankle,arm,elbow} of limbs){
   const step=gaitStep(gait+(s===1?.5:0),.2),pose=legPose(.84-step.lift*stride,step.z*m.forward*stride)
   leg.rotation.x=pose.hip*stride-.38*air-s*.23*tuck;knee.rotation.x=.10+pose.knee*stride+.60*air+.8*land+.45*tuck;ankle.rotation.x=pose.ankle*stride
   leg.rotation.z=m.lateral*step.z*stride*1.28;kneeSlide(leg,knee,ankle,s,slide)
   arm.rotation.set(-.18+1.28*step.z*m.forward*stride-(s===1?1.9:1.05)*wind-.9*pulse-.62*guard,wind*(s===1?.68:-.20),s*(.20+.18*wind+.40*guard))
   elbow.rotation.x=-.35-.48*wind-.65*guard
   if(guard>0){
    // Lead with the stone fist and carry the hammer crosswise behind it.
    arm.rotation.x+=((s<0?-1.25:-.99)+.22*impact-arm.rotation.x)*guard
    arm.rotation.y=-s*.39*guard
    arm.rotation.z+=(s*.06-arm.rotation.z)*guard
    elbow.rotation.x+=(-.99-.39*impact-elbow.rotation.x)*guard
    const planted=legPose(hips.position.y-.08-step.lift*stride,step.z*m.forward*stride-s*.139*(1-stride))
    leg.rotation.x+=(planted.hip-leg.rotation.x)*brace
    knee.rotation.x+=(planted.knee-knee.rotation.x)*brace
    ankle.rotation.x+=(planted.ankle-ankle.rotation.x)*brace
   }
   arm.rotation.x+=(c?.hurtPose??0)*1.5
  }
  const stroke=c?.combo??0,side=[0,1,-1,1,-1][stroke]!
  const contact=c?.swinging?Math.sin(Math.PI*.5*Math.min(1,c.swingTime/c.spec.attackHit))*(1-Math.max(0,c.swingTime-c.spec.attackHit)/(c.spec.attackEnd-c.spec.attackHit)):0
  torso.rotation.y+=side*(wind*.72-contact*.94)
  torso.rotation.x+=(stroke===0?.43:.16)*contact
  hips.rotation.y=c?.spinning?Math.PI*2*c.swingProgress:0
  if(c?.has(0)&&c.swinging&&stroke===1)limbs[0]!.arm.rotation.x-=1.48*contact
  if(c?.signature.time&&c.signature.age<1.15)for(const limb of limbs)limb.arm.rotation.x=-2.7+2.2*Math.min(1,c.signature.age**3)
  const right=limbs[1]!
  grip(hammer,right.arm,right.elbow,.19-.53*wind+1.36*contact,side*.4*contact,-.18+side*(.51*wind-.73*contact)+1.32*guard)
  const tr=m.traversal,titan=c?.signature.time&&c.signature.pulses>0&&c.signature.wait>.13,slam=titan||tr?.plunge||tr?.blast||c?.heavy&&c.swinging||c&&c.impactTime>.04
  if(slam){
   const down=tr?.plunge?Math.min(1,tr.diveTime*3):titan||c?.impactTime||tr?.blast?1:Math.min(1,(c?.swingTime??0)/(c?.spec.attackHit??1))**2
   torso.rotation.set(.32*down,0,0)
   right.arm.rotation.set(-2.8+2.05*down,0,.05);right.elbow.rotation.set(-.14,0,0)
   grip(hammer,right.arm,right.elbow,-.4+2.55*down,0,0)
   if(down===1&&m.grounded)hips.position.y-=tip.computeWorldMatrix(true).getTranslation().y-root.computeWorldMatrix(true).getTranslation().y
  }
 }}
}
function castRecover(c?:Combat){return c?.swinging?Math.max(0,Math.sin(Math.PI*(c.swingProgress-.15))):0}
