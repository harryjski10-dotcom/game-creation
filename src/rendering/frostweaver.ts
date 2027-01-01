import type {Bones,Pose} from './seal-rig'

export function frostweaver({mesh,spine,head,hip,arms,legs}:Bones){
 const {joint,shell,tube,material,geom}=mesh
 const velvet=material('midnight velvet','#233450','cloth'),silk=material('woven silk','#447eac','cloth')
 const silver=material('white gold','#c7d6dc','steel',false,true),ice=material('crystal','#90e8fc','brass',true)
 const sole=material('skate midnight steel','#263544','steel'),edge=material('skate polished edge','#e0eff5','steel',false,true),hide=material('skate boot seams','#14263e','organic',false,true)
 const skin=material('skin','#b9846a','organic',false,true),hair=material('platinum braid','#d6d7e5','cloth'),eye=material('eyes','#212338','cloth',false,true)
 const train=joint('split train',hip)
 shell('gown',spine,velvet,[[-.099,.2,.16],[.047,.172,.142],[.172,.148,.124],[.268,.175,.149],[.394,.215,.17],[.472,.223,.138],[.542,.124,.109],[.614,.065,.065]],28,.021)
 shell('overdress',spine,silk,[[.042,.182,.15],[.161,.159,.13],[.299,.192,.156],[.408,.225,.173],[.501,.203,.137]],28,.022,.457,5.827)
 shell('outer skirt',train,silk,[[-.601,.373,.32,-.081],[-.384,.281,.265,-.065],[-.122,.224,.187],[.075,.179,.151]],44,.069,.89,5.39,.13)
 shell('hem',train,silver,[[-.594,.376,.325,-.081],[-.566,.365,.324,-.081]],44,.069,.89,5.39,.13)
 shell('tabard',train,velvet,[[-.426,.128,.056,.207],[-.171,.19,.068,.158],[.034,.181,.054,.118]],16,0,-.64,.64,.075)
 shell('sash',hip,silver,[[.014,.194,.168],[.046,.191,.164],[.111,.174,.15]],24)
 shell('neck',head,skin,[[-.112,.079,.078],[.013,.061,.068],[.053,.068,.082]],18)
 shell('face',head,skin,[[.026,.024,.041,.038],[.049,.061,.068,.032],[.109,.095,.094,.014],[.158,.105,.099,.007],[.227,.099,.095],[.301,.076,.071],[.33,0,0]],28)
 shell('hair',head,hair,[[.006,.139,.135,-.05],[.138,.129,.141,-.03],[.233,.123,.122,-.023],[.301,.097,.096,-.03],[.356,0,0,-.04]],32,.046,.99,5.29)
 shell('diadem',head,silver,[[.19,.116,.115],[.221,.131,.127],[.249,.111,.121]],24)
 shell('gem',head,ice,[[.166,0,0,.126],[.235,.026,.021,.13],[.314,0,0,.12]],5)
 tube('nose',head,skin,[[0,.093,.108],[0,.104,.117],[0,.146,.102]],[.014,.015,.006],7)
 tube('mouth',head,velvet,[[-.027,.077,.101],[0,.073,.106],[.027,.077,.101]],[.001,.004,.001],6)
 const braid=joint('braid',head,0,.159,-.135)
 for(let i=0;i<8;i++)tube('woven locks',braid,hair,[[0,-i*.069,-.015-i*.014],[(i%2?1:-1)*.041,-i*.069-.036,-.043-i*.014],[0,-i*.069-.084,-.029-i*.014]],[.062-i*.005,.063-i*.005,.055-i*.005],9)
 for(const s of [-1,1]){
  tube('eye',head,eye,[[s*.018,.139,.105],[s*.048,.14,.1],[s*.085,.154,.069]],[.002,.01,.002],8)
  tube('brow',head,velvet,[[s*.016,.161,.103],[s*.061,.172,.09],[s*.09,.17,.063]],[.003,.006,.001],6)
  tube('curl',head,hair,[[0,.275,.094],[s*.087,.219,.073],[s*.113,.139,.037],[s*.101,.027,.069],[s*.124,-.058,.057]],[.045,.036,.027,.021,.003],8)
  tube('coronet',head,silver,[[s*.048,.201,.109],[s*.124,.26,.059],[s*.155,.358,-.009]],[.014,.024,.001],6)
  tube('skirt seam',train,velvet,[[s*.165,.035,.061],[s*.218,-.19,.071],[s*.268,-.38,.023],[s*.33,-.565,-.055]],[.008,.01,.013,.015],8)
  tube('hem edging',train,silver,[[s*.188,-.548,.142],[s*.287,-.557,.083],[s*.35,-.574,-.088]],[.012,.012,.014],8)
  tube('embroidery',spine,silver,[[0,.132,.138],[s*.079,.339,.166],[s*.151,.438,.147],[s*.222,.488,.058]],[.011,.015,.013,.004],8)
  for(let i=0;i<4;i++)tube('mantle crystals',spine,i===1?ice:silver,[[s*.185,.464,.096-i*.059],[s*.254,.515,.108-i*.072],[s*(.288+i*.024),.586+i*.036,.11-i*.101]],[.047,.052,.001],5)
 }
 for(const {leg,knee,ankle} of legs){
  shell('legging',leg,velvet,[[-.485,.074,.072],[-.296,.091,.106],[-.074,.101,.134],[.048,.094,.109]],16)
  shell('boot',knee,velvet,[[-.429,.066,.076],[-.303,.055,.063],[-.167,.084,.098],[-.032,.077,.094],[.067,.083,.086]],16)
  shell('silver cuff',knee,silver,[[-.073,.084,.103],[.027,.093,.106]],18)
  // Blade is a shaped metal plate, not a round rod. The curved toe and
  // heel, hollow-looking stanchions and fitted boot share the ankle socket.
  const skate=joint('ice skate assembly',ankle)
  shell('fitted skate boot',skate,velvet,[[-.09,.002,.004],[-.084,.083,.197,.069],[-.035,.085,.184,.063],[.028,.073,.13,.017],[.083,.071,.087,-.028],[.113,.065,.077,-.032]],24,.018)
  shell('stitched sole',skate,sole,[[-.097,.079,.193,.068],[-.083,.085,.19,.064],[-.065,.084,.188,.066]],24,.015)
  shell('silver toe cap',skate,silver,[[-.068,.079,.052,.203],[-.034,.073,.066,.208],[.011,.049,.046,.208],[.022,0,0,.208]],16,0,-1.57,1.57)
  shell('heel support',skate,sole,[[-.066,.065,.045,-.09],[-.013,.072,.047,-.092],[.061,.059,.033,-.083]],18,0,1.57,4.71)
  // Side-cut blade with a bright sharpened lower edge and engraved rib.
  const plate=(name:string,f:typeof silver,profile:readonly (readonly [number,number])[],halfWidth:number)=>{
   const pos:number[]=[],uv:number[]=[],ix:number[]=[],n=profile.length
   for(const x of [-halfWidth,halfWidth])for(const [z,y] of profile){pos.push(x,y,z);uv.push((z+.18)/.49,(y+.18)/.12)}
   for(const [i,j,k] of [[0,1,8],[1,7,8],[1,2,7],[2,6,7],[2,3,6],[3,5,6],[3,4,5]] as const)ix.push(i,j,k,n+i,n+k,n+j)
   for(let i=0;i<n;i++){const j=(i+1)%n;ix.push(i,j+n,j,i,i+n,j+n)}
   geom(name,skate,f,pos,ix,uv)
  }
  plate('sculpted swept runner',silver,[[-.154,-.107],[-.109,-.11],[.204,-.111],[.269,-.068],[.279,-.095],[.237,-.148],[.173,-.166],[-.077,-.166],[-.133,-.149]],.023)
  plate('sharpened ice edge',edge,[[-.13,-.145],[-.077,-.16],[.173,-.16],[.237,-.142],[.279,-.095],[.237,-.154],[.173,-.173],[-.077,-.173],[-.137,-.156]],.027)
  for(const z of [-.061,.143]){
   shell('runner mounting plate',skate,sole,[[-.101,.041,.044,z],[-.082,.053,.05,z]],14)
   tube('curved runner post',skate,silver,[[0,-.095,z],[0,-.121,z+.011],[0,-.145,z]],[.028,.018,.022],10)
  }
  for(const side of [-1,1]){
   tube('boot contour seam',skate,hide,[[side*.058,.075,-.055],[side*.078,.015,.029],[side*.079,-.023,.11],[side*.063,-.042,.2]],[.004,.005,.005,.003],6)
   tube('blade engraved rib',skate,sole,[[side*.024,-.13,-.105],[side*.024,-.125,.073],[side*.024,-.123,.207]],[.003,.004,.003],6)
   for(let i=0;i<3;i++){
    const z=.037+i*.037,y=.048-i*.023
    tube('lace eyelet',skate,silver,[[side*.046,y,z],[side*.061,y-.007,z+.009]],[.008,.009],7)
    tube('crossed lacing',skate,hide,[[side*.05,y,z],[-side*.05,y-.023,z+.037]],[.006,.006],7)
   }
  }
  shell('ankle clasp',skate,silver,[[.054,.074,.08,-.011],[.075,.081,.092,-.011],[.09,.075,.085,-.011]],18)
  shell('frost crystal heel emblem',skate,ice,[[-.035,0,0,-.139],[.003,.025,.015,-.14],[.047,0,0,-.136]],5)

 }
 for(const {arm,elbow,wrist} of arms){
  shell('sleeve',arm,silk,[[-.349,.066,.065],[-.211,.074,.078],[-.121,.078,.085],[-.042,.118,.121],[.079,.084,.092],[.097,0,0]],18,.036)
  shell('glove',elbow,velvet,[[-.297,.043,.043],[-.157,.071,.068],[-.024,.072,.071],[.032,.057,.062]],16)
  for(const y of [-.24,-.12])shell('wrist bands',elbow,silver,[[y,.073,.073],[y+.026,.073,.076]],14)
  shell('palm',wrist,skin,[[-.072,.039,.027],[-.019,.052,.038],[.044,.041,.04]],12)
  for(let i=-1;i<=2;i++)tube('fingers',wrist,skin,[[i*.02-.009,-.05,.008],[i*.023-.009,-.086,.022],[i*.026-.009,-.127,.049]],[.011,.01,.005],6)
 }
 const shards=Array.from({length:5},(_,i)=>{
  const n=joint('orbit crystal '+i,hip)
  shell('point',n,ice,[[-.161,0,0],[-.024,.052,.051],[.054,.064,.064],[.155,0,0]],5)
  shell('facet',n,silver,[[-.025,.056,.056],[.033,.068,.068]],5)
  return n
 })
 return (p:Pose)=>{
  const {time,combo,ward,hit,wind,follow,pulse,impact}=p
  const sweep=[.45,-.26,.18,-.43,.09][combo]!
  train.rotation.x=.034+.26*p.pace+.82*p.slide+.057*Math.sin(time*3)
  braid.rotation.x=.096+.23*p.stride+.19*p.air+.045*p.breath
  braid.rotation.z=p.turning+.079*p.swing
  spine.rotation.y+=sweep*(wind-hit)-.17*follow
  for(const {arm,side,elbow} of arms){
   const casting=combo===0||side===(combo%2?1:-1)
   arm.rotation.x-=(casting?1.3:.52)*hit+.49*wind+.66*ward+1.08*pulse+.34*follow
   arm.rotation.z+=side*(.16+.38*wind+.45*pulse-.27*ward)
   elbow.rotation.x-=.35-.35*hit+.46*wind+.56*ward
  }
  shards.forEach((n,i)=>{
   const a=i*Math.PI*.4-1.257+(i===0?.01:0),lift=Math.sin(time*2.4+a)*.076
   const fire=i===combo?hit:0,r=.62+.075*Math.sin(time+a)+.26*pulse
   const x=r*Math.sin(a),y=.672+.269*Math.cos(a)+lift,z=-.29+.12*Math.cos(a+time)
   n.position.set(x*(1-ward*.36)*(1-fire),y+(.392-y)*(fire+ward)+wind*.11+.05*hit,z+(.77-z)*fire+(.66-z)*ward-impact*.14)
   n.rotation.set(fire*1.43+.28*wind,time*1.3+a,-x*.55*(1-ward))
   n.scaling.setAll(.89+.55*pulse+.64*ward-.58*fire)
  })
 }
}
