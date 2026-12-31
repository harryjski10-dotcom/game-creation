import type {Bones,Pose} from './seal-rig'

export function rootkeeper({mesh,spine,hip,head,arms,legs}:Bones){
 const {material,joint,tube,shell}=mesh
 const oak=material('heartwood','#604634','bark'),bark=material('ridges','#996446','bark')
 const moss=material('moss','#425836','leaf'),gold=material('autumn leaf','#bd9044','leaf',false,true)
 const leaf=material('canopy','#71994a','leaf',false,true),sap=material('living sap','#d3ff8e','leaf',true)
 const crown=joint('boughs',head)
 shell('trunk',spine,oak,[[-.13,.23,.192],[.03,.256,.202],[.214,.211,.176],[.433,.312,.21],[.52,.377,.243],[.63,.301,.197],[.742,.168,.153],[.8,.134,.117]],28,.08)
 shell('face',head,oak,[[-.066,.168,.142],[.053,.136,.16],[.173,.184,.188],[.271,.192,.15],[.334,.141,.119],[.397,0,0]],20,.06)
 shell('heart',spine,sap,[[.213,0,0,.21],[.39,.059,.049,.237],[.54,0,0,.244]],6)
 for(const s of [-1,1]){
  tube('brow',head,bark,[[0,.162,.181],[s*.102,.22,.165],[s*.219,.278,.073],[s*.246,.369,.008]],[.031,.051,.032,.002],7)
  tube('gaze',head,sap,[[s*.022,.146,.19],[s*.076,.162,.182],[s*.146,.189,.124]],[.005,.018,.004],7)
  for(let i=0;i<4;i++){
   const x=s*(.022+i*.036)
   tube('root beard',head,i%2?oak:bark,[[x,.104,.146],[x*1.15,.032,.181],[x*.94,-.08,.195],[x*.57,-.216+i*.044,.216]],[.032,.038,.025,.002],8)
  }
  for(const rear of [-1,1]){
   tube('knotted ribs',spine,bark,[[s*.13,-.061,rear*.151],[s*.044,.196,rear*.183],[s*.145,.356,rear*.191],[s*.316,.546,rear*.104],[s*.317,.653,rear*.108]],[.071,.048,.059,.073,.006])
   tube('sap vein',spine,sap,[[0,.214,rear*.206],[s*.077,.369,rear*.226],[s*.197,.492,rear*.202],[s*.281,.519,rear*.17]],[.006,.014,.008,.002],6)
  }
  for(let j=0;j<3;j++){
   const x=s*(.43-j*.122),y=.502+j*.063+(s>0?.024:0),z=-.165+j*.08
   tube('fork',crown,j===1?bark:oak,[[s*.119,.194,-.042],[s*.18,.303,-.064],[x*.91,y-.08,z],[x,y,z-.021],[x+s*.07,y+.064,z-.045]],[.073,.048,.034,.018,.002],8)
   tube('twig',crown,oak,[[x*.91,y-.08,z],[x-.04*s,y+.035,z+.068],[x-.079*s,y+.09,z+.11]],[.021,.014,.001],6)
   for(let i=0;i<6;i++){
    const a=i*2.4+j,dx=.125*Math.sin(a),dz=.135*Math.cos(a)
    tube('foliage',crown,i===j?gold:leaf,[[x,y-.03,z],[x+dx*.66,y+.023,z+dz*.56],[x+dx,y+.07-.021*i,z+dz]],[.008,.048,.002],5)
   }
  }
 }
 shell('root girdle',hip,moss,[[-.107,.269,.212],[.025,.276,.232],[.096,.232,.195]],24,.08,0,Math.PI*2,.068)
 for(const {leg,knee,ankle,side} of legs){
  shell('trunk leg',leg,oak,[[-.477,.104,.12],[-.286,.128,.115],[-.149,.151,.154],[.081,.14,.145]],16,.083)
  shell('root shin',knee,bark,[[-.428,.147,.158],[-.308,.116,.128],[-.157,.144,.149],[.002,.131,.145],[.091,.075,.092]],16,.114)
  shell('lichen',knee,moss,[[-.102,.152,.16],[.017,.147,.161],[.091,.119,.113]],18,.09)
  for(let i=-1;i<=1;i++)tube('root toes',ankle,oak,[[0,.07,-.05],[i*.067,.008,.026],[i*.112,-.036,.14],[i*.169,-.07,.282-Math.abs(i)*.09]],[.098,.08,.051,.01],8)
  tube('spur',knee,oak,[[side*.096,-.252,0],[side*.164,-.134,-.074],[side*.204,.036,-.118]],[.048,.038,.002],8)
 }
 for(const {side,arm,elbow,wrist} of arms){
  shell('bough',arm,oak,[[-.463,.11,.103],[-.257,.122,.142],[-.051,.163,.164],[.111,.124,.121],[.163,0,0]],16,.063)
  shell('shoulder moss',arm,moss,[[-.073,.178,.197],[.032,.218,.212],[.123,.171,.168],[.179,0,0]],20,.068,0,Math.PI*2,.062)
  shell('bark vambrace',elbow,bark,[[-.415,.137,.153],[-.279,.171,.168],[-.145,.185,.173],[.036,.124,.123],[.116,0,0]],20,.129)
  for(let i=-1;i<=1;i++)tube('thorn',elbow,oak,[[side*.095,-.343,i*.083],[side*.174,-.182,i*.093],[side*.209,.045,i*.134]],[.042,.048,.002],7)
  shell('fist',wrist,oak,[[-.177,0,0],[-.135,.127,.104],[-.041,.146,.14],[.073,.105,.108]],16)
  for(let i=-1;i<=2;i++)tube('digits',wrist,bark,[[i*.055-.024,-.03,.063],[i*.064-.027,-.123,.109],[i*.051-.019,-.184,.026]],[.039,.04,.022],7)
 }
 return (p:Pose)=>{
  const {combo,wind,hit,follow,ward,pulse,impact}=p
  crown.rotation.set(.062*Math.sin(p.time*2)+.2*p.landing,.3*p.turning,.079*Math.sin(p.time*2.4))
  spine.rotation.y+=(combo%2?1:-1)*(.46*wind-.52*hit-.26*follow)
  spine.rotation.x+=.236*hit-.19*wind+.14*follow-.16*impact
  for(const {arm,elbow,side} of arms){
   const drive=combo===0||side===(combo%2?1:-1)
   arm.rotation.x+=(drive?.81*wind-(1.26+.074*combo)*hit-.51*follow:.42*hit-.5*wind)-ward*.95-1.21*pulse
   arm.rotation.z+=side*(.196+.48*wind-.66*ward+.16*pulse)
   arm.rotation.y+=side*(drive?.44*wind-.51*hit-.28*follow:.15*wind)
   elbow.rotation.x+=.34*hit-.76*ward-.49*wind
  }
  sap.mat.emissiveColor.set(.44,.75,.21).scaleInPlace(.51+wind+ward+.68*pulse)
 }
}
