import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import type {Bones} from './seal-rig'
import {windPose} from './wind-pose'

// Sculpted from the owner's single three-quarter monk study. The staff, wrap
// and reverse of the costume are original. Shared atlas, no external meshes.
export function windstrider(b:Bones){
 const {mesh,hip,spine,head,arms,legs}=b
 const {joint,shell,tube,material,geom}=mesh
 const skin=material('warm ochre','#ee996b','organic'),shade=material('russet','#ad5138','organic')
 const silver=material('silver hair','#99a1a5','organic'),iron=material('slate hair','#606578','organic')
 const hair=material('storm grey','#777e86','organic'),ink=material('linework','#261827','organic',false,true)
 const ivory=material('ivory','#fff4cd','organic',false,true),iris=material('jade','#518e81','organic',false,true)
 const fabric=material('plum silk','#382248','cloth'),hem=material('aubergine','#2d1a36','cloth')
 const sash=material('copper silk','#dc7652','cloth'),rust=material('oxblood','#772e27','cloth')
 const gold=material('antique gold','#f1ae54','brass'),cord=material('sienna cord','#ad542b','bark')
 const bark=material('heartwood','#793923','bark'),leather=material('oiled leather','#33222a','organic')
 const wraps=material('linen','#edc999','cloth'),jade=material('patinated bronze','#38726a','steel')
 const magic=material('airstream','#92ece5','organic',true)
 type Finish=typeof skin
 type Point=readonly [number,number,number]
 // Lofts accept offsets in both directions for flowing beard locks and
 // scalloped ear rims. Keep all details on their host joint for batching.
 type Station=readonly [number,number,number,number,number]
 function loft(name:string,node:TransformNode,f:Finish,sections:Station[],axis:'y'|'x'='y',n=12){
  const p:number[]=[],ix:number[]=[],uv:number[]=[]
  const reverse=sections[0]![axis==='x'?0:1]>sections.at(-1)![axis==='x'?0:1]
  for(const [j,[x,y,z,r,d]] of sections.entries())for(let k=0;k<=n;k++){
   const a=k*Math.PI*2/n,u=Math.sin(a)*r*(reverse?-1:1)
   p.push(axis==='x'?x:x+u,axis==='x'?y-u:y,z+d*Math.cos(a))
   uv.push(k/n,j/(sections.length-1))
   const i=j*(n+1)+k
   if(j&&k)ix.push(i-n-2,i-1,i,i-n-2,i,i-n-1)
  }
  geom(name,node,f,p,ix,uv)
 }
 function oval(node:TransformNode,f:Finish,x:number,y:number,z:number,w:number,h:number,d:number,n=10){
  loft('contour',node,f,[-1,-.76,-.34,.24,.70,1].map(t=>[x,y+t*h,z,w*Math.sqrt(1-t*t),d*Math.sqrt(1-t*t)]),'y',n)
 }
 const tau=2*Math.PI
 shell('neck',spine,skin,[[.443,.123,.118],[.553,.128,.116],[.657,.101,.088],[.712,.106,.107]],20)
 shell('folded tunic',spine,sash,[[-.042,.184,.132],[.105,.177,.141],[.169,.186,.145],[.26,.216,.163],[.361,.271,.182],[.427,.288,.191],[.486,.277,.172],[.522,.23,.149],[.572,.118,.114],[.58,.109,.108]],32,.018)
 // Bias-cut cloth follows the chest, with a folded edge crossing the back.
 for(const y of [.082,.174,.259]){
  shell('fold',spine,rust,[[y,.18+y*.19,.145+y*.096],[y+.018,.186+y*.19,.15+y*.096],[y+.024,.18+y*.19,.146+y*.096]],28,.023,1.04,5.35)
 }
 for(const s of [-1,1]){
  const band:Point[]=[[.173,.13,.044*s],[.104,.214,.147*s],[-.062,.352,.187*s],[-.197,.479,.132*s],[-.21,.533,.053*s],[-.195,.546,0]]
  tube('crossover',spine,rust,band,[.05,.057,.063,.072,.061,.055],12)
  tube('selvedge',spine,gold,band.map(([x,y,z])=>[x+.029,y+.03,z+.04*s]),[.006,.01,.011,.012,.011,.008],7)
 }
 shell('pleated seat',hip,fabric,[[-.224,.044,.075],[-.18,.234,.164],[-.087,.29,.204],[.041,.243,.173],[.093,.181,.134]],32,.048)
 shell('belt backing',hip,rust,[[-.043,.27,.208],[.017,.256,.207],[.087,.228,.181]],26)
 // Interlaced rope with a tied pair of free ends.
 for(let strand=0;strand<3;strand++){
  const braid:Point[]=Array.from({length:97},(_,i)=>{
   const a=i*tau/96,t=16*a+strand*tau/3
   return [Math.sin(a)*(.26+.014*Math.cos(t)),.03+.022*Math.sin(a)+.021*Math.sin(t),Math.cos(a)*(.204+.014*Math.cos(t))]
  })
  tube('plait',hip,[bark,cord,rust][strand]!,braid,braid.map(()=>.024),7)
 }
 const knot=joint('swinging knot',hip,.034,.031,.224)
 for(const s of [-1,1]){
  const path:Point[]=[[0,0,0],[s*.058,.027,.026],[s*.072,-.027,.032],[s*.036,-.05,.015],[0,-.008,.053],[s*.072,-.092,.071],[s*.168,-.149,.074],[s*.238,-.157,.058]]
  tube('knot',knot,cord,path,[.028,.028,.028,.029,.025,.026,.023,.022],9)
  tube('tassel',knot,rust,[path[6]!,path[7]!,[s*.303,-.188,.059]],[.022,.028,.038],9)
  tube('knot cap',knot,gold,[[s*.211,-.154,.064],path[7]!],[.029,.029],10)
 }
 const purse=joint('medicine pouch',hip,-.305,.046,.122)
 purse.rotation.y=-.48
 shell('pouch',purse,bark,[[-.108,0,0],[-.095,.079,.058],[-.04,.115,.067],[.026,.11,.064],[.071,.072,.044],[.078,0,0]],14)
 oval(purse,gold,0,-.02,.069,.049,.044,.009)
 oval(purse,leather,0,-.02,.076,.032,.032,.009)
 oval(purse,ivory,0,-.02,.087,.014,.013,.005)
 // Cranium, jaw and cheeks. Long tapered ears are swept back, with a second
 // inset surface and warm rolled rims so the silhouette reads from behind.
 shell('bald crown',head,skin,[[-.044,.047,.065,.023],[-.011,.094,.115,.016],[.052,.122,.133,.009],[.099,.126,.133,.003],[.144,.13,.135,-.004],[.198,.125,.132,-.012],[.242,.109,.112,-.014],[.271,.083,.091,-.013],[.294,.049,.056,-.012],[.302,.013,.017,-.011],[.303,0,0,-.011]],28)
 const beard=joint('beard',head,0,.024,.103)
 beard.scaling.set(1.1,1.08,1.04)
 for(const s of [-1,1]){
  const ear:Station[]=[[s*.082,.111,-.026,.068,.034],[s*.138,.112,-.04,.084,.046],[s*.202,.101,-.056,.078,.044],[s*.247,.092,-.07,.065,.037],[s*.289,.082,-.088,.06,.03],[s*.32,.073,-.111,.047,.025],[s*.37,.064,-.136,.036,.02],[s*.428,.062,-.16,.006,.008],[s*.44,.068,-.17,0,0]]
  loft('tapered ear',head,skin,ear,'x',14)
  loft('ear concha',head,shade,ear.slice(1,-1).map(([x,y,z,w,d],i)=>[x,y-.003,z+d*.83,i===0||i===5?.002:w*.64,d*.31]),'x',9)
  tube('rolled ear',head,skin,ear.slice(1).map(([x,y,z,w,d])=>[x,y+w*.78,z+d*.53]),[.023,.02,.018,.016,.012,.01,.004,.001],8)
  for(const [x,y,z] of [[.265,.029,-.074],[.306,.026,-.1]] as const)
   tube('ear cuff',head,gold,[[s*x,y+.039,z+.036],[s*x,y,z+.019],[s*x,y-.006,z-.012],[s*x,y+.028,z-.026]],[.007,.009,.008,.006],6)
  oval(head,skin,s*.079,.069,.095,.044,.035,.042)
  oval(head,shade,s*.061,.104,.115,.056,.025,.025)
  oval(head,ink,s*.058,.106,.127,.044,.022,.014)
  oval(head,ivory,s*.057,.106,.134,.036,.014,.013)
  oval(head,iris,s*.052,.106,.144,.014,.014,.006)
  oval(head,ink,s*.052,.106,.15,.008,.012,.004)
  oval(head,ivory,s*.049,.112,.154,.003,.003,.002,6)
  loft('swept brow',head,iron,[[s*.006,.118,.14,.006,.004],[s*.031,.132,.149,.018,.018],[s*.066,.145,.133,.025,.026],[s*.119,.151,.11,.017,.02],[s*.171,.147,.076,0,0]],'x')
  tube('brow edge',head,silver,[[s*.012,.121,.151],[s*.058,.153,.146],[s*.102,.166,.12],[s*.143,.172,.096]],[.003,.012,.009,.001],7)
  tube('temple',head,hair,[[s*.12,.126,.045],[s*.131,.065,.034],[s*.149,.007,.017],[s*.186,-.066,-.025]],[.02,.037,.036,.001],9)
  tube('whisker',head,iron,[[s*.105,.078,.065],[s*.119,.014,.087],[s*.125,-.034,.084],[s*.156,-.108,.059]],[.025,.043,.033,.002],9)
  // Tapered rear mane visible in the follow camera.
  loft('mane',head,hair,[[s*.082,.142,-.093,.009,.009],[s*.102,.087,-.087,.052,.051],[s*.128,.008,-.117,.061,.054],[s*.186,-.085,-.152,.046,.037],[s*.238,-.142,-.178,.002,.002]])
  tube('temple streak',head,silver,[[s*.135,.081,-.066],[s*.158,.013,-.114],[s*.218,-.088,-.154]],[.004,.013,.001])
 }
 for(let i=-2;i<=2;i++){
  const t=i/2
  loft('nape',head,i%2?iron:hair,[[t*.073,.148,-.112,.012,.006],[t*.089,.068,-.131,.046,.041],[t*.099,-.026,-.142,.063,.059],[t*.13,-.129,-.162,.046,.047],[t*.154,-.218+.056*Math.abs(t),-.196,0,0]])
 }
 loft('nasal bridge',head,skin,[[0,.143,.13,.012,.009],[0,.108,.143,.019,.017],[0,.065,.17,.029,.025],[0,.052,.174,.036,.021],[0,.042,.156,.024,.01]],'y',12)
 shell('beard mass',beard,iron,[[-.219,.024,.022,.117],[-.168,.099,.051,.099],[-.083,.136,.076,.067],[.005,.116,.063,.024],[.03,.07,.039,.015]],20)
 for(let i=-2;i<=2;i++){
  const t=i*.5,h=Math.abs(t)
  loft('beard lock',beard,i===0?silver:hair,[[t*.082,.01,.068,.022,.021],[t*.096,-.06,.084,.051,.041],[t*.094,-.123+.016*h,.116-.034*h,.053,.052],[t*.068,-.199+.052*h,.15-.027*h,.041,.034],[t*.097-.033,-.267+.081*h,.18-.045*h,.002,.001]],'y',10)
 }
 for(const s of [-1,1]){
  loft('moustache',beard,iron,[[s*.009,.026,.061,.009,.01],[s*.045,.012,.083,.04,.031],[s*.092,-.019,.095,.041,.032],[s*.118,-.085,.105,.021,.018],[s*.113,-.167,.141,.001,.001]])
  tube('silver moustache',beard,hair,[[s*.012,.03,.079],[s*.059,.018,.107],[s*.102,-.027,.119],[s*.118,-.101,.13]],[.002,.015,.013,.001])
 }
 for(const {side:s,leg,knee,ankle} of legs){
  shell('gathered trousers',leg,fabric,[[-.489,.084,.101],[-.439,.165,.165],[-.354,.209,.222],[-.247,.217,.222],[-.145,.203,.197],[-.045,.164,.154],[.067,.103,.121],[.088,.016,.014]],28,.062)
  shell('silk gathers',knee,fabric,[[-.246,.086,.085],[-.21,.108,.12],[-.165,.144,.164],[-.089,.188,.194],[-.006,.196,.197],[.073,.161,.164],[.122,.096,.099],[.148,0,0]],28,.062)
  shell('folded cuff',knee,hem,[[-.214,.104,.122],[-.176,.164,.166],[-.132,.174,.178],[-.104,.171,.181]],24,.042)
  for(const [y,r] of [[-.112,.181],[-.179,.16],[-.201,.135]] as const)
   shell('hem piping',knee,gold,[[y-.008,r-.005,r],[y+.006,r,r+.007]],24,.04)
  for(let j=0;j<10;j++){
   const a=j*tau/10
   tube('embroidery',knee,gold,[-1,0,1].map(u=>[.174*Math.sin(a+u*.156),-.132-.026*Math.abs(u),.18*Math.cos(a+u*.156)]),[.003,.008,.003],5)
  }
  shell('shin wraps',knee,wraps,[[-.449,.059,.072],[-.363,.059,.066],[-.27,.082,.083],[-.186,.091,.109]],16)
  for(let i=0;i<4;i++){
   const y=-.404+i*.047,r=.061+.006*i
   shell('bindings',knee,bark,[[y,r,r+.006],[y+.011,r+.003,r+.01]],16)
  }
  shell('wooden sole',ankle,bark,[[-.097,0,0,.044],[-.094,.098,.17,.057],[-.065,.107,.188,.056],[-.047,.105,.188,.055],[-.047,0,0,.055]],16)
  shell('sandal foot',ankle,wraps,[[-.053,.095,.166,.055],[-.018,.094,.157,.05],[.043,.068,.094,.014],[.062,.054,.06]],16)
  for(const k of [-1,1])tube('sandal tie',ankle,leather,[[.082*k,-.045,.17],[.058*k,.008,.123],[.015*k,.039,.093],[-.071*k,.014,.04],[-.084*k,-.045,.024]],[.017,.016,.017,.015,.013],8)
  oval(ankle,jade,0,.044,.096,.031,.014,.029)
  leg.position.x=s*.169
 }
 const shaft=joint('bō staff',spine)
 const pole=joint('ash pole',shaft)
 pole.rotation.z=-Math.PI/2
 shell('waxed wood',pole,bark,[[-1.033,0,0],[-1.027,.022,.022],[-.91,.029,.029],[-.426,.024,.024],[0,.027,.027],[.426,.024,.024],[.91,.029,.029],[1.027,.022,.022],[1.033,0,0]],16)
 shell('leather grip',pole,leather,[[-.372,.026,.026],[-.341,.031,.031],[.341,.031,.031],[.372,.026,.026]],12)
 for(const s of [-1,1]){
  const band=(f:Finish,y:number,r:number,w:number)=>{
   shell('inlay',pole,f,[[s*y-w,.024,.024],[s*y-w*.81,r,r],[s*y+w*.81,r,r],[s*y+w,.024,.024]],12)
  }
  for(const y of [.095,.327,.376,.72,.75,.863,.95,1.008])band(gold,y,.034,y>.93?.026:.009)
  band(jade,.907,.033,.028);band(magic,.982,.034,.007)
  for(let i=0;i<3;i++)band(cord,.14+.046*i,.032,.009)
 }
 const veil=joint('wind ward',shaft)
 for(let j=0;j<2;j++){
  const a=j*Math.PI
  const arc:Point[]=Array.from({length:21},(_,i)=>[Math.cos(a-i*.119)*1.018,Math.sin(a-i*.119)*1.018,-.012])
  tube('air ribbon',veil,magic,arc,arc.map((_,i)=>.001+.018*(1-i/20)),6)
 }
 // Pose the two arm segments in a common space. Each fist is anchored to
 // the staff so even fast rolls cannot separate the weapon from the hand.
 for(const {side:s,arm,elbow,wrist} of arms){
  arm.position.set(s*.29,.448,0)
  elbow.parent=spine;wrist.parent=shaft
  shell('deltoid',arm,skin,[[-.331,.059,.074],[-.281,.083,.089],[-.217,.104,.101,.017],[-.159,.101,.11,.007],[-.112,.096,.107],[-.051,.125,.137],[.034,.123,.126],[.084,.093,.094],[.113,.044,.058],[.119,.006,.008]],20)
  shell('upper binding',arm,rust,[[-.157,.106,.116],[-.12,.111,.126],[-.09,.123,.128]],18)
  shell('binding edge',arm,gold,[[-.146,.109,.12],[-.133,.113,.124]],18)
  shell('forearm',elbow,skin,[[-.31,.055,.058],[-.23,.069,.074],[-.142,.088,.091],[-.08,.1,.103],[-.021,.088,.086],[.044,.066,.068],[.077,.024,.026],[.083,0,0]],18)
  shell('wrist brace',elbow,leather,[[-.31,.061,.067],[-.27,.073,.08],[-.194,.083,.09]],16)
  for(const y of [-.286,-.218])shell('wrist piping',elbow,gold,[[y-.009,.078,.085],[y+.008,.08,.087]],14)
  oval(wrist,skin,0,-.008,-.029,.074,.074,.068)
  for(let j=0;j<4;j++){
   const x=s*(j-1.5)*.031
   tube('fingers',wrist,skin,[[x,-.04,-.022],[x,-.046,.022],[x,-.02,.051],[x,.016,.043]],[.02,.021,.019,.014],7)
  }
  tube('thumb',wrist,skin,[[-s*.051,.026,-.041],[-s*.067,.046,.006],[-s*.039,.036,.041],[-s*.008,.018,.052]],[.029,.026,.025,.017],8)
 }
 return windPose(b,shaft,veil,beard,knot)
}
