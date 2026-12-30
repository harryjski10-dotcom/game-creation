const mix=(a:number,b:number,k:number)=>a+(b-a)*k
export const smooth=(a:number,b:number,v:number)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
const mixRGB=(a:readonly number[],b:readonly number[],t:number)=>a.map((v,i)=>mix(v,b[i]!,t))
export function terrainColour(x:number,z:number,height:number,pathDistance:number,riverDistance:number){
 const broad=.5+.23*Math.sin(x*.051+z*.083)+.15*Math.cos(z*.125-x*.078)
 const meadow=mixRGB([66,89,52],[102,123,69],broad)
 const stone=smooth(7,18,height)*(.72+.18*Math.sin(x*.21-z*.17))
 const turf=mixRGB(meadow,[109,112,91],stone)
 const dryness=.5+.19*Math.sin(x*.19+z*.16)+.15*Math.cos(z*.24)
 const soil=mixRGB([127,112,81],[155,135,100],dryness)
 const worn=1-smooth(1.05,2.2,pathDistance+.12*Math.sin(x*.8+z*.66))
 const bank=1-smooth(3.55,5.25,riverDistance+.12*Math.sin(x*.4))
 const col=mixRGB(mixRGB(turf,soil,worn),[102,103,83],bank)
 const detail=1+.025*Math.sin(x*9.3+Math.sin(z*4.2))+.015*Math.cos(z*11.2+x*5.1)
 return col.map(v=>Math.round(v*detail))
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
