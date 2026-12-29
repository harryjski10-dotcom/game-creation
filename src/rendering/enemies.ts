import '@babylonjs/core/Meshes/instancedMesh'
import type { Scene } from '@babylonjs/core/scene'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 as V } from '@babylonjs/core/Maths/math.vector'
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'

export const kinds=['Hollowling','Barkbound','Thornstalker','Ruinboar','Blightwisp','Sporekeeper','Duskfang'] as const
export type Kind=typeof kinds[number]
type P=[number,number,number]
const gold=0xe4a34b,iron=0x586581,edge=0xbacadb,ink=0x121420,hide=0x633728,ivory=0xffe7b2
const sides=[-1,1]
const palette=new WeakMap<Scene,StandardMaterial>()
function paint(scene:Scene){
  const prior=palette.get(scene)
  if(prior)return prior
  const mat=new StandardMaterial('Eldergrove enamel',scene)
  const px=new Uint8Array(16*16*4)
  for(let i=0;i<256;i++){
    const r=(i*57+Math.floor(i/16)*23+i*i*3)%31
    const v=r<3?184:r<10?220:r>27?255:241
    px.set([v,v,v,255],4*i)
  }
  mat.diffuseTexture=RawTexture.CreateRGBATexture(px,16,16,scene,false,false,Texture.NEAREST_SAMPLINGMODE)
  mat.specularColor=new Color3(.045,.045,.05)
  mat.backFaceCulling=false
  palette.set(scene,mat)
  return mat
}
// Build a single indexed surface per articulated region, in local pivot space.
class Part {
  p:number[]=[]; n:number[]=[]; f:number[]=[]; c:number[]=[];uv:number[]=[]
  constructor(readonly joint:P=[0,0,0]){}
  point(v:V,n:V,col:number,u:number,w:number){
    this.p.push(v.x-this.joint[0],v.y-this.joint[1],v.z-this.joint[2])
    this.n.push(n.x,n.y,n.z);this.uv.push(u,w)
    this.c.push((col>>16)/255,((col>>8)&255)/255,(col&255)/255,1)
  }
  link(k:number,N:number){
    this.f.push(k-N-2,k-1,k,k-N-2,k,k-N-1)
  }
  // Elliptical shell rings, relative height, radii, optional centre shift.
  shell(col:number,x:number,y:number,z:number,rings:[number,number,number,number?,number?][],N=10){
    rings.forEach(([dy,rx,rz,dx=0,dz=0],j)=>{
      const a=rings[Math.max(0,j-1)]!,b=rings[Math.min(rings.length-1,j+1)]!
      for(let i=0;i<=N;i++){
        const t=i*2*Math.PI/N,s=Math.sin(t),c=Math.cos(t)
        const n=new V(s,(a[1]-b[1])/Math.max(.001,b[0]-a[0]),c).normalize()
        this.point(new V(x+dx+s*rx,y+dy,z+dz+c*rz),n,col,i/N,j/(rings.length-1))
        if(i&&j)this.link(this.p.length/3-1,N)
      }
    })
  }
  ball(col:number,x:number,y:number,z:number,w:number,h:number,d:number,N=8){
    this.shell(col,x,y,z,[[-h,0,0],[-h*.54,w*.84,d*.84],[0,w,d],[h*.64,w*.78,d*.78],[h,0,0]],N)
  }
  rod(col:number,a:P,b:P,r:number,end=r,N=6){
    const from=new V(...a),to=new V(...b),axis=to.subtract(from).normalize()
    const u=V.Cross(axis,Math.abs(axis.z)<.9?V.Forward():V.Up()).normalize(),v=V.Cross(axis,u)
    for(let j=0;j<2;j++)for(let i=0;i<=N;i++){
      const t=i*2*Math.PI/N,dir=u.scale(Math.cos(t)).add(v.scale(Math.sin(t)))
      this.point((j?to:from).add(dir.scale(j?end:r)),dir.add(axis.scale((r-end)/V.Distance(from,to))).normalize(),col,i/N,j)
      if(j&&i)this.link(this.p.length/3-1,N)
    }
    for(let i=1;i<N-1;i++){
      const k=this.p.length/3-N-1
      this.f.push(k,k+i,k+i+1,k-N-1,k-N+i,k-N+i-1)
    }
  }
  path(col:number,r:number,...pts:P[]){
    for(let i=1;i<pts.length;i++)this.rod(col,pts[i-1]!,pts[i]!,r)
  }
  mesh(name:string,scene:Scene){
    const m=new Mesh(name,scene),d=new VertexData()
    d.positions=this.p;d.indices=this.f;d.normals=this.n;d.colors=this.c;d.uvs=this.uv
    d.applyToMesh(m);m.material=paint(scene);m.position.set(...this.joint);m.isPickable=false
    return m
  }
}
function sculpt(k:Kind){
  const body=new Part(),parts:Record<string,Part>={body}
  const limb=(name:string,...p:P)=>parts[name]=new Part(p)
  function eyes(x:number,y:number,z:number,w:number,col:number){
    for(const s of sides){
      body.rod(ink,[s*(x-w*.7),y-.03,z],[s*(x+w*.7),y+.04,z-.025],w*.52,w*.67)
      body.rod(col,[s*(x-w*.56),y-.02,z+w*.48],[s*(x+w*.49),y+.025,z+w*.43],w*.21,w*.28)
    }
  }
  if(k==='Hollowling'){
    const green=0x87a43f
    body.shell(hide,0,0,0,[[.26,.24,.17],[.44,.16,.13],[.61,.23,.17],[.66,.13,.11]])
    body.rod(0x352733,[0,.37,0],[0,.45,0],.22,.21,10)
    body.ball(gold,0,.41,.21,.06,.055,.022)
    body.ball(green,0,.8,.065,.315,.256,.255,12)
    body.ball(0x6f8831,0,.686,.22,.21,.11,.15)
    body.ball(ink,0,.679,.349,.158,.025,.034)
    for(const s of sides){
      body.rod(green,[s*.234,.81,.07],[s*.56,1.01,-.08],.135,0)
      body.rod(0xbd7644,[s*.275,.83,.158],[s*.49,.964,.004],.069,0)
      body.rod(ivory,[s*.12,.65,.368],[s*.14,.735,.382],.027,0)
      const leg=limb('leg'+s,s*.115,.32,0)
      leg.rod(green,[s*.115,.34,0],[s*.17,.095,0],.086,.065)
      leg.ball(hide,s*.17,.077,.047,.101,.078,.156)
      const a=limb('arm'+s,s*.21,.59,0)
      a.rod(green,[s*.195,.59,0],[s*.34,.35,.19],.087,.066)
      a.ball(0x423044,s*.34,.35,.19,.088,.095,.096)
      if(s===1){
        a.rod(gold,[.23,.387,.225],[.48,.329,.207],.025)
        a.rod(edge,[.36,.37,.226],[.5,.69,.46],.08,0,4)
        a.rod(0x92543a,[.38,.41,.271],[.493,.668,.465],.035,0)
      }
    }
    eyes(.137,.839,.293,.105,0xffdf42)
    body.rod(green,[0,.85,.31],[0,.754,.415],.065,.032)
    body.shell(iron,0,.88,.035,[[0,.354,.306],[.092,.347,.3],[.215,.245,.221],[.274,0,0]],12)
    body.rod(0x919da1,[0,.887,.035],[0,.93,.035],.37,.367,12)
    body.rod(gold,[0,1.13,0],[0,1.23,-.021],.062,.025)
    for(let i=-2;i<=2;i++)body.ball(gold,.144*i,.91,.035+Math.sqrt(.37**2-(.144*i)**2),.021,.021,.021)
  }
  if(k==='Barkbound'){
    const bark=0x814933,moss=0x637f37,glow=0xffaa24
    body.shell(0x4a2d27,0,0,0,[[.62,.35,.32],[1.1,.48,.44],[1.78,.74,.46],[2.18,.58,.37],[2.25,.1,.12]])
    for(const s of sides){
      const leg=limb('leg'+s,s*.33,1,0)
      leg.rod(bark,[s*.32,1,0],[s*.48,.075,0],.21,.29,8)
      for(let j=-1;j<=1;j++)leg.rod(0x563325,[s*.48+j*.125,.41,.07],[s*.48+j*.21,.03,.43],.114,.059)
      const arm=limb('arm'+s,s*.7,1.9,0)
      arm.rod(0x513126,[s*.66,1.89,0],[s*1.02,1.22,0],.24,.18)
      arm.rod(bark,[s*1.02,1.34,.02],[s*1.05,.67,.23],.27,.335,8)
      for(let i=-1;i<=1;i++){
        arm.rod(0x543025,[s*1.05+.16*i,1.25,.21],[s*1.05+.20*i,.51,.43],.044,.11)
        arm.ball(moss,s*.75+i*.16,2.03,.075+.095*i,.31,.195,.37)
        body.rod(i===0?0x995836:bark,[s*(.25+i*.136),.78,.2],[s*(.36+i*.18),1.89,.28],.109,.153)
      }
      arm.rod(0x8da043,[s*.94,2.1,0],[s*1.15,2.43,-.06],.1,0)
      body.rod(0x583425,[s*.18,2.18,0],[s*.54,2.52,-.13],.14,.09)
      body.rod(bark,[s*.54,2.51,-.13],[s*.76,2.95,-.24],.102,.018)
      body.rod(bark,[s*.53,2.52,-.13],[s*.93,2.69,-.1],.064,.012)
      body.rod(0x9ab44c,[s*.68,2.76,-.18],[s*.48,2.97,-.16],.081,0,4)
      body.path(glow,.026,[0,1.46,.47],[s*.135,1.63,.504],[s*.24,1.69,.48])
    }
    body.ball(0x523027,0,2.09,.195,.408,.404,.313)
    body.ball(moss,0,2.396,.105,.44,.155,.35)
    eyes(.175,2.106,.482,.123,glow)
    body.rod(bark,[0,2.16,.495],[0,1.79,.56],.094,.026,4)
    body.path(glow,.036,[0,1.82,.485],[.079,1.62,.51],[-.05,1.38,.48],[.052,1.19,.456],[-.028,1.02,.43])
  }
  if(k==='Thornstalker'||k==='Duskfang'){
    const wolf=k==='Duskfang', cloth=wolf?0x4b3d70:0x376747,accent=wolf?0xe33965:0x9fbb4b
    const y=wolf?1.15:1.32
    body.shell(cloth,0,y,0,[[-.72,.304,.24],[-.43,.202,.16],[-.12,.305,.188],[.035,.16,.13]])
    body.rod(0x372837,[0,y-.51,0],[0,y-.417,0],.237,.226,10)
    body.ball(gold,0,y-.46,.218,.063,.066,.034)
    for(const s of sides){
      const leg=limb('leg'+s,s*.13,y-.52,0)
      leg.rod(ink,[s*.13,y-.54,0],[s*.2,.34,.086],.127,.087)
      leg.rod(wolf?iron:hide,[s*.2,.39,.085],[s*.235,.068,0],.106,.071)
      leg.ball(ink,s*.234,.075,.064,.11,.076,.17)
      const arm=limb('arm'+s,s*.265,y-.091,0)
      const hand:P=wolf?[s*.458,y-.59,.23]:s>0?[.44,y-.18,.385]:[-.205,y-.145,.348]
      arm.rod(cloth,[s*.25,y-.095,0],[s*.422,y-.355,.07],.112,.089)
      arm.rod(wolf?iron:hide,[s*.422,y-.355,.07],hand,.104,.072)
      arm.ball(ink,...hand,.079,.091,.086)
      arm.ball(wolf?iron:0x507b40,s*.303,y-.11,.016,.175,.116,.199)
      body.rod(wolf?0x352f57:0x234434,[s*.17,y-.12,-.079],[s*.43,y-.86,-.41],.192,.015)
      if(wolf){
        body.rod(iron,[s*.145,y+.27,.02],[s*.263,y+.59,-.021],.113,0,5)
        body.rod(0xb65476,[s*.172,y+.306,.075],[s*.245,y+.52,.025],.064,0,4)
        arm.rod(gold,[s*.415,y-.488,.25],[s*.55,y-.66,.29],.023)
        arm.rod(edge,hand,[s*.76,y-.27,.612],.075,0,4)
        arm.rod(0x625685,hand,[s*.692,y-.304,.56],.044,0,4)
        body.rod(0xa3a0b5,[s*.225,y+.18,.155],[s*.352,y-.055,.09],.11,0,5)
      }else{
        body.path(0x76502b,.034,[s*.18,y+.208,.084],[s*.37,y+.405,.008],[s*.445,y+.617,-.048])
        body.rod(accent,[s*.354,y+.38,.017],[s*.544,y+.48,.05],.057,0,4)
        if(s>0){
          const lo:P=[.40,.498,.319],hi:P=[.45,1.857,.305]
          arm.path(0xad7338,.032,lo,[.493,.72,.429],hand,[.515,1.631,.452],hi)
          arm.path(ivory,.006,lo,[-.205,y-.145,.348],hi)
          arm.rod(0xf5ca77,[-.205,y-.145,.355],[.676,1.129,.541],.013)
          arm.rod(accent,[.66,1.129,.54],[.782,1.124,.563],.05,0,4)
        }
      }
    }
    body.shell(wolf?0x595576:cloth,0,y,0,[[-.064,.26,.24],[.105,.325,.30],[.286,.277,.243],[.421,.162,.15,0,-.104],[.477,0,0,0,-.32]])
    body.ball(ink,0,y+.145,.19,.244,.21,.153)
    eyes(.115,y+.173,.319,.084,wolf?0xff345d:0xcaff4a)
    if(wolf){
      body.ball(0x968fa4,0,y+.057,.309,.134,.086,.127)
      body.ball(ink,0,y+.083,.408,.073,.044,.044)
      body.rod(0x8c2952,[0,y-.055,0],[0,y+.018,0],.31,.271,10)
      body.rod(0xa72950,[0,y-.032,-.23],[.34,y-.33,-.77],.115,.012,4)
      body.path(0x756582,.076,[0,y-.52,-.15],[.15,.55,-.45],[.282,.667,-.72])
    }else{
      for(let i=-1;i<=1;i++)body.rod(hide,[i*.082,y-.37,-.27],[i*.083-.26,y+.29,-.35],.021)
      body.rod(0x244431,[0,y-.06,0],[0,y+.017,0],.329,.267,10)
    }
    body.ball(accent,0,y-.125,.205,.061,.096,.039,5)
  }
  if(k==='Ruinboar'){
    body.ball(0x683636,0,.73,-.11,.49,.501,.864,12)
    for(let i=0;i<5;i++)body.rod(0x30232b,[0,1.04,.42-i*.22],[0,1.42-i*.056,.16-i*.243],.163,0,5)
    for(const s of sides){
      for(const j of sides){
        const leg=limb((j===1?'arm':'leg')+s,s*.269,.569,j*.47)
        leg.rod(0x603835,[s*.269,.61,j*.47],[s*.327,.13,j*.541],.142,.081)
        leg.rod(ink,[s*.33,.162,j*.54],[s*.34,0,j*.54+.02],.083,.127)
      }
      for(let j=0;j<3;j++){
        body.ball(iron,s*.32,.887,.204-j*.268,.217,.283,.221)
        body.ball(gold,s*.531,.89,.203-j*.268,.039,.039,.039)
      }
      body.rod(0x45232c,[s*.235,1,.55],[s*.477,1.348,.322],.143,0)
      body.rod(ivory,[s*.228,.501,.96],[s*.434,.52,1.096],.106,.073)
      body.rod(ivory,[s*.434,.52,1.096],[s*.519,.819,1.13],.078,0)
    }
    body.ball(0x743b34,0,.761,.687,.435,.412,.403,12)
    body.ball(iron,0,1,.716,.438,.264,.372)
    body.rod(gold,[0,1.24,.66],[0,.836,1.15],.088,.061,4)
    eyes(.231,.819,1.023,.099,0xff672e)
    body.ball(0xae6354,0,.624,1.111,.273,.145,.16)
    for(const s of sides)body.ball(ink,s*.119,.627,1.253,.047,.064,.022)
    body.path(0x4a3030,.038,[0,.926,-.856],[0,.939,-1.097],[.12,.999,-1.15],[.18,1.072,-1.018])
  }
  if(k==='Blightwisp'){
    const sea=0x1aa997,mint=0x70ffda
    body.shell(sea,0,0,0,[[.42,0,0,.054,-.142],[.64,.119,.096,-.056],[.82,.26,.209],[1.021,.294,.237],[1.16,.159,.132],[1.404,0,0,-.109,-.024]])
    body.ball(0x102e40,0,.927,.101,.212,.205,.169,10)
    eyes(.093,.94,.254,.063,0x96fff2)
    body.rod(mint,[0,.782,.18],[0,.51,.27],.073,0,4)
    for(const s of sides){
      const wing=limb('arm'+s,s*.176,.947,0)
      wing.rod(sea,[s*.149,.95,0],[s*.375,1.08,-.061],.072,.098,5)
      wing.rod(mint,[s*.358,1.038,-.066],[s*.512,1.299,-.167],.106,0,5)
      wing.rod(0x389fa7,[s*.198,.91,0],[s*.42,.684,-.115],.079,0,5)
      body.rod(mint,[s*.16,1.043,.129],[s*.2,1.277,.045],.062,0,4)
      body.ball(mint,s*.351,.609,-.037,.027,.052,.027,4)
    }
  }
  if(k==='Sporekeeper'){
    body.shell(0xd4b58a,0,0,0,[[.26,.24,.223],[.52,.476,.416],[.75,.476,.418],[.94,.35,.31],[1.22,.39,.324]])
    for(const s of sides){
      const leg=limb('leg'+s,s*.239,.39,0)
      leg.rod(0x957585,[s*.239,.448,0],[s*.296,.12,.078],.15,.118)
      leg.ball(0x68496c,s*.296,.105,.117,.168,.104,.211)
      const arm=limb('arm'+s,s*.375,.87,0)
      arm.rod(0xb79881,[s*.38,.864,.014],[s*.592,.56,.185],.145,.127)
      arm.ball(0x83568b,s*.594,.528,.19,.153,.157,.136)
      for(let j=0;j<3;j++)body.ball(0x8e6077,s*(.17+j*.064),.663+j*.051,.38-j*.041,.024,.032,.024)
    }
    eyes(.145,.99,.298,.091,0xffcb78)
    body.shell(0xf5c4ab,0,1.13,0,[[0,.316,.31],[.111,.797,.684],[.157,.82,.71]],16)
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10,u=Math.cos(a),v=Math.sin(a)
      body.rod(0xbb788a,[.34*u,1.13,.32*v],[.798*u,1.26,.699*v],.023,.035)
    }
    body.shell(0x9d458b,0,1.24,0,[[0,.822,.715],[.104,.854,.743],[.294,.675,.597],[.452,.347,.312],[.51,0,0]],16)
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6,r=j%2?.57:.723
      body.ball(j%2?0xffbcaa:0xe98caa,r*Math.cos(a),j%2?1.572:1.445,.88*r*Math.sin(a),.097,.064,.092)
    }
    body.ball(0xfed2af,0,1.718,0,.166,.049,.153)
  }
  return parts
}
type Template={parts:Record<string,Mesh>,root:TransformNode}
const banks=new WeakMap<Scene,Map<Kind,Template>>()
export function enemyRig(scene:Scene,k:Kind){
  let bank=banks.get(scene)
  if(!bank){bank=new Map();banks.set(scene,bank)}
  let model=bank.get(k)
  if(!model){
    const root=new TransformNode(k+' source',scene),parts:Record<string,Mesh>={}
    root.setEnabled(false)
    for(const [name,p] of Object.entries(sculpt(k))){
      const mesh=p.mesh(k+' '+name,scene)
      mesh.parent=root;parts[name]=mesh
    }
    model={root,parts};bank.set(k,model)
  }
  const root=new TransformNode(k,scene)
  const pieces=Object.entries(model.parts).map(([name,m])=>{
    const mesh=m.createInstance(k+' '+name)
    mesh.parent=root;mesh.isPickable=false
    return {mesh,name,sign:name.endsWith('-1')?-1:1}
  })
  function pose(t:number,walk=0,wind=0,strike=0){
    const beat=t*({Hollowling:13,Barkbound:4,Thornstalker:7,Ruinboar:10,Blightwisp:5,Sporekeeper:5,Duskfang:12})[k]
    const bob=k==='Blightwisp'?.103*Math.sin(beat*.75):.016*Math.sin(t*3)+.05*walk*Math.abs(Math.sin(beat))
    for(const {mesh,name,sign} of pieces){
      const body=name==='body',arm=name.startsWith('arm')
      mesh.position.y=model!.parts[name]!.position.y+bob
      mesh.rotation.x=body?0:Math.sin(beat)*sign*walk*(arm?-.49:.58)
      mesh.rotation.z=0
      if(body){
        mesh.position.y-=wind*(k==='Sporekeeper'?.24:.065)
        mesh.rotation.x=(k==='Ruinboar'?.24:.079)*wind-.04*strike
      }else if(arm){
        if(k==='Blightwisp')mesh.rotation.z=sign*(.35*Math.sin(beat)+wind-.72*strike)
        else if(k==='Barkbound')mesh.rotation.x+=-2.4*wind-.75*strike
        else if(k==='Duskfang')mesh.rotation.z=sign*(wind-.82*strike)
        else if(k==='Thornstalker')mesh.rotation.x=-.15*wind+.19*strike
        else if(k==='Sporekeeper')mesh.rotation.z=sign*(1.31*strike-.16*wind)
        else if(k==='Hollowling'&&sign>0)mesh.rotation.x+=-1.6*wind-.4*strike
      }
    }
  }
  return {root,pose}
}
