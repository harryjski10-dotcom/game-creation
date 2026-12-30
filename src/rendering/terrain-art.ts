const mix=(a:number,b:number,k:number)=>a+(b-a)*k
export const smooth=(a:number,b:number,v:number)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
const mixRGB=(a:readonly number[],b:readonly number[],t:number)=>a.map((v,i)=>mix(v,b[i]!,t))
export function terrainColour(x:number,z:number,height:number,pathDistance:number,riverDistance:number){
 const broad=.5+.23*Math.sin(x*.051+z*.083)+.15*Math.cos(z*.125-x*.078)
 const meadow=mixRGB([77,99,52],[119,135,73],broad)
 const stone=smooth(7,18,height)*(.72+.18*Math.sin(x*.21-z*.17))
 const turf=mixRGB(meadow,[109,112,91],stone)
 const dryness=.5+.19*Math.sin(x*.19+z*.16)+.15*Math.cos(z*.24)
 const soil=mixRGB([125,105,77],[159,138,100],dryness)
 const worn=1-smooth(1.05,2.2,pathDistance+.12*Math.sin(x*.8+z*.66))
 const bank=1-smooth(3.55,5.25,riverDistance+.12*Math.sin(x*.4))
 const col=mixRGB(mixRGB(turf,soil,worn),[102,103,83],bank)
 const detail=1+.025*Math.sin(x*9.3+Math.sin(z*4.2))+.015*Math.cos(z*11.2+x*5.1)
 return col.map(v=>Math.round(v*detail))
}

// Surface art is deliberately world-aligned at eight texels/metre. Each
// little tuft, fallen leaf, dirt clod or pebble occupies multiple texels, so
// it is visible from the tactical camera without camouflage-sized blotches.
const hash=(x:number,z:number,s=0)=>{
 let n=(Math.imul(x,374761393)+Math.imul(z,668265263)+Math.imul(s+11,1442695041))>>>0
 n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295
}
export function terrainTexel(x:number,z:number,height:number,pathDistance:number,riverDistance:number,paving=0,texels=8){
 const base=terrainColour(x,z,height,pathDistance,riverDistance)
 const u=Math.floor(x*texels),v=Math.floor(z*texels),gx=Math.floor(u/5),gz=Math.floor(v/5),
   i=((u%5)+5)%5,j=((v%5)+5)%5,cell=hash(gx,gz),grain=hash(u,v,3)
 const road=1-smooth(1.1,2.05,pathDistance),bank=1-smooth(4.0,5.0,riverDistance)
 const local=1-smooth(5,12,height)
 // Sparse hand-shaped pixel clusters, not per-pixel random colour speckle.
 const shift=cell>.5?1:0,blade=(i===1+shift&&j>=1&&j<=3)||(i===2+shift&&j===1)||(i===shift&&j===2)
 const tuft=cell>.36&&blade
 const leaf=cell<.078&&((i===2&&j===2)||(i===3&&j===2)||(i===1&&j===3))
 const pebble=cell>.68&&((i===2&&j===2)||(i===3&&j===2)||(i===2&&j===3))
 const stoneRidge=smooth(5,10,height)
 const tint=tuft?(j===3?-15:21):leaf?11:cell>.8?4:cell<.18?-4:0
 const grass=tint*local+(pebble?13:grain*4-2)*stoneRidge
 const rut=-8*Math.exp(-(((pathDistance-.81)/.11)**2))
 const soil=(pebble&&((i+Math.floor(cell*10))%3!==1)?17:cell<.13&&i===2&&j>0&&j<4?-9:grain*7-3.5)+rut
 const wet=pebble?18:cell<.38?-6:2
 const mark=mix(mix(grass,soil,road),wet,bank)
 const fleck=road<.4&&bank<.45?4*Math.sin(x*22+z*7)*Math.sin(z*19-x*3):0
 const color=base.map((c,k)=>c+fleck+mark*(k===1?1:.78)+(leaf&&road<.2&&bank<.2?(k===0?17:k===2?-3:3):0))
 if(paving>0){
  // Staggered worn masonry cut into the ground texture, not an obstacle.
  const row=Math.floor(z*2.2),bx=x*1.7+(row%2===0?.5:0),ix=Math.floor(bx)
  const fx=bx-ix,fz=z*2.2-row,tone=hash(ix,row,7)
  const edge=fx<.055+.045*tone||fz<.055+.048*tone
  const stone=(edge?84+14*tone:119+20*tone+(pebble?10:0))
  return mixRGB(color,[stone*.98,stone*.99,stone*.88],paving).map(v=>Math.round(Math.max(0,Math.min(255,v))))
 }
 return color.map(v=>Math.round(Math.max(0,Math.min(255,v))))
}

// Original tiled ground roughness/normal microstructure. Continuous phase at all
// tile edges, so chunk boundaries never introduce a texture or lighting seam.
export function terrainMicroPixels(size=64){
 const orm=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4)
 const height=(x:number,y:number)=>{
  const u=x/size*Math.PI*2,v=y/size*Math.PI*2
  return .5+.10*Math.sin(5*u+2*Math.sin(3*v))+.055*Math.sin(9*v-4*u)+.045*Math.cos(13*u+7*v)
 }
 const byte=(x:number)=>Math.round(Math.max(0,Math.min(1,x))*255)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const h=height(x,y),dx=(height(x+1,y)-height(x-1,y))*.42,dy=(height(x,y+1)-height(x,y-1))*.42,n=Math.hypot(dx,dy,1),i=(y*size+x)*4
  orm.set([byte(.92+.08*h),byte(.75+.21*h),0,255],i)
  normal.set([byte(.5-.5*dx/n),byte(.5-.5*dy/n),byte(.5+.5/n),255],i)
 }
 return {orm,normal,size}
}
