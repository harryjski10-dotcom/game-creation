import {Quaternion,Vector3} from '@babylonjs/core/Maths/math.vector'
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import type {Bones,Pose} from './seal-rig'

const tau=Math.PI*2
const ease=(x:number)=>{const t=Math.min(1,Math.max(x,0));return t*t*(3-2*t)}
const down=new Vector3(0,-1,0),axis=new Vector3(1,0,0)
const wrap=(x:number)=>Math.atan2(Math.sin(x),Math.cos(x))

export function windPose({hip,spine,head,arms,legs}:Bones,shaft:TransformNode,veil:TransformNode,beard:TransformNode,knot:TransformNode){
 const direction=new Vector3(),target=new Vector3(),line=new Vector3(),pole=new Vector3(),bend=new Vector3()
 const orient=(node:TransformNode,from:Vector3,to:Vector3,length:number)=>{
  to.subtractToRef(from,line)
  node.scaling.y=line.length()/length
  Quaternion.FromUnitVectorsToRef(down,line.normalize(),node.rotationQuaternion??=Quaternion.Identity())
 }
 const staffRotation=Quaternion.Identity()
 shaft.rotationQuaternion=staffRotation
 let guardSpin=0,release=0,guardTime=1,wall=0,serial=-1,transition=1,carryX=0,carryZ=0,lastX=0,lastZ=0,lastTuck=0
 return (p:Pose)=>{
  const {dt,movement:m,combat:c,time,slide,ward,hit,wind,follow,combo,stride,landing,breath}=p
  const tr=m.traversal,move=tr?.wind
  if(p.reset){guardSpin=release=wall=carryX=carryZ=lastX=lastZ=lastTuck=0;guardTime=transition=1;serial=-1}
  const phase=move?.kind?move.phase:0
  const somersault=move?.kind==='tuck',back=move?.kind==='back'
  const lateral=move?.kind==='left'?1:move?.kind==='right'?-1:0
  const flip=tau*ease(phase)
  const targetTuck=Math.sin(Math.PI*phase)**2
  // Spread an interrupted turn across the next somersault. If contact
  // ended the trick early, settle along the short arc over the landing.
  const current=move?.kind?move.serial:-1
  if(current!==serial){
   serial=current;transition=0
   carryX=wrap(lastX);carryZ=wrap(lastZ)
   if(somersault&&carryX>1)carryX-=tau
  }
  transition=Math.min(1,transition+dt/.22)
  const carry=1-ease(move?.kind?phase:transition)
  lastX=carry*carryX+(lateral?0:back?-flip:flip)
  lastZ=carry*carryZ+lateral*flip
  lastTuck+=(targetTuck-lastTuck)*(1-Math.exp(-26*dt))
  const tuck=lastTuck
  wall+=((tr?.running?tr.side:0)-wall)*(1-Math.exp(-16*dt))
  const runningWall=Math.abs(wall),step=Math.sin(time*16)*runningWall
  const airSpin=combo===0&&!c?.tempest&&!!c?.swinging
  const circle=!!c?.swinging&&(combo===4||combo===0||c.tempest)
  const action=c?.swingProgress??0
  const beat=Math.sin(Math.PI*action)**2
  const spin=circle?tau*ease(action):0
  const lunge=combo===3&&!circle?hit:0
  const rest=(1-slide)*(1-p.air)*(1-stride)*(1-p.death)
  // Wide planted idle stance, narrowed with speed. The shins track back
  // towards each ankle, while the knees open outwards and forwards.
  hip.position.y-=.11*rest+.014*wind+.017*lunge+.012*ward*rest
  hip.position.y+=.16*tuck+.075*runningWall+.11*p.tuck*(1-slide)
  hip.rotation.x+=lastX
  hip.rotation.z+=lastZ+wall*.49
  hip.rotation.y=(airSpin?-spin:spin)+.19*rest+.59*lateral*targetTuck+.43*targetTuck*Number(move?.kind==='dismount')
  const arc=c?.tempest?0:combo===1?1:combo===2?-1:0
  const strike=hit+.68*follow*(1-hit)
  const sweep=arc*(.57*wind-.62*strike)
  spine.rotation.x+=.4*tuck+.18*lunge-.09*wind+.08*stride-.09*p.pulse
  spine.rotation.y+=sweep-.28*lunge+.09*rest+.17*step
  spine.rotation.z+=arc*(.12*wind-.13*follow)+.1*wall
  head.rotation.x+=.084*rest+.18*tuck-.18*landing
  head.rotation.y-=.48*sweep+.27*rest
  beard.rotation.x=-.067-.19*stride-.32*tuck+.16*landing+.05*Math.sin(time*3)
  beard.rotation.z=-.13*p.swing+.27*sweep+wall*.14
  knot.rotation.x=-.21-.16*stride-.4*tuck-.14*Math.sin(p.gait*2*tau)*stride
  knot.rotation.z=.24*p.swing+.4*sweep+.02*breath
  for(const {side:s,leg,knee,ankle} of legs){
   const stance=rest*(1-p.tuck),lift=tuck*(somersault?1.45:1.08+s*.21)
   leg.rotation.x-=.28*stance+lift+.45*runningWall+s*step*.66+(airSpin?.64*beat*(1+s*.45):0)
   knee.rotation.x+=.56*stance+lift*.87+.34*runningWall+.51*s*step+(airSpin?.56*beat:0)
   ankle.rotation.x-=.28*stance+.31*tuck
   leg.rotation.z=s*(.52*stance+.10*stride+.11*slide+.21*tuck)+wall*.36
   knee.rotation.z=-s*.64*stance
   ankle.rotation.z=s*.12*stance
   leg.rotation.y=s*(.39*stance+.08*stride)
  }
  // One staff transform drives both grips. Wind up, pass through the contact
  // plane, then recover to the same resting stance on every combo beat.
  if(c?.blocking||ward>.96){
   guardSpin=wrap(guardSpin+dt*14*ward)
   release=guardSpin;guardTime=0
  }else{
   guardTime=Math.min(1,guardTime+dt/.21)
   guardSpin=release*(1-ease(guardTime))
  }
  const base=-.44+.04*breath+.23*p.swing
  const ready=1-(1-slide)*(1-tuck)*(1-ward)*(1-beat)
  const roll=base*(1-ready)+guardSpin+.22*arc*wind-.15*arc*follow+.17*step+.22*lunge
  const yaw=(.18+.32*stride)*(1-ready)+arc*(.75*wind-1.12*strike)-1.58*lunge+.26*beat*Number(circle)
  Quaternion.RotationYawPitchRollToRef(yaw,0,roll,staffRotation)
  // Slide the butt past the hip when pointing down the attack lane.
  shaft.position.set(.038+.067*p.swing+.255*lunge+.21*arc*strike,.218+.05*breath+.146*ward+.083*tuck+.095*wind+.068*hit-.025*slide-.16*p.pulse,
   .353+.081*ward+.081*beat+.051*lunge-.035*p.impact+.062*slide)
  axis.rotateByQuaternionToRef(staffRotation,direction)
  veil.setEnabled(ward>.42)
  // Sliding grips keep the elbows bent as the leading end comes forward.
  // Project a bent-elbow pole into the plane normal to shoulder-to-grip.
  for(const {side:s,arm,elbow,wrist} of arms){
   const grip=s*(.229-.152*ward-.08*Math.abs(direction.z))-.091*direction.z
   wrist.position.set(grip,0,0)
   wrist.rotation.z=-guardSpin
   direction.scaleToRef(grip,target);target.addInPlace(shaft.position)
   target.subtractToRef(arm.position,line)
   const half=line.length()*.5
   line.normalize()
   pole.set(s*.83,-1,-.63)
   line.scaleToRef(Vector3.Dot(line,pole),bend)
   pole.subtractInPlace(bend).normalize().scaleInPlace(Math.sqrt(Math.max(.0003,.322**2-half**2)))
   Vector3.LerpToRef(arm.position,target,.5,elbow.position)
   elbow.position.addInPlace(pole)
   orient(arm,arm.position,elbow.position,.318)
   orient(elbow,elbow.position,target,.32)
  }
 }
}
