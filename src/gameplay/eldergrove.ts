import Noise from 'fastnoise-lite';
import type { Box } from './course.ts';
export const radius=150, bridges=[-90,0,90], seed=7341;
export function randomStream(n:number){
  return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
}
type XY=[number,number];
const bends:XY[]=[[-150,9],[-122,-6],[-94,-22],[-86,-22],[-57,-9],[-33,9],[-4,0],[4,0],[30,15],[52,29],[86,13],[94,13],[120,-2],[150,-16]];
export function channel(x:number){
  for(let i=1;i<bends.length;i++){
    const [a,u]=bends[i-1]!,[b,v]=bends[i]!;
    if(x<=b){const t=Math.max(0,(x-a)/(b-a));return u+(v-u)*t*t*(3-2*t);}
  }
  return -16;
}
export function rim(a:number){
  return 135+12*Math.exp(-120*(a-1.50)**2)+6*Math.sin(3*a+.5)+5*Math.cos(7*a)+3*Math.sin(13*a)+2*Math.cos(19*a);
}
export const waterLevel=-.38,riverSurfaceHalfWidth=6.4
const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
export function riverBankWidth(x:number){
 const near=Math.min(...bridges.map(b=>Math.abs(x-b)))
 return 4.15+1.5*smooth(2.7,6,near)
}
/** Gradual, walkable banks, blending into the pre-existing bridge approaches. */
export function riverBed(x:number,z:number){
 const d=Math.abs(z-channel(x)),w=riverBankWidth(x)
 return -.96*(1-smooth(1.05,w,d))
}
export function submergedDepth(floor:(x:number,z:number)=>number,x:number,y:number,z:number){
 return Math.min(waterDepth(floor,x,z),Math.max(0,waterLevel-y))
}
export function waterDepth(floor:(x:number,z:number)=>number,x:number,z:number){
 return Math.abs(z-channel(x))<riverSurfaceHalfWidth?Math.max(0,waterLevel-floor(x,z)):0
}
export function wadingSpeed(depth:number){return 1-.13*smooth(.35,.56,depth)}
export const inland=(x:number,z:number)=>Math.hypot(x,z)<rim(Math.atan2(z,x));
// Sample a network of Catmull-Rom paths once. Rasterise only near each curve.
// Authored districts add actual destinations without moving campaign objectives.
export const districts=[
 {name:'Blackwater Hamlet',x:-19,z:-16,r:13},
 {name:'Rangers’ Hamlet',x:0,z:-115,r:18},
 {name:'Ashen Causeway',x:0,z:19,r:8},
 {name:'Verdant Court',x:0,z:48,r:11},
 {name:'Eastwatch Ruins',x:99,z:35,r:9}
] as const;
export const relicSite={x:-3.7,z:-13.8} as const;
const roads:XY[][]=[
 [[0,-115],[-19,-90],[-14,-64],[6,-43],[0,-12],[0,0],[1,12],[0,25],[0,36],[8,51],[28,73],[19,89],[1,109],[0,116],[0,123]],
 [[-51,87],[-43,102],[-29,111],[-12,113],[0,120]],
 [[-90,-22],[-90,-34],[-77,-56],[-54,-72],[-19,-90]],
 [[-90,-22],[-90,-11],[-75,15],[-46,31],[-27,22],[1,12]],
 [[0,-12],[-23,-21],[-44,-25],[-77,-56]],
 [[6,-43],[31,-37],[63,-49],[83,-23],[90,4],[90,13],[90,25],[76,47],[50,53],[28,73]],
 [[-46,31],[-65,43],[-72,66],[-51,87],[-25,80],[8,51]],
 [[90,25],[103,43],[91,71],[61,86],[28,73]],
 [[-54,-72],[-64,-95],[-48,-110]],
 [[63,-49],[75,-74],[52,-94],[20,-91],[-14,-64]],
 [[0,-12],[-9,-14],[-19,-16],[-25,-19],[-23,-21]],
 [[0,-115],[-9,-117],[-17,-116],[-19,-110],[-19,-90]],
 [[0,-115],[9,-116],[16,-113],[13,-107],[0,-103]],
 [[0,12],[-6,16],[-9,21],[-6,25],[0,25]],
 [[0,36],[-7,43],[0,48],[8,51]],
 [[90,25],[97,30],[99,35],[103,43]]
];
const distances=new Float32Array(601*601).fill(12);
for(const road of roads)for(let i=1;i<road.length;i++){
  const a=road[i-2]??road[0]!,b=road[i-1]!,c=road[i]!,d=road[i+1]??c;
  for(let j=0;j<=100;j++){
    const t=j/100;
    function axis(k:0|1){
      return 300+2*b[k]+t*((c[k]-a[k])+t*((2*a[k]-5*b[k]+4*c[k]-d[k])+t*(3*(b[k]-c[k])+d[k]-a[k])));
    }
    const x=axis(0),z=axis(1);
    for(let v=Math.floor(z)-10;v<=z+10;v++)for(let u=Math.floor(x)-10;u<=x+10;u++){
      const k=v*601+u;
      distances[k]=Math.min(distances[k]!,Math.sqrt((x-u)**2+(z-v)**2)/2);
    }
  }
}
export function trail(x:number,z:number){
  const u=300+x*2,v=300+z*2,i=Math.floor(u),j=Math.floor(v),k=j*601+i;
  const a=u-i,b=v-j;
  return (1-b)*((1-a)*distances[k]!+a*(distances[k+1]??12))+b*((1-a)*(distances[k+601]??12)+a*(distances[k+602]??12));
}
export const clearings=[{x:-41,z:44},{x:48,z:-62}];
const locations=(type:string,list:XY[])=>list.map(([x,z])=>({type,x,z}));
export const sites=[
  {x:0,z:30,type:'chapel'},{x:0,z:123,type:'gate'},
  ...locations('chest',[[5,-9],[-23,31],[36,53],[77,42],[-99,17],[88,-43],[-66,-79],[-5,-102],[-60,66],[99,53],[-92,-60],[50,93],[36,-107],[-34,-39],[-109,34],[71,-84],[-16,94],[19,-62]]),
  ...locations('shrine',[[-48,87],[3,101],[85,68],[43,-89]]),
  ...locations('forge',[[-40,-80],[61,91]]),
  ...locations('fountain',[[34,34],[-48,-25],[-95,65]]),
  ...locations('merchant',[[-85,-35],[85,26]])
];
export const discoveries=locations('discovery',[[-109,34],[36,-107],[-16,94]]);
export type Feature=Box & {style:string,facing?:1|-1};
/** The lodge is an open building, not a solid collision proxy. Keep the visual
 * feature coordinates unchanged, share precise walls/roof with all navigation. */
