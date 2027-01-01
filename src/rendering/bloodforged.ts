import {grip} from './grip'
import type {Bones,Pose} from './seal-rig'

// Asymmetric lamellar harness, swept temple fins and an open left hand.
// No shield, plume, sword or borrowed Ironclad armour.
export function bloodforged({mesh,hip,spine,head,arms,legs}:Bones){
 const {joint,material,shell,tube}=mesh
 const plate=material('oxblood lacquer','#ae303f','steel'),black=material('blued mail','#30303e','steel')
 const silk=material('sash','#792534','cloth'),leather=material('straps','#473533','organic')
 const trim=material('antique gold','#d4a365','brass',false,true),edge=material('honed steel','#ccd2d6','steel',false,true)
 const light=material('crimson fire','#ff5355','brass',true)
 const tails=joint('split sash',hip,0,.04,-.07)
 shell('tabard',tails,silk,[[-.45,.313,.289,-.089],[-.23,.269,.218],[.01,.229,.166]],32,.06,1.34,4.94,.11)
 shell('mail',spine,black,[[-.058,.204,.161],[.145,.182,.153],[.32,.248,.168],[.446,.273,.173],[.535,.232,.129],[.59,.102,.093],[.666,.088,.087]])
 for(let i=0;i<4;i++){
  const y=.044+i*.064,r=.2+i*.014
  shell('articulated cuirass',spine,i%2?plate:black,[[y,r,.178],[y+.024,r+.008,.18],[y+.075,r+.006,.169]],22,.014)
 }
 shell('breastplate',spine,plate,[[.26,.25,.184],[.309,.267,.204],[.398,.298,.202],[.463,.288,.182],[.516,.228,.151],[.551,.148,.122]],26)
 shell('gorget',spine,black,[[.521,.191,.16],[.563,.157,.144],[.613,.149,.14]])
 shell('belt',hip,leather,[[-.044,.236,.192],[.04,.221,.189],[.083,.219,.178]])
 for(const y of [-.038,.056])shell('belt rim',hip,trim,[[y,.238,.194],[y+.014,.236,.194]])
 shell('buckle',hip,trim,[[-.062,0,0,.199],[.015,.065,.026,.196],[.089,0,0,.184]],6)
 shell('faceplate',head,black,[[-.026,.052,.072,.04],[.033,.104,.128,.026],[.162,.137,.151],[.224,.128,.135],[.279,.096,.096],[.308,0,0]],24)
 shell('crown',head,plate,[[.16,.148,.153],[.197,.149,.16],[.259,.126,.147,-.014],[.312,.075,.105,-.031],[.343,0,0,-.065]],24)
 shell('nape plates',head,plate,[[.016,.159,.182,-.017],[.103,.146,.16],[.19,.147,.157]],20,0,.98,5.3)
 for(const s of [-1,1]){
  tube('temple fin',head,plate,[[s*.106,.12,.056],[s*.153,.206,.025],[s*.198,.288,-.047],[s*.232,.335,-.164],[s*.237,.354,-.24]],[.029,.058,.042,.023,.001],7)
  tube('eye slit',head,light,[[s*.012,.122,.154],[s*.055,.136,.145],[s*.111,.157,.092]],[.006,.011,.003])
  tube('brow bevel',head,trim,[[0,.145,.166],[s*.094,.176,.135],[s*.14,.174,.049]],[.01,.014,.006])
  tube('cheek',head,plate,[[s*.117,.13,.077],[s*.09,.066,.114],[s*.033,-.012,.133]],[.028,.035,.013],7)
  for(let i=0;i<3;i++)tube('vents',head,trim,[[s*(.024+i*.017),.045,.155-i*.005],[s*(.022+i*.019),.092,.154-i*.005]],[.003,.004],5)
  tube('pectoral ridge',spine,trim,[[0,.244,.195],[s*.12,.328,.187],[s*.215,.388,.148],[s*.27,.48,.071]],[.016,.014,.018,.005])
  tube('back brace',spine,leather,[[s*.172,.52,-.12],[s*.108,.447,-.177],[0,.34,-.22],[-s*.14,.092,-.144]],[.037,.035,.033,.042],8)
  tube('torc',spine,trim,[[s*.153,.546,.063],[s*.105,.481,.166],[0,.362,.215]],[.011,.016,.012])
 }
 shell('back medallion',spine,trim,[[.24,0,0,-.234],[.33,.081,.03,-.245],[.427,0,0,-.217]],6)
 shell('back inset',spine,plate,[[.28,0,0,-.273],[.33,.041,.017,-.267],[.384,0,0,-.258]],6)
 tube('nasal',head,plate,[[0,.036,.166],[0,.166,.164],[0,.26,.135],[0,.347,-.028]],[.009,.023,.025,.01],6)
 shell('heart seal',spine,light,[[.306,0,0,.212],[.37,.034,.023,.21],[.437,0,0,.202]],5)
 for(const {leg,knee,ankle} of legs){
  shell('thigh',leg,black,[[-.455,.07,.083],[-.3,.092,.112],[-.107,.115,.139],[.06,.103,.116]],16)
  for(const y of [-.252,-.165,-.082])shell('hip lame',leg,y===-.165?black:plate,[[y,.119,.151],[y+.045,.119,.145],[y+.107,.113,.131]],14,0,-1.68,1.68)
  shell('shin',knee,black,[[-.435,.075,.094],[-.32,.069,.082],[-.155,.091,.097],[.022,.082,.085],[.074,.055,.071]],16)
  shell('greave',knee,plate,[[-.362,.068,.096],[-.146,.1,.119],[-.04,.089,.112],[.048,.076,.095]],16,0,-1.74,1.74)
  shell('knee',knee,trim,[[-.079,0,0,.118],[-.005,.072,.049,.102],[.077,0,0,.09]],8)
  shell('sabatons',ankle,black,[[-.09,0,0,.072],[-.088,.092,.199,.077],[-.035,.096,.196,.077],[.034,.081,.138,.028],[.084,.067,.083]],16)
  shell('toe cap',ankle,plate,[[-.067,.093,.104,.18],[-.03,.093,.105,.174],[.011,.075,.06,.148],[.026,0,0,.124]],14)
 }
 for(const {arm,elbow,wrist,side} of arms){
  shell('sleeve',arm,black,[[-.355,.066,.078],[-.194,.091,.093],[-.067,.103,.115],[.061,.102,.102],[.083,0,0]],16)
  const size=side<0?.175:.139
  for(let i=0;i<(side<0?3:2);i++){
   const y=-.107+i*.073,r=size-.018+i*.011
   shell('shoulder scales',arm,i===0?black:plate,[[y,r,.15],[y+.055,r,.14],[y+.099,r*.69,.105],[y+.13,.001,.001]],18)
   shell('scale rim',arm,trim,[[y-.006,r,.151],[y+.012,r+.005,.151]],18)
  }
  shell('vambrace',elbow,black,[[-.301,.061,.065],[-.228,.086,.089],[-.088,.106,.104],[.046,.066,.072]],16)
  shell('bracer',elbow,plate,[[-.237,.089,.097],[-.093,.111,.11],[-.041,.089,.092]],16)
  shell('cuff',elbow,trim,[[-.264,.078,.083],[-.235,.094,.099]],16)
  shell('gauntlet',wrist,leather,[[-.108,0,0,.02],[-.077,.061,.074,.021],[.02,.059,.069],[.061,.042,.046]],14)
  for(let i=-1;i<=2;i++)tube('knuckle',wrist,black,[[side*.048,i*.027-.055,.016],[side*.042,i*.027-.057,.066],[-side*.035,i*.027-.055,.076]],[.018,.017,.013],6)
 }
 const axe=joint('axe',arms[1]!.wrist,0,-.026,.022)
 joint('impact tip',axe,0,.881)
 shell('haft',axe,leather,[[-.317,0,0],[-.279,.04,.04],[-.15,.029,.029],[.392,.03,.03],[.70,.046,.046],[.794,0,0]],12)
 for(const y of [-.258,-.138,.099,.377,.498,.749])shell('grip',axe,trim,[[y,.039,.039],[y+.022,.047,.047],[y+.044,.036,.036]],12)
 tube('axe bridge',axe,plate,[[-.241,.645,0],[-.077,.619,0],[0,.619,0],[.077,.619,0],[.241,.645,0]],[.006,.043,.068,.043,.006],8)
 shell('socket',axe,black,[[.435,.036,.036],[.558,.081,.065],[.681,.072,.068],[.728,.047,.042],[.881,0,0]],8)
 // Each row spans the beard to the cutting edge. An inset ridge and a
 // separate sharpened strip give the crescent thickness at oblique angles.
 for(const side of [-1,1]){
  const rows=[[.317,.26,.263],[.426,.154,.315],[.517,.034,.352],[.632,.019,.371],[.707,.111,.361],[.772,.226,.326],[.838,.283,.286]] as const
  for(const bevel of [false,true]){
   const p:number[]=[],ix:number[]=[],uv:number[]=[]
   rows.forEach(([y,lo,hi],i)=>{
    const b=hi-(hi-lo)*.21
    for(const sign of [-1,1])for(let j=0;j<2;j++){
     const x=bevel?(j?hi:b):(j?b:lo),z=sign*Math.min((hi-lo)*.4,bevel?(j?.001:.031):(j?.031:.017))
     p.push(side*x,y,z);uv.push(j,i/6)
    }
    const k=i*4
    if(i)for(const [a,b] of [[0,1],[3,2],bevel?[1,3]:[2,0]] as const)ix.push(k+a-4,k+b-4,k+a,k+a,k+b-4,k+b)
   })
   mesh.geom('crescent',axe,bevel?edge:black,p,ix,uv)
  }
 }
 const guard=joint('crimson ward',spine,0,.331,.62)
 for(const s of [-1,1])for(const t of [-1,1])tube('flame rune',guard,light,[[s*.028,t*.41,0],[s*.291,t*.174,-.039],[s*.353,t*.026,-.104]],[.004,.025,.007],6)
 return (p:Pose)=>{
  const {wind,hit,follow,ward,impact,pulse,combo,turning,pace,swing,air,death}=p
  const direction=[1,-1,1,-1,1][combo]!,lift=[.69,.12,.39,.88,.22][combo]!
  const sweep=direction*(.65*wind-.27*hit-.74*follow)
  spine.rotation.y+=sweep+.45*pulse
  spine.rotation.x+=.19*hit+.19*follow-.18*wind+.17*pulse
  head.rotation.y-=sweep*.63
  tails.rotation.set(.11+.48*pace+.18*air+.055*Math.sin(p.time*4),turning,.15*swing)
  for(const {side,arm,elbow} of arms){
   if(side>0){
    arm.rotation.x=-.22+.13*swing-.25*air-(.82+lift)*wind-1.06*hit-.32*ward-.84*pulse+.28*death
    arm.rotation.z+=.16+.39*wind-(.29+.29*lift)*hit-.17*follow
    elbow.rotation.x=-.77-.48*wind+.58*hit+.32*follow-.18*ward+.23*impact
    grip(axe,arm,elbow,.25-.61*wind+(.97+.49*lift)*hit+1.02*follow+.94*pulse-.42*ward,
     direction*(.31+.44*wind-.54*hit-.29*follow),-.26+direction*(.69*wind-.65*follow)+.20*ward)
   }else{
    arm.rotation.x+=.22-.91*wind+.35*hit-1.12*ward-.56*pulse
    arm.rotation.z+=.39*ward-.24*hit
    elbow.rotation.x-=.55+.43*ward-.39*hit
   }
  }
  guard.setEnabled(ward>.015);guard.scaling.setAll(ward*(1+.11*impact));guard.position.z=.62-.105*impact
 }
}
