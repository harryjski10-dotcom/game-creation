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
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial'
import {registerSilhouette} from './outlines'
import { atlasUV, craftedSurface, surfaceForColor, linear, fastCrowdSurface } from './surfaces'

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
    const v=i%16===2&&r<19?165:r<3?190:r<10?225:r>27?255:241
    px.set([v,v,v,255],4*i)
  }
  mat.diffuseTexture=RawTexture.CreateRGBATexture(px,16,16,scene,false,false,Texture.NEAREST_SAMPLINGMODE)
  mat.specularColor=new Color3(.15,.16,.18)
  mat.specularPower=42
  mat.backFaceCulling=false
  palette.set(scene,mat)
  return mat
}
// The native V3 shapes keep their authoring palette; live batches share one PBR atlas.
const crowdPalette=new WeakMap<Scene,PBRMaterial>()
function crowdPaint(scene:Scene){
 const cached=crowdPalette.get(scene);if(cached)return cached
 const mat=craftedSurface(scene,'Horde crafted PBR atlas',true,true)
 mat.environmentIntensity=.83;mat.directIntensity=1.52
 crowdPalette.set(scene,mat);return mat
}
type CrowdChart={mesh:Mesh,raw:Float32Array,physical:Float32Array}
const crowdCharts=new WeakMap<Scene,{fast:boolean,charts:CrowdChart[]}>()
export function crowdDetail(scene:Scene,count:number){
 const state=crowdCharts.get(scene);if(!state)return
 // Hysteresis prevents recompiling shaders as a horde crosses the boundary.
 const dense=state.fast?count>=72:count>=96
 if(dense===state.fast)return
 state.fast=dense
 const mat=dense?fastCrowdSurface(scene):crowdPaint(scene)
 for(const chart of state.charts){
  chart.mesh.material=mat
  chart.mesh.setVerticesData('color',dense?chart.raw:chart.physical,false,4)
 }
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
  shell(col:number,x:number,y:number,z:number,rings:[number,number,number,number?,number?][],N=12){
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
  ball(col:number,x:number,y:number,z:number,w:number,h:number,d:number,N=10){
    this.shell(col,x,y,z,[[-h,0,0],[-h*.78,w*.60,d*.60],[-h*.40,w*.91,d*.91],[0,w,d],[h*.44,w*.90,d*.90],[h*.78,w*.57,d*.57],[h,0,0]],N)
  }
  // Folded plates with an offset ridge and tapered lower edge.
  plate(col:number,x:number,y:number,z:number,w:number,h:number,d:number,lean=0){
    this.shell(col,x,y,z,[[-h,0,0,lean,d*.45],[-h*.14,w*.86,d,lean*.45],
      [h*.54,w,d*.77],[h*.72,w*.94,d*.66],[h,0,0,0,-d*.33]],6)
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
  mesh(name:string,scene:Scene,forCrowd=false){
    const m=new Mesh(name,scene),d=new VertexData()
    d.positions=this.p;d.indices=this.f;d.normals=this.n;d.colors=this.c;d.uvs=this.uv
    if(forCrowd){
      const clean:number[]=[]
      // Remove collapsed tips and orient surfaces against the original authored normals.
      // Babylon left-handed normals use clockwise front-face winding.
      for(let i=0;i<this.f.length;i+=3){
       const a=this.f[i]!,b=this.f[i+1]!,c=this.f[i+2]!,A=a*3,B=b*3,C=c*3
       const ux=this.p[B]!-this.p[A]!,uy=this.p[B+1]!-this.p[A+1]!,uz=this.p[B+2]!-this.p[A+2]!
       const vx=this.p[C]!-this.p[A]!,vy=this.p[C+1]!-this.p[A+1]!,vz=this.p[C+2]!-this.p[A+2]!
       const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
       if(x*x+y*y+z*z<1e-14)continue
       const dot=x*(this.n[A]!+this.n[B]!+this.n[C]!)+y*(this.n[A+1]!+this.n[B+1]!+this.n[C+1]!)+z*(this.n[A+2]!+this.n[B+2]!+this.n[C+2]!)
       if(dot>1e-9)clean.push(a,c,b);else clean.push(a,b,c)
      }
      d.indices=clean
      d.colors=this.c.map((v,i)=>i%4===3?v:linear(v))
      const uv:number[]=[]
      for(let i=0;i<this.uv.length;i+=2){
       const j=i*2,tile=surfaceForColor(this.c[j]!,this.c[j+1]!,this.c[j+2]!)
       uv.push(...atlasUV(tile,this.uv[i]!,this.uv[i+1]!))
      }
      d.uvs=uv
    }
    d.applyToMesh(m);m.material=forCrowd?crowdPaint(scene):paint(scene);m.position.set(...this.joint);m.isPickable=false
    if(forCrowd){
      let state=crowdCharts.get(scene)
      if(!state){state={fast:false,charts:[]};crowdCharts.set(scene,state)}
      const raw=new Float32Array(this.c),physical=new Float32Array(this.c.map((v,i)=>i%4===3?v:linear(v)))
      state.charts.push({mesh:m,raw,physical})
      if(state.fast){m.material=fastCrowdSurface(scene);m.setVerticesData('color',raw,false,4)}
    }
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
    body.shell(green,0,.805,.061,[[-.178,.091,.095,.0,.026],[-.125,.158,.145,.0,.018],[-.043,.237,.205],[.071,.234,.218],[.144,.198,.185],[.195,.111,.12],[.213,.026,.038]],16)
    body.shell(0x728638,0,.687,.178,[[-.088,.078,.067],[ -.049,.131,.103],[.036,.168,.114],[.097,.141,.092]],12)
    body.rod(green,[0,.827,.313],[0,.713,.425],.058,.016,4)
    body.ball(ink,0,.679,.349,.158,.025,.034)
    for(const s of sides){
      body.rod(green,[s*.211,.81,.07],[s*.475,1.01,-.08],.10,0)
      body.rod(0xbd7644,[s*.23,.83,.133],[s*.421,.964,.004],.049,0)
      body.rod(ivory,[s*.12,.65,.368],[s*.14,.735,.382],.027,0)
      const leg=limb('leg'+s,s*.115,.32,0)
      leg.rod(green,[s*.115,.34,0],[s*.17,.095,0],.086,.065)
      leg.shell(hide,s*.17,0,.045,[[0,.091,.146,0,.046],[.045,.103,.17,0,.048],[.091,.076,.089],[.118,.069,.076]],8)
      leg.rod(0x493132,[s*.16,.096,.015],[s*.158,.139,.018],.081,.086,8)
      const a=limb('arm'+s,s*.21,.59,0)
      body.rod(hide,[s*.107,.546,0],[s*.218,.572,0],.106,.089)
      a.rod(hide,[s*.177,.599,0],[s*.281,.511,.037],.099,.102)
      a.rod(green,[s*.252,.54,.021],[s*.309,.398,.08],.082,.07)
      a.rod(green,[s*.301,.421,.069],[s*.34,.35,.19],.076,.061)
      a.rod(0x493132,[s*.312,.396,.105],[s*.335,.356,.169],.079,.074)
      leg.rod(0x493132,[s*.11,.332,0],[s*.135,.246,0],.099,.092)
      a.ball(0x423044,s*.34,.35,.19,.088,.095,.096)
      if(s===1){
        a.rod(gold,[.23,.387,.225],[.48,.329,.207],.025)
        a.rod(edge,[.36,.37,.226],[.5,.69,.46],.08,0,4)
        a.rod(0x92543a,[.38,.41,.271],[.493,.668,.465],.035,0)
      }
    }
    eyes(.113,.835,.269,.068,0xe4c66a)
    body.rod(green,[0,.85,.31],[0,.754,.415],.065,.032)
    body.shell(iron,0,.88,.035,[[0,.259,.236],[.062,.255,.225],[.134,.223,.198],[.196,.152,.151,.028,-.02],[.282,0,0,.082,-.059]],16)
    body.rod(edge,[0,.912,.335],[.108,1.18,-.011],.026,.012,4)
    for(const s of sides){
      body.plate(iron,s*.243,.816,.142,.079,.126,.084,-s*.026)
      body.rod(hide,[s*.16,.553,.128],[s*.052,.43,.178],.029,.024)
    }
    body.rod(0x919da1,[0,.887,.035],[0,.93,.035],.278,.272,16)
    body.rod(gold,[.084,1.124,0],[.148,1.252,-.058],.062,.012)
    for(let i=-2;i<=2;i++)body.ball(gold,.105*i,.91,.035+Math.sqrt(.278**2-(.105*i)**2),.013,.013,.013)
  }
  if(k==='Barkbound'){
    const bark=0x814933,moss=0x637f37,glow=0xffaa24
    body.shell(0x4a2d27,0,0,0,[[.62,.35,.32],[1.1,.48,.44],[1.78,.74,.46],[2.18,.58,.37],[2.25,.1,.12]])
    for(const s of sides){
      const leg=limb('leg'+s,s*.33,1,0)
      leg.rod(bark,[s*.32,1,0],[s*.454,.536,.1],.207,.14)
      leg.rod(0x563325,[s*.454,.56,.1],[s*.48,.075,0],.158,.22)
      leg.plate(bark,s*.456,.507,.193,.211,.291,.112)
      for(let j=-1;j<=1;j++)leg.rod(0x563325,[s*.48+j*.125,.41,.07],[s*.48+j*.21,.03,.43],.114,.059)
      const arm=limb('arm'+s,s*.7,1.9,0)
      body.rod(0x513126,[s*.389,1.866,0],[s*.724,1.872,0],.316,.252)
      arm.plate(bark,s*.806,1.698,.101,.205,.389,.166,s*.15)
      arm.rod(0x613525,[s*.939,1.48,.011],[s*1.024,1.208,.073],.212,.226)
      leg.plate(0x603827,s*.324,.906,.138,.203,.322,.135,s*.124)
      arm.rod(0x513126,[s*.66,1.89,0],[s*1.02,1.22,0],.24,.18)
      arm.rod(bark,[s*1.02,1.34,.02],[s*1.05,.67,.23],.217,.233,7)
      for(let i=-1;i<=1;i++){
        arm.rod(0x543025,[s*1.05+.16*i,1.25,.21],[s*1.05+.20*i,.57,.43],.044,.097)
        arm.plate(i===0?moss:0x526d32,s*(.716+i*.18),2.05-.071*i,.07+.065*i,.267,.31-.055*i,.301,s*.151)
        arm.rod(0x422721,[s*1.05+.20*i,.61,.426],[s*1.035+.227*i,.415+.041*i,.539],.094,.026,5)
        arm.plate(i===0?0xa0643d:bark,s*(1.014+.132*i),1.05,.315,.125,.362,.096,s*.051)
        body.rod(i===0?0x995836:bark,[s*(.25+i*.136),.78,.2],[s*(.36+i*.18),1.89,.28],.109,.153)
      }
      arm.rod(0x8da043,[s*.94,2.1,0],[s*1.15,2.43,-.06],.1,0)
      body.rod(0x583425,[s*.18,2.18,0],[s*.54,2.52,-.13],.14,.09)
      body.rod(bark,[s*.54,2.51,-.13],[s*.76,2.95,-.24],.102,.018)
      body.rod(bark,[s*.53,2.52,-.13],[s*.93,2.69,-.1],.064,.012)
      body.rod(0x9ab44c,[s*.68,2.76,-.18],[s*.48,2.97,-.16],.081,0,4)
      body.path(glow,.026,[0,1.46,.47],[s*.135,1.63,.504],[s*.24,1.69,.48])
    }
    body.plate(0x523027,0,2.09,.195,.403,.427,.317)
    for(const s of sides){
      body.plate(moss,s*.145,2.375,.135,.271,.185,.299,s*.14)
      body.rod(bark,[s*.066,2.175,.5],[s*.397,2.292,.357],.064,.105,5)
      body.plate(bark,s*.228,1.981,.406,.113,.25,.057,-s*.112)
    }
    eyes(.175,2.106,.482,.123,glow)
    body.rod(bark,[0,2.16,.495],[0,1.79,.56],.094,.026,4)
    body.path(glow,.036,[0,1.82,.485],[.079,1.62,.51],[-.05,1.38,.48],[.052,1.19,.456],[-.028,1.02,.43])
  }
  if(k==='Thornstalker'||k==='Duskfang'){
    const wolf=k==='Duskfang', cloth=wolf?0x4b3d70:0x376747,accent=wolf?0xe33965:0x9fbb4b
    const y=wolf?1.15:1.32
    // Bow, string and hands share the same grip and cheek anchor in bind pose.
    const grip:P=[.86,y-.071,.365], nock:P=[.034,y+.021,.365]
    const headStart=body.p.length
    if(!wolf)for(const s of sides){
      body.path(0x76502b,.034,[s*.18,y+.208,.084],[s*.37,y+.405,.008],[s*.445,y+.617,-.048])
      body.rod(accent,[s*.354,y+.38,.017],[s*.544,y+.48,.05],.057,0,4)
    }
    body.shell(wolf?0x595576:cloth,0,y,0,[[-.064,.26,.24],[.105,.273,.26],[.286,.259,.235],[.409,.143,.143,0,-.15],[.538,0,0,0,-.452]])
    body.plate(ink,0,y+.14,.192,.245,.213,.158)
    for(const s of sides){
      body.rod(wolf?0x736d8b:0x57844b,[0,y+.25,.338],[s*.227,y+.311,.164],.033,.069,5)
      body.plate(wolf?0x68617d:cloth,s*.219,y+.125,.175,.082,.218,.096,s*.048)
    }
    eyes(.115,y+.173,.319,.084,wolf?0xff345d:0xcaff4a)
    if(!wolf){
      const c=Math.cos(.99),sn=Math.sin(.99)
      for(const values of [body.p,body.n])for(let i=headStart;i<values.length;i+=3){
        const x=values[i]!,z=values[i+2]!
        values[i]=c*x+sn*z;values[i+2]=c*z-sn*x
      }
    }
    body.shell(cloth,0,y,0,[[-.606,.251,.185],[-.425,.168,.135],[-.154,.287,.177],[.035,.16,.13]])
    for(const s of sides){
      body.plate(wolf?0x393556:0x285541,s*.137,y-.607,.118,.146,.224,.071,s*.074)
      body.plate(wolf?iron:0x567943,s*.111,y-.222,.124,.14,.176,.089,-s*.079)
      body.rod(wolf?edge:gold,[s*.224,y-.137,.161],[0,y-.319,.205],.014,.009,4)
    }
    body.rod(0x372837,[0,y-.51,0],[0,y-.417,0],.237,.226,10)
    body.ball(gold,0,y-.46,.218,.063,.066,.034)
    for(const s of sides){
      const leg=limb('leg'+s,s*.13,y-.52,0)
      leg.rod(ink,[s*.13,y-.54,0],[s*.2,.34,.086],.127,.087)
      leg.rod(wolf?iron:hide,[s*.2,.39,.085],[s*.235,.068,0],.106,.071)
      leg.plate(wolf?0x797e99:0x96734b,s*.2,.345,.157,.101,.132,.059)
      leg.shell(ink,s*.234,0,.042,[[0,.096,.141,0,.055],[.048,.102,.17,0,.056],[.124,.073,.082,0,-.017]])
      const arm=limb('arm'+s,s*.265,y-.091,0)
      const hand:P=wolf?[s*.458,y-.59,.23]:s>0?grip:nock
      const elbow:P=wolf?[s*.416,y-.346,.067]:s>0?[.566,y-.105,.204]:[-.409,y+.033,.277]
      body.rod(cloth,[s*.129,y-.141,0],[s*.277,y-.103,0],.144,.12)
      arm.rod(cloth,[s*.214,y-.111,0],elbow,.125,.084)
      arm.ball(cloth,...elbow,.091,.094,.092,6)
      arm.rod(wolf?iron:hide,elbow,hand,.1,.062)
      const wrist:P=[hand[0]*.68+elbow[0]*.32,hand[1]*.68+elbow[1]*.32,hand[2]*.68+elbow[2]*.32]
      arm.rod(wolf?0x393556:0x422626,wrist,hand,.084,.066)
      arm.ball(ink,...hand,.078,.076,.075)
      if(!wolf)for(const h of [-.038,0,.038]){
        arm.rod(0x533b32,[hand[0]-.03,hand[1]+h,hand[2]+.054],[hand[0]+.043,hand[1]+h,hand[2]+.049],.019,.015)
      }
      arm.plate(wolf?iron:0x507b40,s*.303,y-.113,.016,.155,.164,.174,s*.092)
      arm.plate(wolf?0x7c809f:0x729145,s*.299,y-.072,.064,.139,.122,.165,s*.111)
      body.rod(wolf?0x352f57:0x234434,[s*.17,y-.12,-.079],[s*.43,y-.86,-.41],.192,.015)
      if(wolf){
        body.rod(iron,[s*.145,y+.27,.02],[s*.263,y+.59,-.021],.113,0,5)
        body.rod(0xb65476,[s*.172,y+.306,.075],[s*.245,y+.52,.025],.064,0,4)
        arm.rod(gold,[s*.415,y-.488,.25],[s*.55,y-.66,.29],.023)
        arm.rod(edge,hand,[s*.76,y-.27,.612],.075,0,4)
        arm.rod(0x625685,hand,[s*.692,y-.304,.56],.044,0,4)
        body.rod(0xa3a0b5,[s*.225,y+.18,.155],[s*.352,y-.055,.09],.11,0,5)
      }else if(s>0){
        const lo:P=[.706,.583,.365],hi:P=[.706,1.969,.365]
        arm.path(0xb47b42,.029,lo,[.783,.707,.365],[.907,.968,.365],grip,[.907,1.562,.365],[.783,1.845,.365],hi)
        arm.rod(hide,[.875,1.146,.365],[.877,1.368,.365],.041)
        arm.path(ivory,.007,lo,nock,hi)
        arm.rod(0xf5ca77,nock,[1.067,nock[1],.409],.012)
        arm.rod(accent,[1.043,nock[1],.408],[1.161,nock[1],.414],.047,0,4)
      }
    }
    if(wolf){
      body.plate(0x968fa4,0,y+.057,.316,.126,.092,.146)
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
    body.shell(0x683636,0,0,0,[[.34,.216,.465],[.625,.407,.867,0,-.11],[.99,.45,.783,0,-.032],[1.256,.134,.53,0,.076],[1.28,0,0]],8)
    for(let i=0;i<5;i++)body.rod(0x30232b,[0,1.04,.42-i*.22],[0,1.42-i*.056,.16-i*.243],.163,0,5)
    for(const s of sides){
      for(const j of sides){
        const leg=limb((j===1?'arm':'leg')+s,s*.269,.569,j*.47)
        leg.shell(0x673533,s*.266,.569,j*.47,[[-.206,.108,.122,s*.039],[-.035,.161,.167],[.148,.168,.184],[.286,.072,.083,-s*.068]],8)
        leg.rod(0x603835,[s*.269,.61,j*.47],[s*.327,.13,j*.541],.142,.081)
        leg.rod(ink,[s*.33,.162,j*.54],[s*.34,0,j*.54+.02],.083,.127)
      }
      for(let j=0;j<3;j++){
        body.plate(j===1?0x404a62:iron,s*(.393-.016*j),.886+.032*j,.204-j*.268,.17,.339-.037*j,.211,s*.073)
        body.rod(edge,[s*.499,.975,.319-j*.268],[s*.519,.764,.205-j*.268],.018,.01,4)
        body.ball(gold,s*.531,.89,.203-j*.268,.039,.039,.039)
      }
      body.rod(0x45232c,[s*.235,1,.55],[s*.477,1.348,.322],.143,0)
      body.rod(ivory,[s*.228,.501,.96],[s*.434,.52,1.096],.106,.073)
      body.rod(ivory,[s*.434,.52,1.096],[s*.519,.819,1.13],.078,0)
    }
    body.plate(0x743b34,0,.761,.69,.43,.429,.402)
    body.shell(iron,0,.9,.713,[[0,.334,.366],[.084,.421,.345],[.272,.244,.19,0,-.115],[.371,0,0,0,-.218]],8)
    for(const s of sides)body.rod(iron,[0,.934,1.062],[s*.413,1.049,.781],.06,.083,4)
    body.rod(gold,[0,1.24,.66],[0,.836,1.15],.088,.061,4)
    eyes(.231,.819,1.023,.099,0xff672e)
    body.plate(0xae6354,0,.624,1.111,.232,.162,.162)
    for(const s of sides)body.ball(ink,s*.119,.627,1.253,.047,.064,.022)
    body.path(0x4a3030,.038,[0,.926,-.856],[0,.939,-1.097],[.12,.999,-1.15],[.18,1.072,-1.018])
  }
  if(k==='Blightwisp'){
    const sea=0x1aa997,mint=0x70ffda
    body.shell(sea,0,0,0,[[.42,0,0,.054,-.142],[.64,.119,.096,-.056],[.82,.192,.17],[1.021,.249,.204],[1.16,.124,.109],[1.471,0,0,-.155,-.024]],6)
    body.plate(0x102e40,0,.927,.101,.214,.239,.173)
    for(const s of sides){
      body.rod(sea,[s*.18,.875,.154],[s*.108,.348,-.111],.071,0,4)
      body.rod(mint,[s*.178,.893,.214],[s*.079,.738,.175],.025,0,4)
    }
    eyes(.093,.94,.254,.063,0x96fff2)
    body.rod(mint,[0,.782,.18],[0,.51,.27],.073,0,4)
    for(const s of sides){
      const wing=limb('arm'+s,s*.176,.947,0)
      body.plate(0x167e7b,s*.163,.956,.051,.109,.137,.113,s*.05)
      wing.rod(sea,[s*.149,.95,0],[s*.375,1.08,-.061],.072,.098,5)
      wing.rod(mint,[s*.358,1.038,-.066],[s*.512,1.299,-.167],.106,0,5)
      wing.rod(0x389fa7,[s*.198,.91,0],[s*.42,.684,-.115],.079,0,5)
      body.rod(mint,[s*.16,1.043,.129],[s*.2,1.277,.045],.062,0,4)
      body.ball(mint,s*.351,.609,-.037,.027,.052,.027,4)
    }
  }
  if(k==='Sporekeeper'){
    body.shell(0xd4b58a,0,0,0,[[.33,.296,.242],[.57,.272,.225],[.78,.343,.303],[.94,.315,.279],[1.22,.353,.312]],8)
    for(const s of sides){
      const leg=limb('leg'+s,s*.239,.39,0)
      leg.rod(0x957585,[s*.239,.448,0],[s*.296,.12,.078],.15,.118)
      leg.shell(0x68496c,s*.296,0,.088,[[0,.12,.162,0,.042],[.052,.136,.197,0,.055],[.122,.116,.124],[.166,.119,.115]],8)
      body.plate(0xb38678,s*.213,.575,.177,.121,.263,.126,s*.073)
      body.plate(0x774166,s*.314,.854,.047,.175,.169,.201,s*.152)
      const arm=limb('arm'+s,s*.375,.87,0)
      body.rod(0xb79881,[s*.212,.805,0],[s*.386,.847,.013],.151,.134)
      leg.rod(0xb79881,[s*.153,.493,0],[s*.251,.347,.032],.151,.145)
      arm.rod(0xb79881,[s*.38,.864,.014],[s*.592,.56,.185],.145,.127)
      arm.rod(0x774166,[s*.535,.641,.14],[s*.591,.559,.185],.135,.12)
      arm.plate(0x83568b,s*.594,.528,.19,.118,.149,.13,s*.039)
      for(let j=0;j<3;j++)body.ball(0x8e6077,s*(.17+j*.064),.663+j*.051,.262-j*.045,.024,.032,.024)
    }
    eyes(.145,.99,.298,.091,0xffcb78)
    body.shell(0xf5c4ab,0,1.13,0,[[0,.316,.31],[.111,.797,.684],[.157,.82,.71]],16)
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10,u=Math.cos(a),v=Math.sin(a)
      body.rod(0xbb788a,[.34*u,1.13,.32*v],[.798*u,1.26,.699*v],.023,.035)
    }
    body.shell(0x9d458b,0,1.24,0,[[0,.822,.715],[.068,.869,.748],[.23,.564,.504,-.072],[.438,.25,.216,-.152],[.606,0,0,-.297,-.062]],10)
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6,r=j%2?.462:.703
      body.ball(j%2?0xffbcaa:0xe98caa,r*Math.cos(a)-(j%2?.1:.04),j%2?1.537:1.397,.88*r*Math.sin(a),.097,.064,.092)
    }
    body.plate(0xfed2af,-.23,1.776,-.026,.105,.071,.104)
    for(let j=0;j<10;j++){
      const t=j*Math.PI/5
      body.plate(j%2?0x782f62:0x893878,.747*Math.sin(t),1.264,.65*Math.cos(t),.122,.09+.044*(j%3),.102)
    }
  }
  // Reshape in bind space so knees, wrists and weapons stay attached.
  const [width,hip,lift,upper]={
    Hollowling:[.81,.34,.144,.925], Barkbound:[.91,.91,.187,.968],
    Thornstalker:[.886,.82,.104,1], Ruinboar:[.91,.51,.103,.94],
    Blightwisp:[.91,.42,0,1], Sporekeeper:[.91,.41,.117,.945],
    Duskfang:[.87,.65,.159,.975]
  }[k] as [number,number,number,number]
  const height=(v:number)=>v+lift*Math.min(1,v/hip)+(upper-1)*Math.max(0,v-hip)
  for(const part of Object.values(parts)){
    const y=part.joint[1]
    part.joint[0]*=width
    part.joint[1]=height(y)
    for(let j=0;j<part.p.length;j+=3){
      part.p[j]=part.p[j]!*width
      const originalY=part.p[j+1]!+y
      part.p[j+1]=height(originalY)-part.joint[1]
      const slope=originalY<hip?1+lift/hip:upper
      const nx=part.n[j]!/width,ny=part.n[j+1]!/slope,nz=part.n[j+2]!
      const len=Math.hypot(nx,ny,nz)||1
      part.n[j]=nx/len;part.n[j+1]=ny/len;part.n[j+2]=nz/len
    }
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
      const mesh=p.mesh(k+' '+name,scene,true);registerSilhouette(scene,mesh,'enemy')
      mesh.parent=root;parts[name]=mesh
    }
    model={root,parts};bank.set(k,model)
  }
  const root=new TransformNode(k,scene)
  const pieces=Object.entries(model.parts).map(([name,m])=>{
    const mesh=m.createInstance(k+' '+name)
    mesh.parent=root;mesh.isPickable=false
    return {mesh,name}
  })
  const poseState={y:0,x:0,z:0}
  function pose(t:number,walk=0,wind=0,strike=0){
    for(const {mesh,name} of pieces){
      limbPose(k,name,t,walk,wind,strike,poseState)
      mesh.position.y=model!.parts[name]!.position.y+poseState.y
      mesh.rotation.x=poseState.x;mesh.rotation.z=poseState.z
    }
  }
  return {root,pose}
}
// Shared native and batched rig pose. No skeletal or asset substitution.
type PoseState={y:number,x:number,z:number}
const stride={Hollowling:13,Barkbound:4,Thornstalker:7,Ruinboar:10,Blightwisp:5,Sporekeeper:5,Duskfang:12}
export function limbPose(k:Kind,name:string,t:number,walk:number,wind:number,strike:number,result:PoseState){
  const beat=t*stride[k],body=name==='body',arm=name.startsWith('arm'),sign=name.endsWith('-1')?-1:1
  const step=Math.sin(beat),strideWeight=walk*(1-.62*wind)*(1-.35*strike)
  const bob=k==='Blightwisp'?.103*Math.sin(beat*.75):.016*Math.sin(t*3)+.045*strideWeight*Math.abs(step)
  result.y=bob-wind*(k==='Sporekeeper'?.12:.035)
  result.x=body?-.11*wind+.23*strike:step*sign*strideWeight*(arm?-.49:.58)
  result.z=body?.05*strideWeight*step:0
  if(!arm)return
  if(k==='Blightwisp')result.z=sign*(.35*Math.sin(beat)+wind-.72*strike)
  else if(k==='Barkbound')result.x+=-2.4*wind-.75*strike
  else if(k==='Duskfang')result.z=sign*(wind-.82*strike)
  else if(k==='Thornstalker')result.x=-.55*wind+.24*strike
  else if(k==='Sporekeeper')result.z=sign*(1.31*strike-.16*wind)
  else if(k==='Hollowling'&&sign>0)result.x+=-1.6*wind-.4*strike
}
export function crowdParts(scene:Scene,k:Kind){
  return Object.entries(sculpt(k)).map(([name,part])=>{
    const mesh=part.mesh(k+' batch '+name,scene,true),pivot=mesh.position.clone();registerSilhouette(scene,mesh,'enemy')
    mesh.position.setAll(0);mesh.freezeWorldMatrix()
    return {name,mesh,pivot}
  })
}
