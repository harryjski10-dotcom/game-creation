/** Original, deterministic cut-out leaf sprays, painted at their native texel
 * resolution. The transparent spaces are intentional gaps between leaves, not
 * opaque cube-shaped canopy surfaces. No image or asset download. */
const clamp=(x:number)=>Math.max(0,Math.min(255,Math.round(x)))
export function foliagePixels(conifer:boolean,size:number){
 const pixels=new Uint8Array(size*size*4)
 let seed=conifer?57183:182113
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function draw(cx:number,cy:number,length:number,width:number,angle:number,tone:number){
  const s=Math.sin(angle),c=Math.cos(angle),r=Math.ceil(length*1.12*size)
  for(let y=Math.max(0,Math.floor(cy*size)-r);y<Math.min(size,cy*size+r);y++){
   for(let x=Math.max(0,Math.floor(cx*size)-r);x<Math.min(size,cx*size+r);x++){
    const dx=(x+.5)/size-cx,dy=(y+.5)/size-cy
    const u=(c*dx+s*dy)/length,v=(-s*dx+c*dy)/width
    if(Math.abs(u)>1)continue
    const edge=Math.pow(Math.max(0,1-u*u),conifer?.78:.62)*(.91+.09*Math.cos(13*u))
    if(Math.abs(v)>edge)continue
    const vein=Math.abs(v)<(size>96?.085:.14)&&Math.abs(u)<.91
    const ribs=Math.abs(Math.sin((u+Math.abs(v)*.38)*12))>.95&&Math.abs(v)>.22
    const shade=.88+.12*Math.cos(v*2.3)-.10*v+.055*Math.sin(u*8+v*5)
    const k=(y*size+x)*4,light=tone*shade+(vein?16:ribs?-8:0)
    pixels.set([clamp(light),clamp(light*1.015),clamp(light*.91),255],k)
   }
  }
 }
 // A spray with a tapered silhouette and open gaps. Several short branches
 // radiate from the central stem, carrying leaf pairs of varied angle/size.
 for(let layer=0;layer<3;layer++){
  for(let i=0;i<(conifer?13:12);i++){
   const a=i*2.39996+layer*.77,dist=.07+rand()*.30
   const x=.50+Math.cos(a)*dist,y=.51+Math.sin(a)*dist*.94
   if(conifer){
    for(let j=-2;j<=2;j++){
     const q=a+j*.40
     draw(x+Math.cos(q)*.052,y+Math.sin(q)*.052,.085+rand()*.07,.011+rand()*.012,q,123+layer*35+rand()*36)
    }
   }else{
    for(let j=0;j<3;j++){
     const q=a+(j-1)*.76,rad=.026+rand()*.065
     draw(x+Math.cos(q)*rad,y+Math.sin(q)*rad,.043+rand()*.043,.020+rand()*.025,q,117+layer*36+rand()*41)
    }
   }
  }
 }
 // Transparent texels carry neutral leaf colour too, so mip filtering and
 // bilinear interpolation do not create dark fringes or erase fine sprays.
 for(let k=0;k<pixels.length;k+=4)if(!pixels[k+3]){pixels[k]=164;pixels[k+1]=168;pixels[k+2]=149}
 return {pixels,size}
}
/** Authored vegetation density is local to paths and sites: avoid a uniform
 * random carpet and never put visual clutter on the walkable avenue. */
export function undergrowthDensity(x:number,z:number,path:number,height:number){
 const meadow=.55+.24*Math.sin(x*.32+z*.15)+.18*Math.cos(z*.29-x*.27)
 const fringe=path<1.85?0:path<4.2?.85:.55
 return Math.max(0,Math.min(1,(meadow+fringe*.55)*(height>10?.44:1)))
}
