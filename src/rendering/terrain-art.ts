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
