import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {randomStream} from '../gameplay/eldergrove';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial'
import type {Material} from '@babylonjs/core/Materials/material'
import {terrainMicroPixels,smooth} from './terrain-art'
import {craftedSurface,surfaceForColor,atlasUV,linear} from './surfaces'

export const crystalSites=Array.from({length:6},(_,i)=>({x:24*Math.sin((i+.5)*Math.PI/3),z:24*Math.cos((i+.5)*Math.PI/3)}));
const empty=new Set<number>();
import type { Scene } from '@babylonjs/core/scene';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { arenaX, arenaRadius, exitZ, north } from '../gameplay/gates';
import type { Gates } from '../gameplay/gates';

export function gateways(scene:Scene){
  function material(hex:string, glow=0){
    const m=new StandardMaterial(hex,scene);
    m.diffuseColor=Color3.FromHexString(hex);m.specularColor=Color3.Black();
    m.emissiveColor=m.diffuseColor.scale(glow);return m;
  }
  const ash=material('#686F60'),silver=material('#A5AA91'),brass=material('#BC9452');
  const dark=material('#3C443C'),fire=material('#F4A747',.62),ice=material('#70EAD7',.65);
  function block(parent:TransformNode,m:StandardMaterial,x:number,y:number,z:number,width:number,height:number,depth:number){
    const b=CreateBox('masonry',{width,height,depth},scene);
    b.position.set(x,y,z);b.material=m;b.parent=parent;return b;
  }
  function ring(parent:TransformNode,m:StandardMaterial,d:number,y:number,thickness:number){
    // Keep the long arc smooth without Babylon's same tessellation in both
    // angular axes (64x64 was ~13k triangles per thin ornamental ring).
    const steps=d>16?64:40,profile=6,r=d*.5,t=thickness*.5
    const positions:number[]=[],normals:number[]=[],indices:number[]=[]
    for(let i=0;i<steps;i++){
      const a=i*2*Math.PI/steps,u=Math.sin(a),v=Math.cos(a)
      for(let j=0;j<profile;j++){
        const b=j*2*Math.PI/profile,cos=Math.cos(b),sin=Math.sin(b)
        positions.push((r+cos*t)*u,y+sin*t,(r+cos*t)*v)
        normals.push(u*cos,sin,v*cos)
        const k=i*profile+j,next=((i+1)%steps)*profile+j,j1=i*profile+(j+1)%profile,next1=((i+1)%steps)*profile+(j+1)%profile
        indices.push(k,next1,next,k,j1,next1)
      }
    }
    const mesh=new Mesh('inlay',scene),data=new VertexData()
    data.positions=positions;data.normals=normals;data.indices=indices;data.applyToMesh(mesh)
    mesh.parent=parent;mesh.material=m;mesh.isPickable=false
  }
  function disk(parent:TransformNode,m:PBRMaterial|StandardMaterial,d:number,y:number){
    const b=CreateCylinder('paving',{height:.22,diameter:d,tessellation:64},scene);
    if(m instanceof PBRMaterial?m.albedoTexture:m.diffuseTexture){
      // Project both caps in metres to avoid radial streaks at the apron seam.
      const xyz=b.getVerticesData('position')!,uv=[]
      for(let i=0;i<xyz.length;i+=3)uv.push(xyz[i]!/70,xyz[i+2]!/70)
      b.setVerticesData('uv',uv,false,2)
    }
    b.position.y=y-.11;b.parent=parent;b.material=m;b.receiveShadows=true;
  }
  const court=new TransformNode('King’s threshold',scene);
  court.position.set(0,0,north);
  const arena=new TransformNode('Ancient Forest Beast · The dusk sanctuary',scene);
  arena.position.x=arenaX;
  const rand=randomStream(7091)
  // Continuous moss/soil blending and real roughness/normal data for the
  // sanctuary surface. Paths and the collision plane remain unchanged.
  const earth=new PBRMaterial('Sanctuary moss and weathered soil',scene),pixels=new Uint8Array(256*256*4)
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const x=i*Math.PI/128,z=j*Math.PI/128,k=4*(j*256+i)
    const moss=.5+.20*Math.sin(x*2+Math.sin(z*3))+.16*Math.sin(z*3-x)+.04*Math.sin(x*5+z*6)
    const soil=1-smooth(.15,.78,moss),grain=2.4*Math.sin(x*32+Math.cos(z*21))*Math.cos(z*27+x*8)
    pixels.set([Math.round(81+soil*34+grain),Math.round(104-soil*8+grain),Math.round(62+soil*10+grain),255],k)
  }
  const ground=RawTexture.CreateRGBATexture(pixels,256,256,scene,true,false,Texture.TRILINEAR_SAMPLINGMODE)
  ground.wrapU=ground.wrapV=Texture.WRAP_ADDRESSMODE;ground.uScale=ground.vScale=3;ground.anisotropicFilteringLevel=8
  const maps=terrainMicroPixels(),micro=(data:Uint8Array,name:string)=>{
    const t=RawTexture.CreateRGBATexture(data,maps.size,maps.size,scene,true,false,Texture.TRILINEAR_SAMPLINGMODE)
    t.name=name;t.gammaSpace=false;t.wrapU=t.wrapV=Texture.WRAP_ADDRESSMODE;t.uScale=t.vScale=28;t.anisotropicFilteringLevel=4;return t
  }
  const rough=micro(maps.orm,'Sanctuary PBR surface ORM'),relief=micro(maps.normal,'Sanctuary surface normal');relief.level=.48
  function paving(m:PBRMaterial){
    m.albedoTexture=ground;m.metallic=0;m.roughness=1;m.metallicTexture=rough;m.useRoughnessFromMetallicTextureAlpha=false;m.useRoughnessFromMetallicTextureGreen=true;m.useAmbientOcclusionFromMetallicTextureRed=true
    m.bumpTexture=scene.getEngine().getCaps().standardDerivatives?relief:null;m.specularIntensity=.34;m.environmentIntensity=.78;return m
  }
  paving(earth);disk(arena,earth,arenaRadius*2,0)
  const outskirts=paving(new PBRMaterial('Sanctuary outer earth',scene));outskirts.albedoColor=new Color3(.78,.80,.68)
  disk(arena,outskirts,108,-.24)
  // Tapered segments batched by sector so foreground trunks never mask the player.
  function batch(name:string,m:Material,parent=arena){
    const pos:number[]=[],idx:number[]=[],rgb:number[]=[],uv:number[]=[]
    function form(x:number,y:number,z:number,r:number,X:number,Y:number,Z:number,R:number,c:number,n=7){
      for(let i=0;i<n;i++){
        const j=pos.length/3,hue=.86+.14*Math.sin(i*11.3)
        const v=(u:number,v:number,w:number,radius:number,a:number,f:number)=>{
          pos.push(u+Math.sin(a)*radius,v,w+Math.cos(a)*radius)
          const R=(c>>16)/255,G=((c>>8)&255)/255,B=(c&255)/255
          rgb.push(linear(R*f),linear(G*f),linear(B*f),1)
          uv.push(...atlasUV(surfaceForColor(R,G,B),(a%(Math.PI*2)+Math.PI*2)%(Math.PI*2)/(Math.PI*2),Y===y?.5:Math.max(0,Math.min(1,(v-y)/(Y-y)))))
        }
        const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n
        v(x,y,z,r,a,hue*.92);v(X,Y,Z,R,a,hue);v(X,Y,Z,R,b,hue);v(x,y,z,r,b,hue*.92)
        v(X,Y,Z,0,0,1.12)
        idx.push(j,j+1,j+2,j,j+2,j+3,j+4,j+2,j+1)
      }
    }
    function polygon(points:number[][],color:number){
      const j=pos.length/3
      const r=(color>>16)/255,g=((color>>8)&255)/255,b=(color&255)/255,surface=surfaceForColor(r,g,b)
      const a=points[0]!,range=Math.max(.001,...points.map(p=>Math.hypot(p[0]!-a[0]!,p[1]!-a[1]!,p[2]!-a[2]!)))
      for(const p of points){pos.push(p[0]!,p[1]!,p[2]!);rgb.push(linear(r),linear(g),linear(b),1);uv.push(...atlasUV(surface,.5+(p[0]!-a[0]!)/range*.5,.5+(p[1]!-a[1]!+p[2]!-a[2]!)/range*.35))}
      for(let k=1;k<points.length-1;k++)idx.push(j,j+k,j+k+1)
    }
    // Bevelled stones defined by a flat footprint. Sides close cracks between
    // neighbouring pavers without creating gameplay obstacles.
    function slab(x:number,z:number,angle:number,w:number,d:number,h:number,color:number,y=.015){
      const c=Math.cos(angle),s=Math.sin(angle),r=.17*Math.min(w,d)
      const local=[[-w/2+r,-d/2],[w/2-r,-d/2],[w/2,-d/2+r],[w/2,d/2-r],[w/2-r,d/2],[-w/2+r,d/2],[-w/2,d/2-r],[-w/2,-d/2+r]]
      const top=local.map(([u,v])=>[x+u!*c-v!*s,y+h,z+u!*s+v!*c])
      polygon(top,color)
      const side=(Math.round((color>>16)*.71)<<16)|(Math.round(((color>>8)&255)*.71)<<8)|Math.round((color&255)*.71)
      for(let k=0;k<top.length;k++){
        const a=top[k]!,b=top[(k+1)%top.length]!
        polygon([[a[0]!,y,a[2]!],a,b,[b[0]!,y,b[2]!]],side)
      }
    }
    function finish(){
      const mesh=new Mesh(name,scene),data=new VertexData(),normal:number[]=[]
      VertexData.ComputeNormals(pos,idx,normal)
      data.positions=pos;data.indices=idx;data.normals=normal;data.colors=rgb;data.uvs=uv;data.applyToMesh(mesh)
      mesh.parent=parent;mesh.material=m;mesh.isPickable=false;mesh.receiveShadows=true;return mesh
    }
    return {form,polygon,slab,finish}
  }
  const bark=craftedSurface(scene,'Sanctuary crafted bark and masonry',true,false)
  // The great inner seal is a worn mosaic, not a solid bright platform.
  // Every component below is decorative and kept under .12m above the flat
  // collision plane; large shapes remain beyond the 35m playable boundary.
  const stonework=batch('Weathered mosaic and pilgrimage paths',bark)
  const stone=[0x9c9e82,0xa4a18a,0x909780,0xaaa38c,0x858e76,0xaba992]
  const pick=(a:number[])=>a[Math.floor(rand()*a.length)]!
  // Discontinuous remnants of the old cloister flank the processional way.
  for(const [x,z,angle] of [[-14,12,.37],[11,17,-.48],[17,-9,.82],[-18,-6,-.25]] as const){
    for(let row=-3;row<=3;row++)for(let col=-1;col<=1;col++){
      if(rand()<.23)continue
      const u=col*1.56,v=row*1.27
      stonework.slab(x+u*Math.cos(angle)-v*Math.sin(angle),z+u*Math.sin(angle)+v*Math.cos(angle),
        angle+.12*(rand()-.5),1.45,1.15,.03,pick(stone))
    }
  }
  // Six radial paths mark the springs. Spacing leaves uninterrupted dodging room.
  for(let k=0;k<6;k++){
    const a=(k+.5)*Math.PI/3
    for(let r=9;r<32;r+=1.8){
      if(rand()<.20)continue
      for(const side of [-1,1]){
        const x=r*Math.sin(a)+side*.72*Math.cos(a),z=r*Math.cos(a)-side*.72*Math.sin(a)
        stonework.slab(x,z,-a+(rand()-.5)*.12,1.28,1.58,.026+rand()*.019,pick(stone))
      }
    }
  }
  // A north/south processional aisle leads straight to the exit.
  for(let z=-29;z<=29;z+=1.75){
    if(Math.abs(z)<7)continue
    for(let i=-1;i<=1;i++){
      if(rand()<.15)continue
      stonework.slab(i*1.45+.11*Math.sin(z),z,rand()*.13-.065,1.32,1.6,.026,pick(stone))
    }
  }
  // The sanctuary's original eight-leaf seal: bronze relief on pale stone.
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,c=Math.cos(a),d=Math.sin(a)
    function P(radius:number,width:number){return [c*width+d*radius,.06,-d*width+c*radius]}
    stonework.polygon([P(.65,0),P(2.28,-.6),P(4.78,0),P(2.28,.6)].reverse(),0xb4a27d)
    stonework.polygon([P(1.18,0),P(2.22,-.3),P(3.92,0),P(2.22,.3)].reverse().map(p=>[p[0]!,.066,p[2]!]),0x7b8d62)
  }
  stonework.finish()
  const fernery=batch('Moss, fern and fallen-leaf detail',bark)
  for(let i=0;i<410;i++){
    const a=rand()*Math.PI*2,r=8+Math.sqrt(rand())*26,x=r*Math.sin(a),z=r*Math.cos(a)
    if(Math.abs(Math.sin((a-Math.PI/6)*3))<.09||Math.abs(x)<2.7)continue
    const color=pick([0xb08d48,0xb4ac61,0x826941,0x75904d,0x67804d])
    const q=.075+rand()*.22,h=rand()*Math.PI
    fernery.slab(x,z,h,q,q*.57,.01,color,.012)
    if(i%9===0&&r>26){
      for(let k=0;k<5;k++){
        const a=k*Math.PI*.4+rand()*.3,w=.10+rand()*.06,L=.32+rand()*.36,u=Math.sin(a),v=Math.cos(a)
        fernery.polygon([[x,.015,z],[x+u*L*.46+v*w,.19,z+v*L*.46-u*w],[x+u*L,.09,z+v*L],[x+u*L*.46-v*w,.19,z+v*L*.46+u*w]],pick([0x718e4b,0x799d55,0x9bb56b]))
      }
    }
  }
  fernery.finish()
  // Distant groves and ruined ambulatory, separately batched so the nearest
  // sector can disappear when a wide camera would otherwise be behind it.
  const forest=Array.from({length:16},(_,i)=>{
    const {form,slab,finish}=batch('Sanctuary grove and ruined cloister',bark)
    const A=(3*i+1)*Math.PI/24,R=39.4
    const tx=Math.cos(A),tz=-Math.sin(A),rx=Math.sin(A),rz=Math.cos(A)
    const X=R*rx,Z=R*rz
    // Layer the silhouette behind the arches, leaving a gap above the north pass.
    if(i!==0&&i!==15){
      const ridge=7+6*Math.cos(A*3+.3)**2
      for(const k of [-1,0,1]){
        const x=rx*55+k*7*tx,z=rz*55+k*7*tz,y=ridge+4*Math.sin(A*7+k)
        form(x,-1,z,10,x+tx*3,y*.69,z+tz*3,6,0x485954,7)
        form(x+tx*3,y*.69,z+tz*3,6,x+tx*5,y,z+tz*5,2.3,0x627264,7)
      }
    }
    // Partially ruined cloister, with individual courses and carved capitals.
    for(const side of [-1,1]){
      const x=X+side*1.95*tx,z=Z+side*1.95*tz,height=side===1&&i%3===0?2.6:5.2
      slab(x,z,-A,2.05,2.1,.28,0x848d78,-.27)
      slab(x,z,-A,1.7,1.8,.25,0xa0a38a,.01)
      for(let y=.25;y<height;y+=.68){
        slab(x,z,-A+(rand()-.5)*.035,1.22-rand()*.09,1.28,Math.min(.684,height-y+.08),pick(stone),y)
      }
      // Roots climb from outside the walkable rim into the capital.
      if((i+side)%3===0){
        const px=x-rx*.73,pz=z-rz*.73
        form(px-rx*2.4,-.16,pz-rz*2.4,.22,px+tx,.55,pz+tz,.54,0x51402c)
        form(px+tx,.55,pz+tz,.54,px-tx*.49,height*.52,pz-tz*.49,.32,0x695134)
        form(px-tx*.49,height*.52,pz-tz*.49,.32,px+tx*.4,height,pz+tz*.4,.09,0x866545)
      }
      if(height>5){
        slab(x,z,-A,1.60,1.58,.23,0x9c9b81,height-.04)
        slab(x,z,-A,1.85,1.7,.20,0x879077,height+.19)
      }
    }
    if(i%3!==0){
      // Voussoirs form a gently curved arch, arcing outside the fighting circle.
      for(let j=0;j<=8;j++){
        const a=j*Math.PI/8,x=X+Math.cos(a)*1.98*tx,z=Z+Math.cos(a)*1.98*tz,y=5.38+Math.sin(a)*1.48
        form(x,y-.28,z,.52,x,y+.25,z,.59,pick(stone),6)
      }
      // Fragments of the broken lintel frame the opening rather than walling it in.
      for(let j=-1;j<=1;j++)slab(X+j*1.3*tx,Z+j*1.3*tz,-A,1.2,1.42,.36,0x879078,6.98)
    }
    for(let j=0;j<7;j++){
      const t=(rand()-.5)*5.8,r=1+rand()*2.2
      const x=X+t*tx-r*rx,z=Z+t*tz-r*rz
      form(x,-.19,z,.8+rand()*.6,x+.3,.45+rand()*.5,z+.1,.18,0x77836b,5)
    }
    for(let j=0;j<3;j++){
      if((i+j*3)%4===0||i===0&&j<2)continue
      const a=(3*i+j)*Math.PI/24,r=j===0?42.5:46+rand()*5
      const x=r*Math.sin(a),z=r*Math.cos(a),h=13+rand()*9
      const dx=Math.cos(a)*(1+rand()*2),dz=-Math.sin(a)*(1+rand()*2)
      const timber=pick([0x665344,0x776044,0x685a46,0x7e664c])
      form(x,-.3,z,2.7+rand(),x+dx,5,z+dz,1.7,timber,9)
      form(x+dx,5,z+dz,1.7,x,h*.73,z,1.04,timber,9)
      form(x,h*.73,z,1.04,x+dx*.6,h,z+dz*.6,.4,0x796449,7)
      for(let l=0;l<6;l++){
        const angle=l*Math.PI/3+a,u=Math.sin(angle),w=Math.cos(angle)
        form(x+u*4.8,-.2,z+w*4.8,.20,x+u*2,1.9,z+w*2,.91,0x69543a)
        form(x+u*2,1.9,z+w*2,.91,x+dx,4+rand()*3,z+dz,.68,0x89714d)
        const start=5.5+l*.75
        form(x+dx,start,z+dz,.83,x+u*3.8,h*.74+l*.35,z+w*3.8,.59,timber)
        form(x+u*3.8,h*.74+l*.35,z+w*3.8,.59,x+u*6.7+dx,h+l*.50,z+w*6.7+dz,.13,0x95754b)
        const foliage=pick([0x54794e,0x658750,0x708a50,0x759d5c,0x819c59])
        const fy=h+l*.48
        form(x+u*4,fy-2.1,z+w*4,1.2,x+u*5,fy+.1,z+w*5,4.4,foliage,8)
        form(x+u*5,fy+.1,z+w*5,4.4,x+u*4.5,fy+2.7,z+w*4.5,2.25,foliage,8)
        form(x+u*4.5,fy+2.7,z+w*4.5,2.25,x+u*4.1,fy+4.2,z+w*4.1,.31,0x9da966,7)
      }
      // A low secondary canopy breaks the bare trunks around the damaged cloister.
      if(j===0&&i%3!==1){
        const y=6.7+1.35*Math.sin(i*4)
        form(x+dx,4,z+dz,.68,x-rx*4,y,z-rz*4,.24,0x66523a)
        for(const k of [-1,0,1]){
          const px=x-rx*4+tx*k*2.6,pz=z-rz*4+tz*k*2.6,h0=y-.85*k*k
          form(px,h0-1,pz,.66,px+tx,h0,pz+tz,3.48,0x3b583a)
          form(px+tx,h0,pz+tz,3.48,px,h0+1.74,pz,1.77,0x69894b)
          form(px,h0+1.74,pz,1.77,px-tx,h0+2.22,pz-tz,.36,0x9dae61)
        }
      }
      // Small torn moss shelves break up each main trunk.
      for(let k=0;k<4;k++){
        const q=a+k*1.57,u=Math.cos(q),v=Math.sin(q),y=1.2+k*.68
        form(x+u*2.1,y-.11,z+v*2.1,.22,x+u*2.1,y+.15,z+v*2.1,.78,0x79924e)
      }
    }
    return finish()
  })
  const mint=material('#ffffff',.42);mint.backFaceCulling=false
  const emerald=material('#5DC5A7',.33)
  const springPedestals=batch('Six healing spring altars',bark)
  const crystals=crystalSites.map(({x,z})=>{
    // The low relief does not obstruct movement or change pickup radius.
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      springPedestals.slab(x+Math.sin(a)*1.83,z+Math.cos(a)*1.83,-a,.97,.52,.08,0x9ba88d,.016)
    }
    springPedestals.form(x,-.045,z,1.28,x,.075,z,1.18,0x729c83,10)
    springPedestals.form(x,.075,z,1.18,x,.14,z,.93,0x8a9b80,10)
    const {form,finish}=batch('Springlight · 25 HP',mint)
    for(let j=0;j<8;j++){
      const a=j*Math.PI*.35,u=j?Math.sin(a)*.62:0,v=j?Math.cos(a)*.62:0
      const h=j?.50+rand()*.58:1.83,r=j?.18+.06*rand():.41
      const tilt=.4+.2*rand()
      form(.4*u,0,.4*v,r*.72,u,h,v,r,0x2b9e92,5)
      form(u,h,v,r,u*(1+tilt),h+.55,v*(1+tilt),.006,0xb3f9da,5)
    }
    const mesh=finish();mesh.position.set(x,.11,z)
    ring(mesh,emerald,2.95,.015,.08)
    ring(mesh,emerald,2.30,.02,.035)
    return mesh
  })
  springPedestals.finish()
  // Small pools of magical light and airborne wisps, deliberately not a
  // shadow-casting light per crystal, to keep frame cost bounded.
  const glow=material('#DBE8A4',.86);glow.disableLighting=true
  const motePool=Array.from({length:16},(_,i)=>{
    const a=i*Math.PI*2/16,r=27+rand()*8
    const {form,finish}=batch('Lantern pollen',glow)
    form(0,-.11,0,0,0,0,0,.12,0xf1d995,4)
    form(0,0,0,.12,0,.16,0,0,0xf9e8b4,4)
    const m=finish()
    return {m,x:r*Math.sin(a),z:r*Math.cos(a),y:1.1+rand()*2.2,phase:rand()*Math.PI*2}
  })
  const fog=scene.fogColor.clone(),sky=scene.clearColor.clone()
  const savedFogStart=scene.fogStart,savedFogEnd=scene.fogEnd
  const dusk=[new Color3(.51,.615,.59),new Color3(.54,.53,.42),new Color3(.59,.43,.34)]
  const sun=scene.lights.find(l=>l.name==='sun'),ambient=scene.lights.find(l=>l.name==='sky')
  const savedSun=sun?.diffuse.clone(),savedAmbient=ambient?.diffuse.clone()
  const savedSunIntensity=sun?.intensity,savedAmbientIntensity=ambient?.intensity
  const phaseLight=[Color3.FromHexString('#FFE5B9'),Color3.FromHexString('#FFE1A1'),Color3.FromHexString('#FFD0A0')]
  let inside=false
  const out=new TransformNode('Return dais',scene);out.parent=arena;out.position.z=exitZ;
  out.scaling.set(.9,.76,.9)
  function build(base:TransformNode,light:StandardMaterial){
    disk(base,dark,10,.035);disk(base,ash,9.3,.055);
    for(const d of [9.4,6.8,5.9])ring(base,brass,d,.065,.09);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      block(base,light,4*Math.sin(a),.079,4*Math.cos(a),.14,.04,.43).rotation.y=a;
    }
    const arch=new TransformNode('rising gate',scene);arch.parent=base
    const panel=batch('Threshold relief masonry',bark,arch)
    for(const side of [-1,1]){
      const x=side*2.78
      // Chamfered bases and overlapping courses replace plain vertical boxes.
      panel.slab(x,0,0,1.74,1.92,.25,0x96987c,.08)
      panel.slab(x,0,0,1.54,1.71,.18,0x777d63,.33)
      panel.slab(x,0,0,1.28,1.45,3.57,0x676f5d,.51)
      for(let i=0;i<6;i++){
        panel.slab(x,0,i%2?.035:-.035,1.43,1.64,.48,i%2?0x898e73:0x979a83,.60+i*.56)
      }
      panel.slab(x,0,0,1.72,1.85,.21,0xa4a28a,4.02)
      panel.slab(x,0,0,1.53,1.73,.16,0x777f65,4.23)
      for(const front of [-1,1]){
        const z=front*.89
        block(arch,brass,x,.6,z,.91,.14,.075)
        block(arch,brass,x,3.86,z,.91,.14,.075)
        block(arch,dark,x,2.19,z,.57,2.94,.09)
        block(arch,brass,x,2.19,z+front*.071,.075,2.67,.035)
        for(let n=0;n<4;n++){
          const y=1.18+n*.68
          block(arch,light,x,y,z+front*.14,.18,.38,.04).rotation.z=Math.PI/4
          block(arch,light,x,y+.14,z+front*.14,.21,.055,.04).rotation.z=-side*.42
        }
      }
      // Root fragments clutch the outer feet of the columns, outside the aperture.
      for(let j=0;j<3;j++){
        panel.form(x+side*(.65+j*.19),.02,(j-1)*.61,.17,x+side*.43,.64+j*.4,(j-1)*.48,.24,0x8c7953,5)
        panel.form(x+side*.43,.64+j*.4,(j-1)*.48,.24,x+side*.54,1.2+j*.47,(j-1)*.45,.07,0x7f8a52,5)
      }
    }
    panel.finish()
    // The inside remains 4.3m wide (same collision aperture).
    for(let i=0;i<15;i++){
      const a=(i-7)*Math.PI/15,sx=2.78*Math.sin(a),y=4.18+2.78*Math.cos(a)
      block(arch,i===7?brass:i%2?ash:silver,sx,y,0,.59,i===7?1.53:1.08,1.54).rotation.z=-a
      for(const side of [-1,1]){
        block(arch,dark,sx,y,side*.79,.47,.82,.10).rotation.z=-a
        block(arch,brass,2.43*Math.sin(a),4.18+2.43*Math.cos(a),side*.865,.39,.10,.06).rotation.z=-a
        if(i%2===0)block(arch,light,2.73*Math.sin(a),4.18+2.73*Math.cos(a),side*.864,.13,.26,.045).rotation.z=-a
      }
    }
    for(const z of [-.93,.93]){
      block(arch,brass,0,7.04,z,.74,.74,.16).rotation.z=Math.PI/4
      block(arch,light,0,7.04,z+Math.sign(z)*.13,.43,.43,.06).rotation.z=Math.PI/4
    }
    // One arched, translucent surface with a procedurally painted spiral.
    // This avoids a rectangular screen sticking through masonry, multiple
    // overlapping transparent quads, and any image-download dependency.
    const veil=material(light===fire?'#F5B769':'#73EAD2',.72)
    veil.disableLighting=true;veil.backFaceCulling=false
    const texData=new Uint8Array(128*128*4),warm=light===fire
    for(let j=0;j<128;j++)for(let i=0;i<128;i++){
      const x=(i-64)/64,y=(j-64)/64,r=Math.sqrt(x*x+y*y),a=Math.atan2(y,x)
      const spiral=.5+.5*Math.sin(16*r-3*a+1.3*Math.sin(8*r+a))
      const shimmer=.5+.5*Math.cos(19*r+5*a)
      const v=.30+.47*spiral+.16*shimmer
      const k=(j*128+i)*4
      texData[k]=Math.round((warm?251:92)*v)
      texData[k+1]=Math.round((warm?176:238)*v)
      texData[k+2]=Math.round((warm?85:205)*v)
      texData[k+3]=Math.round(100+105*spiral)
    }
    const spiral=RawTexture.CreateRGBATexture(texData,128,128,scene,true,false,Texture.NEAREST_SAMPLINGMODE)
    spiral.hasAlpha=true
    veil.diffuseTexture=spiral;veil.emissiveTexture=spiral;veil.useAlphaFromDiffuseTexture=true
    veil.alpha=.83;veil.disableDepthWrite=true;veil.emissiveColor=Color3.White()
    const veilP=[0,2.8,0],veilUV=[.5,.442],veilI:number[]=[]
    const outline=[[-2.16,.13],[2.16,.13],[2.16,4.18]]
    for(let i=1;i<=24;i++)outline.push([2.16*Math.cos(i*Math.PI/24),4.18+2.16*Math.sin(i*Math.PI/24)])
    for(const [x,y] of outline){veilP.push(x!,y!,0);veilUV.push(.5+x!/4.32,y!/6.34)}
    for(let i=1;i<=outline.length;i++)veilI.push(0,i,i===outline.length?1:i+1)
    const curtain=new Mesh('Spiral threshold',scene),data=new VertexData(),normal:number[]=[]
    VertexData.ComputeNormals(veilP,veilI,normal)
    data.positions=veilP;data.indices=veilI;data.uvs=veilUV;data.normals=normal
    data.applyToMesh(curtain);curtain.parent=arch;curtain.material=veil;curtain.isPickable=false
    const sigil=CreateTorus('Elder rune', {diameter:2.8,thickness:.045,tessellation:32},scene)
    sigil.parent=arch;sigil.rotation.x=Math.PI/2;sigil.position.set(0,3,-.023);sigil.material=light;sigil.isPickable=false
    // Two braided roots uncurl from the sill as the keystone rises.
    const braces=[-1,1].map(side=>{
      const root=new TransformNode('threshold root',scene)
      root.parent=base;root.position.set(side*3.6,.03,-.8)
      const wood=batch('braided oak',bark,root)
      for(let strand=0;strand<3;strand++){
        const point=(i:number)=>{
          const a=i*.86+strand*2.094
          return {x:-side*i*.37,y:.19+.38*Math.sin(i*.4)+.13*Math.cos(a),z:.18*Math.sin(a),r:.21-i*.024}
        }
        for(let i=0;i<8;i++){
          const u=point(i),v=point(i+1)
          wood.form(u.x,u.y,u.z,u.r,v.x,v.y,v.z,v.r,[0x604630,0x866140,0x524631][strand]!)
        }
      }
      wood.finish()
      return {root,side}
    })
    const grit=[-1,1].map(side=>{
      const chips=batch('Sill fragments',bark,base)
      for(let i=0;i<19;i++){
        const x=side*(1.87+1.5*Math.sin(i*4.2)),z=-1.18+.6*Math.sin(i*3.1)
        chips.slab(x,z,i*.7,.05+.03*(i%5),.12,.048,0x9e8560,.24+.54*Math.cos(i)*Math.cos(i))
      }
      return {mesh:chips.finish(),side}
    })
    return (t:number,clock:number,reduced:boolean)=>{
      for(const {mesh,side} of grit){
        const u=(t-.27)/.53
        mesh.setEnabled(!reduced&&u>0&&u<1)
        if(mesh.isEnabled()){
          mesh.position.set(side*u*.83,0,-u*.77)
          mesh.scaling.y=4*u*(1-u)
          mesh.rotation.y=side*.23*u
        }
      }
      const release=Math.min(1,t*1.45)
      for(const {root,side} of braces){
        root.setEnabled(t>0)
        root.rotation.z=-side*(reduced?1.4:release*release*(3-2*release)*1.4)
      }
      arch.setEnabled(t>0);arch.position.y=-8.1*(1-t*t*(3-2*t))
      curtain.isVisible=sigil.isVisible=t===1
      if(t===1){spiral.uOffset=.034*Math.sin(clock*.85);spiral.vOffset=.022*Math.cos(clock*.66);sigil.scaling.setAll(1+.055*Math.sin(clock*1.6))}
    }
  }
  const entry=build(court,fire),exit=build(out,ice);
  let clock=0
  return (state:Gates,phase=1,collected:ReadonlySet<number>=empty,reduced=false,time=0,endless=false)=>{
    if(!reduced)clock=(clock+Math.min(.06,Math.max(0,scene.getEngine().getDeltaTime()/1000)))%3600
    if(state.inside){
      inside=true
      const hue=dusk[phase-1]??dusk[0]!
      scene.fogColor.copyFrom(hue);scene.clearColor.set(hue.r,hue.g,hue.b,1)
      // Arena camera is further away than valley camera: use separate haze
      // distances, so characters are not tinted into an unreadable silhouette.
      scene.fogStart=32;scene.fogEnd=81
      if(sun){sun.diffuse.copyFrom(phaseLight[phase-1]??phaseLight[0]!);sun.intensity=1.02}
      if(ambient){ambient.intensity=.78;ambient.diffuse.set(.9,.96,.89)}

      for(const {m,x,z,y,phase:p} of motePool){
        m.setEnabled(!reduced);m.position.set(x+.55*Math.sin(clock*.73+p),y+.38*Math.sin(clock*1.15+p),z+.55*Math.cos(clock*.74+p))
      }
      crystals.forEach((m,i)=>{
        m.setEnabled(!collected.has(i))
        m.scaling.y=reduced?1:1+.065*Math.sin(2.9*time+i)
      })
      const cam=scene.activeCamera?.position
      if(cam)forest.forEach((m,i)=>{
        const a=(3*i+1)*Math.PI/24,dx=cam.x-arenaX,dz=cam.z,d=Math.hypot(dx,dz)
        const foreground=d>30&&(dx*Math.sin(a)+dz*Math.cos(a))/d>.84
        m.setEnabled(true)
        const distance=Math.hypot(dx-41*Math.sin(a),dz-41*Math.cos(a))
        const target=distance<10?.20:foreground||distance<14?.43:1
        m.visibility+=(target-m.visibility)*(reduced?1:.24)
      })
    }else if(inside){
      inside=false;scene.fogColor.copyFrom(fog);scene.clearColor.copyFrom(sky);scene.fogStart=savedFogStart;scene.fogEnd=savedFogEnd
      if(sun&&savedSun&&savedSunIntensity!==undefined){sun.diffuse.copyFrom(savedSun);sun.intensity=savedSunIntensity}
      if(ambient&&savedAmbient&&savedAmbientIntensity!==undefined){ambient.diffuse.copyFrom(savedAmbient);ambient.intensity=savedAmbientIntensity}
    }
    court.setEnabled(!state.inside&&!endless);arena.setEnabled(state.inside);
    entry(state.inside?0:state.progress,clock,reduced);exit(state.inside?state.progress:0,clock,reduced);
  };
}
