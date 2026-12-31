// Original development skeletons. Separate mesh construction from the shared
// distance, contact and recovery clocks so haste never detaches a pose from a hit.
import type {Scene} from '@babylonjs/core/scene'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import type {Movement} from '../gameplay/movement'
import type {Combat} from '../gameplay/combat'
import {rigMesh} from './rig-mesh'
import {advanceGait,gaitStep,legPose,kneeSlide,slideHeight} from './ironclad-gait'
import {gravecaller} from './gravecaller'
import {bloodforged} from './bloodforged'
import {scrapling} from './scrapling'

import {rootkeeper} from './rootkeeper'
import {runesmith} from './runesmith'
import {windstrider} from './windstrider'
import {frostweaver} from './frostweaver'

const models={Windstrider:windstrider,Rootkeeper:rootkeeper,Runesmith:runesmith,Frostweaver:frostweaver,Gravecaller:gravecaller,Bloodforged:bloodforged,Scrapling:scrapling}
type Form=keyof typeof models
const turn=Math.PI*2
const clamp=(x:number)=>Math.max(0,Math.min(x,1))
const ease=(x:number)=>clamp(x)**2*(3-2*clamp(x))
export type Bones=ReturnType<typeof skeleton>
export type Pose={
 movement:Movement,combat?:Combat,dt:number,reset:boolean,gait:number,slide:number,time:number,breath:number,pace:number,stride:number,sprint:number,air:number,landing:number,
 tuck:number,turning:number,death:number,hurt:number,ward:number,impact:number,pulse:number,
 combo:number,wind:number,hit:number,follow:number,recoil:number,swing:number
}
function skeleton(scene:Scene,id:Form){
 const mesh=rigMesh(scene,id),{joint}=mesh,robot=id==='Scrapling',lich=id==='Gravecaller',tree=id==='Rootkeeper',smith=id==='Runesmith'
 const root=new TransformNode(id+' prototype',scene),hip=joint('pelvis',root),spine=joint('spine',hip)
 const head=joint('head',spine,0,robot?.64:tree?.71:smith?.514:.61)
 const arms=([-1,1] as const).map(side=>{
  const arm=joint('shoulder',spine,side*(robot?.362:tree?.346:smith?.29:lich||id==='Frostweaver'?.22:.273),robot?.49:tree?.55:smith?.397:.47)
  const elbow=joint('elbow',arm,0,robot?-.24:tree?-.398:smith?-.247:-.302),wrist=joint('wrist',elbow,0,robot?-.23:tree?-.386:smith?-.241:-.286)
  return {side,arm,elbow,wrist}
 })
 const scale=robot?.61:smith?.78:1
 const legs=lich?[]:([-1,1] as const).map(side=>{
  const leg=joint('thigh',hip,side*(robot?.174:tree?.191:smith?.148:.122),0,side*.042)
  const knee=joint('knee',leg,0,-.424*scale),ankle=joint('ankle',knee,0,-.415*scale)
  return {side,leg,knee,ankle}
 })
 const cable={update:(_m:Movement)=>{}}
 return {mesh,root,hip,spine,head,arms,legs,scale,cable}
}
export function createSealRig(scene:Scene,id:Form){
 const bones=skeleton(scene,id),{root,hip,spine,head,arms,legs,scale}=bones
 const animate=models[id](bones)
 bones.mesh.flush()
 // Allow the thicker bark and plate kneecaps to contact the same ground plane.
 const pad={Windstrider:.203,Rootkeeper:.18,Runesmith:.175,Bloodforged:.154,Scrapling:.106,Frostweaver:.113,Gravecaller:.32}[id]
 const robot=id==='Scrapling',lich=id==='Gravecaller'
 let time=0,gait=0,slide=0,pace=0,air=0,tuck=0,death=0,landing=0,ground=true,lastYaw=0,turning=0
 return {root,trails(m:Movement,_reduced:boolean){bones.cable.update(m)},update(m:Movement,dt:number,reset=false,c?:Combat){
  if(reset){time=gait=slide=pace=air=tuck=death=landing=turning=0;ground=m.grounded;lastYaw=m.facing}
  time+=dt
  const speed=c?.defeated?0:Math.hypot(m.velocity.x,m.velocity.z)
  const blend=1-Math.exp(-(robot?21:lich?10:15)*dt),sprint=clamp((speed-m.profile.speed)/(m.profile.sprintSpeed-m.profile.speed||1))
  pace+=(clamp(speed/2.4)-pace)*blend
  air+=(Number(!m.grounded)-air)*blend
  tuck+=(Number(!!m.traversal?.slide||m.dashRemaining>0)-tuck)*blend
  const yaw=Math.atan2(Math.sin(m.facing-lastYaw),Math.cos(m.facing-lastYaw))
  turning+=(Math.max(-.26,Math.min(.26,2*yaw))-turning)*blend
  lastYaw=m.facing
  slide+=(Number(!!m.traversal?.slide&&m.grounded&&!m.dashRemaining)-slide)*blend
  if(!ground&&m.grounded)landing=1
  ground=m.grounded;landing=Math.max(0,landing-dt*(robot?6:4.7))
  death+=(Number(!!c?.defeated)-death)*(1-Math.exp(-4*dt))
  if(m.grounded&&!m.dashRemaining)gait=advanceGait(gait,Math.hypot(m.position.x-m.previous.x,m.position.z-m.previous.z),dt,sprint,scale)
  const breath=Math.sin(time*(lich?2.18:robot?3.6:2.8)),stride=pace*(1-air)*(1-tuck)
  const swing=Math.cos(turn*gait)*stride
  const ward=c?.blockBlend??0,impact=(c?.blockImpact??0)/.23,hurt=(c?.hurtPose??0)/.28,pulse=(c?.shieldPose??0)/.4
  const combo=c?.combo??0
  // Split the swing at the simulation's exact release. Wind up, contact and
  // follow-through are continuous and return to idle before the next variant.
  let wind=0,hit=0,follow=0,recoil=0
  if(c?.swinging){
   const at=c.spec.attackHit,pre=c.swingTime/at,post=clamp((c.swingTime-at)/(c.spec.attackEnd-at))
   wind=ease(pre/.64)*(1-ease((pre-.64)/.36))
   hit=ease((pre-.56)/.44)*(1-ease(post/.74))
   follow=ease(post/.27)*(1-ease((post-.27)/.73))
   recoil=ease(post/.135)*(1-ease((post-.135)/.48))
  }
  const roll=m.rolling&&m.dashRemaining>0?turn*ease(1-m.dashRemaining/m.dodgeDuration):0
  // Ease into compression over the first few grounded ticks. Starting at
  // maximum compression would move the pelvis 16 cm in a single frame.
  const settle=id==='Windstrider'?landing*ease((1-landing)*4):landing
  const bounce=Math.sin(turn*gait*2)*stride
  hip.position.y=lich?1.01+.034*breath-.19*tuck-.11*landing:
    .092+scale*(.796-.046*stride+.026*bounce-.18*settle-.26*tuck+.008*breath)
  hip.position.y=slideHeight(hip.position.y,slide,scale,pad)
  hip.position.y-=(lich?.72:robot?.28:.6)*death
  hip.rotation.set(roll,0,death*(robot?1.13:1.44)-turning*.44)
  spine.rotation.set(.045+.14*stride+.08*sprint+.3*tuck-.52*slide+.16*settle-.27*hurt+.09*ward-.07*impact,.14*swing,-.62*turning)
  if(id!=='Windstrider'&&c?.swinging){
   const side=[-1,1,-1,1,0][combo]!,heavy=c.spec.kind==='melee'
   const drive=(heavy?1:.48)*(wind*.32-hit*.42-follow*.19)
   hip.rotation.y+=side*drive*.55;spine.rotation.y+=side*drive
   spine.rotation.z+=side*(.08*wind-.14*follow)
   spine.rotation.x+=(combo===0?.34:.12)*hit-.12*wind
   hip.position.y-=(combo===0?.098:.04)*(wind+follow*.55)*(1-air)
  }
  head.rotation.set(-spine.rotation.x*.64+.021*breath+.34*death,turning*1.6-spine.rotation.y*.7,turning*.4)
  for(const {leg,knee,ankle,side} of legs){
   const step=gaitStep(gait+(side>0?.5:0),sprint)
   const pose=legPose((hip.position.y-.092)/scale-step.lift*stride+.11*death,step.z*stride-side*.042/scale)
   leg.rotation.x=pose.hip-air*(.46+side*.24)-side*tuck*.44
   knee.rotation.x=pose.knee+.68*air+.24*tuck
   ankle.rotation.x=pose.ankle+.18*air
   kneeSlide(leg,knee,ankle,side,slide)
  }
  for(const {side,arm,elbow,wrist} of arms){
   arm.rotation.set(-.12+1.36*gaitStep(gait+(side>0?.5:0),sprint).z*stride-.34*air+.32*hurt+.18*death,0,side*(.17+.14*air+.025*breath))
   elbow.rotation.set(-.46-.35*stride-.32*tuck,0,0)
   wrist.rotation.set(0,0,0)
  }
  animate({movement:m,combat:c,dt,reset,gait,slide,time,breath,pace,stride,sprint,air,landing:settle,tuck,turning,death,hurt,ward,impact,pulse,combo,wind,hit,follow,recoil,swing})
 }}
}
