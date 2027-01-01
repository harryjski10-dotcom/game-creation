import {Vector3} from '@babylonjs/core/Maths/math.vector'
import type {Bones,Pose} from './seal-rig'

// A coopered automaton. The lens swivels, the casing pitches on suspension,
// the barrel slides inside a fixed jacket and two shutters fold over the lens.
export function scrapling({mesh,spine,head,arms,legs,cable}:Bones){
 const {joint,material,shell,tube}=mesh
 const wood=material('oak staves','#946342','bark'),steel=material('gunmetal','#394454','steel')
 const brass=material('worn copper','#c08343','brass'),patina=material('verdigris','#437475','steel')
 const trim=material('fasteners','#e1b46c','brass',false,true),light=material('furnace','#ffbb54','brass',true)
 const dark=material('recess','#1f2930','steel',false,true)
 shell('flywheel',spine,steel,[[-.08,.129,.134],[-.044,.235,.215],[.09,.29,.248],[.22,.309,.276],[.57,.303,.274],[.72,.252,.235],[.76,0,0]],24)
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8
  shell('stave',spine,wood,[[.059,.281,.263],[.194,.318,.289],[.36,.34,.314],[.504,.329,.304],[.71,.283,.264]],4,0,a+.014,a+Math.PI/8-.014)
 }
 for(const y of [.075,.199,.556,.691]){
  const r=y===.075||y===.691?.302:.336
  shell('hoop',spine,patina,[[y-.046,r-.018,r-.045],[y-.036,r,r-.023],[y+.034,r,r-.023],[y+.044,r-.018,r-.04]],32)
  shell('rolled edge',spine,brass,[[y+.022,r+.004,r-.019],[y+.039,r+.003,r-.019]],32)
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6,x=Math.sin(a)*r,z=Math.cos(a)*(r-.023)
   tube('stud',spine,trim,[[x*.98,y-.008,z*.98],[x*1.036,y-.008,z*1.036],[x*1.059,y-.008,z*1.059]],[.018,.016,.003],6)
  }
 }
 shell('dome',head,patina,[[.09,.266,.25],[.138,.257,.237],[.2,.208,.19],[.243,.126,.118],[.25,0,0]],28)
 shell('cap',head,brass,[[.213,.19,.177],[.248,.137,.13],[.258,.094,.094],[.265,0,0]])
 const eye=joint('optic',head,0,-.228,.268)
 eye.rotation.x=Math.PI/2
 shell('porthole',eye,brass,[[-.08,.189,.189],[.049,.172,.172],[.079,.187,.187],[.114,.171,.171],[.114,.133,.133],[.08,.125,.125]],28)
 shell('socket',eye,dark,[[.078,.135,.135],[.107,.136,.136],[.112,.089,.089],[.115,0,0]],24)
 shell('inner rim',eye,trim,[[.103,.123,.123],[.122,.109,.109],[.112,.093,.093]],24)
 shell('amber lens',eye,light,[[.104,.101,.101],[.125,.094,.094],[.15,.061,.061],[.158,0,0]],24)
 const tank=joint('boiler',spine,0,.376,-.306)
 shell('tank',tank,brass,[[-.258,0,0],[-.237,.118,.078],[-.172,.166,.118],[.182,.166,.118],[.24,.089,.064],[.246,0,0]],20)
 for(const y of [-.14,.13])shell('tank strap',tank,steel,[[y-.023,.17,.123],[y+.024,.17,.123]],18)
 for(let i=-2;i<=2;i++)tube('vent',tank,light,[[-.084,.039*i,-.107],[0,.039*i,-.123],[.084,.039*i,-.107]],[.006,.01,.006],6)
 const stacks=([-1,1] as const).map(s=>{
  const chimney=joint('exhaust',spine,s*.173,.545,-.221)
  chimney.scaling.y=s<0?1.27:.88
  shell('flue',chimney,steel,[[-.2,.056,.056],[.245,.051,.051],[.3,.068,.069],[.392,.088,.089],[.393,.066,.067],[.3,.042,.042],[.289,.001,.001]],14)
  shell('collar',chimney,brass,[[.33,.077,.077],[.377,.089,.089]],14)
  tube('supply line',spine,brass,[[s*.07,.191,-.32],[s*.212,.16,-.31],[s*.26,.207,-.204],[s*.231,.269,-.111]],[.028,.026,.027,.029])
  return {s,chimney}
 })
 const shutters=([-1,1] as const).map(s=>{
  const shutter=joint('iris plate',spine,0,.409,.185)
  shell('folding guard',shutter,patina,[[-.199,.368,.288],[-.143,.412,.313],[0,.416,.329],[.142,.404,.315],[.188,.364,.291]],14,0,s>0?.01:-1.28,s>0?1.28:-.01)
  for(const y of [-.11,.095])shell('guard rib',shutter,brass,[[y,.419,.326],[y+.024,.421,.329]],14,0,s>0?.01:-1.28,s>0?1.28:-.01)
  return {s,shutter}
 })
 for(const {side,leg,knee,ankle} of legs){
  shell('strut',leg,brass,[[-.278,.068,.068],[-.195,.066,.066],[-.167,.091,.091],[-.062,.092,.092],[.052,.109,.109]],14)
  shell('piston',knee,steel,[[-.26,.085,.085],[-.197,.069,.069],[-.162,.047,.047],[-.045,.044,.044],[0,.082,.082],[.068,0,0]],16)
  tube('pivot',knee,patina,[[0,0,0],[side*.091,0,0],[side*.104,0,0]],[.103,.089,.044],14)
  const spring=Array.from({length:41},(_,i)=>[.066*Math.sin(i*.6283),-.204+i*.004,.066*Math.cos(i*.6283)] as const)
  tube('coil',knee,trim,spring,spring.map(()=>.012),6)
  shell('boot',ankle,steel,[[-.091,0,0,.055],[-.086,.133,.193,.056],[-.035,.136,.202,.06],[.013,.122,.176,.048],[.058,.081,.083]],14)
  shell('steel toe',ankle,patina,[[-.052,.136,.186,.087],[.006,.127,.181,.065],[.052,.065,.108,.049]],14)
 }
 for(const {arm,elbow} of arms){
  shell('arm piston',arm,steel,[[-.286,.058,.064],[-.129,.058,.059],[-.093,.085,.091],[.032,.108,.105],[.087,0,0]],14)
  shell('armour',arm,patina,[[-.086,.124,.127],[.047,.126,.133],[.106,.086,.099],[.126,0,0]],16)
  shell('elbow gear',elbow,brass,[[-.109,.057,.068],[-.055,.093,.095],[.013,.101,.098],[.079,.034,.031]],18,.064)
 }
 const claw=arms[0]!.wrist
 shell('gripper',claw,steel,[[-.066,.072,.062],[-.013,.112,.107],[.091,.104,.106],[.21,.068,.065]],16)
 const hook=joint('flying claw',claw),line=joint('cable',claw)
 const wire=material('braided wire','#e4be76','steel',false,true)
 tube('cable',line,wire,[[0,0,0],[0,0,1]],[.023,.023],8)
 line.setEnabled(false)
 const tip=Vector3.Zero()
 cable.update=m=>{
  const end=m.traversal?.grapple?.enemyTip??m.traversal?.grapple?.tip
  line.setEnabled(!!end)
  if(!end){hook.position.setAll(0);hook.rotation.setAll(0);return}
  // Resolve the moving wrist after camera-facing combat yaw and interpolation.
  const inv=claw.computeWorldMatrix(true).clone().invert()
  Vector3.TransformCoordinatesFromFloatsToRef(end.x,end.y,end.z,inv,tip)
  line.lookAt(tip);line.scaling.z=tip.length()
  hook.position.copyFrom(tip);hook.rotation.copyFrom(line.rotation);hook.rotation.x-=Math.PI/2
 }
 shell('claw socket',hook,steel,[[-.064,.068,.067],[-.02,.087,.084],[.006,.046,.046],[.029,0,0]],12)
 for(const s of [-1,1])tube('pincers',hook,brass,[[s*.04,-.02,0],[s*.103,-.079,.022],[s*.098,-.157,.034],[s*.054,-.199,.062]],[.047,.039,.026,.004],8)
 const launcher=arms[1]!.elbow,barrel=joint('recoil slide',launcher)
 shell('launcher jacket',launcher,steel,[[-.27,.145,.145],[-.118,.147,.145],[-.061,.111,.111],[.089,.087,.087],[.112,0,0]],18)
 joint('release point',barrel,0,-.45,0)
 shell('bore',barrel,brass,[[-.399,.001,.001],[-.447,.084,.084],[-.45,.136,.136],[-.4,.135,.135],[-.376,.113,.113],[-.141,.112,.112]],20)
 shell('inside barrel',barrel,dark,[[-.448,0,0],[-.449,.088,.088]],20)
 for(let i=0;i<5;i++){
  const a=i*Math.PI*.4
  shell('slide flute',barrel,steel,[[-.349,.116,.116],[-.252,.116,.116]],4,0,a-.15,a+.15)
 }
 shell('priming ring',barrel,light,[[-.376,.116,.116],[-.354,.117,.117]],18)
 return (p:Pose)=>{
  const {time,ward,impact,wind,hit,follow,recoil,combo,air,landing,tuck,swing,pace,pulse,death}=p
  const cycle=[-.32,.24,-.15,.36,.04][combo]!
  spine.rotation.x+=.115*recoil-.18*pulse-.17*air+.21*landing
  spine.rotation.y-=.32*hit-.09*follow+.22*pulse
  head.rotation.y+=.072*Math.sin(time*2.2)-.24*wind+.11*recoil
  head.rotation.x*=.45
  for(const {s,chimney} of stacks)chimney.rotation.z=-s*(.16+.04*Math.sin(time*18)*pace+.22*recoil+.15*pulse)
  for(const {s,shutter} of shutters){
   shutter.setEnabled(ward>.02)
   shutter.rotation.y=s*(1-ward)*1.62
   shutter.position.z=.185-.051*impact
   shutter.scaling.setAll(ward)
  }
  barrel.position.y=.124*recoil-.024*wind
  barrel.rotation.y=combo*1.257+(wind+hit)*cycle
  for(const {arm,elbow,side} of arms){
   if(side>0){
    arm.rotation.x=-.18+.14*swing-.53*hit-.22*wind-.15*tuck+.26*death+.46*recoil+.12*follow
    arm.rotation.z+=cycle*wind+.43*pulse
    elbow.rotation.x=-Math.PI/2-arm.rotation.x-.32*wind-.22*recoil+.4*ward+.29*death+.13*follow
    elbow.rotation.z=-.12+.16*ward+cycle*wind
   }else{
    arm.rotation.x-=.45+(.47+cycle)*hit+.72*ward+.52*pulse
    elbow.rotation.x+=.23*swing-.52*wind-.17*recoil
    claw.rotation.y=.38*Math.sin(time*3)+cycle*hit
    if(line.isEnabled()){arm.rotation.x=-1.38;elbow.rotation.x=-.63;claw.rotation.y=0}
    arm.rotation.z-=cycle*(hit+.7*follow)
   }
  }
 }
}
