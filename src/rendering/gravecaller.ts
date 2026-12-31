import {grip} from './grip'
import type {Bones,Pose} from './seal-rig'

// A suspended funerary silhouette. Only the cloth floats, collision and jump
// timing stay on the light grounded movement kit.
export function gravecaller({mesh,hip,spine,head,arms}:Bones){
 const {joint,material,shell,tube}=mesh
 const ash=material('winding cloth','#322b49','cloth'),silk=material('violet brocade','#604582','cloth')
 const iron=material('blackened silver','#515472','steel'),edge=material('antique piping','#b7a17e','brass',false,true)
 const bone=material('ivory mask','#cfc4af','stone',false,true),hollow=material('hollow','#171528','cloth')
 const light=material('wisp','#cf97ff','brass',true)
 const train=joint('shroud',hip),mantle=joint('mantle',spine,0,.46,-.09)
 shell('gathered shroud',train,ash,[[-.72,.276,.24,-.048],[-.55,.238,.21],[-.23,.196,.169],[.035,.166,.141]],60,.094,0,Math.PI*2,.12)
 shell('split train',train,silk,[[-.66,.357,.33,-.13],[-.48,.283,.269,-.068],[-.17,.219,.194],[.04,.173,.149]],60,.085,.66,5.62,.17)
 shell('stole',train,iron,[[-.62,.13,.043,.193],[-.44,.17,.055,.158],[-.21,.16,.05,.135],[.025,.15,.05,.12]],20,.07,-.55,.55,.072)
 shell('mantle',mantle,ash,[[-.91,.34,.34,-.13],[-.5,.258,.243,-.056],[-.11,.281,.185],[.08,.24,.15],[.135,.113,.091]],42,.074,1.6,4.68,.19)
 // Sew the mantle insignia to the train joint so it follows the cloth.
 for(const s of [-1,1]){
  tube('stitch',mantle,edge,[[s*.177,.048,-.129],[s*.132,-.067,-.181],[0,-.19,-.216],[s*.109,-.345,-.262],[0,-.492,-.321]],[.014,.011,.016,.011,.004],6)
  tube('seal',mantle,light,[[0,-.226,-.229],[s*.069,-.347,-.269],[0,-.447,-.313]],[.003,.013,.005],6)
 }
 tube('pendant',mantle,edge,[[0,-.285,-.26],[0,-.373,-.299],[0,-.611,-.386]],[.004,.021,.002],6)
 shell('waistcoat',spine,silk,[[-.036,.18,.155],[.145,.144,.122],[.33,.208,.146],[.444,.234,.148],[.56,.126,.11],[.61,.097,.08]],32,.048)
 shell('girdle',spine,iron,[[0,.181,.16],[.06,.176,.148],[.09,.17,.146]])
 for(const y of [.008,.075])shell('belt inlay',spine,edge,[[y,.183,.162],[y+.012,.181,.16]])
 shell('gorget',spine,iron,[[.403,.248,.17],[.5,.296,.18],[.56,.22,.16],[.585,.14,.138]],32)
 shell('raised collar',spine,silk,[[.48,.232,.156],[.584,.222,.173],[.729,.257,.214,-.038]],32,.06,.97,5.31)
 shell('collar rim',spine,edge,[[.706,.254,.211,-.038],[.73,.259,.217,-.038]],32,.06,.97,5.31)
 shell('veil',head,hollow,[[-.068,.062,.075],[.02,.123,.125],[.166,.15,.139],[.285,.123,.109],[.355,0,0]],28)
 shell('cowl',head,ash,[[-.064,.195,.177],[.06,.177,.18],[.21,.174,.176],[.3,.149,.151,-.01],[.37,.077,.093,-.04],[.425,0,0,-.11]],36,.055,.73,5.55)
 shell('brow plate',head,iron,[[.183,.155,.161],[.241,.166,.162],[.293,.148,.147],[.36,.068,.103,-.028],[.39,0,0,-.068]],28)
 shell('death mask',head,bone,[[.024,.048,.041,.106],[.061,.08,.058,.096],[.119,.116,.068,.091],[.175,.115,.063,.082],[.222,.091,.05,.089]],24)
 shell('reliquary',spine,light,[[.27,0,0,.154],[.365,.054,.038,.174],[.429,0,0,.16]],6)
 for(const s of [-1,1]){
  tube('orbital recess',head,hollow,[[s*.009,.14,.152],[s*.052,.144,.156],[s*.103,.166,.122]],[.012,.033,.008])
  tube('gaze',head,light,[[s*.021,.14,.174],[s*.051,.144,.187],[s*.084,.153,.162]],[.004,.012,.003])
  tube('face filigree',head,iron,[[s*.062,.102,.15],[s*.044,.062,.155],[s*.034,.0,.145]],[.009,.012,.002])
  tube('coronet',head,edge,[[0,.184,.169],[s*.119,.234,.123],[s*.172,.31,.046],[s*.192,.462,-.024]],[.022,.023,.018,.001])
  tube('chain',spine,edge,[[s*.205,.487,.1],[s*.126,.425,.159],[0,.367,.178],[s*.105,.265,.138]],[.011,.013,.014,.005])
  for(let i=0;i<3;i++)tube('shoulder spires',spine,iron,[[s*(.195+.032*i),.452,.034-i*.05],[s*(.251+.029*i),.563,.02-i*.057],[s*(.314+.023*i),.647+i*.05,-.026-i*.064]],[.055,.031,.001])
 }
 tube('mask bridge',head,hollow,[[0,.124,.153],[0,.09,.164],[0,.076,.154]],[.002,.016,.002],5)
 for(const {arm,elbow,wrist} of arms){
  shell('sleeve',arm,ash,[[-.35,.077,.073],[-.22,.083,.086],[-.084,.106,.107],[.033,.112,.104],[.086,0,0]],18,.05)
  shell('bell cuff',elbow,silk,[[-.259,.119,.124],[-.164,.09,.089],[.038,.073,.075]],24,.08)
  shell('cuff braid',elbow,edge,[[-.262,.123,.128],[-.242,.117,.124]],24,.08)
  shell('hand',wrist,bone,[[-.059,.029,.031],[-.024,.054,.043],[.044,.044,.04],[.09,.041,.034]],12)
  for(let i=-1;i<=2;i++)tube('digits',wrist,bone,[[i*.019-.01,-.024,.016],[i*.021-.01,-.07,.032],[i*.02-.01,-.087,.063]],[.013,.011,.005],6)
 }
 const staff=joint('crozier',arms[1]!.wrist,0,-.018,.018),soul=joint('soul',staff,0,1,0)
 shell('tapered staff',staff,iron,[[-.937,0,0],[-.81,.031,.031],[-.34,.022,.022],[.045,.031,.031],[.67,.024,.024],[.788,.063,.063],[.858,0,0]],12)
 for(const y of [-.815,-.15,.089,.62,.72,.766])shell('ferrule',staff,edge,[[y,.032,.032],[y+.014,.045,.045],[y+.036,.035,.035]],12)
 for(const s of [-1,1]){
  tube('staff claw',staff,edge,[[0,.74,0],[s*.093,.822,.01],[s*.133,.957,.02],[s*.12,1.08,.015],[s*.064,1.155,.01]],[.046,.034,.023,.015,.001])
  tube('prong',staff,iron,[[s*.082,.855,0],[s*.183,.94,-.01],[s*.21,1.04,-.05]],[.034,.025,.001])
 }
 shell('spirit',soul,light,[[-.136,0,0],[-.025,.069,.065],[.028,.062,.065],[.122,0,0]],7)
 const ward=joint('spectral ward',spine,0,.344,.59)
 for(const r of [.34,.428]){
  const points=Array.from({length:29},(_,i)=>[r*Math.cos(i*Math.PI/14),r*Math.sin(i*Math.PI/14),0] as const)
  tube('ward seal',ward,light,points,points.map((_,i)=>i%7===0?.029:.009),6)
 }
 return (p:Pose)=>{
  const {time,breath,ward:block,wind,hit,follow,pulse,air,pace,impact,combo,death}=p
  const reach=[.93,.59,1.25,.75,1.08][combo]!,sweep=[.34,-.36,.11,-.17,.51][combo]!
  train.rotation.set(shroudPitch(time,pace,air)+.92*p.slide,p.turning*.6,.032*Math.sin(time*2))
  mantle.rotation.set(.17+.62*p.slide+.42*pace+.15*air+.068*Math.sin(time*3),-.4*p.turning,.07*breath)
  spine.rotation.y+=sweep*(wind-hit)-.18*block
  head.rotation.x+=.14*wind-.15*pulse
  for(const {side,arm,elbow} of arms){
   arm.rotation.x=-.12-.14*breath-.24*air+.32*wind-.76*pulse+.28*death
   arm.rotation.z=side*(.276+.08*pace+.25*wind+.54*pulse)
   if(side===1){
    arm.rotation.x-=.61*hit+.24*follow+.23*block
    elbow.rotation.x=-1.01-.21*breath-.45*wind+.19*hit
    grip(staff,arm,elbow,.09+.82*hit-.24*wind+.19*follow+.38*pulse,.12*sweep,-.09+sweep*.36*wind+.05*hit)
   }else{
    arm.rotation.x-=reach*hit+.77*block+.4*follow
    elbow.rotation.x=-.64-.6*wind-.55*block-.16*hit+.35*impact
   }
  }
  soul.position.y=1+.027*Math.sin(time*3)+.054*hit
  soul.scaling.setAll(1+.25*wind+.14*breath+.45*pulse)
  ward.setEnabled(block>.015);ward.scaling.setAll(block*(1+.12*impact));ward.rotation.z=time*.55
 }
}
function shroudPitch(time:number,pace:number,air:number){return .035+.25*pace+.144*air+.051*Math.sin(time*2.6)}
