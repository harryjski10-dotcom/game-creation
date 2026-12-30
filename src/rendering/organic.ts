import {Vector3} from '@babylonjs/core/Maths/math.vector'

type Batch={p:number[],c:number[],i:number[]}
type Point=[number,number,number]

// Transport the section along a root without flipping its grain at vertical bends.
export function sectionAxis(t:Vector3,previous?:Vector3){
 let u=previous??Vector3.Right()
 if(Math.abs(Vector3.Dot(u,t))>.995)u=Math.abs(t.y)<.9?Vector3.Up():Vector3.Forward()
 return u.subtract(t.scale(Vector3.Dot(t,u))).normalize()
}

// Each sweep has its own boundary. Share vertices along and around the rings
// so Babylon can average normals without welding adjacent pieces of armour.
export function sweep(out:Batch,rows:Point[][],color:number,tones:number[],caps?:Point[]){
 const {p,c,i}=out,start=p.length/3,n=tones.length
 function vertex(point:Point,f:number){
  p.push(...point)
  c.push((color>>16)*f/255,((color>>8)&255)*f/255,(color&255)*f/255,1)
 }
 rows.forEach((row,k)=>row.forEach((v,j)=>{
  vertex(v,tones[j]!*(.88+.12*k/(rows.length-1)))
  if(!k)return
  const a=start+(k-1)*n+j,b=start+(k-1)*n+(j+1)%n
  i.push(a,a+n,b,b,a+n,b+n)
 }))
 if(caps){
  const lo=p.length/3,end=start+(rows.length-1)*n
  vertex(caps[0]!,.8);vertex(caps[1]!,1)
  for(let j=0;j<n;j++){
   const next=(j+1)%n
   i.push(lo,start+j,start+next,lo+1,end+next,end+j)
  }
 }
}

// Blender control cages live in tools/character/boss-masks.py.
export function mask(out:Batch,source:{p:number[],i:number[]},base:number,crest:number){
 const start=out.p.length/3
 for(let j=0;j<source.p.length;j+=3){
  const x=source.p[j]!/1000,y=source.p[j+1]!/1000,z=source.p[j+2]!/1000
  out.p.push(x,y,z)
  const weight=Math.min(1,Math.max(0,(y+.17)*1.3-.28*Math.abs(x)))
  for(const shift of [16,8,0])out.c.push((((base>>shift)&255)*(1-weight)+((crest>>shift)&255)*weight)/255)
  out.c.push(1)
 }
 for(const index of source.i)out.i.push(index+start)
}

// Nested almond contours follow the orbital plane. The dark rim surrounds a
// recessed coloured iris, with a narrow pupil and a small captured highlight.
export function eye(socket:Batch,light:Batch,side:number,stag:boolean){
 const [cx,cy,cz]=stag?[.614,.125,.722] as const:[.326,.087,.663] as const
 const angle=stag?.91:.26,u=Math.cos(angle),v=Math.sin(angle)
 const width=stag?.199:.163,height=stag?.088:.069,n=20
 function lens(out:Batch,profile:number[][]){
  const start=out.p.length/3
  for(const [k,row] of profile.entries()){
   const [w,h,depth,r,g,b,x0=0,y0=0]=row as [number,number,number,number,number,number,number?,number?]
   for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n,x=width*(w*Math.cos(a)+x0)
    const y=height*(h*Math.sin(a)*(1-.38*Math.abs(Math.cos(a)))+y0)
    const z=depth-x*x*.61
    out.p.push(side*(cx+x*u+z*v),cy+y+x*.235,cz-x*v+z*u)
    out.c.push(r,g,b,1)
    if(k){
     const l=start+(k-1)*n+j,m=start+(k-1)*n+(j+1)%n
     if(side>0)out.i.push(l,l+n,m,m,l+n,m+n)
     else out.i.push(l,m,l+n,m,m+n,l+n)
    }
   }
  }
 }
 lens(socket,[[1.61,2.12,-.062,.2,.16,.1],[1.35,1.62,.032,.115,.091,.067],[1.06,1.18,.017,.035,.026,.025],[.001,.001,.007,.02,.02,.02]])
 const iris=stag?[.35,.98,.68]:[1,.78,.16]
 lens(light,[[1,1,.021,...iris.map(c=>c*.48)],[.68,.86,.029,...iris],[.24,.71,.036,...iris],[.13,.6,.038,.055,.04,.025],[.001,.001,.04,.03,.025,.02]])
 lens(light,[[.112,.19,.045,1,1,.94,-.27,.31],[.001,.001,.046,1,1,1,-.27,.31]])
}
