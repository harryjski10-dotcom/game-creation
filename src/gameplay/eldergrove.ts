import Noise from 'fastnoise-lite';
import type { Box } from './course.ts';
export const radius=150, bridges=[-90,0,90], seed=7341;
export function randomStream(n:number){
  return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
}
export function trail(x:number,z:number){
  const bends=Math.sin(z*.12)*Math.min(3,Math.max(0,(Math.abs(z)-38)*.21));
  return Math.min(...bridges.map(b=>Math.abs(x-b-bends)),Math.abs(z+12),Math.abs(z-30),Math.abs(z+85),Math.abs(z-94));
}
export const sites=[
  {x:0,z:30,type:'chapel'},{x:0,z:132,type:'gate'},
  ...[-90,0,90].flatMap(x=>[-85,-12,30,94].map(z=>({x:x+5,z:z+3,type:'chest'}))),
  ...[-90,0,90].map(x=>({x:x-5,z:94,type:'shrine'})),
  {x:-85,z:-16,type:'merchant'},{x:85,z:26,type:'merchant'}
];
export type Feature=Box & {style:string};
export function grove(seedValue=seed){
  const noise=new Noise(seedValue);noise.SetFrequency(.022);
  const rng=randomStream(seedValue),heights=new Float32Array(301*301);
  const index=(x:number,z:number)=>(z+150)*301+x+150;
  for(let z=-150;z<=150;z++)for(let x=-150;x<=150;x++){
    const d=Math.min(Math.abs(z)-8,trail(x,z)-4,...sites.map(s=>Math.hypot(x-s.x,z-s.z)-9));
    const h=Math.min(1,Math.max(0,d/13))*(2.8*noise.GetNoise(x,z)+.48*noise.GetNoise(x*2,z*2));
    heights[index(x,z)]=Math.abs(z)<4?-1.15:h;
  }
  // Bound differences on the walkable grid in both directions.
  for(const sign of [1,-1])for(let j=-150;j<=150;j++)for(let i=-150;i<=150;i++){
    const x=i*sign,z=j*sign;
    if(Math.abs(z)<6)continue;
    for(const k of [i>-150?index(x-sign,z):-1,j>-150?index(x,z-sign):-1]){
      if(k<0)continue;
      const v=heights[k]!,p=index(x,z);
      heights[p]=Math.max(v-.38,Math.min(v+.38,heights[p]!));
    }
  }
  function ground(x:number,z:number){
    const i=Math.min(149,Math.max(-150,Math.floor(x))),j=Math.min(149,Math.max(-150,Math.floor(z)));
    const a=x-i,b=z-j,k=index(i,j);
    const h=heights[k]!,r=heights[k+1]!,t=heights[k+301]!,q=heights[k+302]!;
    return a+b<=1?h+(r-h)*a+(t-h)*b:q+(r-q)*(1-b)+(t-q)*(1-a);
  }
  const floor=(x:number,z:number)=>Math.abs(z)<=4 && bridges.some(b=>Math.abs(x-b)<=2.6)?0:ground(x,z);
  const props:Feature[]=[];
  function add(style:string,x:number,z:number,width:number,depth:number,height:number,bottom=ground(x,z)){
    props.push({style,x,z,width,depth,height,bottom,kind:'ruin'});
  }
  let left=-150;
  for(const x of [...bridges,152.5]){
    add('water',(left+x-2.5)/2,0,x-2.5-left,7.1,30,-3);
    left=x+2.5;
  }
  for(const b of bridges)for(const sign of [-1,1])add('rail',b+sign*2.34,0,.38,8,.69,0);
  for(const s of [-1,1]){
    add('tower',s*3,132,2,3,7);
    for(let i=0;i<5;i++)add('wall',s*4,27+i*2,1,1.98,[3,5,2,1,4][i]!);
    add('tower',s*2.7,25,1.35,1.35,5);
    add('wall',s*2.65,36,2.8,1,3.6);
    add('pillar',s*3.4,-6.2,.85,.85,s===1?2.3:3.15);
    add('pine',s*8,-8,.76,.76,6.6);
    add('pine',s*10,-15,.78,.78,6);
  }
  for(const site of sites)if(!['gate','chapel'].includes(site.type))add(site.type,site.x,site.z,1.3,1,site.type==='chest'?.85:2.55);
  for(let z=-146;z<148;z+=5)for(let x=-146;x<148;x+=5){
    const a=x+rng()*3,b=z+rng()*3;
    if(Math.abs(b)<6 || trail(a,b)<4 || sites.some(s=>Math.hypot(a-s.x,b-s.z)<10) || Math.hypot(a,b+12)<13)continue;
    const density=noise.GetNoise(a*1.8,b*1.8);
    if(rng()>.37+density*.52)continue;
    if(rng()<.16)add('rock',a,b,2.1,1.8,1+rng()*1.75);
    else add('pine',a,b,.78,.78,4.3+rng()*4);
  }
  for(let n=-148;n<=148;n+=4)for(const s of [-1,1]){
    add('cliff',s*149,n,4,4,4+rng()*6);add('cliff',n,s*149,4,4,4+rng()*6);
  }
  return {ground,floor,props,heights};
}
