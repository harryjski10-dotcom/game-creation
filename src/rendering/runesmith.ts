import {grip} from './grip'
import type {Bones,Pose} from './seal-rig'

export function runesmith({mesh,spine,head,arms,legs}:Bones){
 const {joint,shell,material,tube}=mesh
 const iron=material('hammered steel','#414658','steel'),bronze=material('bronze','#b8804c','brass')
 const leather=material('apron','#624131','organic'),cloth=material('workshirt','#304f62','cloth')
 const skin=material('skin','#ce946e','organic',false,true),hair=material('beard','#994b2d','cloth')
 const trim=material('inlay','#e1bb70','brass',false,true),light=material('forge light','#ffb558','brass',true)
 shell('shirt',spine,cloth,[[-.078,.251,.186],[.145,.278,.213],[.282,.288,.208],[.401,.318,.196],[.479,.225,.151],[.559,.138,.117]],24,.023)
 shell('apron',spine,leather,[[-.227,.254,.251,.024],[.023,.269,.221],[.27,.308,.224],[.412,.303,.21]],22,.02,-.892,.892)
 shell('tool belt',spine,iron,[[-.025,.28,.239],[.077,.291,.242]],24)
 shell('buckle',spine,bronze,[[-.034,.083,.031,.244],[.023,.095,.037,.25],[.093,.079,.031,.24]],8)
 shell('face',head,skin,[[-.061,.085,.091],[.049,.14,.139],[.164,.148,.143],[.221,.141,.132],[.287,.113,.11],[.313,0,0]],28)
 shell('nose',head,skin,[[.043,.032,.028,.148],[.074,.045,.052,.145],[.153,.024,.02,.135]],12)
 shell('helm',head,iron,[[.167,.162,.159],[.238,.169,.167],[.326,.117,.116],[.352,.057,.068],[.361,0,0]],24,.016)
 shell('helmet band',head,bronze,[[.17,.168,.164],[.196,.175,.168],[.223,.168,.162]])
 const beard=joint('beard',head,0,.054,.115)
 shell('whiskers',beard,hair,[[-.333,.021,.02,.105],[-.239,.112,.083,.083],[-.143,.163,.108,.061],[-.05,.159,.109,.041],[.018,.14,.061,.017]],24,.086)
 for(const s of [-1,1]){
  tube('eye',head,iron,[[s*.036,.119,.139],[s*.067,.117,.133],[s*.098,.12,.107]],[.005,.013,.004],8)
  tube('brow',head,hair,[[s*.014,.137,.144],[s*.072,.159,.133],[s*.127,.148,.077]],[.016,.025,.006],8)
  tube('moustache',beard,hair,[[0,.001,.063],[s*.062,-.012,.098],[s*.127,-.044,.088],[s*.152,-.092,.054]],[.022,.034,.028,.005])
  tube('braid',beard,hair,[[s*.112,-.034,.065],[s*.096,-.123,.145],[s*.083,-.216,.166],[s*.052,-.337,.143]],[.036,.044,.028,.005])
  tube('braid clasp',beard,trim,[[s*.089,-.157,.153],[s*.083,-.203,.161]],[.044,.038])
  tube('helmet ridge',head,bronze,[[s*.067,.208,.14],[s*.043,.315,.098],[0,.365,0],[s*.068,.252,-.15]],[.014,.013,.019,.014])
  tube('leather braces',spine,leather,[[s*.169,.361,.171],[s*.173,.479,.119],[s*.17,.501,-.085],[0,.282,-.223],[-s*.156,.047,-.203]],[.038,.041,.045,.036,.046],8)
  tube('belt pouch',spine,leather,[[s*.248,.062,0],[s*.271,-.052,.031],[s*.252,-.105,.046]],[.071,.085,.05],8)
 }
 for(const {leg,knee,ankle} of legs){
  shell('trousers',leg,cloth,[[-.372,.086,.087],[-.241,.126,.139],[-.039,.135,.152],[.055,.111,.129]],14,.04)
  shell('boot',knee,leather,[[-.348,.098,.114],[-.242,.086,.092],[-.075,.119,.131],[.04,.128,.135]],16)
  shell('knee cup',knee,iron,[[-.126,.121,.142],[0,.141,.171],[.091,.114,.145]],16,0,-1.57,1.57)
  shell('binding',knee,bronze,[[-.193,.106,.117],[-.163,.115,.127]],16)
  shell('steel toe',ankle,iron,[[-.091,0,0,.064],[-.084,.122,.193,.072],[-.031,.126,.20,.07],[.026,.097,.167,.041],[.065,.067,.076]],16)
 }
 for(const {arm,elbow,wrist} of arms){
  shell('sleeve',arm,cloth,[[-.292,.101,.107],[-.139,.124,.139],[.043,.144,.144],[.112,0,0]],16,.041)
  shell('cap',arm,iron,[[-.063,.147,.163],[.045,.154,.16],[.113,.089,.099],[.125,0,0]],16)
  shell('rim',arm,bronze,[[-.079,.156,.172],[-.054,.147,.17]],16)
  shell('glove',elbow,leather,[[-.312,.06,.078],[-.182,.093,.096],[-.067,.129,.121],[.067,.099,.101]],16)
  for(const y of [-.187,-.11])shell('straps',elbow,bronze,[[y,.123,.122],[y+.033,.124,.121]],16)
  shell('fist',wrist,leather,[[-.123,0,0,.023],[-.082,.081,.094,.022],[.02,.081,.078],[.044,.068,.069]],14)
 }
 const tool=joint('forge hammer',arms[1]!.wrist,0,-.022,.019)
 shell('handle',tool,leather,[[-.249,0,0],[-.192,.058,.058],[0,.033,.033],[.433,.045,.045],[.553,.045,.045]],12)
 joint('impact tip',tool,0,.64)
 const anvil=joint('forged head',tool,0,.492)
 anvil.rotation.z=Math.PI/2
 for(const s of [-1,1]){
  const rows=(values:number[][])=>values.map(([y=0,r=0])=>[s*y,r,r] as const)
  shell('hammer face',anvil,iron,rows([[0,.132],[.112,.149],[.188,.105],[.239,.146],[.266,.139],[.267,0]]),8)
  shell('binding',anvil,bronze,rows([[.068,.144],[.104,.158],[.141,.14]]),8)
  tube('rune',anvil,light,[[0,.059,s*.133],[.069,.003,s*.143],[0,-.061,s*.133],[-.068,0,s*.146],[0,.059,s*.133]],[.009,.009,.009,.009,.009],6)
 }
 const blade=joint('longsword',tool)
 shell('blade',blade,iron,[[.11,.072,.025],[.89,.052,.023],[1.12,0,0]],6)
 tube('guard',blade,bronze,[[-.2,.1,0],[0,.13,0],[.2,.1,0]],[.03,.04,.03],8)
 tube('fuller',blade,light,[[0,.16,.026],[0,.87,.024]],[.011,.004],6)
 const axe=joint('axe edge',tool)
 shell('cleaver',axe,iron,[[.27,.02,.24,.15],[.5,.057,.2,.13],[.73,.01,.29,.16]],8)
 const spear=joint('spear',tool)
 tube('shaft',spear,bronze,[[0,-.54,0],[0,1.21,0]],[.03,.032],8)
 shell('spearhead',spear,iron,[[1.15,0,0],[1.29,.083,.05],[1.58,0,0]],6)
 const twin=joint('left hammer',arms[0]!.wrist)
 tube('handle',twin,leather,[[0,-.12,0],[0,.4,0]],[.035,.03],8)
 tube('hammer',twin,bronze,[[-.18,.39,0],[.18,.39,0]],[.119,.119],8)
 const crown=joint('ancient seal',anvil)
 for(const side of [-1,1])for(const y of [-.18,0,.18])
  tube('etched lightning',crown,light,[[0,y-.05,.15*side],[.068,y,.15*side],[0,y+.05,.15*side],[-.068,y,.15*side],[0,y-.05,.15*side]],[.012,.012,.012,.012,.012],6)
 const echo=joint('spectral predecessor',spine)
 tube('spectral haft',echo,light,[[0,-.36,0],[0,.48,0]],[.022,.022])
 const oldBlade=joint('spectral point',echo)
 shell('spectral blade',oldBlade,light,[[.18,.06,.02],[.86,.04,.02],[1,0,0]],5)
 const oldHead=joint('spectral face',echo)
 tube('spectral head',oldHead,light,[[-.24,.4,0],[.24,.4,0]],[.12,.11],8)
 const fragments=Array.from({length:10},()=>{
  const shard=joint('spark',arms[1]!.wrist)
  shell('forge shard',shard,light,[[-.07,0,0],[0,.028,.024],[.06,0,0]],4)
  return shard
 })
 const shield=joint('forge barrier',spine,0,.262,.566)
 for(const s of [-1,1])tube('rune barrier',shield,light,[[0,.381,0],[s*.288,.143,0],[s*.254,-.103,0],[0,-.363,0],[0,.381,0]],[.008,.019,.016,.007,.006],6)
 return (p:Pose)=>{
  const {combo,hit,wind,follow,ward,impact,pulse}=p
  const c=p.combat,t=(c?.forgeTime??0)/.75,w=t>.5?c?.previousWeapon??0:c?.weaponIndex??0
  echo.setEnabled(!!c&&c.echoTime>0)
  if(c&&c.echoTime>0){
   const pointed=[1,3,5].includes(c.previousWeapon)
   oldBlade.setEnabled(pointed);oldHead.setEnabled(!pointed)
   echo.position.set(Math.sin(p.time*3)*1.14,.71+.11*Math.sin(p.time*6),Math.cos(p.time*3)*1.14)
   echo.rotation.set(hit*1.9,p.time*3,.34+wind)
   echo.scaling.setAll(Math.min(1,c.echoTime*3)*[1,.9,1,1.23,.74,1.18,1.52,1.45][c.previousWeapon]!)
  }
  const flash=Math.sin(t*Math.PI)
  for(const [i,shard] of fragments.entries()){
   shard.setEnabled(t>0)
   if(t)shard.position.set(.32*flash*Math.sin(i*4+t*7),i*.07,.32*flash*Math.cos(i*4+t*7))
  }
  anvil.setEnabled([0,4,6,7].includes(w));crown.setEnabled(w===7)
  blade.setEnabled(w===1||w===5);axe.setEnabled(w===2);spear.setEnabled(w===3);twin.setEnabled(w===4)
  tool.scaling.setAll([1,.89,1.22,1,.78,1.32,1.68,1.52][w]!*(1-flash*.97))
  if(w===4)twin.rotation.x=.5+(combo%2?-1:1)*hit*1.8
  arms[1]!.arm.rotation.x-=flash*1.6
  if(w===3)arms[1]!.arm.rotation.x-=.65+hit*.55
  if(w===5)arms[1]!.arm.rotation.z+=.56*(1-hit)
  if(w>=6)spine.rotation.x+=hit*.46-wind*.29
  if(w===4)arms[0]!.arm.rotation.x-=combo%2?wind:hit
  const sweep=[1,.65,1.45,.12,.8,1.65,.25,.96][w]!*[-.47,.35,.08,.68,-.29][combo]!
  spine.rotation.y+=(wind-hit)*sweep
  spine.rotation.x+=.29*hit+.15*follow-.20*wind
  beard.rotation.x=-.18+.06*p.breath-.21*hit-.17*p.stride
  for(const {arm,elbow,side} of arms){
   arm.rotation.x-=side>0?1.24*wind+.89*hit+.39*follow+.58*ward:1.02*ward+.45*wind+.85*pulse
   arm.rotation.z+=side*(.24+.22*wind-.27*ward)
   elbow.rotation.x-=.37+.37*wind-.56*hit+.31*ward
   if(side>0)grip(tool,arm,elbow,.19-.82*wind+1.24*hit+.64*follow+1.01*pulse,sweep*(wind-hit),-.14+sweep*wind)
  }
  shield.setEnabled(ward>.01);shield.scaling.setAll(ward*(1+.11*impact))
 }
}
