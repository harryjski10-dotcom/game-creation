import type {Scene} from '@babylonjs/core/scene'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Color3} from '@babylonjs/core/Maths/math.color'
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode'
import type {Combat} from '../gameplay/combat'
import {groundImpact} from './ground-impact'
type P=[number,number,number]
type RGBA=[number,number,number,number]
const TAU=Math.PI*2,MAX_QUADS=1152
/** One bounded dynamic mesh for all gameplay effects. No per-hit materials,
 * shadow casters, emitters or temporary scene objects. */
export function combatView(scene:Scene){
 const mesh=new Mesh('Batched combat effects',scene),data=new VertexData()
 const pos=new Float32Array(MAX_QUADS*12),colors=new Float32Array(MAX_QUADS*16),indices=new Uint16Array(MAX_QUADS*6)
 for(let i=0;i<MAX_QUADS;i++){const j=i*4;indices.set([j,j+1,j+2,j,j+2,j+3],i*6)}
 data.positions=pos;data.colors=colors;data.indices=indices;data.applyToMesh(mesh,true)
 const mat=new StandardMaterial('Arcane combat light',scene);mat.disableLighting=true;mat.emissiveColor=Color3.White();mat.backFaceCulling=false;mat.disableDepthWrite=true;mat.alpha=1
 mesh.material=mat;mesh.hasVertexAlpha=true;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;mesh.setEnabled(false)
 let n=0
 function quad(a:P,b:P,c:P,d:P,col:RGBA,vertices?:readonly RGBA[]){
  if(n>=MAX_QUADS)return
  const k=n*12,j=n*16
  pos.set(a,k);pos.set(b,k+3);pos.set(c,k+6);pos.set(d,k+9)
  for(let i=0;i<4;i++)colors.set(vertices?.[i]??col,j+i*4)
  n++
 }
 function ring(x:number,y:number,z:number,r:number,width:number,col:RGBA,angle=0,arc=TAU,steps=26,floor?:(x:number,z:number)=>number){
  const point=(a:number,radius:number):P=>{const xx=x+Math.sin(a)*radius,zz=z+Math.cos(a)*radius;return [xx,floor?floor(xx,zz)+.105:y,zz]}
  for(let i=0;i<steps;i++){
   const a=angle+i*arc/steps,b=angle+(i+1)*arc/steps
   quad(point(a,Math.max(.01,r-width)),point(a,r),point(b,r),point(b,Math.max(.01,r-width)),col)
  }
 }
 // Selection-only Ashen Seal. No simulation time, combat action or save event.
 let reduce=false,sealTime=1
 const tracks:{x:number,y:number,z:number,t:number}[]=[]
 return {
  configure(reduced:boolean){reduce=reduced;if(reduced)sealTime=1},
  reveal(){if(!reduce)sealTime=0},
  cancelReveal(){sealTime=1},
  render(c:Combat,floor:(x:number,z:number)=>number,offset:number,player:{x:number,y:number,z:number},dt:number,sockets?:TransformNode[]){
  mesh.position.x=offset;
  n=0
  // Persistent hazards and projectiles are drawn before decorative particles
  // so important signals cannot be dropped as a result of the cosmetic cap.
  for(const h of c.hazards){
   const alpha=Math.min(1,h.life*2)
   if(!reduce)for(let j=0;j<12;j++){
    const q=j*2.4+c.elapsed*.5,t=(c.elapsed*.78+j/12)%1,r=h.radius*(j%4+1)*.18
    const x=h.x+Math.sin(q)*r,y=h.y+.6*t,z=h.z+Math.cos(q)*r,w=.15+.35*t
    quad([x-w,y,z],[x,y+w,z],[x+w,y,z],[x,y-w,z],[.62,.38,.84,.28*alpha*(1-t)])
    ring(x,y,z,w*.18,.017,[.81,.66,1,.6*(1-t)],0,TAU,8)
   }
   ring(h.x,h.y,h.z,h.radius,h.radius*.9,[.42,.23,.63,.16*alpha],0,TAU,22,floor)
   ring(h.x,h.y,h.z,h.radius,.12,[.76,.50,.98,.79*alpha],0,TAU,26,floor)
  }
  if(c.character!=='Frostweaver'||reduce||!c.elapsed)tracks.length=0
  else{
   const last=tracks.at(-1)
   if(last&&Math.hypot(last.x-player.x,last.z-player.z)>4)tracks.length=0
   if(player.y-floor(player.x,player.z)<.13&&(!last||Math.hypot(last.x-player.x,last.z-player.z)>.18))
    tracks.push({x:player.x,y:player.y+.045,z:player.z,t:c.elapsed})
   while(tracks.length>28||tracks.length&&c.elapsed-tracks[0]!.t>.6)tracks.shift()
   for(let i=1;i<tracks.length;i++){
    const a=tracks[i-1]!,b=tracks[i]!,yaw=Math.atan2(b.x-a.x,b.z-a.z),f=1-(c.elapsed-a.t)/.6
    for(const side of [-1,1]){
     const at=(q:typeof a,d:number):P=>[q.x+Math.cos(yaw)*d,q.y,q.z-Math.sin(yaw)*d]
     const d=side*(.14+.06*Math.sin(a.t*11))
     quad(at(a,d-.032),at(b,d-.032),at(b,d+.032),at(a,d+.032),[.61,.9,1,.85*f])
     const [x,y,z]=at(a,d+side*.07)
     quad([x-.022,y,z],[x,y+.16*(1-f),z],[x+.03,y,z],[x,y,z+.05],[.81,1,1,.74*f])
    }
   }
  }
  const sig=c.signature
  if(!reduce&&c.character==='Runegolem'&&sig.pulses&&sig.time>0){
   for(let j=0;j<6;j++)ring(player.x,player.y+j*.31,player.z,.6,.042,[.2,.68,1,.7],j+c.elapsed*7,2.3,14)
  }
  for(const zone of sig.zones){
   const {x,y,z}=zone.at,fire=zone.kind==='fire',s=zone.life
   for(let i=0;i<10;i++){
    const q=i*2.4,d=i*.14,h=(.25+.21*Math.sin(i+s*12))*Math.min(1,s*5),u=x+Math.cos(q)*d,v=z+Math.sin(q)*d
    quad([u-.13,y+.06,v],[u+.12,y+.06,v],[u+.11,y+h,v+.15],[u+.07,y+h*.8,v+.1],fire?[1,.46,.07,.86]:[.26,.77,1,.82])
   }
  }
  for(const a of sig.converts){
   const x=a.motion.x,z=a.motion.z,y=a.y+1.3
   ring(x,a.y+.06,z,a.radius+.16,.045,[.16,1,.51,.8])
   for(let j=0;j<3;j++)ring(x,y+j*.12,z,.24-j*.06,.042,[.25,1,.49,.85],c.elapsed*3,TAU,10)
  }
  for(const d of sig.impacts){
   const {x,y,z}=d.at,h=y+d.delay*19,r=d.arrow?.032:.39
   quad([x-r,h,z],[x+r,h,z],[x+r*.45,h+1.65,z+.35],[x-r*.45,h+1.65,z+.35],d.arrow?[.94,.85,.54,1]:[1,.35,.07,.93])
   ring(x,y+.08,z,d.arrow?.4:1.55,.045,[1,.68,.25,.66])
  }
  if(sig.time&&sig.field&&c.character==='Rootkeeper')ring(sig.field.x,sig.field.y,sig.field.z,6,.09,[.54,.94,.26,.65],0,TAU,42,floor)
  if(c.raging)ring(player.x-offset,player.y+.06,player.z,1.1,.1,[1,.13,.08,.81],c.elapsed*6,4)
  const hook=c.reel.aimed
  if(hook&&c.character==='Scrapling'){
   ring(hook.motion.x,hook.y+.1,hook.motion.z,hook.radius+.25,.065,[1,.74,.24,.92],c.elapsed*2,5.4,24,floor)
  }
  if(sig.alternate&&sig.time>0&&c.character==='Embermage'){
   for(const side of [-1,1])for(let i=0;i<6;i++){
    const x=player.x-offset,y=player.y+1.1,z=player.z
    const len=1.75-i*.15,h=1+Math.sin(c.elapsed*5)*.37-i*.28
    quad([x,y,z],[x+side*.73,y+h*.64,z-.4],[x+side*len,y+h,z-.87],[x+side*.58,y+h*.64-.18,z-.4],[1,.36+i*.062,.06,.8])
   }
  }
  for(const shot of c.playerProjectiles){
   // Short cosmetic launch transition. Never change collision or trajectory.
   let a=shot
   if(!c.socket&&shot.age<.085&&sockets?.length){
    const origin=sockets[shot.beat%sockets.length]!.computeWorldMatrix(true).getTranslation()
    const w=(1-shot.age/.085)**2
    a={...shot,x:shot.x+(origin.x-offset-shot.x)*w,y:shot.y+(origin.y-shot.y)*w,z:shot.z+(origin.z-shot.z)*w}
   }
   const yaw=Math.atan2(a.vx,a.vz),dx=Math.sin(yaw),dz=Math.cos(yaw)
   if(['Ironclad','Bloodforged','Windstrider'].includes(c.character)){
    const tint=Color3.FromHexString(a.colour)
    ring(a.x-dx,a.y,a.z,1.15,.19,[tint.r,tint.g,tint.b,.86],yaw-1.11,2.22,22)
    continue
   }
   // Points in the projectile's local frame. Keep the shaft aligned to its actual slope.
   const tint=Color3.FromHexString(a.colour),color:RGBA=[tint.r,tint.g,tint.b,.95]
   const pitch=a.vy/Math.max(1,Math.hypot(a.vx,a.vz))
   const point=(u:number,h:number,v:number):P=>[a.x+dz*u+dx*v,a.y+h+pitch*v,a.z-dx*u+dz*v]
   const solid=(v:number,length:number,r:number,paint:RGBA,spin=0)=>{
    for(let i=0;i<5;i++){
     const edge=(j:number)=>point(r*Math.cos(spin+j*TAU/5),r*Math.sin(spin+j*TAU/5),v)
     const shade=.8+.2*Math.sin(i+spin)
     quad(point(0,0,v+length),edge(i),point(0,0,v-length),edge(i+1),[paint[0]*shade,paint[1]*shade,paint[2]*shade,paint[3]])
    }
   }
   const spin=c.elapsed*11
   if(c.character==='Thornwalker'){
    // Constant-width cedar shaft, socket, tapered steel broadhead and three vanes.
    for(let i=0;i<5;i++){
     const edge=(j:number,v:number)=>point(.016*Math.cos(j*TAU/5),.016*Math.sin(j*TAU/5),v)
     quad(edge(i,-.68),edge(i+1,-.68),edge(i+1,.06),edge(i,.06),[.79,.54,.27,1])
    }
    solid(.05,.058,.032,[.47,.42,.32,1])
    solid(.125,.104,.046,[.84,.9,.93,1])
    quad(point(0,0,.235),point(.088,.02,.034),point(0,0,.066),point(-.088,-.02,.034),[.76,.85,.89,1])
    quad(point(0,.015,-.46),point(0,.084,-.61),point(0,.074,-.68),point(0,0,-.67),[.95,.88,.67,1])
    for(const s of [-1,1])quad(point(0,0,-.46),point(s*.068,-.035,-.61),point(s*.067,-.038,-.68),point(0,0,-.67),color)
   }else if(c.character==='Scrapling'){
    // A dented refuse sack, metal scraps and a tied neck tumbling through the air.
    solid(0,.31,.24,[.32,.39,.25,1],spin)
    solid(-.29,.10,.09,[.86,.65,.26,1],spin)
    for(let j=0;j<3;j++){
     const q=spin+j*2,u=Math.sin(q)*.19,h=Math.cos(q)*.19
     quad(point(u,h,.14),point(u+.09,h+.05,.06),point(u+.06,h+.09,-.11),point(u,h,-.15),j?[.64,.66,.59,1]:[.89,.44,.16,1])
     const age=(c.elapsed*3+j/3)%1
     ring(a.x-dx*age,a.y+.18+.52*age,a.z-dz*age,.07+.14*age,.055,[.68,.89,.25,.78*(1-age)],q,4.7,7)
    }
   }else{
    const frost=c.character==='Frostweaver',ember=c.character==='Embermage',rift=c.character==='Rift Rider'
    solid(0,a.giant?.78:frost?.42:ember&&c.has(1)?.39:.22,a.giant?.68:frost?.13:ember&&c.has(1)?.34:.21,color,spin)
    if(frost)solid(-.21,.22,.083,[.85,.99,1,.92],-spin)
    if(ember&&!reduce)for(let k=0;k<4;k++){
     const strand=(i:number,side:number)=>{
      const t=i/8,r=.125*(1-t),q=spin+k*1.57-t*4
      return point(Math.sin(q)*.16+side*r,Math.cos(q)*.14+t*t*.26,-t*1.24)
     }
     for(let i=0;i<8;i++)quad(strand(i,-1),strand(i,1),strand(i+1,1),strand(i+1,-1),[1,.68-i*.065,.075,.84-i*.09])
    }
    if(ember)for(let j=0;j<4;j++){
     const u=.16*Math.sin(spin+j*4),h=.12*Math.cos(spin+j*4)+j*.05,v=-.17-j*.15
     quad(point(u,h,v),point(u+.036,h+.03,v-.09),point(u,h+.056,v-.18),point(u-.036,h+.03,v-.09),[1,.66,.16,.82])
    }
    if(!frost&&!rift&&!ember)for(const sign of [-1,1]){
     const u=sign*.12
     quad(point(u,.08,.12),point(u*.42,.08,.18),point(u*.51,-.02,.18),point(u,-.01,.12),[.96,.83,1,1])
    }
    solid(.07,.2,.11,a.green?[.24,1,.49,1]:[1,.97,.83,1])
    if(rift)ring(a.x,a.y,a.z,.34,.055,color,spin,TAU,13)
    for(let j=0;j<(frost?3:2);j++){
     const q=spin+TAU*j/(frost?3:2),u=Math.cos(q)*.19,h=Math.sin(q)*.19
     quad(point(0,0,.05),point(u,h,-.2),point(u*.55,h*1.3,-(ember?.83:frost?.56:1.05)),point(-.04,-.03,-.3),ember?[1,.39,.08,.79]:[tint.r,tint.g,tint.b,.68])
    }
   }
  }
  if(!reduce&&sockets?.length&&c.swinging&&c.swingTime<c.spec.attackHit&&c.spec.kind==='magic'){
   const p=sockets[c.combo%sockets.length]!.computeWorldMatrix(true).getTranslation(),u=c.swingTime/c.spec.attackHit
   const tint=Color3.FromHexString(c.spec.colour)
   for(let i=0;i<14;i++){
    const q=i*2.4+u*6,d=.38*(1-u)+.09,x=p.x-offset+Math.sin(q)*d,z=p.z+Math.cos(q)*d,y=p.y+.12*Math.cos(q*4),r=.06*u
    quad([x-r,y,z],[x,y+r*2,z],[x+r,y,z],[x,y-r,z],[tint.r,tint.g,tint.b,u])
   }
  }
  for(const a of c.projectiles){
   const yaw=Math.atan2(a.vx,a.vz),dx=Math.sin(yaw),dz=Math.cos(yaw),ux=dz*.075,uz=-dx*.075
   quad([a.x+dx*.24,a.y,a.z+dz*.24],[a.x+ux,a.y+.07,a.z+uz],[a.x-dx*.62,a.y,a.z-dz*.62],[a.x-ux,a.y-.07,a.z-uz],[.63,1,.3,.95])
  }
  for(const e of c.effects){
   const f=e.life/e.total,t=1-f
   if(e.kind==='release'){
    if(reduce)continue
    const spark=c.character==='Scrapling',tint=Color3.FromHexString(c.spec.colour)
    for(let i=0;i<5;i++){
     const angle=e.yaw+.4*(i-2),d=e.radius*(spark?1+t:1.6-t),r=(spark?.036:.057)*f
     const x=e.x+Math.sin(angle)*d,y=e.y+Math.sin(i*4)*t*.19,z=e.z+Math.cos(angle)*d
     quad([x-r,y,z],[x,y+r,z],[x+r,y,z],[x,y-r,z],spark?[1,.77,.32,f]:[tint.r,tint.g,tint.b,f])
    }
   }else if(e.kind==='tempest'){
    const r=e.radius*(reduce?1:1-.29*f*f)
    ring(e.x,e.y,e.z,r,.06+.1*f,[.61,.98,.94,.73*f],0,TAU,42)
    if(!reduce)for(let i=0;i<3;i++)ring(e.x,e.y+.32*t,e.z,r-.12,.34*f,[.86,1,.96,.58*f],e.yaw+TAU*i/3+t*3,1.45,12)
   }else if(e.kind==='thrust'||e.kind==='gust'){
    const dx=Math.sin(e.yaw),dz=Math.cos(e.yaw),thrust=e.kind==='thrust'
    const point=(d:number,w:number,h:number):P=>[e.x+d*dx+w*dz,e.y+h,e.z+d*dz-w*dx]
    const tip=thrust?e.radius:e.radius*(1+t),start=thrust?.32:-.7
    for(let i=reduce?0:-1;i<=(reduce?0:1);i++){
     const w=i*(thrust?.15:.39),h=i*.15
     quad(point(start,w,h),point(tip*.65,w-.085*f,h+.062*f),point(tip,w,h),point(tip*.65,w+.085*f,h-.062*f),[.68,.97,.94,.82*f])
    }
   }else if(e.kind==='slash'){
    if(c.character==='Ironclad'&&Math.abs(e.amount)<=1)continue
    const yaw=e.yaw+(e.amount>=0?-1:1)*(.7-t*1.4)
    const tint=Color3.FromHexString(c.spec.colour)
    ring(e.x,e.y+.08,e.z,e.radius*.94,.43,c.character!=='Ironclad'?[tint.r,tint.g,tint.b,.9*f]:Math.abs(e.amount)>1?[.46,.88,1,.95*f]:[1,.76,.37,.90*f],yaw-.92,1.84,23)
    ring(e.x,e.y+.13,e.z,e.radius,.09,[1,1,.83,.96*f],yaw-.92,1.84,23)
    if(!reduce&&(c.character==='Rootkeeper'||c.character==='Runesmith')){
     const leaf=c.character==='Rootkeeper'
     for(let i=0;i<6;i++){
      const a=e.yaw+(i-2.5)*.21,d=e.radius*(.57+.41*t)
      const x=e.x+Math.sin(a)*d,y=e.y+.14+Math.sin(i*7)*.12+t*(leaf?.5:1.5)-1.05*t*t,z=e.z+Math.cos(a)*d
      const w=(leaf?.064:.029)*f,h=w*(leaf?.73:2.6),skew=w*Math.sin(i+t*9)
      quad([x-w,y,z],[x+skew,y+h,z],[x+w,y,z],[x-skew,y-h,z],[tint.r,tint.g,tint.b,f])
     }
    }
   }else if(e.kind==='ram'){
    ring(e.x,e.y,e.z,e.radius*(1+t),.14,[1,.56,.28,.78*f],e.yaw-.8,1.6,12,floor)
   }else if((e.kind==='slam'&&(e.amount!==2||['Ironclad','Runegolem','Runesmith','Bloodforged'].includes(c.character)))||(e.kind==='shield'&&e.radius>2&&['Ironclad','Runegolem','Runesmith'].includes(c.character))){
    // Prefer reduced fractures when crowd effects leave little room; reserve space for later hit feedback.
    if(n<MAX_QUADS-80)groundImpact(e,floor,quad,reduce||n>MAX_QUADS-430,e.kind==='shield'&&e.amount===1)
   }else if(e.kind==='shield'||e.kind==='slam'||e.kind==='rally'){
    const tint=Color3.FromHexString(c.spec.colour)
    const color:RGBA=e.kind==='shield'&&c.character!=='Ironclad'?[tint.r,tint.g,tint.b,.90*f]:e.kind==='shield'?[.51,.87,1,.90*f]:e.kind==='slam'?[1,.58,.29,.82*f]:[.37,.94,.72,.76*f]
    if(e.kind==='slam'&&e.amount===2&&!reduce){
     if(c.character==='Runesmith')for(let i=0;i<3;i++){
      const angle=i*TAU/3,x=e.x+Math.sin(angle)*1.5,z=e.z+Math.cos(angle)*1.5,y=floor(x,z)+1.4*f*f
      quad([x-.04,y,z],[x+.04,y,z],[x+.04,y+.72,z],[x-.04,y+.72,z],[.94,.77,.36,f])
      quad([x-.29,y,z],[x+.29,y,z],[x+.25,y+.24,z],[x-.25,y+.24,z],[1,.93,.68,f])
     }
     for(let j=0;j<26;j++){
      const q=j*2.4,r=e.radius*(.28+.68*t)*(1+.09*Math.sin(j*13)),x=e.x+r*Math.sin(q),z=e.z+r*Math.cos(q)
      const y=floor(x,z)+.04,h=4*t*f*(.35+.6*(j%5)/5),w=.04+.09*f
      const pillar=c.character==='Rootkeeper'||c.character==='Frostweaver'
      const base=pillar?y:y+h
      quad([x-w,base,z],[x+w,base,z],[x+w*.3,base+(pillar?h*1.8:w),z+.12],[x-w*.45,base+(pillar?h*1.6:w),z+.1],[tint.r,tint.g,tint.b,.92*f])
      ring(x,y+.06,z,w*(2+t*4),w*2,[.79,.68,.48,.24*f],q,2.6,4)
     }
    }
    ring(e.x,e.y,e.z,e.radius*(reduce?1:.26+.74*(e.amount===-1?f:t)),.12+.25*f,color,e.kind==='shield'&&e.amount===1?e.yaw-Math.acos(.35):0,e.kind==='shield'&&e.amount===1?2*Math.acos(.35):TAU,28,floor)
   }else if(e.kind==='hit'||e.kind==='defeat'||e.kind==='block'||e.kind==='hurt'){
    // Small non-graphic sparks; avoid flashes over the whole screen.
    if(reduce&&e.kind==='hit')continue
    const count=reduce?2:e.kind==='defeat'?6:4
    const col:RGBA=e.kind==='block'?[.50,.90,1,.85*f]:e.kind==='hurt'?[1,.47,.28,.82*f]:[1,.84,.48,.86*f]
    for(let i=0;i<count;i++){
     const a=i*TAU/count+e.x*.7,dist=.08+t*(e.kind==='defeat'?.85:.45),x=e.x+Math.sin(a)*dist,z=e.z+Math.cos(a)*dist,y=e.y+t*.24,r=.10*f
     quad([x-r,y,z],[x,y+r*1.6,z],[x+r,y,z],[x,y-r*1.6,z],col)
    }
   }
  }
  if(c.vaulting&&!reduce){
   const {x,y,z}=player
   for(let i=0;i<3;i++)ring(x,y+.14+i*.18,z,.75+i*.16,.063,[.65,.98,.95,.68],i*2.1-c.cooldown*9,2.4,15)
  }
  if(sealTime<1){
   sealTime=Math.min(1,sealTime+Math.min(dt,.1)/.78)
   const t=sealTime,f=Math.sin(t*Math.PI),{x,y,z}=player
   const col=Color3.FromHexString(c.spec.colour),tint:RGBA=[col.r,col.g,col.b,.8*f]
   ring(x,y+.06,z,.86-.26*t,.048,tint)
   for(let i=0;i<8;i++){
    const angle=i*TAU/8+t*1.5
    ring(x,y+.065,z,.91-.26*t,.026,tint,angle,.54,6)
    const radius=.74-.29*t,px=x+Math.sin(angle)*radius,pz=z+Math.cos(angle)*radius
    const py=y+.13+t*(1.75+.26*(i%2)),w=.042*f
    quad([px-w,py,pz],[px,py+3*w,pz],[px+w,py,pz],[px,py-5*w,pz],tint)
   }
  }
  mesh.setEnabled(n>0)
  if(n){mesh.updateVerticesData('position',pos,false);mesh.updateVerticesData('color',colors,false);if(mesh.subMeshes[0])mesh.subMeshes[0].indexCount=n*6}
 }}
}