export function lodgeCollision(o:Feature):Box[]{
 const {x,z,bottom:y,width:w,depth:d}=o,boxes:Box[]=[]
 const add=(x:number,z:number,width:number,depth:number,height:number,bottom=y)=>boxes.push({x,z,width,depth,height,bottom,kind:'ruin'})
 for(const side of [-1,1]){
  add(x+side*(w/2-.14),z,.28,d,3.1)
  add(x+side*(w+2.3)/4,z+d/2-.14,(w-2.3)/2,.28,3.1)
  add(x+side*(w/2-.67),z-.35,.65,2.15,.61)
 }
 add(x,z-d/2+.14,w,.28,3.1)
 add(x,z-d/2+.72,1.85,1.1,1.06)
 add(x,z+d/2-.14,2.45,.29,.46,y+2.65)
 // Clear headroom for Ironclad; roof stops jumping through the solid rafters.
 add(x,z,w+.50,d+.60,.25,y+3.1)
 return o.facing===-1?boxes.map(b=>({...b,x:2*x-b.x,z:2*z-b.z})):boxes
}

export function grove(seedValue=seed){
  const noise=new Noise(seedValue);noise.SetFrequency(.022);
  const rng=randomStream(seedValue),heights=new Float32Array(301*301);
  const index=(x:number,z:number)=>(z+150)*301+x+150;
  for(let z=-150;z<=150;z++)for(let x=-150;x<=150;x++){
    // Cap ridge height by distance to protected routes and combat spaces.
    const water=Math.abs(z-channel(x));
    const bank=riverBankWidth(x)
    const d=Math.min(water-bank,Math.hypot(x,z+118)-6,Math.hypot(x+51,z+112)-6,Math.hypot(x,z+12)-3,
      ...clearings.map(s=>Math.hypot(x-s.x,z-s.z)-15),
      ...districts.map(s=>Math.hypot(x-s.x,z-s.z)-s.r),
      ...sites.map(s=>Math.hypot(x-s.x,z-s.z)-(s.type==='chapel'?9:s.type==='gate'?11:2.6)));
    const n=noise.GetNoise(x*.68,z*.68);
    const spine=1-Math.abs(noise.GetNoise(x*1.16,z*.87));
    // Defined ridge masses rather than uniform random hills; keep protected slopes.
    const ridge=16*Math.exp(-((x+35)**2+(z+52)**2)/441)+17*Math.exp(-((x-61)**2+(z-30)**2)/441)
      +18*Math.exp(-((x-28)**2+(z-104)**2)/256)+19*Math.exp(-((x+83)**2+(z-92)**2)/484)
      +17*Math.exp(-((x-101)**2+(z+64)**2)/400);
    const height=4.8+6*n+20*spine**2+ridge+1.5*noise.GetNoise(x*2,z*2);
    const cap=Math.max(0,Math.min(d*.39,Math.max(0,trail(x,z)-1.85)*2.85));
    const h=Math.min(cap,Math.max(0,height));
    heights[index(x,z)]=water<bank?riverBed(x,z):h;
  }
  // Two distance passes only lower peaks. Flat pads never get lifted.
  for(const sign of [1,-1])for(let j=-150;j<=150;j++)for(let i=-150;i<=150;i++){
    const x=i*sign,z=j*sign;
    if(Math.abs(z-channel(x))<riverBankWidth(x))continue;
    const p=index(x,z);
    if(i>-150)heights[p]=Math.min(heights[p]!,Math.max(0,heights[index(x-sign,z)]!)+.52);
    if(j>-150)heights[p]=Math.min(heights[p]!,Math.max(0,heights[index(x,z-sign)]!)+.52);
  }
  function ground(x:number,z:number){
    const i=Math.min(149,Math.max(-150,Math.floor(x))),j=Math.min(149,Math.max(-150,Math.floor(z)));
    const a=x-i,b=z-j,k=index(i,j);
    const h=heights[k]!,r=heights[k+1]!,t=heights[k+301]!,q=heights[k+302]!;
    return a+b<=1?h+(r-h)*a+(t-h)*b:q+(r-q)*(1-b)+(t-q)*(1-a);
  }
  const floor=(x:number,z:number)=>bridges.some(b=>Math.abs(x-b)<=2.6 && Math.abs(z-channel(b))<=4)?0:ground(x,z);
  const props:Feature[]=[];
  function add(style:string,x:number,z:number,width:number,depth:number,height:number,bottom=ground(x,z),facing?:1|-1){
    props.push({style,x,z,width,depth,height,bottom,kind:'ruin',...(facing?{facing}:{})});
  }
  // Riverbed is traversable terrain, not a continuous invisible wall.
  for(const b of bridges)for(const sign of [-1,1])add('rail',b+sign*2.34,channel(b),.38,8,.69,0);
  // An open stone circle, a hillside cache and a ruined observatory.
  for(let i=0;i<11;i++){
    const a=i*2*Math.PI/12;
    add('rune',-16+7*Math.cos(a),94+7*Math.sin(a),1.35,1.35,2.5+1.6*Math.cos(a*3)**2);
  }
  for(let i=0;i<9;i++){
    const a=-.26+i*.445;
    add('rock',-109+5.7*Math.cos(a),34+5.7*Math.sin(a),2.55,2.55,3+rng()*3);
  }
  for(const s of [-1,1]){
    add('watch',36+s*4,-106,2.6,2.6,s<0?9:5);
    add('wall',36+s*2,-102,3.8,1,1.9);
  }
  for(const s of [-1,1]){
    add('tower',s*6.6,123,2.6,3,6);
    add('wall',s*5,126,3.5,1.3,2.4);
    for(let i=0;i<5;i++)add('wall',s*4,27+i*2,1,1.98,[3,5,2,1,4][i]!);
    add('tower',s*2.7,25,1.35,1.35,5);
    add('wall',s*2.65,36,2.8,1,3.6);
    add('pillar',s*3.4,-8.1,.85,.85,s===1?2.3:3.15);
    add('oak',s*8,-10.8,.76,.76,s<0?5.6:6.2);
    add('pine',s*11,-15,.78,.78,6.8);
    add('rock',s*7.4,-11.1,1.6,1.7,1.55);
  }
  // A small open-sided wayfarer shelter on an existing side route.
  // Roof clearance stays above the player and supports jumping; the posts are the only ground obstacles.
  const shelterX=-7.5,shelterZ=-19.5,shelterY=ground(shelterX,shelterZ)
  add('shelter',shelterX,shelterZ,4.1,3.1,.72,shelterY+2.65)
  for(const dx of [-1.65,1.65])for(const dz of [-1.18,1.18])
    add('timber-post',shelterX+dx,shelterZ+dz,.36,.36,Math.max(2.4,shelterY+2.75-ground(shelterX+dx,shelterZ+dz)))
  // Broken boundary walls and boundary stones identify the lower settlement.
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const x=side*(5.5+i*1.6),z=-113+i*.6
    add('low-wall',x,z,1.45,.56,.75)
  }
  // Lodge and mill close the two southern road ends.
  add('lodge',0,-118,6,5,5);
  add('mill',-51,-112,5,5,6);
  // Blackwater: clustered buildings, a paved square and damaged boundaries.
  add('lodge',-15.5,-8.3,5.4,4.4,5,ground(-15.5,-8.3),-1);
  add('lodge',-25.1,-10.3,6.3,5.1,5,ground(-25.1,-10.3),-1);
  add('lodge',-26.0,-24.3,5.8,4.9,5);
  add('paving',-19,-17,8.4,5.7,.04);
  add('waystone',-21.5,-16,1.03,1.03,3.1);
  for(const [x,z] of [[-13,-19],[-15,-21],[-17,-22],[-25,-20],[-28,-16]] as const)
    add('low-wall',x,z,1.8,.65,.83);
  // Ranger hamlet expands the existing lodge without replacing it.
  add('lodge',-13,-121,6.8,5.6,5.2);
  add('lodge',12,-121,5.3,4.7,5.0);
  add('paving',-10,-117,4.0,3.0,.04);
  add('paving',10,-116,4.8,3.0,.04);
  for(const x of [-18,-16,8,10,16,18])add('low-wall',x,-123,1.7,.48,.72);
  // Ancient network: the Seal's pedestal, causeway, court and eastern watchpost.
  add('relic-plinth',relicSite.x,relicSite.z,1.2,1.18,.93);
  for(const x of [-7.7,7.7]){
    add('waystone',x,18,1.2,1.2,4.2);
    add('waystone',x,42,1.4,1.4,4.8);
    add('wall',x,50,2.4,1.0,2.2);
  }
  add('paving',0,47,12,7,.04);
  for(const x of [-10,10])add('ruined-arch',x,47,5.4,1.2,4.9);
  add('watch',96,37,3.3,3.3,7.0);
  add('ruined-arch',102,34,5,1.2,4.45);
  add('paving',99,33,5,4,.04);
  add('waystone',97,30,1.2,1.15,3.4);
  for(const site of sites)if(!['gate','chapel'].includes(site.type))add(site.type,site.x,site.z,1.3,1,site.type==='chest'?.85:2.55);
  const woodlandSites:{x:number,z:number}[]=[];
  for(let z=-146;z<148;z+=3.75)for(let x=-146;x<148;x+=3.75){
    const a=x+rng()*3,b=z+rng()*3;
    if(districts.some(s=>Math.hypot(a-s.x,b-s.z)<s.r+.5)||Math.hypot(a-shelterX,b-shelterZ)<4.5||Math.hypot(a,b+118)<8||Math.hypot(a+51,b+112)<8||Math.hypot(a,b-123)<11||Math.hypot(a,b)>rim(Math.atan2(b,a))-6||discoveries.some(c=>Math.hypot(a-c.x,b-c.z)<10)||clearings.some(c=>Math.hypot(a-c.x,b-c.z)<15)||Math.abs(b-channel(a))<6 || trail(a,b)<4 || sites.some(s=>Math.hypot(a-s.x,b-s.z)<6) || Math.hypot(a,b+12)<13)continue;
    const density=noise.GetNoise(a*.73+42,b*.73-23);
    if(rng()>(density>.04?.73:.055))continue;
    const stone=rng(),variant=rng(),size=rng()
    if(woodlandSites.some(p=>(p.x-a)**2+(p.z-b)**2<3.8**2))continue
    const elevation=ground(a,b)
    if((stone<.045&&elevation>3)||elevation>10&&stone<.54){
      add('rock',a,b,1.55+variant*1.4,1.35+variant*1.45,.85+size*(elevation>8?3.6:1.6));
    }else {
      // Gradual stand height and species transition across altitude, not abrupt per-tree extremes.
      const pine=elevation>6?variant<.70:variant<.34
      const h=5.9+size*2.4+Math.max(0,density)*2.0+(pine?.65:0)
      add(pine?'pine':'oak',a,b,.72+h*.025,.70+h*.025,h)
    }
    woodlandSites.push({x:a,z:b});
  }
  for(let i=0;i<244;i++){
    const a=i*2*Math.PI/244,r=rim(a),x=r*Math.cos(a),z=r*Math.sin(a);
    const massif=(.5+.5*Math.sin(5*a+.6))**2;
    const h=5+massif*(12+14*rng())+rng()*5+4*Math.sin(23*a)**4;
    add('cliff',x,z,9,9,h);
    if(i%3===0 && h>12){
      const q=r-5-rng()*6,u=q*Math.cos(a),v=q*Math.sin(a);
      if(!sites.some(s=>Math.hypot(u-s.x,v-s.z)<(s.type==="gate"?19:11))&&trail(u,v)>4.5)
        add('cliff',u,v,6,6,h*.61);
    }
  }
  // Broken granite spurs mark the high ground without closing the passes.
  for(const [x,z,angle,count] of [[-108,77,-.6,6],[104,-47,2.76,6],[-90,-84,.32,4],[58,105,-2.3,5],[8,-128,1.2,5]] as const){
    for(let j=0;j<count;j++){
      const u=x+4*j*Math.cos(angle)+rng()*1.8,v=z+4*j*Math.sin(angle)+rng()*1.8;
      if(trail(u,v)<5||Math.abs(v-channel(u))<9||sites.some(s=>Math.hypot(s.x-u,s.z-v)<10)||
         clearings.some(c=>Math.hypot(c.x-u,c.z-v)<18))continue;
      add('cliff',u,v,5.5,5.5,4+(count-j)*1.6+rng()*3);
    }
  }
  // Trim only the two foreground sightlines after generation to keep the seed stable.
  const fronts=[[0,-118],[-51,-112]] as const;
  for(let i=props.length-1;i>=0;i--){
    const o=props[i]!;
    if(o.style!=='oak'&&o.style!=='pine'&&o.style!=='rock')continue;
    if(Math.abs(o.z-channel(o.x))<9.1||fronts.some(([x,z])=>o.z>z && o.z<z+16 && Math.abs(o.x-x)<7))
      props.splice(i,1);
  }
  return {ground,floor,props,heights,colliders:props.flatMap(o=>{
    if(o.style==='lodge')return lodgeCollision(o);
    if(o.style==='paving')return [];
    if(o.style==='ruined-arch')return [-1,1].map(sign=>({...o,x:o.x+sign*(o.width/2-.56),width:1.12,height:o.height-1.2}));
    return [o];
  })};
}

const places:[number,number,number,string][]=[
  [-109,34,8,'Hollow of the Cairns'],[36,-107,9,'Twin Beacons'],[-16,94,10,'Moonstone Circle'],
  [0,-118,10,'Ranger Lodge'],[-51,-112,10,'Windfall Mill'],[0,123,10,'The North Gate'],[0,30,10,'Chapel of the Ash'],
  [-41,44,14,'Stag Meadow'],[48,-62,14,'Foxglove Downs'],
  [-90,-22,7,'West Crossing'],[0,0,6,'Blackwater Bridge'],[90,13,7,'East Crossing'],
  [0,-12,9,'South Bank · Cross the bridge to reach the chapel'], ...districts.map(d=>[d.x,d.z,d.r,d.name] as [number,number,number,string])
];
export function placeName(x:number,z:number){
  for(const [a,b,r,name] of places)if((x-a)**2+(z-b)**2<r*r)return name;
  return 'Eldergrove';
}
