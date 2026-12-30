/** Original deterministic geometry used by all graphics profiles. */
type Point=readonly [number,number,number]
type Section={point:Point,radius:number}
const norm=(v:Point):Point=>{const l=Math.hypot(...v)||1;return [v[0]/l,v[1]/l,v[2]/l]}
const sub=(a:Point,b:Point):Point=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross=(a:Point,b:Point):Point=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
/** Connected tapered, bent tube; rings follow a local tangent rather than
 * creating stacked vertical cylinders. The longitudinal seam shares geometry. */
export function taperedTube(sections:readonly Section[],sides=8,seed=0){
 const positions:number[]=[],uv:number[]=[],indices:number[]=[],tones:number[]=[]
 if(sections.length<2||sides<3)return {positions,uv,indices,tones}
 let previousRight:Point|undefined
 for(let j=0;j<sections.length;j++){
  const {point,radius}=sections[j]!,before=sections[Math.max(0,j-1)]!.point,after=sections[Math.min(sections.length-1,j+1)]!.point
  const axis=norm(sub(after,before)),ref:Point=Math.abs(axis[1])>.88?[1,0,0]:[0,1,0]
  const fallback=norm(cross(axis,ref)),projection=previousRight?previousRight[0]*axis[0]+previousRight[1]*axis[1]+previousRight[2]*axis[2]:0
  const transported:Point=previousRight?[previousRight[0]-projection*axis[0],previousRight[1]-projection*axis[1],previousRight[2]-projection*axis[2]]:fallback
  const right=norm(Math.hypot(...transported)>.01?transported:fallback),up=norm(cross(axis,right))
  previousRight=right
  for(let i=0;i<sides;i++){
   const a=i*Math.PI*2/sides,rough=1+.10*Math.sin(seed+i*3.47)+.07*Math.cos(seed*.51+i*1.73+j*.68),r=radius*rough,cs=Math.cos(a),sn=Math.sin(a)
   positions.push(point[0]+r*(right[0]*cs+up[0]*sn),point[1]+r*(right[1]*cs+up[1]*sn),point[2]+r*(right[2]*cs+up[2]*sn))
   uv.push(i/sides,j/(sections.length-1));tones.push(.84+.15*(.5+.5*Math.sin(i*2.3+seed)))
   if(j){const a0=(j-1)*sides+i,a1=(j-1)*sides+(i+1)%sides,b0=j*sides+i,b1=j*sides+(i+1)%sides;indices.push(a0,b1,b0,a0,a1,b1)}
  }
 }
 for(let i=1;i<sides-1;i++){const end=(sections.length-1)*sides;indices.push(0,i+1,i,end,end+i,end+i+1)}
 return {positions,uv,indices,tones}
}
/** One tapered stone block between two radial cuts of a masonry arch. */
export function archStone(x:number,y:number,z:number,inner:number,outer:number,depth:number,a:number,b:number){
 const p:number[]=[],uv:number[]=[],ix:number[]=[]
 // Six independent faces preserve crisp stone edges and continuous UVs.
 const point=(r:number,t:number,d:number)=>[x+r*Math.cos(t),y+r*Math.sin(t),z+d] as const
 const A=point(inner,a,-depth/2),B=point(outer,a,-depth/2),C=point(outer,b,-depth/2),D=point(inner,b,-depth/2)
 const E=point(inner,a,depth/2),F=point(outer,a,depth/2),G=point(outer,b,depth/2),H=point(inner,b,depth/2)
 for(const face of [[A,B,C,D],[H,G,F,E],[A,E,F,B],[D,C,G,H],[A,D,H,E],[B,F,G,C]]){
  const i=p.length/3;for(const v of face)p.push(...v);uv.push(0,0,1,0,1,1,0,1);ix.push(i,i+1,i+2,i,i+2,i+3)
 }
 return {positions:p,uv,indices:ix}
}
