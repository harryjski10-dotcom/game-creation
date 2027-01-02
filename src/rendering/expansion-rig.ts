import {guardWeight,guardKick} from './guard-pose'
import {grip} from './grip'
// Original development rigs, not the selected third-party production assets.
// Articulated fitted mesh shells, original PBR atlas and weapon-specific poses.
import {Quaternion,Vector3,Matrix} from '@babylonjs/core/Maths/math.vector'
import type {Scene} from '@babylonjs/core/scene'
import {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import {rigMesh} from './rig-mesh'
import {emberHair,emberCrown} from './embermage-crafted'
import {addEmberSculpt} from './embermage-sculpt'
import {advanceGait,gaitStep,legPose,kneeSlide,slideHeight} from './ironclad-gait'
import type {Movement} from '../gameplay/movement'
import type {Combat} from '../gameplay/combat'
export function createExpansionRig(scene:Scene,id:'Embermage'|'Thornwalker'|'Rift Rider'){
 const mage=id==='Embermage',rider=id==='Rift Rider',root=new TransformNode(id+' prototype',scene)
 const native=rigMesh(scene,id,rider)
 const {joint,material,flush}=native
 let skipLegacy=mage
 const shell=(...args:Parameters<typeof native.shell>)=>{if(!skipLegacy)native.shell(...args)}
 const tube=(...args:Parameters<typeof native.tube>)=>{if(!skipLegacy)native.tube(...args)}
 const geom=(...args:Parameters<typeof native.geom>)=>{if(!skipLegacy)native.geom(...args)}
 const cloth=material('outer fabric',mage?'#a33c48':rider?'#30495f':'#49644a','cloth',false,false,mage),inner=material('underlayer',mage?'#432947':rider?'#172a36':'#253e35','cloth',false,false,mage),
 trim=material('embroidery',mage?'#d8a454':rider?'#87baca':'#adba78','brass'),leather=material('leather','#564334','organic'),
 skin=material('skin',mage?'#d5a38c':'#b9906f','organic'),hair=material('hair',mage?'#68322f':'#564534','cloth',false,false,mage),
 wood=material('weapon',mage?'#6d3b32':rider?'#445b70':'#8b673c','organic'),light=material('focus',mage?'#ffb45c':rider?'#5ac9ff':'#a7d97a','brass',true),dark=material('eyes','#27282b','cloth',false,true),eyeWhite=material('eye white','#c7bfad','organic',false,true),iris=material('iris',mage?'#976347':'#778c56','organic',false,true),lip=material('lip',mage?'#94514d':'#926b56','organic',false,true),edge=material('leather edge','#2d2c29','organic')
 // Forged profiles swept tail to tip. Each station defines z, offset,
 // rise, half-width and half-depth. Chamfers catch a narrow edge highlight.
 function forge(name:string,parent:TransformNode,finish:typeof wood,rows:[number,number,number,number,number][]){
  const p:number[]=[],ix:number[]=[],uv:number[]=[]
  const section=[[-.72,1],[.72,1],[1,.35],[1,-.4],[.65,-1],[-.65,-1],[-1,-.4],[-1,.35],[-.72,1]] as const
  rows.forEach(([z,x,y,w,h],j)=>section.forEach(([u,v],k)=>{
   const i=p.length/3
   p.push(x+u*w,y+v*h,z);uv.push(k/8,j/(rows.length-1))
   if(j&&k)ix.push(i-10,i-9,i,i-10,i,i-1)
  }))
  for(let k=1,end=(rows.length-1)*9;k<7;k++)ix.push(0,k+1,k,end,end+k,end+k+1)
  geom(name,parent,finish,p,ix,uv)
 }
 const hips=joint('hips',root,0,.91),body=joint('spine',hips),head=joint('head',body,0,.59)
 shell('tailored torso',body,inner,[[0,.16,.13],[.1,.18,.145],[.24,.20,.14],[.38,.245,.155],[.49,.21,.14],[.57,.105,.09]])
 shell('fitted vest',body,cloth,[[.025,.185,.15],[.09,.178,.158],[.19,.173,.151],[.29,.209,.17],[.39,.237,.167],[.46,.237,.151],[.52,.18,.12],[.566,.101,.087]],32,.025)
 shell('belt',hips,leather,[[-.025,.195,.166],[.05,.194,.166]])
 shell('collar',body,trim,[[.47,.22,.166],[.51,.185,.14],[.56,.115,.10]],24,.02)
 shell('neck',head,skin,[[-.075,.078,.071],[.05,.067,.071],[.09,.052,.056]])
 shell('face',head,skin,[[.028,.018,.029,.025],[.045,.051,.062,.023],[.071,mage?.071:.081,.082,.017],[.12,.092,.099,.004],[.155,.105,.106,-.002],[.195,.104,.102,-.006],[.235,.100,.091,-.009],[.29,.078,.074,-.012],[.324,.042,.041,-.015],[.338,0,0]],36)
 const nose=joint('nose',head,0,.131,.098)
 shell('nose bridge',nose,skin,[[-.02,.014,.014,.007],[0,.022,.022,.009],[.032,.014,.012,.009],[.052,.011,.007,0],[.068,0,0]],12)
 tube('mouth',head,lip,[[-.025,.091,.098],[0,.086,.106],[.025,.091,.098]],[.003,.0045,.003],8)
 for(const sign of [-1,1]){
  const e=joint('eye',head,sign*.045,.183,.092)
  shell('recessed eye socket',e,lip,[[-.012,0,0],[-.007,.025,.013],[.006,.025,.012],[.013,0,0]],18)
  shell('eye white',e,eyeWhite,[[-.007,0,0,.010],[-.004,.021,.006,.01],[.004,.021,.006,.01],[.008,0,0,.010]],18)
  shell('iris',e,iris,[[-.007,.003,.003,.017],[0,.007,.004,.017],[.007,.003,.003,.017]],12)
  shell('pupil',e,dark,[[-.003,.002,.002,.020],[0,.0035,.003,.020],[.004,.002,.002,.020]],12)
  tube('upper lid',e,dark,[[-.021,.002,.01],[0,.009,.016],[.021,.003,.01]],[.0024,.003,.0024],6)
  tube('brow',head,hair,[[sign*.018,.211,.092],[sign*.044,.220,.09],[sign*.075,.211,.078]],[.004,.005,.003],8)
  tube('seam',body,trim,[[sign*.05,.06,.159],[sign*.10,.27,.167],[sign*.20,.45,.15]],[.008,.007,.008],7)
 }
 const coat=joint('drape',hips)
 if(mage){
  shell('embroidered split robe',coat,cloth,[[-.76,.33,.25,-.035],[-.59,.28,.21,-.03],[-.34,.24,.19,-.025],[-.04,.194,.16]],36,.115,.44,Math.PI*2-.44)
  shell('gold hem',coat,trim,[[-.766,.333,.253,-.035],[-.73,.324,.245,-.035]],36,.115,.44,Math.PI*2-.44)
  geom('sculpted swept hair',head,hair,emberHair.positions,emberHair.indices,emberHair.uv)
  shell('high collar mantle',body,cloth,[[.33,.29,.18,-.04],[.46,.30,.198,-.03],[.55,.17,.13],[.62,.11,.11]],28,.08,.45,Math.PI*2-.45)
  // Deliberate broad shadow panels, inked fold valleys and tailored binding.
  const lining=material('robe ink','#4b1c2e','cloth',false,true,true)
  const shade=material('robe shadow tone','#732632','cloth',false,true,true)
  // Authored shadow blocks conform to the original pleated robe profile.
  const panels=[[-.76,.334,.254,-.035],[-.59,.284,.214,-.03],[-.34,.244,.194,-.025],[-.04,.198,.164]] as const
  for(const [a,b] of [[1.02,1.46],[2.52,3.37],[4.82,5.29]])shell('painted fold shadow',coat,shade,panels,9,.115,a,b)
  const vestPanels=[[.025,.187,.152],[.09,.180,.160],[.19,.175,.153],[.29,.211,.172],[.39,.239,.169],[.46,.239,.153],[.52,.182,.122],[.566,.103,.089]] as const
  for(const [a,b] of [[.89,1.59],[4.69,5.39]])shell('painted vest shadow',body,shade,vestPanels,11,.025,a,b)
  const stitch=material('silk stitching','#c4a16e','cloth',false,true)
  for(const s of [-1,1]){
   tube('robe bound front edge',coat,lining,[[s*.084,-.04,.145],[s*.096,-.34,.154],[s*.125,-.59,.169],[s*.15,-.75,.183]],[.008,.012,.013,.014],7)
   tube('long robe ink fold',coat,lining,[[s*.17,-.07,.066],[s*.199,-.33,.091],[s*.228,-.54,.09],[s*.273,-.75,.096]],[.004,.008,.009,.006],7)
   tube('shoulder fold',body,lining,[[s*.09,.51,.109],[s*.174,.47,.152],[s*.27,.37,.141]],[.003,.008,.003],7)
   for(let j=0;j<8;j++){
    const v=j/7,y=-.09-.62*v,x=s*(.087+.06*v),z=.155+.064*v
    tube('hem stitch',coat,stitch,[[x-.009,y,z],[x+.009,y-.009,z]],[.003,.003],5)
   }
  }
  // Broad metal buckle with dark recess and central fastening pin.
  for(const y of [-.015,.045])tube('buckle frame',hips,trim,[[-.052,y,.173],[.052,y,.173]],[.009,.009],7)
  for(const x of [-.052,.052])tube('buckle side',hips,trim,[[x,-.015,.173],[x,.045,.173]],[.009,.009],7)
  tube('buckle prong',hips,trim,[[0,.042,.183],[.016,.009,.186],[.047,.009,.183]],[.006,.006,.004],7)
 }else if(rider){
  shell('short asymmetrical coat',coat,cloth,[[-.19,.235,.185,-.04],[-.075,.218,.172,-.03],[.012,.195,.16]],28,.055,1.2,Math.PI*2-1.2)
  forge('kestrel helm',head,wood,[[-.196,0,.235,.019,.021],[-.116,0,.236,.118,.109],[-.025,0,.257,.145,.119],[.064,0,.262,.128,.084],[.145,0,.235,.064,.023],[.167,0,.216,.007,.01]])
  forge('raised crown',head,trim,[[-.216,0,.26,.006,.005],[-.1,0,.351,.026,.012],[-.024,0,.379,.021,.011],[.08,0,.338,.017,.012],[.165,0,.225,.006,.01]])
  for(const s of [-1,1]){
   forge('winged cheek guard',head,wood,[[-.223,s*.17,.276,.004,.009],[-.087,s*.127,.195,.031,.089],[.013,s*.119,.155,.03,.088],[.077,s*.085,.106,.018,.043],[.111,s*.066,.087,.006,.009]])
   forge('temple inlay',head,light,[[-.216,s*.169,.276,.004,.004],[-.085,s*.156,.213,.007,.012],[.021,s*.146,.176,.005,.005]])
   tube('silver brow',head,trim,[[0,.205,.139],[s*.063,.231,.123],[s*.122,.219,.061]],[.009,.015,.009],7)
   tube('visor lens',head,light,[[s*.012,.178,.121],[s*.052,.184,.12],[s*.1,.201,.078]],[.004,.008,.002],6)
   tube('flight harness',body,leather,[[s*.155,.468,-.105],[s*.126,.329,-.151],[s*.052,.188,-.146],[0,.127,-.158]],[.029,.024,.018,.016],7)
  }
  shell('asymmetric protective mantle',body,wood,[[.36,.277,.18,-.01],[.43,.294,.187,-.01],[.49,.255,.152],[.52,.18,.11]],28,0,-1.35,.9)
  for(const sign of [-1,1])tube('rune piping',body,light,[[sign*.14,.09,.14],[sign*.18,.25,.155],[sign*.20,.40,.145]],[.007,.007,.005],8)
 }else{
  shell('split woodland tunic',coat,cloth,[[-.35,.255,.19],[-.16,.216,.174],[.01,.194,.16]],28,.07,.22,Math.PI*2-.22)
  shell('leaf hood',head,cloth,[[.025,.129,.12,-.039],[.09,.145,.12,-.026],[.17,.151,.133,-.02],[.26,.148,.132,-.025],[.33,.117,.105,-.035],[.385,.069,.064,-.052],[.41,.015,.017,-.065]],36,.045,.92,Math.PI*2-.92)
  const mantle=joint('short hunting mantle',body,0,.43,-.015)
  shell('shoulder cape',mantle,cloth,[[-.28,.23,.17,-.035],[-.10,.29,.18,-.019],[.01,.29,.179],[.12,.15,.108]],30,.075,1.28,Math.PI*2-1.28)
  for(const sign of [-1,1])tube('bound hood seam',head,trim,[[sign*.092,.05,.075],[sign*.127,.15,.084],[sign*.121,.23,.08],[sign*.083,.31,.048],[0,.37,.006]],[.007,.007,.006,.005,.003],8)
  shell('hood binding',head,trim,[[.045,.135,.125,-.035],[.073,.139,.129,-.035]],32,0,.76,Math.PI*2-.76)
  const quiver=joint('quiver',body,.10,.22,-.19);quiver.rotation.z=-.35
  shell('quiver leather',quiver,leather,[[-.31,.055,.06],[.31,.075,.068],[.36,.075,.068]],20)
  for(let i=0;i<5;i++)tube('arrow shaft',quiver,wood,[[.03*Math.sin(i*2),.10,.03*Math.cos(i*2)],[.03*Math.sin(i*2),.49+(i%2)*.06,.03*Math.cos(i*2)]],[.009,.009],6)
  tube('diagonal chest strap',body,leather,[[-.20,.43,.16],[0,.26,.177],[.16,.08,.15]],[.035,.035,.029],8)
 }
 const limbs=[-1,1].map(s=>{
  const leg=joint('thigh',hips,s*.116),knee=joint('knee',leg,0,-.424),ankle=joint('ankle',knee,0,-.415)
  shell('breeches',leg,inner,[[-.45,.064,.072],[-.385,.078,.078],[-.25,.085,.091],[-.12,.101,.106],[-.035,.106,.109],[.055,.084,.083]])
  shell('knee joint',knee,inner,[[-.10,.066,.07],[-.05,.075,.078],[.02,.077,.083],[.07,.066,.07]])
  shell('fitted boot',knee,leather,[[-.43,.066,.075],[-.36,.062,.075],[-.27,.074,.081],[-.18,.085,.088],[-.12,.092,.094],[-.04,.081,.085]])
  shell('boot cuff',knee,trim,[[-.12,.094,.094],[-.085,.09,.09]])
  shell('boot toe',ankle,leather,[[-.071,.072,.131,.06],[-.048,.085,.156,.07],[-.005,.082,.151,.068],[.037,.072,.107,.037],[.085,.062,.076]],28)
  shell('boot outsole',ankle,edge,[[-.082,.073,.139,.064],[-.066,.079,.151,.069],[-.05,.085,.157,.07]],28)
  const arm=joint('shoulder',body,s*.25,.426),elbow=joint('elbow',arm,0,-.30),hand=joint('hand',elbow,0,-.285)
  shell('fitted sleeve',arm,cloth,[[-.32,.063,.069],[-.27,.072,.074],[-.20,.077,.08],[-.10,.092,.094],[-.025,.104,.105],[.035,.09,.088],[.077,.047,.052],[.084,0,0]],24,.03)
  shell('elbow cloth',elbow,inner,[[-.05,.071,.071],[.02,.075,.076],[.06,.064,.064]],20)
  shell('tapered bracer',elbow,leather,[[-.26,.053,.061],[-.20,.061,.065],[-.06,.077,.075],[0,.068,.067]],20)
  shell('cuff',elbow,trim,[[-.255,.059,.066],[-.225,.064,.069]],16)
  shell('glove',hand,leather,[[-.105,0,0,.012],[-.088,.04,.044,.014],[-.046,.057,.051,.012],[.002,.054,.048],[.065,.047,.048]],24)
  const thumb=joint('thumb',hand,s*.043,-.024,.027);thumb.rotation.z=-s*.4
  shell('glove thumb',thumb,leather,[[-.048,.018,.018],[-.02,.023,.025],[.025,.021,.019],[.042,0,0]],12)
  if(rider){
   shell('articulated energy gauntlet',elbow,wood,[[-.28,.068,.078],[-.19,.085,.093],[-.07,.091,.09],[-.03,.075,.084]],24)
   const channel=joint('gauntlet rail',elbow,s*.063,-.17,.018)
   channel.rotation.x=Math.PI/2
   forge('bracer housing',channel,trim,[[-.144,0,0,.008,.009],[-.064,s*.014,0,.035,.061],[.045,s*.011,0,.031,.053],[.157,-s*.013,0,.009,.012]])
   forge('flux crystal',channel,light,[[-.094,s*.026,0,.003,.004],[-.029,s*.047,0,.018,.034],[.112,s*.019,0,.003,.005]])
   for(let i=-1;i<=1;i++)tube('knuckle guard',hand,wood,[[s*.021,-.081,i*.027+.014],[s*.053,-.036,i*.027+.012],[s*.05,.011,i*.027]],[.009,.016,.012],6)
   shell('charged gauntlet band',elbow,light,[[-.21,.086,.095],[-.185,.09,.097]],24)
   shell('shin racing plate',knee,wood,[[-.30,.077,.088],[-.18,.089,.100],[-.07,.088,.088]],18,0,-1.62,1.62)
  }
  return {s,leg,knee,ankle,arm,elbow,hand}
 })
 const weapon=joint(mage?'staff':rider?'gauntlets':'longbow',limbs[mage?1:0]!.hand)
 const strings:TransformNode[]=[]
 let arrow:TransformNode|undefined
 if(mage){
  weapon.position.set(0,-.035,.006)
  for(const y of [-.085,-.06,-.035,-.01])tube('curled fingers',weapon,leather,[[-.04,y,.01],[-.024,y,.048],[.023,y,.048],[.042,y,.01]],[.015,.016,.016,.014],6)
  joint('impact tip',weapon,0,1.05,0)
  joint('release point',weapon,0,.92,0)
  tube('carved staff shaft',weapon,wood,[[0,-.73,0],[0,-.3,.018],[0,.22,0],[.025,.65,0],[0,.79,0]],[.025,.032,.024,.035,.04],12)
  geom('forged flame crown',weapon,trim,emberCrown.positions,emberCrown.indices,emberCrown.uv)
  shell('cast bronze socket',weapon,trim,[[.60,.039,.039],[.64,.052,.052],[.71,.060,.050],[.78,.043,.037]],20)
  const engraved=material('engraved staff channels','#704531','brass',false,true)
  for(const s of [-1,1])tube('engraved crown groove',weapon,engraved,[[s*.052,.72,.033],[s*.122,.786,.034],[s*.145,.86,.034],[s*.126,.928,.034],[s*.075,.991,.033]],[.004,.006,.006,.005,.002],7)
  for(let i=0;i<6;i++){const y=.24+i*.033;shell('staff grip wrap',weapon,leather,[[y,.034,.034],[y+.024,.036,.036]],14)}
  shell('staff foot ferrule',weapon,trim,[[-.745,.029,.029],[-.71,.036,.035],[-.62,.03,.03]],14)
  shell('ember crystal',weapon,light,[[.78,0,0],[.85,.073,.055],[.94,.053,.045],[1.05,0,0]],6)
 }else if(!rider){
  tube('curved longbow',weapon,wood,[[0,-.73,.12],[0,-.55,-.025],[0,-.26,-.12],[0,0,0],[0,.26,-.12],[0,.55,-.025],[0,.73,.12]],[.012,.023,.03,.035,.03,.023,.012],12)
  for(const side of [-1,1]){
   const strand=joint('bowstring',weapon,0,side*.73,.12)
   tube('silk cord',strand,trim,[[0,0,0],[0,1,0]],[.005,.005],5)
   strings.push(strand)
  }
  joint('release point',weapon,0,0,-.24)
  arrow=joint('nocked shaft',weapon)
  tube('cedar arrow',arrow,wood,[[0,0,0],[0,0,.77]],[.012,.012],6)
  tube('broadhead',arrow,trim,[[0,0,.75],[0,0,.89]],[.042,.001],4)
  tube('fletching',arrow,light,[[0,0,0],[0,0,.13]],[.036,.014],4)
 }
 const board=rider?joint('hoverboard',root,0,.16,0):undefined
 if(board){
  forge('rift keel',board,wood,[[-.91,0,.094,.061,.022],[-.66,0,.019,.228,.078],[-.48,0,0,.258,.062],[0,0,0,.21,.066],[.49,0,0,.259,.062],[.77,0,.041,.166,.045],[1.16,0,.228,.008,.008]])
  forge('grip deck',board,inner,[[-.67,0,.09,.134,.009],[-.49,0,.065,.232,.012],[0,0,.065,.19,.012],[.49,0,.065,.232,.012],[.73,0,.094,.116,.009]])
  for(const s of [-1,1]){
   forge('boot binding',board,leather,[[s*.31-.118,0,.078,.146,.009],[s*.31-.072,0,.078,.211,.009],[s*.31+.076,0,.078,.211,.009],[s*.31+.118,0,.078,.148,.009]])
   forge('swept outrigger',board,trim,[[-1.14,s*.428,.235,.007,.009],[-.774,s*.306,.079,.065,.054],[-.484,s*.231,.02,.055,.058],[0,s*.205,.019,.017,.04],[.53,s*.237,.022,.049,.047],[.98,s*.195,.156,.004,.006]])
   forge('ley channel',board,light,[[-1.1,s*.42,.232,.004,.004],[-.752,s*.303,.13,.019,.013],[-.46,s*.234,.078,.02,.009],[0,s*.203,.06,.011,.006],[.55,s*.233,.073,.018,.008],[.955,s*.197,.155,.003,.005]])
   forge('thruster shroud',board,wood,[[-.908,s*.225,.017,.081,.074],[-.836,s*.226,.017,.083,.077],[-.569,s*.191,0,.061,.051]])
   forge('rift exhaust',board,light,[[-1.19,s*.238,.052,.004,.004],[-.966,s*.226,.021,.044,.045],[-.902,s*.225,.017,.061,.058]])
  }
  forge('prow gem',board,light,[[.59,0,.085,.004,.004],[.73,0,.111,.065,.033],[1.076,0,.207,.004,.005]])
 }
 if(mage){
  const joints:Record<string,TransformNode>={hips,body,head,coat,weapon}
  for(const {s,leg,knee,ankle,arm,elbow,hand} of limbs){
   const tag=s<0?'L':'R';Object.assign(joints,{['leg'+tag]:leg,['knee'+tag]:knee,['ankle'+tag]:ankle,['arm'+tag]:arm,['elbow'+tag]:elbow,['hand'+tag]:hand})
  }
  addEmberSculpt(scene,joints)
  skipLegacy=false
 }
 // Paired raised elements leave the aiming lane clear. Each guard uses
 // the character's own equipment material, including selected skin colours.
 const barrier=joint(mage?'ember ward':rider?'energy barrier':'thorn ward',root)
 for(const s of [-1,1]){
  if(mage){
   tube('rising ember',barrier,light,[[s*.04,-.38,0],[s*.35,-.12,-.08],[s*.31,.16,-.055],[s*.12,.44,0],[s*.17,.55,0]],[.004,.036,.021,.013,.001],7)
   tube('inner flame',barrier,light,[[s*.04,-.29,0],[s*.17,-.06,0],[s*.065,.2,0]],[.002,.023,.001],6)
  }else if(rider){
   tube('rift vane',barrier,light,[[s*.055,-.41,0],[s*.405,-.21,-.09],[s*.48,.075,-.15],[s*.27,.35,-.06],[s*.04,.39,0]],[.005,.021,.034,.017,.002],6)
   tube('rift chevron',barrier,light,[[s*.12,-.27,0],[s*.31,.03,-.07],[s*.19,.19,-.03]],[.002,.018,.003],6)
  }else{
   tube('bramble',barrier,wood,[[s*.07,-.48,0],[s*.21,-.21,-.02],[s*.36,.035,-.08],[s*.27,.28,-.05],[s*.07,.46,0]],[.006,.028,.035,.02,.002],7)
   for(const h of [-.14,.07])tube('thorn',barrier,light,[[s*.32,h,-.05],[s*.43,h+.06,.015],[s*.47,h+.17,.052]],[.028,.016,.001],6)
  }
 }
 barrier.setEnabled(false)
 flush()
 let rush=0,brake=0
 let clock=0,gait=0,slide=0,pace=0,air=0,tuck=0,death=0,land=0,ground=true,priorFacing=0,lean=0
 return {root,trails(_m:Movement,_reduced:boolean){},update(m:Movement,dt:number,reset=false,c?:Combat){
  if(reset){rush=brake=clock=gait=slide=pace=air=tuck=death=land=lean=0;ground=true;priorFacing=m.facing}
  clock+=dt;const speed=c?.defeated?0:Math.hypot(m.velocity.x,m.velocity.z),smooth=1-Math.exp(-15*dt),sprint=Math.min(1,Math.max(0,(speed-6)/4))
  pace+=(Math.min(1,speed/2.1)-pace)*smooth;air+=(Number(!m.grounded)-air)*smooth
  tuck+=(Number(!!m.traversal?.slide||m.dashRemaining>0)-tuck)*smooth
  const turn=Math.atan2(Math.sin(m.facing-priorFacing),Math.cos(m.facing-priorFacing));priorFacing=m.facing;lean+=(Math.max(-.21,Math.min(.21,turn*2))-lean)*smooth
  slide+=(Number(!!m.traversal?.slide&&m.grounded&&!m.dashRemaining)-slide)*smooth
  if(!ground&&m.grounded)land=1;ground=m.grounded;land=Math.max(0,land-dt*5)
  if(m.grounded&&!m.dashRemaining)gait=advanceGait(gait,Math.hypot(m.position.x-m.previous.x,m.position.z-m.previous.z),dt,sprint)
  const riding=rider&&!!m.traversal?.kit.features.board
  board?.setEnabled(riding)
  const ease=(v:number)=>{const x=Math.min(1,Math.max(0,v));return x*x*(3-2*x)}
  const t=c?.swinging?c.swingTime:-1,contact=c?.spec.attackHit??.36
  const draw=ease(t/(contact*.83)),hold=draw*(1-ease((t-contact-.055)/.20))
  const release=ease((t-contact)/.055)
  const stride=riding?0:pace*(1-air)*(1-tuck),breath=Math.sin(clock*2.6),cast=c?.swinging?Math.sin(Math.PI*c.swingProgress)**2:0
  const pre=ease(t/(contact*.64)),strike=ease((t/contact-.56)/.44)
  const after=ease((t-contact)/((c?.spec.attackEnd??.72)-contact))
  const charge=pre*(1-strike),throwing=strike*(1-after),finish=Math.sin(Math.PI*after)
  const beat=c?.combo??0,side=beat%2?1:-1
  const accent=c?.swinging?(c.combo-2)*.09:0,ward=guardWeight(c),pulse=(c?.shieldPose??0)/.4
  death+=(Number(!!c?.defeated)-death)*(1-Math.exp(-4*dt))
  hips.position.y=.91-.07*stride-.12*land-.27*tuck-.57*death+.018*breath
  hips.rotation.x= m.rolling&&m.dashRemaining>0?Math.PI*2*(1-m.dashRemaining/m.dodgeDuration):0
  hips.rotation.z=death*1.44-lean;hips.rotation.y=riding?Math.PI/2:0;body.rotation.set(.06+.13*stride+.22*tuck,.10*Math.sin(gait*6.28)*stride+accent*cast,lean)
  if(mage||rider){
   body.rotation.y+=side*(charge*(mage?[.35,.16,.27,.42,.22][beat]??.24:.24)-throwing*.32)
   body.rotation.x+=.13*throwing-.08*charge
   hips.position.y-=(beat===0?.095:.036)*charge
  }
  if(arrow){body.rotation.y+=.52*hold;head.rotation.y=-.5*hold}
  head.rotation.x=-body.rotation.x*.5;coat.rotation.x=-.15*pace+.08*Math.sin(clock*5)+.18*air
  if(board){
   const parent=riding?board:root
   if(hips.parent!==parent)hips.parent=parent
   head.rotation.y=0
   if(riding){
    const bank=m.traversal?.bank??0
    rush+=(Math.min(1,speed/m.profile.sprintSpeed)-rush)*smooth
    brake+=((m.stopping?rush:0)-brake)*smooth
    board.position.y=.215+.025*Math.sin(clock*4)+.026*rush-.047*land
    board.rotation.z=-bank*.285
    board.rotation.x=-.112*air-.065*brake+.035*rush
    hips.position.y=.904-.073*rush-.084*tuck-.078*land-.042*air-.041*charge+.009*breath-.37*death
    hips.rotation.z=death*1.44
    body.rotation.x+=.086+.105*rush-.17*brake
    body.rotation.y-=1.07
    body.rotation.z+=.20*rush-.22*brake+.19*bank
    head.rotation.y=-.49
   }
  }
  const kick=guardKick(c)
  const brace=ward*(1-air)*(1-tuck)*(1-death)*(riding?0:1)
  hips.position.y-=brace*(.055+.026*kick)
  body.rotation.x+=ward*(.096-.17*kick)
  if(riding){
   body.rotation.y-=ward*.48
   head.rotation.y+=ward*.48
  }
  barrier.setEnabled(ward>.045&&!c?.defeated)
  if(barrier.isEnabled()){
   barrier.position.set(0,hips.position.y+.34+(riding&&board?board.position.y:0),.79-.13*kick)
   barrier.scaling.setAll(ward*(1+.14*kick))
   barrier.rotation.x=-.08+.18*kick
  }
  const kneel=riding?0:slide
  hips.position.y=slideHeight(hips.position.y,kneel)
  body.rotation.x-=.54*kneel;coat.rotation.x+=((mage?1.31:1.04)-coat.rotation.x)*kneel
  for(const {s,leg,knee,ankle,arm,elbow} of limbs){
   const step=gaitStep(gait+(s===1?.5:0),sprint),pose=legPose(hips.position.y-.075-step.lift*stride,step.z*m.forward*stride)
   leg.rotation.x=pose.hip*stride-air*(.45+s*.2)-tuck*(.4+s*.22);knee.rotation.x=.13+pose.knee*stride+.78*air+.73*tuck+.65*land;ankle.rotation.x=pose.ankle*stride
   arm.rotation.set(-.2+1.28*step.z*m.forward*stride-.55*air,-s*.08,s*.15)
   elbow.rotation.x=-.55-.25*stride
   if(mage){
    if(s===1){
     arm.rotation.set(-.28+.13*charge-(.68+.06*beat)*throwing-.35*pulse+.12*step.z*m.forward*stride,.06*side*charge,.26+.22*charge+.13*ward)
     elbow.rotation.x=-1.04-.36*charge+.55*throwing-.17*ward
     grip(weapon,arm,elbow,.08+.09*stride-.31*charge+(.83+.06*beat)*throwing+.18*finish+.42*pulse,side*.16*throwing,-.10+side*(.27*charge-.17*finish))
    }else{
     arm.rotation.x-=.58*charge+1.24*throwing+ward*.94+pulse
     arm.rotation.z-=.46*charge+.31*ward
     elbow.rotation.x-=.69*charge+.18*ward-.31*throwing
    }
   }
   else if(rider){arm.rotation.x-=throwing*(s===side||!beat?1.48:.52)-.31*charge+ward*.9+pulse;arm.rotation.z+=s*(.25+cast*.3+ward*.55);elbow.rotation.x-=cast*.4+ward*.4}
   else {
    arm.rotationQuaternion=null;elbow.rotationQuaternion=null
    arm.rotation.x-=ward*.72+pulse*.9;arm.rotation.z+=s*ward*.65
   }
   if(ward>0){
    if(!riding){
     const plant=legPose(hips.position.y-.082-step.lift*stride,step.z*m.forward*stride-s*.125*(1-stride))
     leg.rotation.x+=(plant.hip-leg.rotation.x)*brace
     knee.rotation.x+=(plant.knee-knee.rotation.x)*brace
     ankle.rotation.x+=(plant.ankle-ankle.rotation.x)*brace
    }
    // Brace both gauntlets, extend the free palm or put the bow across the chest.
    const lead=rider||(mage?s<0:s>0)
    if(lead){
     arm.rotation.x+=(-1.18+.19*kick-arm.rotation.x)*ward
     arm.rotation.y+=(-s*(rider?.28:.41)-arm.rotation.y)*ward
     arm.rotation.z+=(s*(rider?-.21:.03)-arm.rotation.z)*ward
     elbow.rotation.x+=(-.8-.32*kick-elbow.rotation.x)*ward
    }else if(!mage){
     arm.rotation.x+=(-.79-arm.rotation.x)*ward
     arm.rotation.z+=(-.14-arm.rotation.z)*ward
     elbow.rotation.x+=(-.97-elbow.rotation.x)*ward
    }
   }
   if(riding){
    // Solve in board space. The stance fans out from the hips, then
    // counter-rotate the ankle so the whole sole tracks the binding plane.
    const down=hips.position.y-.087-.082,spread=s*.194
    const stance=legPose(Math.hypot(down,spread),-.054)
    const tilt=Math.atan2(spread,down)
    const thigh=leg.rotationQuaternion??=Quaternion.Identity()
    Quaternion.FromEulerAnglesToRef(0,0,tilt,thigh)
    thigh.multiplyInPlace(Quaternion.FromEulerAngles(stance.hip,0,0))
    knee.rotation.x=stance.knee
    const boot=ankle.rotationQuaternion??=Quaternion.Identity()
    Quaternion.FromEulerAnglesToRef(stance.ankle,0,0,boot)
    boot.multiplyInPlace(Quaternion.FromEulerAngles(0,0,-tilt))
    boot.multiplyInPlace(Quaternion.FromEulerAngles(0,s*.13,0))
    arm.rotation.z+=s*(.21+.22*air+.15*rush)
   }else{
    if(rider){leg.rotationQuaternion=null;ankle.rotationQuaternion=null}
    leg.rotation.z=m.lateral*step.z*stride*1.28
   }
   kneeSlide(leg,knee,ankle,s,kneel)
   arm.rotation.x+=(c?.hurtPose??0)*2.2-.23*kneel*(1-cast)
  }
  if(arrow){
   // Solve two fixed-length links per arm in character space. Both hands
   // have independent elbow poles. The bow hand defines the real nock.
   const local=Matrix.Invert(root.computeWorldMatrix(true))
   const torso=body.computeWorldMatrix(true).multiply(local),q=new Quaternion()
   torso.decompose(undefined,q)
   const lift=ease(t/.11)*(1-ease((t-contact-.055)/.20))
   const aimArm=(index:number,goal:Vector3,pole:Vector3)=>{
    const {arm,elbow}=limbs[index]!
    const shoulder=Vector3.TransformCoordinates(arm.position,torso)
    const axis=goal.subtract(shoulder),d=Math.min(.584,Math.max(.025,axis.length()))
    axis.normalize()
    const reach=(d*d+.30**2-.285**2)/(2*d)
    const bend=pole.subtract(axis.scale(Vector3.Dot(axis,pole))).normalize()
    const upper=axis.scale(reach).add(bend.scale(Math.sqrt(Math.max(0,.09-reach*reach))))
    const lower=axis.scale(d).subtract(upper)
    const turn=(v:Vector3)=>Quaternion.FromUnitVectorsToRef(Vector3.Down(),v.normalize(),new Quaternion())
    const u=turn(upper),l=turn(lower)
    arm.rotationQuaternion=Quaternion.Slerp(Quaternion.FromEulerVector(arm.rotation),q.conjugate().multiply(u),lift)
    elbow.rotationQuaternion=Quaternion.Slerp(Quaternion.FromEulerVector(elbow.rotation),u.conjugate().multiply(l),lift)
   }
   const height=hips.position.y+.52
   aimArm(0,new Vector3(.045,height,.61),new Vector3(-1,-.6,0))
   const hand=limbs[0]!.hand,orientation=new Quaternion()
   hand.computeWorldMatrix(true).multiply(local).decompose(undefined,orientation)
   weapon.rotationQuaternion=orientation.conjugate().multiply(Quaternion.RotationYawPitchRoll(Math.PI,.16*(1-lift),(.28-.97*ward)*(1-lift)))
   const tension=ease((t-.085)/.21)
   const nock=new Vector3(0,0,.12+.445*tension*(1-release))
   const anchor=Vector3.TransformCoordinates(new Vector3(0,0,.12+.445*tension+.14*release),weapon.computeWorldMatrix(true).multiply(local))
   aimArm(1,anchor,new Vector3(1,.1,-1))
   arrow.setEnabled(t>=0&&t<contact)
   arrow.position.copyFrom(nock);arrow.rotation.y=Math.PI
   for(const strand of strings){
    const v=nock.subtract(strand.position)
    strand.scaling.y=v.length()
    strand.rotation.x=Math.atan2(v.z,v.y)
   }
  }
  const tr=m.traversal
  if(board){
   const spin=tr?.plunge?ease(tr.diveTime*3):c?.swinging&&beat===0&&c.has(3)?ease(c.swingProgress):0
   if(!riding)hips.rotation.y+=spin*Math.PI*2
   board.rotation.y=spin*Math.PI*2
  }
  if(mage&&(tr?.plunge||tr?.blast||tr&&tr.recharge>1.39)){
   const u=tr.plunge?ease(tr.diveTime*3):1
   const {arm,elbow}=limbs[1]!
   body.rotation.x=.32*u;arm.rotation.set(-2.45+1.72*u,0,.16);elbow.rotation.x=-.21
   grip(weapon,arm,elbow,-.41+2.56*u,0,0)
   const tip=weapon.getChildTransformNodes().find(n=>n.name.endsWith('impact tip'))
   if(tip&&m.grounded)hips.position.y-=tip.computeWorldMatrix(true).getTranslation().y-root.computeWorldMatrix(true).getTranslation().y
  }
  if(mage&&!c?.swinging&&ward<.05&&!m.dashRemaining&&!tr?.plunge&&!c?.defeated){
   const spell=c?.magic.sparks.find(v=>v.shape==='emberWave'||v.shape==='crystalSeed')
   const progress=spell?1-spell.life/(spell.total??1):1
   const gesture=spell?Math.sin(Math.PI*Math.min(1,progress*1.8))*(1-.5*stride):0
   // Q is a decisive palm release; the automatic elemental cast is an additive
   // wrist flourish so normal running and manual casting remain unblocked.
   const releasePose=Math.max(0,pulse)*Math.min(1,1-pulse+.35)
   const palm=limbs[0]!,staff=limbs[1]!
   palm.arm.rotation.x-=1.12*releasePose+.74*gesture
   palm.arm.rotation.z-=.34*gesture+.21*releasePose
   palm.elbow.rotation.x-=.48*gesture-.38*releasePose
   body.rotation.x+=.16*releasePose-.07*gesture
   if(releasePose>.01||gesture>.01){
    staff.arm.rotation.x-=.30*gesture+.45*releasePose
    staff.elbow.rotation.x-=.27*gesture
    grip(weapon,staff.arm,staff.elbow,.12+.3*releasePose,-.18*gesture,.13*gesture)
   }
  }
  if(arrow&&tr?.plunge)body.rotation.x+=ease(tr.diveTime*3)*.7
 }}
}
