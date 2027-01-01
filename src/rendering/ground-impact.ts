import type {Effect} from '../gameplay/combat'
type P=[number,number,number]
type RGBA=[number,number,number,number]
type Quad=(a:P,b:P,c:P,d:P,col:RGBA,vertices?:readonly RGBA[])=>void
const tau=Math.PI*2
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const rand=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
/** Original ground disruption: branching terrain-conforming fractures,
 * shaded solid rubble and soft airborne dust. No extra meshes/emitters. */
export function groundImpact(e:Effect,floor:(x:number,z:number)=>number,quad:Quad,reduced=false,cone=false){
 const t=clamp(1-e.life/e.total),fade=clamp((1-t)*3),scale=Math.min(1.5,Math.max(.55,e.radius/3)),seed=e.x*7.23+e.z*4.31+e.yaw
 const span=cone?Math.acos(.35)*2:tau,heading=cone?e.yaw-span/2:seed
 const point=(x:number,z:number,dy=.052):P=>[x,floor(x,z)+dy,z]
 const colour:RGBA=[.21,.145,.09,.74*fade],rim:RGBA=[.76,.61,.40,.82*fade]
 const segment=(a:P,b:P,w:number)=>{
  const d=Math.hypot(b[0]-a[0],b[2]-a[2]);if(d<.001)return
  const nx=(b[2]-a[2])/d,nz=-(b[0]-a[0])/d
  const at=(p:P,s:number,dy:number)=>point(p[0]+nx*s,p[2]+nz*s,dy)
  // Dark central fissure, one uplifted, warm cut edge.
  quad(at(a,-w,.056),at(b,-w*.67,.056),at(b,w*.67,.056),at(a,w,.056),colour)
  quad(at(a,w,.057),at(b,w*.67,.057),at(b,w*1.75,.08),at(a,w*2.05,.08),rim)
 }
 const branches=reduced?4:6
 for(let i=0;i<branches;i++){
  const a=heading+span*(i+.3+.4*rand(i+seed))/branches
  const reach=e.radius*(.69+.27*rand(i+seed+17)),growth=clamp(t*4.4),steps=5
  let p=point(e.x,e.z)
  for(let j=1;j<=steps;j++){
   const progress=Math.min(j/steps,growth)
   if(progress<=(j-1)/steps)break
   const bend=(rand(seed+i*89+j*5)-.5)*.38*Math.sin(progress*Math.PI)
   const r=reach*progress
   const q=point(e.x+Math.sin(a+bend)*r,e.z+Math.cos(a+bend)*r)
   const w=scale*(.054-.036*(j-1)/steps)*(.84+.28*rand(seed+i*37+j))
   segment(p,q,w)
   if(j===3&&!reduced){
    const b=a+(i%2?1:-1)*(.65+rand(i*11+seed)*.4),length=reach*.25*clamp((growth-.4)*3.3)
    segment(p,point(p[0]+Math.sin(b)*length,p[2]+Math.cos(b)*length),w*.5)
   }
   p=q
  }
 }
 if(reduced)return
 // Irregular six-sided chunks with asymmetric top and lower vertices.
 // Pitched and tumbling through an analytic ballistic arc, then settle.
 for(let i=0;i<10;i++){
  const a=heading+span*(i+.5)/10+(.5-rand(seed+i*11))*.26
  const u=clamp((t-.035-i%3*.025)/.78)
  if(u<=0)continue
  const r=e.radius*(.26+.53*u)*(.72+.28*rand(i+seed+3))
  const x=e.x+Math.sin(a)*r,z=e.z+Math.cos(a)*r
  const w=scale*(.08+.17*rand(i+seed+11)),height=4*u*(1-u)*scale*(.45+.78*rand(seed+i*19))
  const y=floor(x,z)+w*.35+height,rockFade=fade*clamp(u*9)
  const rot=seed+i*4.3+u*3.7,tilt=u<.86?.43*Math.sin(i+u*8):0
  const bottom:P[]=[],top:P[]=[]
  for(let k=0;k<5;k++){
   const q=rot+k*tau/5,rr=w*(.73+.45*rand(seed+i*73+k))
   const dx=Math.cos(q)*rr,dz=Math.sin(q)*rr
   bottom.push([x+dx,y-w*.52+dx*tilt,z+dz])
   top.push([x+dx*.62+w*.18,y+w*(.65+.35*rand(i*97+k+seed))+dx*tilt,z+dz*.68])
  }
  const crown:P=[x+w*.15,y+w*1.18,z-w*.1]
  for(let k=0;k<5;k++){
   const next=(k+1)%5,lit=.58+.28*Math.cos(rot+k*tau/5)
   quad(bottom[k]!,bottom[next]!,top[next]!,top[k]!,[.64*lit,.53*lit,.39*lit,rockFade])
   quad(top[k]!,top[next]!,crown,crown,[.68+.10*lit,.56+.09*lit,.42+.06*lit,rockFade])
  }
 }
 // Dust puffs with transparent rims rather than opaque geometric squares.
 // Crossed six-sided cards approximate volumes from every gameplay camera.
 for(let i=0;i<7;i++){
  const a=heading+span*(i+.25)/7,age=clamp((t-.06-i%3*.04)/.85)
  if(age<=0)continue
  const distance=e.radius*(.36+.42*age),x=e.x+Math.sin(a)*distance,z=e.z+Math.cos(a)*distance
  const y=floor(x,z)+scale*(.14+.36*age),r=scale*(.21+.48*age),alpha=.38*fade*Math.sin(age*Math.PI)
  for(const angle of [a,a+Math.PI/2]){
   const at=(q:number):P=>[x+Math.cos(angle)*Math.cos(q)*r,y+Math.sin(q)*r*.54,z+Math.sin(angle)*Math.cos(q)*r]
   const centre:P=[x,y,z],middle:RGBA=[.67,.55,.39,alpha],edge:RGBA=[.67,.55,.39,0]
   for(let k=0;k<6;k++)quad(centre,at(k*tau/6),at((k+1)*tau/6),centre,middle,[middle,edge,edge,middle])
  }
 }
}
